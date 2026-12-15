package org.reliefmatch.api;

import jakarta.annotation.Resource;
import jakarta.enterprise.context.RequestScoped;
import jakarta.jms.Queue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.sql.SQLException;
import java.util.Map;
import javax.sql.DataSource;

@RequestScoped
@Path("health")
@Produces(MediaType.APPLICATION_JSON)
public class HealthResource {
    @Resource(lookup = "java:/jdbc/ReliefMatchDS")
    DataSource database;

    @Resource(lookup = "java:/jms/queue/AllocationEvents")
    Queue events;

    @GET
    public Response check() {
        try (var connection = database.getConnection(); var statement = connection.createStatement()) {
            statement.executeQuery("SELECT 1 FROM supply_batch LIMIT 1").close();
            return Response.ok(Map.of("status", "UP", "queue", events.getQueueName())).build();
        } catch (SQLException | jakarta.jms.JMSException failure) {
            return Response.status(503).entity(Map.of("status", "DOWN")).build();
        }
    }
}
