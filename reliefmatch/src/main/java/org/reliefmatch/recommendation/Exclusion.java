package org.reliefmatch.recommendation;

/** A candidate pair excluded before ranking, retained for explainability. */
public record Exclusion(String demandId, String supplyBatchId, String reason) {
    public Exclusion {
        if (demandId == null || demandId.isBlank() || supplyBatchId == null || supplyBatchId.isBlank()
                || reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("exclusion fields must not be blank");
        }
    }
}
