package org.reliefmatch.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.bind.Jsonb;
import jakarta.json.bind.JsonbBuilder;
import org.reliefmatch.api.ApiException;
import org.reliefmatch.domain.AllocationStatus;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.security.UserIdentity;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@ApplicationScoped
public class AllocationService {
    @Inject Database database;
    @Inject BusinessClock clock;

    public Outcome create(CreateRequest request,UserIdentity actor){
        if(request==null||blank(request.idempotencyKey())||request.idempotencyKey().length()>160||blank(request.demandId())||blank(request.supplyBatchId())||request.quantity()<=0)
            throw ApiException.badRequest("INVALID_ALLOCATION","业务幂等键、需求、批次及正整数数量均为必填项");
        if(actor.role()!=org.reliefmatch.domain.Role.COORDINATOR)throw ApiException.forbidden();
        String fingerprint=request.demandId().trim()+"|"+request.supplyBatchId().trim()+"|"+request.quantity();
        return database.transaction(c->{
            try(var lock=c.prepareStatement("SELECT pg_advisory_xact_lock(hashtextextended(?,0))")){lock.setString(1,request.idempotencyKey());lock.executeQuery().close();}
            try(var lookup=c.prepareStatement("SELECT request_fingerprint,result_json FROM idempotency_record WHERE idempotency_key=?")){
                lookup.setString(1,request.idempotencyKey());
                try(var rs=lookup.executeQuery()){
                    if(rs.next()){
                        if(!rs.getString(1).equals(fingerprint))throw ApiException.conflict("IDEMPOTENCY_KEY_REUSED","同一业务幂等键不能用于不同请求内容");
                        try(Jsonb jsonb=JsonbBuilder.create()){return new Outcome(jsonb.fromJson(rs.getString(2),AllocationView.class),true);}
                    }
                }
            }
            DemandRow demand=lockDemand(c,request.demandId());
            SupplyRow supply=lockSupply(c,request.supplyBatchId());
            if(!demand.category().equals(supply.category())||!demand.unit().equals(supply.unit()))throw ApiException.conflict("CATEGORY_OR_UNIT_MISMATCH","需求与批次类别或单位不匹配");
            if(supply.expiryDate().isBefore(clock.today()))throw ApiException.conflict("SUPPLY_EXPIRED","物资批次已过期");
            int gap=demand.total()-demand.allocated();
            if(request.quantity()>gap)throw ApiException.conflict("DEMAND_GAP_EXCEEDED","分配数量超过需求缺口");
            if(request.quantity()>supply.remaining())throw ApiException.conflict("INSUFFICIENT_STOCK","批次剩余库存不足");
            String allocationId=UUID.randomUUID().toString(); Instant now=Instant.now();
            try(var update=c.prepareStatement("UPDATE demand SET allocated_quantity=allocated_quantity+?,version=version+1 WHERE id=? AND allocated_quantity+?<=total_quantity")){update.setInt(1,request.quantity());update.setString(2,demand.id());update.setInt(3,request.quantity());if(update.executeUpdate()!=1)throw ApiException.conflict("DEMAND_GAP_EXCEEDED","需求缺口已变化");}
            try(var update=c.prepareStatement("UPDATE supply_batch SET remaining_quantity=remaining_quantity-?,version=version+1 WHERE id=? AND remaining_quantity>=?")){update.setInt(1,request.quantity());update.setString(2,supply.id());update.setInt(3,request.quantity());if(update.executeUpdate()!=1)throw ApiException.conflict("INSUFFICIENT_STOCK","库存已变化");}
            try(var insert=c.prepareStatement("INSERT INTO allocation(id,demand_id,supply_batch_id,quantity,status,idempotency_key,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)")){insert.setString(1,allocationId);insert.setString(2,demand.id());insert.setString(3,supply.id());insert.setInt(4,request.quantity());insert.setString(5,AllocationStatus.PENDING_DELIVERY.name());insert.setString(6,request.idempotencyKey());insert.setString(7,actor.id());insert.setTimestamp(8,Timestamp.from(now));insert.executeUpdate();}
            history(c,allocationId,null,AllocationStatus.PENDING_DELIVERY,actor.id(),now);
            AllocationView result=new AllocationView(allocationId,demand.id(),supply.id(),request.quantity(),AllocationStatus.PENDING_DELIVERY.name(),now);
            try(Jsonb jsonb=JsonbBuilder.create()){insertIdempotency(c,request.idempotencyKey(),fingerprint,allocationId,jsonb.toJson(result),now);}
            publishOutbox(c,allocationId,"ALLOCATION_CONFIRMED",demand.organizationId(),supply.organizationId(),supply.category(),supply.unit(),request.quantity(),AllocationStatus.PENDING_DELIVERY,now);
            return new Outcome(result,false);
        });
    }

