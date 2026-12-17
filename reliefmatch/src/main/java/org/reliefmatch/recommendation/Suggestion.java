package org.reliefmatch.recommendation;

import java.util.Objects;

/** One positive simulated allocation in deterministic result order. */
public record Suggestion(
        String demandId,
        String supplyBatchId,
        int quantity,
        ScoreBreakdown score,
        String reason) {
    public Suggestion {
        demandId = requireText(demandId, "demandId");
        supplyBatchId = requireText(supplyBatchId, "supplyBatchId");
        if (quantity <= 0) {
            throw new IllegalArgumentException("quantity must be positive");
        }
        Objects.requireNonNull(score, "score");
        reason = requireText(reason, "reason");
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }
        return value;
    }
}
