package org.reliefmatch.recommendation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertIterableEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

class RecommendationEngineTest {
    private static final LocalDate DATE = LocalDate.of(2026, 12, 14);
    private static final LocalDateTime CREATED = LocalDateTime.of(2026, 12, 14, 8, 0);

    private final RecommendationEngine engine = new RecommendationEngine();

    @Test
    void urgencyFirstAndBalancedCanChooseDifferentDemand() {
        Demand a = new Demand("A", "WATER", "BOX", 5, 0, 3, "R1", CREATED);
        Demand b = new Demand("B", "WATER", "BOX", 5, 0, 2, "R2", CREATED.plusMinutes(1));
        SupplyBatch stock = new SupplyBatch("S", "WATER", "BOX", 5, DATE.plusDays(15), "R2");
        DistanceTable distances = distances(Map.of(
                RegionPair.of("R1", "R2"), new BigDecimal("10"),
                RegionPair.of("R2", "R2"), BigDecimal.ZERO));
        RecommendationSnapshot snapshot = new RecommendationSnapshot(List.of(a, b), List.of(stock), distances, DATE);

        RecommendationResult balanced = engine.preview(snapshot, WeightProfile.BALANCED);
        RecommendationResult urgent = engine.preview(snapshot, WeightProfile.URGENCY_FIRST);

        assertEquals(List.of("B"), balanced.suggestions().stream().map(Suggestion::demandId).toList());
        assertEquals(List.of("A"), urgent.suggestions().stream().map(Suggestion::demandId).toList());
        assertEquals(new BigDecimal("77.67"), balanced.suggestions().getFirst().score().displayedTotal());
        assertEquals(new BigDecimal("80.50"), urgent.suggestions().getFirst().score().displayedTotal());
        assertEquals(10, balanced.categoryStats().getFirst().weightedCoverageScore());
        assertEquals(15, urgent.categoryStats().getFirst().weightedCoverageScore());
    }

    @Test
    void filtersExpiredMissingDistanceAndMismatchedCandidates() {
        Demand demand = new Demand("D", "WATER", "BOX", 5, 0, 3, "R1", CREATED);
        SupplyBatch expired = new SupplyBatch("expired", "WATER", "BOX", 5, DATE.minusDays(1), "R1");
        SupplyBatch missing = new SupplyBatch("missing", "WATER", "BOX", 5, DATE.plusDays(1), "R2");
        SupplyBatch mismatched = new SupplyBatch("wrong", "FOOD", "BOX", 5, DATE.plusDays(1), "R1");
        RecommendationSnapshot snapshot = new RecommendationSnapshot(List.of(demand),
                List.of(expired, missing, mismatched), distances(Map.of()), DATE);

        RecommendationResult result = engine.preview(snapshot, WeightProfile.BALANCED);

        assertEquals(0, result.suggestions().size());
        assertEquals(List.of("expired", "missing", "wrong"),
                result.exclusions().stream().map(Exclusion::supplyBatchId).toList());
        assertEquals(List.of("expired", "distance-missing", "category-or-unit-mismatch"),
                result.exclusions().stream().map(Exclusion::reason).toList());
        assertEquals(5, result.demandSummaries().getFirst().unmetQuantity());
    }

    @Test
    void usesStableTieBreakAndDoesNotDependOnInputOrder() {
        Demand early = new Demand("A", "WATER", "BOX", 5, 0, 3, "R1", CREATED);
        Demand late = new Demand("B", "WATER", "BOX", 5, 0, 3, "R1", CREATED.plusMinutes(1));
        SupplyBatch batch = new SupplyBatch("S", "WATER", "BOX", 5, DATE.plusDays(5), "R1");
        RecommendationSnapshot first = new RecommendationSnapshot(List.of(late, early), List.of(batch),
                distances(Map.of(RegionPair.of("R1", "R1"), BigDecimal.ZERO)), DATE);
        RecommendationSnapshot second = new RecommendationSnapshot(List.of(early, late), List.of(batch),
                distances(Map.of(RegionPair.of("R1", "R1"), BigDecimal.ZERO)), DATE);

        assertIterableEquals(engine.preview(first, WeightProfile.BALANCED).suggestions(),
                engine.preview(second, WeightProfile.BALANCED).suggestions());
        assertEquals("A", engine.preview(first, WeightProfile.BALANCED).suggestions().getFirst().demandId());
    }

    @Test
    void ranksOnExactScoreEvenWhenDisplayedScoresRoundToTheSameValue() {
        Demand exactBetter = new Demand("D", "WATER", "BOX", 1, 0, 3, "R1", CREATED);
        SupplyBatch lower = new SupplyBatch("A", "WATER", "BOX", 1, DATE.plusDays(10), "R2");
        SupplyBatch higher = new SupplyBatch("Z", "WATER", "BOX", 1, DATE.plusDays(10), "R3");
        DistanceTable preciseDistances = distances(Map.of(
                RegionPair.of("R1", "R2"), new BigDecimal("1.001"),
                RegionPair.of("R1", "R3"), BigDecimal.ONE));
        RecommendationSnapshot snapshot = new RecommendationSnapshot(List.of(exactBetter),
                List.of(lower, higher), preciseDistances, DATE);

        RecommendationResult result = engine.preview(snapshot, WeightProfile.BALANCED);

        assertEquals(new BigDecimal("91.00"), result.suggestions().getFirst().score().displayedTotal());
        assertEquals("Z", result.suggestions().getFirst().supplyBatchId());
    }

    @Test
    void comparesFromIndependentSnapshotAndUsesExistingAllocationInGap() {
        Demand demand = new Demand("D", "WATER", "BOX", 10, 4, 3, "R1", CREATED);
        SupplyBatch batch = new SupplyBatch("S", "WATER", "BOX", 5, DATE, "R1");
        RecommendationSnapshot snapshot = new RecommendationSnapshot(List.of(demand), List.of(batch),
                distances(Map.of(RegionPair.of("R1", "R1"), BigDecimal.ZERO)), DATE);

        ComparisonResult result = engine.compare(snapshot);

        assertEquals(5, result.balanced().suggestions().getFirst().quantity());
        assertEquals(1, result.balanced().demandSummaries().getFirst().unmetQuantity());
        assertEquals(result.balanced().suggestions(), engine.preview(snapshot, WeightProfile.BALANCED).suggestions());
    }

    @Test
    void validatesDomainInputs() {
        assertThrows(IllegalArgumentException.class,
                () -> new Demand("D", "WATER", "BOX", 0, 0, 1, "R1", CREATED));
        assertThrows(IllegalArgumentException.class,
                () -> new Demand("D", "WATER", "BOX", 1, 2, 1, "R1", CREATED));
        assertThrows(IllegalArgumentException.class,
                () -> new SupplyBatch("S", "WATER", "BOX", -1, DATE, "R1"));
    }

    private static DistanceTable distances(Map<RegionPair, BigDecimal> values) {
        return DistanceTable.of(new LinkedHashMap<>(values));
    }
}
