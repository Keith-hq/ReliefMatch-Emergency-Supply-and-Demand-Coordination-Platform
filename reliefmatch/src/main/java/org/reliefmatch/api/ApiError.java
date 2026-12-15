package org.reliefmatch.api;

public record ApiError(String code, String message, String requestId) {
}
