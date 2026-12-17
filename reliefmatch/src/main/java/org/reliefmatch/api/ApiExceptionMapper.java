package org.reliefmatch.api;

import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

@Provider
public class ApiExceptionMapper implements ExceptionMapper<ApiException> {
    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(ApiException exception) {
        String requestId = uriInfo == null ? "unknown" : RequestIds.current(uriInfo);
        return Response.status(exception.status()).type(MediaType.APPLICATION_JSON_TYPE)
                .entity(new ApiError(exception.code(), exception.getMessage(), requestId)).build();
    }
}
