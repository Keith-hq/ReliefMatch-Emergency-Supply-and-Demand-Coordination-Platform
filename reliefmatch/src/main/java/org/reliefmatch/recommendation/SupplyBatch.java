package org.reliefmatch.recommendation;

import java.time.LocalDate;

/** Immutable supply inventory input used by the recommendation domain service. */
public record SupplyBatch(
        String id,
        String category,
        String unit,
        int remainingQuantity,
        LocalDate expiryDate,
        String region) {

    public SupplyBatch {
        id = requireText(id, "id");
        category = requireText(category, "category");
        unit = requireText(unit, "unit");
        region = requireText(region, "region");
        if (remainingQuantity < 0) {
            throw new IllegalArgumentException("remainingQuantity must not be negative");
        }
        if (expiryDate == null) {
            throw new IllegalArgumentException("expiryDate must not be null");
        }
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be blank");
        }
        return value;
    }
}
