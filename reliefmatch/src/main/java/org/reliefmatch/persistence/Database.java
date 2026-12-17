package org.reliefmatch.persistence;

import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

@ApplicationScoped
public class Database {
    @Resource(lookup = "java:jboss/datasources/ReliefMatchDS")
    private DataSource dataSource;

    public Connection connection() throws SQLException {
        if (dataSource == null) throw new SQLException("ReliefMatchDS is not configured");
        return dataSource.getConnection();
    }

    @FunctionalInterface
    public interface SqlWork<T> { T apply(Connection connection) throws Exception; }

    public <T> T transaction(SqlWork<T> work) {
        try (Connection connection = connection()) {
            connection.setAutoCommit(false);
            try {
                T value = work.apply(connection);
                connection.commit();
                return value;
            } catch (Exception exception) {
                try { connection.rollback(); } catch (SQLException rollbackFailure) { exception.addSuppressed(rollbackFailure); }
                if (exception instanceof RuntimeException runtimeException) throw runtimeException;
                throw new IllegalStateException("Database transaction failed", exception);
            }
        } catch (SQLException exception) {
            throw new IllegalStateException("Database connection failed", exception);
        }
    }
}
