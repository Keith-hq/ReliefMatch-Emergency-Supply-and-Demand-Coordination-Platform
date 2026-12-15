package org.reliefmatch.security;

import jakarta.enterprise.context.RequestScoped;
import org.reliefmatch.api.ApiException;
import org.reliefmatch.domain.Role;

@RequestScoped
public class CurrentUser {
    private UserIdentity identity;

    public UserIdentity identity() {
        if (identity == null) throw ApiException.unauthorized();
        return identity;
    }
    public void set(UserIdentity identity) { this.identity = identity; }
    public UserIdentity require(Role role) {
        UserIdentity user = identity();
        if (user.role() != role) throw ApiException.forbidden();
        return user;
    }
    public UserIdentity requireCoordinator() { return require(Role.COORDINATOR); }
}
