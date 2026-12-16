package org.reliefmatch.supply;

import jakarta.json.Json;
import jakarta.json.JsonObject;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.reliefmatch.api.ApiError;
import org.reliefmatch.api.JsonBody;
import static org.junit.jupiter.api.Assertions.*;

class RegistrationTest {
    private static final LocalDate TODAY = LocalDate.of(2028, 2, 29);
    private static final JsonObject WATER = JsonBody.parse("""
            {"category":"WATER","unit":"BOX","quantity":12,"region":"NORTH","expiryDate":"2028-02-29"}
            """);

    @ParameterizedTest
    @CsvSource({"WATER,BOX", "FOOD,PACK", "BLANKET,PIECE"})
    void expiryIsInclusiveAndStockStartsAtFullQuantity(String category, String unit) {
        var input = Json.createObjectBuilder(WATER).add("category", category).add("unit", unit).build();
        var batch = new SupplyBatch(7, Registration.parse(input, TODAY));
        var view = batch.snapshot(TODAY);
        assertTrue(view.available());
        assertEquals(7, view.organizationId());
        assertEquals(12, view.initialQuantity());
        assertEquals(view.initialQuantity(), view.remainingQuantity());
        assertFalse(batch.snapshot(TODAY.plusDays(1)).available());
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "1.5", "2147483648", "4294967297", "\"12\"", "true", "null"})
    void rejectsInvalidOrOverflowingQuantities(String quantity) {
        var value = JsonBody.parse("{\"quantity\":" + quantity + "}").get("quantity");
        var input = Json.createObjectBuilder(WATER).add("quantity", value).build();
        assertThrows(ApiError.Failure.class, () -> Registration.parse(input, TODAY));
    }

    @ParameterizedTest
    @CsvSource({"category,OTHER", "unit,PACK", "region,UNKNOWN", "expiryDate,2028-02-28",
            "expiryDate,2027-02-29", "expiryDate,+10000-01-01", "expiryDate,03/01/2028"})
    void rejectsInvalidFields(String key, String value) {
        var input = Json.createObjectBuilder(WATER).add(key, value).build();
        assertThrows(ApiError.Failure.class, () -> Registration.parse(input, TODAY));
    }

    @Test
    void clientsCannotSetOwnershipOrBalances() {
        for (String key : new String[]{"organizationId", "initialQuantity", "remainingQuantity", "version", "id"}) {
            var input = Json.createObjectBuilder(WATER).add(key, 1).build();
            assertThrows(ApiError.Failure.class, () -> Registration.parse(input, TODAY));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "[]", "null", "{bad", "{}{}", "{\"quantity\":12"})
    void rejectsMissingOrMalformedObjects(String body) {
        assertThrows(ApiError.Failure.class, () -> JsonBody.parse(body));
    }
}
