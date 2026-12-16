package org.reliefmatch.api;

import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.ext.Provider;
import java.util.UUID;

@Provider
public class ApiResponseFilter implements ContainerResponseFilter {
    @Override
    public void filter(ContainerRequestContext request, ContainerResponseContext response) {
        response.getHeaders().putSingle("Cache-Control", "no-store");
        if (response.getStatus() >= 400 && !(response.getEntity() instanceof ApiError)) {
            var error = new ApiError("HTTP_" + response.getStatus(), response.getStatusInfo().getReasonPhrase(),
                    UUID.randomUUID().toString());
            response.setEntity(error, null, MediaType.APPLICATION_JSON_TYPE);
        }
    }
}
