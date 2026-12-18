INSERT INTO organization(id,name,type,region)
VALUES ('shelter-02','North Demo Shelter','SHELTER','R2')
ON CONFLICT(id) DO NOTHING;
