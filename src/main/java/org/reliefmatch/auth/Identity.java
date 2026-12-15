package org.reliefmatch.auth;

import java.io.Serializable;

public record Identity(String username, Role role, long organizationId) implements Serializable {
    public enum Role { PROVIDER, COORDINATOR, SITE }
}
