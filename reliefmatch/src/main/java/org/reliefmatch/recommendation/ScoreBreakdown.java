package org.reliefmatch.recommendation;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Exact score components plus the two-decimal display value. */
public record ScoreBreakdown(
        BigDecimal urgency,
        BigDecimal expiry,
        BigDecimal distance,
        BigDecimal total,
        BigDecimal comparisonValue) {

    public ScoreBreakdown {
        urgency = requireNonNegative(urgency, "urgency");
        expiry = requireNonNegative(expiry, "expiry");
        distance = requireNonNegative(distance, "distance");
        total = requireNonNegative(total, "total");
        comparisonValue = requireNonNegative(comparisonValue, "comparisonValue");
    }

    public BigDecimal displayedTotal() {
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal requireNonNegative(BigDecimal value, String name) {
        if (value == null || value.signum() < 0) {
            throw new IllegalArgumentException(name + " must be non-negative");
        }
        return value;
    }
}
