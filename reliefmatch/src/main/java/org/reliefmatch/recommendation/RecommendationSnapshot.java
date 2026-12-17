package org.reliefmatch.recommendation;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Comparator;

/** Immutable input snapshot. The business date is captured once by the application service. */
public record RecommendationSnapshot(
        List<Demand> demands,
        List<SupplyBatch> supplyBatches,
        DistanceTable distances,
        LocalDate businessDate) {

    public RecommendationSnapshot {
        Objects.requireNonNull(demands, "demands");
        Objects.requireNonNull(supplyBatches, "supplyBatches");
        Objects.requireNonNull(distances, "distances");
        Objects.requireNonNull(businessDate, "businessDate");
        demands = demands.stream().sorted(Comparator.comparing(Demand::id)).toList();
        supplyBatches = supplyBatches.stream().sorted(Comparator.comparing(SupplyBatch::id)).toList();
        if (demands.size() != demands.stream().map(Demand::id).distinct().count()) {
            throw new IllegalArgumentException("demand IDs must be unique in a snapshot");
        }
        if (supplyBatches.size() != supplyBatches.stream().map(SupplyBatch::id).distinct().count()) {
            throw new IllegalArgumentException("supply batch IDs must be unique in a snapshot");
        }
    }
}
