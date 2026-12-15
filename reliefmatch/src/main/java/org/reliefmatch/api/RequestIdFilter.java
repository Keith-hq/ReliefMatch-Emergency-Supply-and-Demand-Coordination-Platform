package org.reliefmatch.api;

import jakarta.annotation.Priority;
import jakarta.enterprise.context.RequestScoped;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;
import java.io.IOException;
import java.util.UUID;

@Provider
@Priority(Priorities.AUTHENTICATION - 100)
@RequestScoped
public class RequestIdFilter implements ContainerRequestFilter, ContainerResponseFilter {
    @Override
    public void filter(ContainerRequestContext request) throws IOException {
        String incoming = request.getHeaderString("X-Request-Id");
        String requestId = incoming == null || incoming.isBlank() || incoming.length() > 100
                ? UUID.randomUUID().toString() : incoming.trim();
        RequestContext.set(requestId);
        request.setProperty(RequestIds.PROPERTY, requestId);
    }

    @Override
    public void filter(ContainerRequestContext request, ContainerResponseContext response) throws IOException {
        Object requestId = request.getProperty(RequestIds.PROPERTY);
        if (requestId != null) response.getHeaders().putSingle("X-Request-Id", requestId.toString());
        RequestContext.set(null);
    }
}
