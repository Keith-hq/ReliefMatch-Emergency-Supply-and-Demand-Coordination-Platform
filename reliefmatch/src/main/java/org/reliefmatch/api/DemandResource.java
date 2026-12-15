package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.reliefmatch.domain.Role;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.persistence.OrganizationEntity;
import org.reliefmatch.persistence.OrganizationRepository;
import org.reliefmatch.security.CurrentUser;
import org.reliefmatch.security.UserIdentity;

import java.sql.Connection;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Path("/demands") @Consumes(MediaType.APPLICATION_JSON) @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class DemandResource {
    @Inject Database database;
    @Inject OrganizationRepository organizations;
    @Inject CurrentUser currentUser;

    @GET public List<DemandView> list() {
        UserIdentity user=currentUser.identity();
        String sql=switch(user.role()){
            case COORDINATOR -> "SELECT d.* FROM demand d ORDER BY d.created_at,d.id";
            case SHELTER -> "SELECT d.* FROM demand d WHERE d.organization_id=? ORDER BY d.created_at,d.id";
            case SUPPLIER -> "SELECT DISTINCT d.* FROM demand d JOIN allocation a ON a.demand_id=d.id JOIN supply_batch b ON b.id=a.supply_batch_id WHERE b.organization_id=? ORDER BY d.created_at,d.id";
        };
        return database.transaction(c->{try(var q=c.prepareStatement(sql)){if(user.role()!=Role.COORDINATOR)q.setString(1,user.organizationId());try(var rs=q.executeQuery()){return collect(rs);}}});
    }

    @GET @Path("/{id}") public DemandView get(@PathParam("id") String id){
        for(DemandView d:list())if(d.id().equals(id))return d;
        throw ApiException.notFound("需求不存在或不可访问");
    }

    @POST public Response create(DemandInput input){
        if(input==null||blank(input.category())||blank(input.unit())||blank(input.region())||input.quantity()<=0||input.urgency()<1||input.urgency()>3)
            throw ApiException.badRequest("INVALID_DEMAND","类别、单位、区域、正整数数量和 1 至 3 紧急等级均为必填项");
        UserIdentity actor=currentUser.identity();
        String org;
        if(actor.role()==Role.SHELTER){
            org=actor.organizationId();
            if(input.organizationId()!=null&&!input.organizationId().equals(org))throw ApiException.forbidden();
        }else if(actor.role()==Role.COORDINATOR){org=input.organizationId();if(blank(org))throw ApiException.badRequest("ORGANIZATION_REQUIRED","协调者代建需求必须指定受助组织");}
        else throw ApiException.forbidden();
        OrganizationEntity target=organizations.find(org);
        if(target==null||!target.type().equals("SHELTER"))throw ApiException.badRequest("INVALID_ORGANIZATION","目标组织不是受助组织");
        String id=UUID.randomUUID().toString(); Instant now=Instant.now(); String targetOrg=org;
        DemandView result=database.transaction(c->{
            try(var insert=c.prepareStatement("INSERT INTO demand(id,organization_id,category,unit,total_quantity,allocated_quantity,urgency,region,created_at) VALUES(?,?,?,?,?,0,?,?,?)")){
                insert.setString(1,id);insert.setString(2,targetOrg);insert.setString(3,input.category());insert.setString(4,input.unit());insert.setInt(5,input.quantity());insert.setInt(6,input.urgency());insert.setString(7,input.region());insert.setTimestamp(8,java.sql.Timestamp.from(now));insert.executeUpdate();
            }
            return new DemandView(id,targetOrg,input.category(),input.unit(),input.quantity(),0,input.urgency(),input.region(),now);
        });
        return Response.status(Response.Status.CREATED).entity(result).build();
    }

    static List<DemandView> collect(ResultSet rs)throws Exception{List<DemandView> out=new ArrayList<>();while(rs.next())out.add(new DemandView(rs.getString("id"),rs.getString("organization_id"),rs.getString("category"),rs.getString("unit"),rs.getInt("total_quantity"),rs.getInt("allocated_quantity"),rs.getInt("urgency"),rs.getString("region"),rs.getTimestamp("created_at").toInstant()));return List.copyOf(out);}
    private static boolean blank(String x){return x==null||x.isBlank();}
    public record DemandInput(String organizationId,String category,String unit,int quantity,int urgency,String region){}
    public record DemandView(String id,String organizationId,String category,String unit,int quantity,int allocated,int urgency,String region,Instant createdAt){public int gap(){return quantity-allocated;}}
}
