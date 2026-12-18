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
    @GET public Health root(){return ready();}
    @GET @Path("/ready") public Health ready(){
        String probe = """
            SELECT 1 FROM schema_migration WHERE version = 3
              AND to_regclass('organization') IS NOT NULL
              AND to_regclass('supply_batch') IS NOT NULL
              AND to_regclass('demand') IS NOT NULL
              AND to_regclass('allocation') IS NOT NULL
              AND to_regclass('outbox_event') IS NOT NULL
              AND to_regclass('notification') IS NOT NULL
            """;
        try(var c=database.connection();var q=c.createStatement();var rs=q.executeQuery(probe)){
            if(rs.next())return new Health("UP","ready","PostgreSQL connected",clock.today().toString());
            throw new IllegalStateException("Health probe returned no result");
        }catch(Exception e){throw new jakarta.ws.rs.WebApplicationException("Database unavailable",503);}
    }
    public record Health(String status,String check,String database,String businessDate){}
}
