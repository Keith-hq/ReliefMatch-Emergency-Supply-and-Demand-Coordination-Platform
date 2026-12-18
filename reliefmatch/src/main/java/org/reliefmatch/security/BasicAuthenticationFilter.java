package org.reliefmatch.security;

import jakarta.annotation.Priority;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import org.reliefmatch.api.ApiError;
import org.reliefmatch.api.RequestContext;
import org.reliefmatch.persistence.Database;
import java.io.IOException;
import java.sql.Connection;

@Provider
@Priority(Priorities.AUTHENTICATION)
@RequestScoped
public class BasicAuthenticationFilter implements ContainerRequestFilter {
    @Inject Database database;
    @Inject CurrentUser currentUser;

    @Override
    public void filter(ContainerRequestContext request) throws IOException {
        String path=request.getUriInfo().getPath();
        while(path.startsWith("/"))path=path.substring(1);
        if(path.endsWith("auth/login")||path.endsWith("health")||path.endsWith("health/ready")||path.endsWith("health/live")) return;
        String header=request.getHeaderString("Authorization");
        if(header==null||!header.startsWith("Bearer ")){reject(request);return;}
        try(Connection connection=database.connection();var query=connection.prepareStatement("SELECT u.id,u.username,u.role,u.organization_id FROM auth_session s JOIN app_user u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>now() AND u.enabled")){
            query.setString(1,Tokens.hash(header.substring(7).trim()));
            try(var rows=query.executeQuery()){
                if(!rows.next()){reject(request);return;}
                currentUser.set(new UserIdentity(rows.getString("id"),rows.getString("username"),org.reliefmatch.domain.Role.valueOf(rows.getString("role")),rows.getString("organization_id")));
            }
        }catch(Exception exception){request.abortWith(Response.serverError().type(MediaType.APPLICATION_JSON_TYPE).entity(new ApiError("AUTHENTICATION_UNAVAILABLE","认证服务暂不可用",RequestContext.get())).build());}
    }
    private void reject(ContainerRequestContext request){request.abortWith(Response.status(Response.Status.UNAUTHORIZED).type(MediaType.APPLICATION_JSON_TYPE).entity(new ApiError("UNAUTHENTICATED","用户名或密码错误",RequestContext.get())).build());}
}
