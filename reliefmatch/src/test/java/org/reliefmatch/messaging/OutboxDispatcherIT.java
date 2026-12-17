package org.reliefmatch.messaging;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

@Tag("integration")
@Testcontainers(disabledWithoutDocker = true)
class OutboxDispatcherIT {
    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16.6-alpine")
            .withDatabaseName("reliefmatch")
            .withUsername("reliefmatch")
            .withPassword("test-only-password");

    @Test
    void expiredLeaseAtAttemptLimitIsMarkedFailed() throws Exception {
        try (var connection = DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE outbox_event (event_id TEXT PRIMARY KEY, status TEXT NOT NULL, "
                    + "attempt_count INTEGER NOT NULL, lease_owner TEXT, lease_until TIMESTAMPTZ)");
            statement.execute("INSERT INTO outbox_event VALUES "
                    + "('expired-final','SENDING',8,'worker-expired',now()-interval '1 second'),"
                    + "('active-final','SENDING',8,'worker-active',now()+interval '1 minute'),"
                    + "('expired-retryable','SENDING',7,'worker-retryable',now()-interval '1 second')");

            assertEquals(1, OutboxDispatcher.failExhaustedLeases(connection));

            try (ResultSet rows = statement.executeQuery(
                    "SELECT status,lease_owner,lease_until FROM outbox_event WHERE event_id='expired-final'")) {
                rows.next();
                assertEquals("FAILED", rows.getString("status"));
                assertNull(rows.getString("lease_owner"));
                assertNull(rows.getTimestamp("lease_until"));
            }
            try (ResultSet rows = statement.executeQuery(
                    "SELECT status FROM outbox_event WHERE event_id='active-final'")) {
                rows.next();
                assertEquals("SENDING", rows.getString("status"));
            }
            try (ResultSet rows = statement.executeQuery(
                    "SELECT status FROM outbox_event WHERE event_id='expired-retryable'")) {
                rows.next();
                assertEquals("SENDING", rows.getString("status"));
            }
        }
    }
}
