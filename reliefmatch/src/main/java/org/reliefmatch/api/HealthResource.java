package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.service.BusinessClock;

@Path("/health") @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class HealthResource {
    @Inject Database database;
    @Inject BusinessClock clock;
    @GET @Path("/live") public Health live(){return new Health("UP","live",null,null);}
    @GET @Path("/ready") public Health ready(){
        try(var c=database.connection();var q=c.createStatement();var rs=q.executeQuery("SELECT 1")){
            if(rs.next())return new Health("UP","ready","PostgreSQL connected",clock.today().toString());
            throw new IllegalStateException("Health probe returned no result");
        }catch(Exception e){throw new jakarta.ws.rs.WebApplicationException("Database unavailable",503);}
    }
    public record Health(String status,String check,String database,String businessDate){}
}
