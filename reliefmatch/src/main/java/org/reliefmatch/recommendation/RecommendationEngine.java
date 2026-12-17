package org.reliefmatch.recommendation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Pure, deterministic implementation of the approved global greedy algorithm. */
public final class RecommendationEngine {
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal TEN = BigDecimal.TEN;
    private static final BigDecimal THREE_HUNDRED = BigDecimal.valueOf(300);

    public RecommendationResult preview(RecommendationSnapshot snapshot, WeightProfile profile) {
        Objects.requireNonNull(snapshot, "snapshot");
        Objects.requireNonNull(profile, "profile");
        List<Candidate> candidates = new ArrayList<>();
        List<Exclusion> exclusions = new ArrayList<>();
        for (Demand demand : snapshot.demands()) {
            if (demand.gap() <= 0) {
                continue;
            }
            for (SupplyBatch batch : snapshot.supplyBatches()) {
                Candidate candidate = candidate(snapshot, demand, batch, profile, exclusions);
                if (candidate != null) {
                    candidates.add(candidate);
                }
            }
        }
        candidates.sort(Candidate.ORDER);

        Map<String, Integer> gaps = new HashMap<>();
        snapshot.demands().forEach(demand -> gaps.put(demand.id(), demand.gap()));
        Map<String, Integer> stock = new HashMap<>();
        snapshot.supplyBatches().forEach(batch -> stock.put(batch.id(), batch.remainingQuantity()));
        List<Suggestion> suggestions = new ArrayList<>();
        Map<String, Integer> suggestedByDemand = new HashMap<>();
        for (Candidate candidate : candidates) {
            int quantity = Math.min(gaps.get(candidate.demand.id()), stock.get(candidate.batch.id()));
            if (quantity <= 0) {
                continue;
            }
            gaps.computeIfPresent(candidate.demand.id(), (key, value) -> value - quantity);
            stock.computeIfPresent(candidate.batch.id(), (key, value) -> value - quantity);
            suggestedByDemand.merge(candidate.demand.id(), quantity, Math::addExact);
            suggestions.add(new Suggestion(
                    candidate.demand.id(), candidate.batch.id(), quantity, candidate.score,
                    candidate.reason));
        }

        List<DemandSummary> summaries = snapshot.demands().stream()
                .filter(demand -> demand.gap() > 0)
                .map(demand -> {
                    int initialGap = demand.gap();
                    int suggested = suggestedByDemand.getOrDefault(demand.id(), 0);
                    return new DemandSummary(demand.id(), demand.category(), demand.unit(), demand.urgency(),
                            initialGap, suggested, initialGap - suggested);
                })
                .toList();
        List<CategoryStats> stats = buildStats(snapshot.demands(), summaries);
        return new RecommendationResult(profile, suggestions, summaries, stats, exclusions);
    }

    public ComparisonResult compare(RecommendationSnapshot snapshot) {
        Objects.requireNonNull(snapshot, "snapshot");
        return new ComparisonResult(preview(snapshot, WeightProfile.BALANCED),
                preview(snapshot, WeightProfile.URGENCY_FIRST));
    }

    private Candidate candidate(RecommendationSnapshot snapshot, Demand demand, SupplyBatch batch,
                                WeightProfile profile, List<Exclusion> exclusions) {
        if (!demand.category().equals(batch.category()) || !demand.unit().equals(batch.unit())) {
            exclusions.add(new Exclusion(demand.id(), batch.id(), "category-or-unit-mismatch"));
            return null;
        }
        if (batch.remainingQuantity() <= 0) {
            exclusions.add(new Exclusion(demand.id(), batch.id(), "no-remaining-stock"));
            return null;
        }
        LocalDate businessDate = snapshot.businessDate();
        if (batch.expiryDate().isBefore(businessDate)) {
            exclusions.add(new Exclusion(demand.id(), batch.id(), "expired"));
            return null;
        }
        BigDecimal distance = snapshot.distances().distanceBetween(demand.region(), batch.region()).orElse(null);
        if (distance == null) {
            exclusions.add(new Exclusion(demand.id(), batch.id(), "distance-missing"));
            return null;
        }
        long remainingDays = Math.max(0, ChronoUnit.DAYS.between(businessDate, batch.expiryDate()));
        BigDecimal expiryScore = expiryScore(remainingDays);
        BigDecimal distanceScore = distanceScore(distance);
        BigDecimal urgencyScore = BigDecimal.valueOf(demand.urgency()).multiply(ONE_HUNDRED)
                .divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);
        BigDecimal comparisonValue = BigDecimal.valueOf(demand.urgency())
                .multiply(ONE_HUNDRED)
                .multiply(BigDecimal.valueOf(profile.urgencyWeight()))
                .add(expiryScore.multiply(BigDecimal.valueOf(3L * profile.expiryWeight())))
                .add(distanceScore.multiply(BigDecimal.valueOf(3L * profile.distanceWeight())));
        BigDecimal total = comparisonValue.divide(THREE_HUNDRED, 12, RoundingMode.HALF_UP);
        ScoreBreakdown score = new ScoreBreakdown(urgencyScore, expiryScore, distanceScore, total, comparisonValue);
        String reason = "urgency=" + demand.urgency() + ", daysToExpiry=" + remainingDays
                + ", distance=" + distance.stripTrailingZeros().toPlainString();
        return new Candidate(demand, batch, score, reason);
    }

    private static BigDecimal expiryScore(long remainingDays) {
        if (remainingDays >= 50) {
            return BigDecimal.ZERO;
        }
        return ONE_HUNDRED.subtract(BigDecimal.valueOf(remainingDays).multiply(BigDecimal.valueOf(2)));
    }

    private static BigDecimal distanceScore(BigDecimal distance) {
        BigDecimal score = ONE_HUNDRED.subtract(distance.multiply(TEN));
        return score.signum() < 0 ? BigDecimal.ZERO : score;
    }

    private static List<CategoryStats> buildStats(List<Demand> demands, List<DemandSummary> summaries) {
        Map<Key, long[]> grouped = new HashMap<>();
        for (DemandSummary summary : summaries) {
            Key key = new Key(summary.category(), summary.unit());
            long[] values = grouped.computeIfAbsent(key, ignored -> new long[3]);
            values[0] = Math.addExact(values[0], (long) summary.suggestedQuantity());
            values[1] = Math.addExact(values[1], (long) summary.unmetQuantity());
            values[2] = Math.addExact(values[2], Math.multiplyExact((long) summary.suggestedQuantity(), summary.urgency()));
        }
        return grouped.entrySet().stream().sorted(Map.Entry.comparingByKey())
                .map(entry -> new CategoryStats(entry.getKey().category, entry.getKey().unit,
                        entry.getValue()[0], entry.getValue()[1], entry.getValue()[2]))
                .toList();
    }

    private record Key(String category, String unit) implements Comparable<Key> {
        @Override
        public int compareTo(Key other) {
            int result = category.compareTo(other.category);
            return result != 0 ? result : unit.compareTo(other.unit);
        }
    }

    private record Candidate(Demand demand, SupplyBatch batch, ScoreBreakdown score, String reason) {
        private static final Comparator<Candidate> ORDER = Comparator
                .comparing((Candidate c) -> c.score.comparisonValue()).reversed()
                .thenComparing((Candidate c) -> c.demand.urgency(), Comparator.reverseOrder())
                .thenComparing(c -> c.demand.createdAt())
                .thenComparing(c -> c.demand.id())
                .thenComparing(c -> c.batch.expiryDate())
                .thenComparing(c -> c.batch.id());
    }
}
