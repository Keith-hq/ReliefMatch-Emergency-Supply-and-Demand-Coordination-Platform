package org.reliefmatch.recommendation;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.reliefmatch.persistence.Database;
import org.reliefmatch.service.BusinessClock;

import java.sql.Connection;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

@ApplicationScoped
public class RecommendationService {
    @Inject Database database;
    @Inject BusinessClock businessClock;
    private final RecommendationEngine engine=new RecommendationEngine();

    public RecommendationResult preview(String profile) {
        WeightProfile weight=weight(profile);
        return engine.preview(snapshot(),weight);
    }
    public ComparisonResult compare(){return engine.compare(snapshot());}

    private RecommendationSnapshot snapshot(){
        var businessDate=businessClock.today();
        try(Connection c=database.connection()){
            c.setReadOnly(true); c.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ); c.setAutoCommit(false);
            try{
                List<Demand> demands=new ArrayList<>();
                try(var q=c.prepareStatement("SELECT id,category,unit,total_quantity,allocated_quantity,urgency,region,created_at FROM demand WHERE total_quantity>allocated_quantity ORDER BY id");var rs=q.executeQuery()){
                    while(rs.next())demands.add(new Demand(rs.getString("id"),rs.getString("category"),rs.getString("unit"),rs.getInt("total_quantity"),rs.getInt("allocated_quantity"),rs.getInt("urgency"),rs.getString("region"),LocalDateTime.ofInstant(rs.getTimestamp("created_at").toInstant(),ZoneOffset.UTC)));
                }
                List<SupplyBatch> supplies=new ArrayList<>();
                try(var q=c.prepareStatement("SELECT id,category,unit,remaining_quantity,expiry_date,region FROM supply_batch WHERE remaining_quantity>0 ORDER BY id");var rs=q.executeQuery()){
                    while(rs.next())supplies.add(new SupplyBatch(rs.getString("id"),rs.getString("category"),rs.getString("unit"),rs.getInt("remaining_quantity"),rs.getObject("expiry_date",java.time.LocalDate.class),rs.getString("region")));
                }
                var distances=new HashMap<RegionPair,java.math.BigDecimal>();
                try(var q=c.prepareStatement("SELECT from_region,to_region,distance FROM region_distance");var rs=q.executeQuery()){
                    while(rs.next())distances.put(RegionPair.of(rs.getString(1),rs.getString(2)),rs.getBigDecimal(3));
                }
                RecommendationSnapshot snapshot=new RecommendationSnapshot(demands,supplies,DistanceTable.of(distances),businessDate);
                c.commit(); return snapshot;
            }catch(Exception e){c.rollback();throw e;}
        }catch(Exception e){throw new IllegalStateException("Recommendation snapshot failed",e);}
    }
    private static WeightProfile weight(String profile){
        try{return WeightProfile.valueOf(profile==null?"BALANCED":profile);}
        catch(IllegalArgumentException ex){throw new IllegalArgumentException("weightProfile must be BALANCED or URGENCY_FIRST");}
    }
}