    public AllocationView update(String id,String target,UserIdentity actor){
        AllocationStatus next;
        try{next=AllocationStatus.valueOf(target);}catch(Exception ex){throw ApiException.badRequest("INVALID_STATUS","未知分配状态");}
        return database.transaction(c->{
            AllocationRow allocation=lockAllocation(c,id);
            AllocationStatus from=allocation.status();
            boolean cancel=next==AllocationStatus.CANCELLED&&(from==AllocationStatus.PENDING_DELIVERY||from==AllocationStatus.IN_TRANSIT);
            boolean forward=(from==AllocationStatus.PENDING_DELIVERY&&next==AllocationStatus.IN_TRANSIT)||(from==AllocationStatus.IN_TRANSIT&&next==AllocationStatus.DELIVERED);
            if(!cancel&&!forward)throw ApiException.conflict("INVALID_STATE_TRANSITION","分配状态转换不允许");
            DemandRow demand=null; SupplyRow supply=null;
            if(cancel){demand=lockDemand(c,allocation.demandId());supply=lockSupply(c,allocation.supplyId());
                try(var q=c.prepareStatement("UPDATE demand SET allocated_quantity=allocated_quantity-?,version=version+1 WHERE id=? AND allocated_quantity>=?")){q.setInt(1,allocation.quantity());q.setString(2,demand.id());q.setInt(3,allocation.quantity());if(q.executeUpdate()!=1)throw new IllegalStateException("Demand allocation counter is inconsistent");}
                try(var q=c.prepareStatement("UPDATE supply_batch SET remaining_quantity=remaining_quantity+?,version=version+1 WHERE id=? AND remaining_quantity+?<=initial_quantity")){q.setInt(1,allocation.quantity());q.setString(2,supply.id());q.setInt(3,allocation.quantity());if(q.executeUpdate()!=1)throw new IllegalStateException("Supply quantity is inconsistent");}
            }
            Instant now=Instant.now();
            try(var q=c.prepareStatement("UPDATE allocation SET status=? WHERE id=?")){q.setString(1,next.name());q.setString(2,id);q.executeUpdate();}
            history(c,id,from,next,actor.id(),now);
            if(cancel)publishOutbox(c,id,"ALLOCATION_CANCELLED",demand.organizationId(),supply.organizationId(),supply.category(),supply.unit(),allocation.quantity(),next,now);
            return new AllocationView(id,allocation.demandId(),allocation.supplyId(),allocation.quantity(),next.name(),allocation.createdAt());
        });
    }

    public List<AllocationView> list(UserIdentity actor){
        String sql=switch(actor.role()){
            case COORDINATOR -> "SELECT a.* FROM allocation a ORDER BY a.created_at DESC";
            case SHELTER -> "SELECT a.* FROM allocation a JOIN demand d ON d.id=a.demand_id WHERE d.organization_id=? ORDER BY a.created_at DESC";
            case SUPPLIER -> "SELECT a.* FROM allocation a JOIN supply_batch b ON b.id=a.supply_batch_id WHERE b.organization_id=? ORDER BY a.created_at DESC";
        };
        return database.transaction(c->{try(var q=c.prepareStatement(sql)){if(actor.role()!=org.reliefmatch.domain.Role.COORDINATOR)q.setString(1,actor.organizationId());try(var rs=q.executeQuery()){List<AllocationView> out=new ArrayList<>();while(rs.next())out.add(view(rs));return List.copyOf(out);}}});
    }

