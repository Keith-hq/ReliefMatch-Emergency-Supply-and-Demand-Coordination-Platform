package org.reliefmatch.supply;

import jakarta.json.JsonNumber;
import jakarta.json.JsonObject;
import jakarta.json.JsonString;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;
import java.util.Set;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import static org.reliefmatch.api.ApiError.invalid;

@Schema(requiredProperties = {"category", "unit", "quantity", "region", "expiryDate"})
public record Registration(
        @Schema(enumeration = {"WATER", "FOOD", "BLANKET"}) String category,
        @Schema(enumeration = {"BOX", "PACK", "PIECE"}) String unit,
        @Schema(minimum = "1", maximum = "2147483647") int quantity,
        @Schema(enumeration = {"NORTH", "SOUTH", "EAST", "WEST", "CENTRAL"}) String region,
        LocalDate expiryDate) {
    private static final Map<String, String> UNITS = Map.of("WATER", "BOX", "FOOD", "PACK", "BLANKET", "PIECE");
    private static final Set<String> REGIONS = Set.of("NORTH", "SOUTH", "EAST", "WEST", "CENTRAL");
    private static final Set<String> FIELDS = Set.of("category", "unit", "quantity", "region", "expiryDate");

    static Registration parse(JsonObject input, LocalDate today) {
        if (input == null || !input.keySet().equals(FIELDS)) {
            throw invalid("Provide only category, unit, quantity, region and expiryDate.");
        }
        String category = text(input, "category");
        String unit = text(input, "unit");
        if (!unit.equals(UNITS.get(category))) {
            throw invalid("Expected WATER/BOX, FOOD/PACK or BLANKET/PIECE.");
        }
        String region = text(input, "region");
        if (!REGIONS.contains(region)) {
            throw invalid("Unknown region.");
        }
        if (!(input.get("quantity") instanceof JsonNumber number) || !number.isIntegral()) {
            throw invalid("Quantity must be an integer.");
        }
        int quantity;
        try {
            quantity = number.intValueExact();
        } catch (ArithmeticException overflow) {
            throw invalid("Quantity exceeds the integer range.");
        }
        if (quantity <= 0) {
            throw invalid("Quantity must be positive.");
        }
        LocalDate expiry;
        try {
            expiry = LocalDate.parse(text(input, "expiryDate"));
        } catch (DateTimeParseException badDate) {
            throw invalid("Use a valid expiry date in YYYY-MM-DD format.");
        }
        if (expiry.isBefore(today) || expiry.getYear() > 9999) {
            throw invalid("Expiry must be today or later, with a four-digit year.");
        }
        return new Registration(category, unit, quantity, region, expiry);
    }

    private static String text(JsonObject input, String key) {
        if (input.get(key) instanceof JsonString value) {
            return value.getString();
        }
        throw invalid(key + " must be a string.");
    }
}
