package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.security.CurrentUser;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Path("/notifications") @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class NotificationResource {
    @Inject Database database;
    @Inject CurrentUser currentUser;
    @GET public List<NotificationView> list(){
        String user=currentUser.identity().id();
        return database.transaction(c->{try(var q=c.prepareStatement("SELECT id,event_id,category,quantity,status,occurred_at,read_at FROM notification WHERE recipient_id=? ORDER BY occurred_at DESC,id DESC LIMIT 200")){
            q.setString(1,user);try(var rs=q.executeQuery()){List<NotificationView> out=new ArrayList<>();while(rs.next()){Timestamp read=rs.getTimestamp("read_at");out.add(new NotificationView(rs.getLong("id"),rs.getString("event_id"),rs.getString("category"),rs.getInt("quantity"),rs.getString("status"),rs.getTimestamp("occurred_at").toInstant(),read==null?null:read.toInstant()));}return List.copyOf(out);}
        }});
    }
    @PATCH @Path("/{id}/read") public NotificationView read(@PathParam("id")long id){
        String user=currentUser.identity().id();
        return database.transaction(c->{try(var q=c.prepareStatement("UPDATE notification SET read_at=COALESCE(read_at,now()) WHERE id=? AND recipient_id=? RETURNING id,event_id,category,quantity,status,occurred_at,read_at")){
            q.setLong(1,id);q.setString(2,user);try(var rs=q.executeQuery()){if(!rs.next())throw ApiException.notFound("通知不存在");return new NotificationView(rs.getLong("id"),rs.getString("event_id"),rs.getString("category"),rs.getInt("quantity"),rs.getString("status"),rs.getTimestamp("occurred_at").toInstant(),rs.getTimestamp("read_at").toInstant());}
        }});
    }
    public record NotificationView(long id,String eventId,String category,int quantity,String status,Instant occurredAt,Instant readAt){}
}
