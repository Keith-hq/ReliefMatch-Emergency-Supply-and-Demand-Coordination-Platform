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
import javax.sql.DataSource;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;

@RequestScoped
@Path("health")
@Produces(MediaType.APPLICATION_JSON)
public class HealthResource {
    @Resource(lookup = "java:/jdbc/ReliefMatchDS")
    DataSource database;

    @Resource(lookup = "java:/jms/queue/AllocationEvents")
    Queue events;

    public record Health(String status, String queue) {}

    @GET
    @APIResponse(responseCode = "200", description = "Inventory table and queue binding available",
            content = @Content(schema = @Schema(implementation = Health.class)))
    @APIResponse(responseCode = "503", description = "Dependency unavailable",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    public Response check() {
        try (var connection = database.getConnection(); var statement = connection.createStatement()) {
            statement.executeQuery("SELECT 1 FROM supply_batch LIMIT 1").close();
            return Response.ok(new Health("UP", events.getQueueName())).build();
        } catch (SQLException | jakarta.jms.JMSException failure) {
            throw ApiError.failure(503, "NOT_READY", "Inventory database or queue binding unavailable.");
        }
    }
}
