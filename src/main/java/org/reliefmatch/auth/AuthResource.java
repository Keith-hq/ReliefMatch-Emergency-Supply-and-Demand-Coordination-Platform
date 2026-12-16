package org.reliefmatch.auth;

import jakarta.annotation.Resource;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.RequestBody;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;
import org.reliefmatch.api.ApiError;
import org.reliefmatch.api.JsonBody;
import org.reliefmatch.auth.Identity.Role;
import static org.reliefmatch.api.ApiError.failure;
import static org.reliefmatch.api.ApiError.invalid;

@RequestScoped
@Path("auth")
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {
    @Schema(requiredProperties = {"username", "password"})
    public record Credentials(String username, @Schema(writeOnly = true) String password) {}

    @Resource(lookup = "java:/jdbc/ReliefMatchDS")
    DataSource database;

    @Inject
    UserSession session;

    @POST
    @Path("login")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Start a new session with a demo account")
    @RequestBody(required = true, content = @Content(schema = @Schema(implementation = Credentials.class)))
    @APIResponse(responseCode = "400", description = "Invalid input",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    @APIResponse(responseCode = "200", description = "Session established",
            content = @Content(schema = @Schema(implementation = Identity.class)))
    @APIResponse(responseCode = "401", description = "Invalid credentials",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    public Identity login(String body) throws SQLException {
        var json = JsonBody.parse(body);
        var input = new Credentials(json.getString("username", null), json.getString("password", null));
        if (input.username() == null || input.username().isBlank()
                || input.password() == null || input.password().isEmpty()
                || input.password().getBytes(StandardCharsets.UTF_8).length > 72
                || input.password().contains("\0") || input.username().contains("\0")) {
            throw invalid("Provide a username and password (up to 72 bytes).");
        }
        try (var connection = database.getConnection(); var query = connection.prepareStatement("""
                SELECT role, organization_id FROM demo_account
                WHERE username = ? AND password_hash = crypt(?, password_hash)
                """)) {
            query.setString(1, input.username());
            query.setString(2, input.password());
            try (var result = query.executeQuery()) {
                if (!result.next()) {
                    throw failure(401, "INVALID_CREDENTIALS", "Incorrect username or password.");
                }
                var identity = new Identity(input.username(), Role.valueOf(result.getString(1)), result.getLong(2));
                session.start(identity);
                return identity;
            }
        }
    }

    @POST
    @Path("logout")
    @Operation(summary = "End the current session")
    @APIResponse(responseCode = "204", description = "Session ended")
    public void logout() {
        session.end();
    }
}
