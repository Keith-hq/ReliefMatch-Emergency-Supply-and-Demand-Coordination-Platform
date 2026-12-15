INSERT INTO organization(id,name,type,region) VALUES ('shelter-01','Demo Shelter','SHELTER','R1'),('supplier-01','Demo Supply Group','SUPPLIER','R2') ON CONFLICT(id) DO NOTHING;
INSERT INTO region_distance(from_region,to_region,distance) VALUES ('R1','R1',0),('R2','R2',0),('R1','R2',2),('R2','R1',2) ON CONFLICT(from_region,to_region) DO NOTHING;
INSERT INTO supply_batch(id,organization_id,category,unit,initial_quantity,remaining_quantity,expiry_date,region) VALUES ('demo-water-batch','supplier-01','WATER','BOX',20,20,DATE '2027-01-13','R2') ON CONFLICT(id) DO NOTHING;
INSERT INTO demand(id,organization_id,category,unit,total_quantity,allocated_quantity,urgency,region,created_at) VALUES ('demo-water-demand','shelter-01','WATER','BOX',10,0,3,'R1',now()) ON CONFLICT(id) DO NOTHING;
