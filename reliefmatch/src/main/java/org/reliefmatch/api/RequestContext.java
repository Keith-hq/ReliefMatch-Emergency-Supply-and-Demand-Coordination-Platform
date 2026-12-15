package org.reliefmatch.api;

import jakarta.enterprise.context.RequestScoped;
import java.util.UUID;

@RequestScoped
public class RequestContext {
    private String requestId = UUID.randomUUID().toString();
    public String getRequestId() { return requestId; }
    public void setRequestId(String requestId) { this.requestId = requestId; }

    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();
    public static String get() { return CURRENT.get() == null ? "unknown" : CURRENT.get(); }
    public static void set(String value) { CURRENT.set(value); }
}
