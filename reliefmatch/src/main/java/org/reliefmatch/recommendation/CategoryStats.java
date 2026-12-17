package org.reliefmatch.recommendation;

/** Coverage metrics grouped by category and unit. */
public record CategoryStats(
        String category,
        String unit,
        long suggestedQuantity,
        long unmetQuantity,
        long weightedCoverageScore) {
    public CategoryStats {
        if (category == null || category.isBlank() || unit == null || unit.isBlank()) {
            throw new IllegalArgumentException("category and unit must not be blank");
        }
        if (suggestedQuantity < 0 || unmetQuantity < 0 || weightedCoverageScore < 0) {
            throw new IllegalArgumentException("statistics must not be negative");
        }
    }
}
