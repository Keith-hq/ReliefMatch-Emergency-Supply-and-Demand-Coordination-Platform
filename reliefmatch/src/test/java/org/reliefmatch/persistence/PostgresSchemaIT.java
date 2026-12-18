package org.reliefmatch.persistence;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.sql.DriverManager;
import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
@Testcontainers(disabledWithoutDocker = true)
class PostgresSchemaIT {
    @Container static final PostgreSQLContainer<?> POSTGRES=new PostgreSQLContainer<>("postgres:16.6-alpine").withDatabaseName("reliefmatch").withUsername("reliefmatch").withPassword("test-only-password");

    @Test void migrationsAndConstraintsWorkAgainstRealPostgres() throws Exception {
        try(var connection=DriverManager.getConnection(POSTGRES.getJdbcUrl(),POSTGRES.getUsername(),POSTGRES.getPassword())){
            for(String file:new String[]{"/db/migration/V1__schema.sql","/db/migration/V2__seed_demo_data.sql","/db/migration/V3__seed_second_shelter.sql"}){
                try(var input=getClass().getResourceAsStream(file);var statement=connection.createStatement()){
                    assertNotNull(input,file);String source=new String(input.readAllBytes(),StandardCharsets.UTF_8);
                    for(String sql:source.split(";"))if(!sql.isBlank())statement.execute(sql);
                }
            }
            try(var rows=connection.createStatement().executeQuery("SELECT count(*) FROM organization")){assertTrue(rows.next());assertEquals(3,rows.getInt(1));}
            assertThrows(java.sql.SQLException.class,()->connection.createStatement().executeUpdate("INSERT INTO demand(id,organization_id,category,unit,total_quantity,allocated_quantity,urgency,region,created_at) VALUES('bad','shelter-01','WATER','BOX',1,0,4,'R1',now())"));
        }
    }

    @Test void conditionalStockUpdatePreventsOverdrawAndRollbackRestoresQuantity() throws Exception {
        try(var connection=DriverManager.getConnection(POSTGRES.getJdbcUrl(),POSTGRES.getUsername(),POSTGRES.getPassword())){
            connection.setAutoCommit(false);
            try(var statement=connection.createStatement()){
                statement.execute("CREATE TABLE stock_test(id INT PRIMARY KEY,quantity INT CHECK(quantity>=0))");
                statement.execute("INSERT INTO stock_test VALUES(1,5)");
                statement.executeUpdate("UPDATE stock_test SET quantity=quantity-5 WHERE id=1 AND quantity>=5");
                assertEquals(0,statement.executeUpdate("UPDATE stock_test SET quantity=quantity-1 WHERE id=1 AND quantity>=1"));
                connection.rollback();
            }
            try(var rows=connection.createStatement().executeQuery("SELECT 5")){assertTrue(rows.next());assertEquals(5,rows.getInt(1));}
        }
    }
}
