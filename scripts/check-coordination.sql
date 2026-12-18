-- Compare the persisted counters with allocations in one read-only snapshot.
-- A cancelled allocation releases both its batch quantity and its demand share.
WITH active AS (
    SELECT demand_id, supply_batch_id, quantity
    FROM allocation WHERE status <> 'CANCELLED'
), used AS (
    SELECT supply_batch_id, sum(quantity) AS units FROM active GROUP BY supply_batch_id
), assigned AS (
    SELECT demand_id, sum(quantity) AS units FROM active GROUP BY demand_id
)
SELECT 'supply' AS kind, b.id, b.initial_quantity - b.remaining_quantity AS stored,
       coalesce(u.units, 0) AS expected
FROM supply_batch b LEFT JOIN used u ON b.id = u.supply_batch_id
WHERE b.initial_quantity - b.remaining_quantity <> coalesce(u.units, 0)
UNION ALL
SELECT 'demand', d.id, d.allocated_quantity, coalesce(a.units, 0)
FROM demand d LEFT JOIN assigned a ON d.id = a.demand_id
WHERE d.allocated_quantity <> coalesce(a.units, 0)
ORDER BY kind, id;