    private DemandRow lockDemand(Connection c,String id)throws Exception{try(var q=c.prepareStatement("SELECT id,organization_id,category,unit,total_quantity,allocated_quantity FROM demand WHERE id=? FOR UPDATE")){q.setString(1,id);try(var rs=q.executeQuery()){if(!rs.next())throw ApiException.notFound("需求不存在");return new DemandRow(rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getInt(5),rs.getInt(6));}}}
    private SupplyRow lockSupply(Connection c,String id)throws Exception{try(var q=c.prepareStatement("SELECT id,organization_id,category,unit,remaining_quantity,expiry_date FROM supply_batch WHERE id=? FOR UPDATE")){q.setString(1,id);try(var rs=q.executeQuery()){if(!rs.next())throw ApiException.notFound("物资批次不存在");return new SupplyRow(rs.getString(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getInt(5),rs.getObject(6,LocalDate.class));}}}
    private AllocationRow lockAllocation(Connection c,String id)throws Exception{try(var q=c.prepareStatement("SELECT id,demand_id,supply_batch_id,quantity,status,created_at FROM allocation WHERE id=? FOR UPDATE")){q.setString(1,id);try(var rs=q.executeQuery()){if(!rs.next())throw ApiException.notFound("分配不存在");return new AllocationRow(rs.getString(1),rs.getString(2),rs.getString(3),rs.getInt(4),AllocationStatus.valueOf(rs.getString(5)),rs.getTimestamp(6).toInstant());}}}
    private void history(Connection c,String id,AllocationStatus from,AllocationStatus to,String actor,Instant now)throws Exception{try(var q=c.prepareStatement("INSERT INTO allocation_history(allocation_id,from_status,to_status,operator_id,occurred_at) VALUES(?,?,?,?,?)")){q.setString(1,id);q.setString(2,from==null?null:from.name());q.setString(3,to.name());q.setString(4,actor);q.setTimestamp(5,Timestamp.from(now));q.executeUpdate();}}
    private void insertIdempotency(Connection c,String key,String fingerprint,String allocation,String json,Instant now)throws Exception{try(var q=c.prepareStatement("INSERT INTO idempotency_record(idempotency_key,request_fingerprint,allocation_id,result_json,created_at) VALUES(?,?,?,?,?)")){q.setString(1,key);q.setString(2,fingerprint);q.setString(3,allocation);q.setString(4,json);q.setTimestamp(5,Timestamp.from(now));q.executeUpdate();}}

    private void publishOutbox(Connection c,String allocation,String type,String shelterOrg,String supplierOrg,String category,String unit,int quantity,AllocationStatus status,Instant now)throws Exception{
        String id=UUID.randomUUID().toString(); LinkedHashSet<String> recipients=new LinkedHashSet<>();
        try(var q=c.prepareStatement("SELECT id FROM app_user WHERE (role='COORDINATOR') OR (role='SHELTER' AND organization_id=?) OR (role='SUPPLIER' AND organization_id=?) ORDER BY id")){q.setString(1,shelterOrg);q.setString(2,supplierOrg);try(var rs=q.executeQuery()){while(rs.next())recipients.add(rs.getString(1));}}
        EventPayload payload=new EventPayload(id,type,allocation,category,unit,quantity,status.name(),now,recipients.stream().toList());
        try(Jsonb jsonb=JsonbBuilder.create();var q=c.prepareStatement("INSERT INTO outbox_event(event_id,event_type,allocation_id,payload,recipient_ids,status,attempt_count,next_attempt_at,created_at) VALUES(?,?,?,?,?,'PENDING',0,?,?)")){
            q.setString(1,id);q.setString(2,type);q.setString(3,allocation);q.setString(4,jsonb.toJson(payload));q.setString(5,jsonb.toJson(payload.recipientIds()));q.setTimestamp(6,Timestamp.from(now));q.setTimestamp(7,Timestamp.from(now));q.executeUpdate();
        }
    }
    private static AllocationView view(ResultSet rs)throws Exception{return new AllocationView(rs.getString("id"),rs.getString("demand_id"),rs.getString("supply_batch_id"),rs.getInt("quantity"),rs.getString("status"),rs.getTimestamp("created_at").toInstant());}
    private static boolean blank(String x){return x==null||x.isBlank();}
    private record DemandRow(String id,String organizationId,String category,String unit,int total,int allocated){}
    private record SupplyRow(String id,String organizationId,String category,String unit,int remaining,LocalDate expiryDate){}
    private record AllocationRow(String id,String demandId,String supplyId,int quantity,AllocationStatus status,Instant createdAt){}
    public record CreateRequest(String idempotencyKey,String demandId,String supplyBatchId,int quantity){}
    public record StatusRequest(String status){}
    public record AllocationView(String id,String demandId,String supplyBatchId,int quantity,String status,Instant createdAt){}
    public record Outcome(AllocationView result,boolean replayed){}
    public record EventPayload(String eventId,String eventType,String allocationId,String category,String unit,int quantity,String status,Instant occurredAt,List<String> recipientIds){}
}
