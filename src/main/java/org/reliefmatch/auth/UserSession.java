package org.reliefmatch.auth;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import org.reliefmatch.auth.Identity.Role;
import static org.reliefmatch.api.ApiError.failure;

@RequestScoped
public class UserSession {
    private static final String KEY = Identity.class.getName();

    @Inject
    HttpServletRequest request;

    void start(Identity identity) {
        end();
        request.getSession(true).setAttribute(KEY, identity);
    }

    void end() {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    public Identity require(Role... allowed) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(KEY) instanceof Identity identity)) {
            throw failure(401, "UNAUTHENTICATED", "Sign in to continue.");
        }
        if (!Arrays.asList(allowed).contains(identity.role())) {
            throw failure(403, "FORBIDDEN", "This role cannot perform the requested action.");
        }
        return identity;
    }
}
