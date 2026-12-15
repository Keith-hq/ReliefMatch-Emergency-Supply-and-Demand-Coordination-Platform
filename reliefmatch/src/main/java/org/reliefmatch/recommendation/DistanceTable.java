package org.reliefmatch.recommendation;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/** Immutable symmetric distance table. Missing pairs intentionally remain missing. */
public final class DistanceTable {
    private final Map<RegionPair, BigDecimal> distances;

    public DistanceTable(Map<RegionPair, BigDecimal> distances) {
        Objects.requireNonNull(distances, "distances");
        Map<RegionPair, BigDecimal> copy = new HashMap<>();
        distances.forEach((pair, distance) -> {
            Objects.requireNonNull(pair, "distance pair");
            Objects.requireNonNull(distance, "distance");
            if (distance.signum() < 0) {
                throw new IllegalArgumentException("distance must not be negative");
            }
            RegionPair canonicalPair = RegionPair.of(pair.first(), pair.second());
            BigDecimal canonicalDistance = distance.stripTrailingZeros();
            BigDecimal existing = copy.putIfAbsent(canonicalPair, canonicalDistance);
            if (existing != null && existing.compareTo(canonicalDistance) != 0) {
                throw new IllegalArgumentException("symmetric distance entries disagree for " + canonicalPair);
            }
        });
        this.distances = Map.copyOf(copy);
    }

    public static DistanceTable of(Map<RegionPair, BigDecimal> distances) {
        return new DistanceTable(distances);
    }

    public Optional<BigDecimal> distanceBetween(String first, String second) {
        return Optional.ofNullable(distances.get(RegionPair.of(first, second)));
    }

    public Map<RegionPair, BigDecimal> asMap() {
        return distances;
    }
}
