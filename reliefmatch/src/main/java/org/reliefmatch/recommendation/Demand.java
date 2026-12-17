package org.reliefmatch.recommendation;

import java.time.LocalDateTime;
import java.util.Objects;

/** Immutable demand input used by the recommendation domain service. */
public record Demand(
        String id,
        String category,
        String unit,
        int totalQuantity,
        int allocatedQuantity,
        int urgency,
        String region,
        LocalDateTime createdAt) {

    public Demand {
        id = requireText(id, "id");
        category = requireText(category, "category");
        unit = requireText(unit, "unit");
        region = requireText(region, "region");
        Objects.requireNonNull(createdAt, "createdAt");
        if (totalQuantity <= 0) {
            throw new IllegalArgumentException("totalQuantity must be positive");
        }
        if (allocatedQuantity < 0 || allocatedQuantity > totalQuantity) {
            throw new IllegalArgumentException("allocatedQuantity must be between zero and totalQuantity");
        }
        if (urgency < 1 || urgency > 3) {
            throw new IllegalArgumentException("urgency must be between 1 and 3");
        }
    }

    public int gap() {
        return totalQuantity - allocatedQuantity;
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }
        return value;
    }
}
