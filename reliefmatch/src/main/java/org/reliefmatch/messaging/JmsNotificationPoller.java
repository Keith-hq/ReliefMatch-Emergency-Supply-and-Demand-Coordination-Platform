package org.reliefmatch.messaging;

import jakarta.ejb.Schedule;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.ejb.DependsOn;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.annotation.Resource;
import jakarta.jms.ConnectionFactory;
import jakarta.json.bind.Jsonb;
import jakarta.json.bind.JsonbBuilder;
import jakarta.jms.JMSContext;
import jakarta.jms.JMSConsumer;
import jakarta.jms.Queue;
import jakarta.jms.TextMessage;
import jakarta.inject.Inject;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.service.AllocationService;

import java.sql.Connection;
import java.sql.Timestamp;
import java.util.logging.Level;
import java.util.logging.Logger;

@Singleton @Startup @DependsOn("SchemaInitializer")
public class JmsNotificationPoller {
    private static final Logger LOG=Logger.getLogger(JmsNotificationPoller.class.getName());
    @Inject Database database;
    @Resource(lookup="java:/jms/queue/ReliefMatchEvents") Queue queue;
    @Resource(lookup="java:jboss/DefaultJMSConnectionFactory") ConnectionFactory factory;

    @Schedule(hour="*",minute="*",second="*/2",persistent=false)
    @TransactionAttribute(TransactionAttributeType.REQUIRED)
    public void poll(){
        try(JMSContext context=factory.createContext(JMSContext.SESSION_TRANSACTED)){
            try(JMSConsumer consumer=context.createConsumer(queue)){
                context.start();
                var message=consumer.receiveNoWait(); if(message==null)return;
                if(!(message instanceof TextMessage text))throw new IllegalArgumentException("Unsupported JMS event message type");
                AllocationService.EventPayload event;
                try(Jsonb jsonb=JsonbBuilder.create()){event=jsonb.fromJson(text.getText(),AllocationService.EventPayload.class);}
                save(event);
            }
        }catch(Exception e){LOG.log(Level.WARNING,"Notification consumer failed; broker may redeliver",e);throw new IllegalStateException("Notification transaction failed",e);}
    }

    private void save(AllocationService.EventPayload event){database.transaction(c->{
        try(var q=c.prepareStatement("INSERT INTO notification(event_id,recipient_id,category,quantity,status,occurred_at) VALUES(?,?,?,?,?,?) ON CONFLICT(event_id,recipient_id) DO NOTHING")){
            for(String recipient:event.recipientIds()){q.setString(1,event.eventId());q.setString(2,recipient);q.setString(3,event.category());q.setInt(4,event.quantity());q.setString(5,event.status());q.setTimestamp(6,Timestamp.from(event.occurredAt()));q.addBatch();}q.executeBatch();
        }
        return null;
    });}
}
