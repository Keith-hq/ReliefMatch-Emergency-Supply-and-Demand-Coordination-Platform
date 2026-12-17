package org.reliefmatch.recommendation;

import java.util.Objects;

/** Results from independent simulations over the same immutable snapshot. */
public record ComparisonResult(RecommendationResult balanced, RecommendationResult urgencyFirst) {
    public ComparisonResult {
        Objects.requireNonNull(balanced, "balanced");
        Objects.requireNonNull(urgencyFirst, "urgencyFirst");
        if (balanced.profile() != WeightProfile.BALANCED || urgencyFirst.profile() != WeightProfile.URGENCY_FIRST) {
            throw new IllegalArgumentException("comparison must contain the two approved profiles");
        }
    }
}
