package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.security.Passwords;
import org.reliefmatch.security.Tokens;
import org.reliefmatch.security.CurrentUser;
import org.reliefmatch.security.UserIdentity;
import java.time.Instant;

@Path("/auth") @Consumes(MediaType.APPLICATION_JSON) @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class AuthResource {
    @Inject Database database;
    @Inject CurrentUser currentUser;
    @Context HttpHeaders headers;

    @POST @Path("/login")
    public LoginResponse login(LoginRequest request) {
        if(request==null||request.username()==null||request.password()==null) throw ApiException.badRequest("INVALID_CREDENTIALS","用户名和密码为必填项");
        return database.transaction(connection->{
            try(var query=connection.prepareStatement("SELECT id,username,password_hash,role,organization_id,enabled FROM app_user WHERE username=?")){
                query.setString(1,request.username());
                try(var rows=query.executeQuery()){
                    if(!rows.next()||!rows.getBoolean("enabled")||!Passwords.verify(request.password(),rows.getString("password_hash"))) throw ApiException.unauthorized();
                    String token=Tokens.generate(); Instant expires=Instant.now().plusSeconds(8*60*60);
                    try(var insert=connection.prepareStatement("INSERT INTO auth_session(token_hash,user_id,expires_at) VALUES (?,?,?)")){
                        insert.setString(1,Tokens.hash(token));insert.setString(2,rows.getString("id"));insert.setTimestamp(3,java.sql.Timestamp.from(expires));insert.executeUpdate();
                    }
                    return new LoginResponse(token,expires,new UserView(rows.getString("id"),rows.getString("username"),rows.getString("role"),rows.getString("organization_id")));
                }
            }
        });
    }

    @POST @Path("/logout") @Consumes(MediaType.WILDCARD)
    public Response logout(){
        String auth=headers.getHeaderString("Authorization");
        if(auth!=null&&auth.startsWith("Bearer ")) database.transaction(connection->{
            try(var delete=connection.prepareStatement("DELETE FROM auth_session WHERE token_hash=?")){delete.setString(1,Tokens.hash(auth.substring(7).trim()));delete.executeUpdate();}
            return null;
        });
        return Response.noContent().build();
    }
    @jakarta.ws.rs.GET @Path("/me")
    public UserView me(){UserIdentity user=currentUser.identity();return new UserView(user.id(),user.username(),user.role().name(),user.organizationId());}
    public record LoginResponse(String accessToken,Instant expiresAt,UserView user){}
}
