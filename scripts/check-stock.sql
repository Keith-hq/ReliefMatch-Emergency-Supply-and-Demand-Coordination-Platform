\set ON_ERROR_STOP on
BEGIN;
SET LOCAL ROLE relief_app;
DO $$
DECLARE
    batch_id bigint;
BEGIN
    INSERT INTO supply_batch (organization_id, category, unit, region, initial_quantity, remaining_quantity, expiry_date)
    VALUES (1, 'WATER', 'BOX', 'NORTH', 5, 5, CURRENT_DATE) RETURNING id INTO batch_id;
    BEGIN
        UPDATE supply_batch SET remaining_quantity = -1 WHERE id = batch_id;
        RAISE EXCEPTION 'negative stock accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE supply_batch SET remaining_quantity = 6 WHERE id = batch_id;
        RAISE EXCEPTION 'excess stock accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE supply_batch SET initial_quantity = 8 WHERE id = batch_id;
        RAISE EXCEPTION 'initial quantity editable';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END $$;
ROLLBACK;

-- Return the two fixture IDs to the HTTP checks in the disposable test database.
INSERT INTO supply_batch (organization_id, category, unit, region, initial_quantity, remaining_quantity, expiry_date)
VALUES (1, 'WATER', 'BOX', 'NORTH', 5, 5, CURRENT_DATE - 1),
       (1, 'FOOD', 'PACK', 'EAST', 10, 0, CURRENT_DATE + 30)
RETURNING id;
