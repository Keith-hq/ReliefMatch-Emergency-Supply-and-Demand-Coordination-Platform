package org.reliefmatch.recommendation;

/** Per-demand simulated coverage summary, including demands receiving no suggestion. */
public record DemandSummary(
        String demandId,
        String category,
        String unit,
        int urgency,
        int initialGap,
        int suggestedQuantity,
        int unmetQuantity) {
    public DemandSummary {
        if (demandId == null || demandId.isBlank() || category == null || category.isBlank()
                || unit == null || unit.isBlank()) {
            throw new IllegalArgumentException("demand summary text fields must not be blank");
        }
        if (initialGap <= 0 || suggestedQuantity < 0 || unmetQuantity < 0
                || (long) suggestedQuantity + unmetQuantity != initialGap) {
            throw new IllegalArgumentException("invalid demand summary quantities");
        }
        if (urgency < 1 || urgency > 3) {
            throw new IllegalArgumentException("urgency must be between 1 and 3");
        }
    }
}
