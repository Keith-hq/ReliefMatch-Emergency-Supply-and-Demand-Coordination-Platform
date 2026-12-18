package org.reliefmatch.persistence;

import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.inject.Inject;
import org.reliefmatch.security.Passwords;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.Statement;
import java.util.List;

@Singleton(name="SchemaInitializer") @Startup
public class SchemaInitializer {
    @Inject Database database;

    @PostConstruct
    void initialize() {
        try (Connection connection = database.connection(); Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE IF NOT EXISTS schema_migration (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
            for (Migration migration : List.of(
                    new Migration(1, "/db/migration/V1__schema.sql"),
                    new Migration(2, "/db/migration/V2__seed_demo_data.sql"),
                    new Migration(3, "/db/migration/V3__seed_second_shelter.sql"))) {
                if (applied(connection, migration.version())) continue;
                connection.setAutoCommit(false);
                try (InputStream stream = getClass().getResourceAsStream(migration.resource())) {
                    if (stream == null) throw new IllegalStateException("Missing migration " + migration.resource());
                    String sql = new String(stream.readAllBytes(), StandardCharsets.UTF_8);
                    for (String command : sql.split(";")) if (!command.isBlank()) statement.execute(command);
                    try (var record = connection.prepareStatement("INSERT INTO schema_migration(version) VALUES (?)")) {
                        record.setInt(1, migration.version()); record.executeUpdate();
                    }
                    connection.commit();
                } catch (Exception exception) { connection.rollback(); throw exception; }
                finally { connection.setAutoCommit(true); }
            }
            seedDemoAccounts(connection);
        } catch (Exception exception) {
            throw new IllegalStateException("ReliefMatch database initialization failed", exception);
        }
    }

    private boolean applied(Connection connection, int version) throws Exception {
        try (var query = connection.prepareStatement("SELECT 1 FROM schema_migration WHERE version=?")) {
            query.setInt(1, version); try (var result = query.executeQuery()) { return result.next(); }
        }
    }

    private void seedDemoAccounts(Connection connection) throws Exception {
        String password = System.getenv().getOrDefault("DEMO_PASSWORD", "DemoOnly-Password-123!");
        String[] users = {"shelter-demo", "shelter-north-demo", "supplier-demo", "coord-demo"};
        String[] roles = {"SHELTER", "SHELTER", "SUPPLIER", "COORDINATOR"};
        String[] organizations = {"shelter-01", "shelter-02", "supplier-01", null};
        try (var insert = connection.prepareStatement("INSERT INTO app_user(id,username,password_hash,role,organization_id,enabled) VALUES (?,?,?,?,?,TRUE) ON CONFLICT(username) DO NOTHING")) {
            for (int i=0;i<users.length;i++) {
                String secret = System.getenv().getOrDefault(roles[i] + "_DEMO_PASSWORD", password);
                if (secret.isBlank()) throw new IllegalStateException("Empty demo password");
                insert.setString(1, users[i]);
                insert.setString(2, users[i]);
                insert.setString(3, Passwords.hash(secret));
                insert.setString(4, roles[i]);
                insert.setString(5, organizations[i]);
                insert.addBatch();
            }
            insert.executeBatch();
        }
    }
    private record Migration(int version, String resource) { }
}
