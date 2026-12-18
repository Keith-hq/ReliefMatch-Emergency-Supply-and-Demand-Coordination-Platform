package org.reliefmatch.api;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class OpenApiContractTest {
    @Test
    void checkedInContractListsImplementedResourcesAndSharedErrors() throws Exception {
        Path contract = Path.of("openapi.yaml");
        assertTrue(Files.isRegularFile(contract), "reliefmatch/openapi.yaml must be present");
        String source = Files.readString(contract, StandardCharsets.UTF_8);
        assertTrue(source.contains("openapi: 3.0.3"));
        assertTrue(source.contains("/api/auth/login:"));
        assertTrue(source.contains("/api/health:"));
        assertTrue(source.contains("/api/organizations/shelters:"));
        assertTrue(source.contains("OrganizationView:"));
        assertTrue(source.contains("/api/demands:"));
        assertTrue(source.contains("/api/supplies:"));
        assertTrue(source.contains("/api/recommendations/preview:"));
        assertTrue(source.contains("/api/recommendations/compare:"));
        assertTrue(source.contains("/api/allocations:"));
        assertTrue(source.contains("/api/notifications:"));
        assertTrue(source.contains("ApiError:"));
        assertTrue(source.contains("bearerAuth:"));
    }
}
