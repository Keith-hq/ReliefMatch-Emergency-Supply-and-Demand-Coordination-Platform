package org.reliefmatch.messaging;

import jakarta.ejb.Schedule;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.ejb.DependsOn;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.annotation.Resource;
import jakarta.jms.JMSContext;
import jakarta.jms.ConnectionFactory;
import jakarta.jms.Queue;
import jakarta.inject.Inject;
import org.reliefmatch.persistence.Database;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.logging.Level;
import java.util.logging.Logger;

@Singleton @Startup @DependsOn("SchemaInitializer")
public class OutboxDispatcher {
    private static final Logger LOG=Logger.getLogger(OutboxDispatcher.class.getName());
    @Inject Database database;
    @Resource(lookup="java:/jms/queue/ReliefMatchEvents") Queue queue;
    @Resource(lookup="java:jboss/DefaultJMSConnectionFactory") ConnectionFactory factory;

    @Schedule(hour="*",minute="*",second="*/3",persistent=false)
    @TransactionAttribute(TransactionAttributeType.NOT_SUPPORTED)
    public void dispatch(){
        String owner=UUID.randomUUID().toString(); List<Event> events;
        try{events=claim(owner);}catch(Exception e){LOG.log(Level.WARNING,"Outbox claim failed",e);return;}
        if(events.isEmpty())return;
        for(Event event:events){
            try(JMSContext context=factory.createContext(JMSContext.AUTO_ACKNOWLEDGE)){
                context.createProducer().setDeliveryMode(jakarta.jms.DeliveryMode.PERSISTENT).send(queue,event.payload());markSent(event.id(),owner);
            }catch(Exception e){markFailure(event,owner,e);LOG.log(Level.WARNING,"JMS send failed",e);}
        }
    }

    private List<Event> claim(String owner)throws Exception{return database.transaction(c->{
        failExhaustedLeases(c);
        List<Event> claimed=new ArrayList<>();
        try(var q=c.prepareStatement("SELECT event_id,payload,attempt_count FROM outbox_event WHERE ((status='PENDING' AND next_attempt_at<=clock_timestamp()) OR (status='SENDING' AND lease_until<clock_timestamp())) AND attempt_count<8 ORDER BY created_at LIMIT 20 FOR UPDATE SKIP LOCKED");var rs=q.executeQuery()){
            while(rs.next())claimed.add(new Event(rs.getString(1),rs.getString(2),rs.getInt(3)+1));
        }
        try(var q=c.prepareStatement("UPDATE outbox_event SET status='SENDING',lease_owner=?,lease_until=clock_timestamp()+interval '30 seconds',attempt_count=attempt_count+1 WHERE event_id=?")){
            for(Event event:claimed){q.setString(1,owner);q.setString(2,event.id());q.addBatch();}q.executeBatch();
        }
        return claimed;
    });}

    static int failExhaustedLeases(Connection connection)throws SQLException{
        try(var q=connection.prepareStatement("UPDATE outbox_event SET status='FAILED',lease_owner=NULL,lease_until=NULL WHERE status='SENDING' AND attempt_count>=8 AND (lease_until IS NULL OR lease_until<clock_timestamp())")){
            return q.executeUpdate();
        }
    }

    private void markSent(String id,String owner){database.transaction(c->{markSent(c,id,owner);return null;});}
    static int markSent(Connection connection,String id,String owner)throws SQLException{
        try(var q=connection.prepareStatement("UPDATE outbox_event SET status='SENT',lease_owner=NULL,lease_until=NULL WHERE event_id=? AND lease_owner=? AND lease_until>clock_timestamp()")){
            q.setString(1,id);q.setString(2,owner);return q.executeUpdate();
        }
    }
    private void markFailure(Event event,String owner,Exception failure){
        try{database.transaction(c->{int attempt=event.attempt();
            markFailure(c,event.id(),owner,attempt);return null;});
        }catch(Exception updateFailure){failure.addSuppressed(updateFailure);}LOG.log(Level.WARNING,"Outbox event send failed id="+event.id(),failure);
    }
    static int markFailure(Connection connection,String id,String owner,int attempt)throws SQLException{
        String status=attempt>=8?"FAILED":"PENDING";long delay=Math.min(300,1L<<Math.min(attempt,8));
        try(var q=connection.prepareStatement("UPDATE outbox_event SET status=?,next_attempt_at=clock_timestamp()+(? * interval '1 second'),lease_owner=NULL,lease_until=NULL WHERE event_id=? AND lease_owner=? AND lease_until>clock_timestamp()")){
            q.setString(1,status);q.setLong(2,delay);q.setString(3,id);q.setString(4,owner);return q.executeUpdate();
        }
    }
    private record Event(String id,String payload,int attempt){}
}
