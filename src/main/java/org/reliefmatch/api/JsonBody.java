package org.reliefmatch.api;

import jakarta.json.Json;
import jakarta.json.JsonException;
import jakarta.json.JsonObject;
import jakarta.json.stream.JsonParser;
import java.io.StringReader;
import static org.reliefmatch.api.ApiError.invalid;

public final class JsonBody {
    private JsonBody() {}

    public static JsonObject parse(String body) {
        if (body == null || body.isBlank()) {
            throw invalid("A JSON object is required.");
        }
        try (var parser = Json.createParser(new StringReader(body))) {
            if (parser.next() != JsonParser.Event.START_OBJECT) {
                throw invalid("A JSON object is required.");
            }
            var value = parser.getObject();
            if (parser.hasNext()) {
                throw invalid("Send one JSON object per request.");
            }
            return value;
        } catch (JsonException malformed) {
            throw invalid("Malformed JSON.");
        }
    }
}
