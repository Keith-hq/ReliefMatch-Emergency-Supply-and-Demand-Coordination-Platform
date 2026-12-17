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
import static org.junit.jupiter.api.Assertions.assertTrue;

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
            statement.execute("CREATE TEMP TABLE outbox_event (event_id TEXT PRIMARY KEY, status TEXT NOT NULL, "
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

    @Test
    void staleOwnerCannotUpdateAfterLeaseExpiry() throws Exception {
        try (var connection = DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TEMP TABLE outbox_event (event_id TEXT PRIMARY KEY, status TEXT NOT NULL, "
                    + "attempt_count INTEGER NOT NULL, lease_owner TEXT, lease_until TIMESTAMPTZ, next_attempt_at TIMESTAMPTZ NOT NULL)");
            statement.execute("INSERT INTO outbox_event VALUES "
                    + "('reclaimed','SENDING',3,'new-owner',now()+interval '1 minute',now()),"
                    + "('expired','SENDING',3,'old-owner',now()-interval '1 second',now())");

            assertEquals(0, OutboxDispatcher.markSent(connection, "reclaimed", "old-owner"));
            assertEquals(0, OutboxDispatcher.markFailure(connection, "reclaimed", "old-owner", 3));
            assertEquals(0, OutboxDispatcher.markSent(connection, "expired", "old-owner"));
            assertEquals(0, OutboxDispatcher.markFailure(connection, "expired", "old-owner", 3));

            try (ResultSet rows = statement.executeQuery(
                    "SELECT event_id,status,lease_owner FROM outbox_event ORDER BY event_id")) {
                assertTrue(rows.next());
                assertEquals("expired", rows.getString("event_id"));
                assertEquals("SENDING", rows.getString("status"));
                assertEquals("old-owner", rows.getString("lease_owner"));
                assertTrue(rows.next());
                assertEquals("reclaimed", rows.getString("event_id"));
                assertEquals("SENDING", rows.getString("status"));
                assertEquals("new-owner", rows.getString("lease_owner"));
            }

            assertEquals(1, OutboxDispatcher.markSent(connection, "reclaimed", "new-owner"));
        }
    }

    @Test
    void failedEventCanBeExplicitlyRequeuedByRecoverySql() throws Exception {
        try (var connection = DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TEMP TABLE outbox_event (event_id TEXT PRIMARY KEY, status TEXT NOT NULL, "
                    + "attempt_count INTEGER NOT NULL, next_attempt_at TIMESTAMPTZ NOT NULL, lease_owner TEXT, lease_until TIMESTAMPTZ)");
            statement.execute("INSERT INTO outbox_event VALUES "
                    + "('failed-replay','FAILED',8,now()-interval '1 minute',NULL,NULL)");

            try (var query = connection.prepareStatement("WITH updated AS ("
                    + "UPDATE outbox_event SET status='PENDING',attempt_count=0,next_attempt_at=clock_timestamp(),"
                    + "lease_owner=NULL,lease_until=NULL WHERE event_id=? AND status='FAILED' RETURNING event_id) "
                    + "SELECT COALESCE((SELECT event_id FROM updated),'NOT_FOUND_OR_NOT_FAILED')")) {
                query.setString(1, "failed-replay");
                try (ResultSet rows = query.executeQuery()) {
                    assertTrue(rows.next());
                    assertEquals("failed-replay", rows.getString(1));
                }
            }
            try (ResultSet rows = statement.executeQuery(
                    "SELECT status,attempt_count,lease_owner,lease_until FROM outbox_event WHERE event_id='failed-replay'")) {
                assertTrue(rows.next());
                assertEquals("PENDING", rows.getString("status"));
                assertEquals(0, rows.getInt("attempt_count"));
                assertNull(rows.getString("lease_owner"));
                assertNull(rows.getTimestamp("lease_until"));
            }
        }
    }
}
