package org.reliefmatch.api;

import jakarta.ws.rs.core.UriInfo;

public final class RequestIds {
    public static final String PROPERTY = RequestIds.class.getName() + ".id";
    private RequestIds() { }

    public static String current(UriInfo ignored) {
        return RequestContext.get();
    }
}
