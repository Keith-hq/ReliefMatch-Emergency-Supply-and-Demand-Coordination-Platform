package org.reliefmatch.api;

import jakarta.inject.Inject;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.reliefmatch.domain.Role;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.security.CurrentUser;
import org.reliefmatch.security.UserIdentity;
import org.reliefmatch.service.BusinessClock;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Path("/supplies") @Consumes(MediaType.APPLICATION_JSON) @Produces(MediaType.APPLICATION_JSON)
@RequestScoped
public class SupplyResource {
    @Inject Database database;
    @Inject CurrentUser currentUser;
    @Inject BusinessClock businessClock;

    @GET public List<SupplyView> list(){
        UserIdentity user=currentUser.identity();
        String sql=switch(user.role()){
            case COORDINATOR -> "SELECT b.* FROM supply_batch b ORDER BY b.expiry_date,b.id";
            case SUPPLIER -> "SELECT b.* FROM supply_batch b WHERE b.organization_id=? ORDER BY b.expiry_date,b.id";
            case SHELTER -> "SELECT DISTINCT b.* FROM supply_batch b JOIN allocation a ON a.supply_batch_id=b.id JOIN demand d ON d.id=a.demand_id WHERE d.organization_id=? ORDER BY b.expiry_date,b.id";
        };
        return database.transaction(c->{try(var q=c.prepareStatement(sql)){if(user.role()!=Role.COORDINATOR)q.setString(1,user.organizationId());try(var rs=q.executeQuery()){List<SupplyView> out=new ArrayList<>();while(rs.next())out.add(view(rs));return List.copyOf(out);}}});
    }

    @GET @Path("/{id}") public SupplyView get(@PathParam("id")String id){for(SupplyView batch:list())if(batch.id().equals(id))return batch;throw ApiException.notFound("物资批次不存在或不可访问");}

    @POST public Response create(SupplyInput input){
        UserIdentity user=currentUser.require(Role.SUPPLIER);
        if(input==null||blank(input.category())||blank(input.unit())||blank(input.region())||input.quantity()==null||input.expiryDate()==null)throw ApiException.badRequest("INVALID_SUPPLY","类别、单位、区域、到期日和正整数数量均为必填项");
        int quantity;
        try { quantity=input.quantity().intValueExact(); }
        catch (ArithmeticException exception) { throw ApiException.badRequest("INVALID_SUPPLY","库存数量必须是正整数"); }
        if(quantity<=0)throw ApiException.badRequest("INVALID_SUPPLY","库存数量必须是正整数");
        LocalDate supplyDate=businessClock.today();
        if(input.expiryDate().isBefore(supplyDate))throw ApiException.badRequest("INVALID_SUPPLY","到期日期不能早于供应日期");
        String id=UUID.randomUUID().toString();
        SupplyView created=database.transaction(c->{try(var q=c.prepareStatement("SELECT type FROM organization WHERE id=?")){q.setString(1,user.organizationId());try(var rs=q.executeQuery()){if(!rs.next()||!rs.getString(1).equals("SUPPLIER"))throw ApiException.forbidden();}}
            try(var q=c.prepareStatement("INSERT INTO supply_batch(id,organization_id,category,unit,initial_quantity,remaining_quantity,expiry_date,region) VALUES(?,?,?,?,?,?,?,?)")){q.setString(1,id);q.setString(2,user.organizationId());q.setString(3,input.category());q.setString(4,input.unit());q.setInt(5,quantity);q.setInt(6,quantity);q.setObject(7,input.expiryDate());q.setString(8,input.region());q.executeUpdate();}
            return new SupplyView(id,user.organizationId(),input.category(),input.unit(),quantity,quantity,input.expiryDate(),input.region());});
        return Response.status(Response.Status.CREATED).entity(created).build();
    }
    private static SupplyView view(java.sql.ResultSet rs)throws Exception{return new SupplyView(rs.getString("id"),rs.getString("organization_id"),rs.getString("category"),rs.getString("unit"),rs.getInt("initial_quantity"),rs.getInt("remaining_quantity"),rs.getObject("expiry_date",LocalDate.class),rs.getString("region"));}
    private static boolean blank(String x){return x==null||x.isBlank();}
    public record SupplyInput(String category,String unit,BigDecimal quantity,LocalDate expiryDate,String region){}
    public record SupplyView(String id,String organizationId,String category,String unit,int initialQuantity,int remainingQuantity,LocalDate expiryDate,String region){}
}
