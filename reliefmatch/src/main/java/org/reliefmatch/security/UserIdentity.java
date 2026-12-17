package org.reliefmatch.security;

import org.reliefmatch.domain.Role;
import java.security.Principal;

public record UserIdentity(String id, String username, Role role, String organizationId) implements Principal {
    @Override public String getName() { return username; }
}
