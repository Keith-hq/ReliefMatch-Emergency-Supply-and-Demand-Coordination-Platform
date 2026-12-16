package org.reliefmatch.api;

import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import java.util.UUID;

public record ApiError(String code, String message, String requestId) {
    public static class Failure extends RuntimeException {
        private final int status;
        private final String code;

        private Failure(int status, String code, String message) {
            super(message);
            this.status = status;
            this.code = code;
        }
    }

    public static Failure failure(int status, String code, String message) {
        return new Failure(status, code, message);
    }

    public static Failure invalid(String message) {
        return failure(400, "INVALID_INPUT", message);
    }

    @Provider
    public static class Mapper implements ExceptionMapper<Failure> {
        @Override
        public Response toResponse(Failure failure) {
            var error = new ApiError(failure.code, failure.getMessage(), UUID.randomUUID().toString());
            return Response.status(failure.status).type(MediaType.APPLICATION_JSON).entity(error).build();
        }
    }
}
