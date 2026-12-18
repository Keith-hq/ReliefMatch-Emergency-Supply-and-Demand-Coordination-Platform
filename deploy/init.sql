\set ON_ERROR_STOP on
\getenv app_password DB_PASSWORD
\getenv provider_password PROVIDER_PASSWORD
\getenv partner_password PARTNER_PASSWORD
\getenv coordinator_password COORDINATOR_PASSWORD
\getenv site_password SITE_PASSWORD

BEGIN;
CREATE EXTENSION pgcrypto;
CREATE ROLE relief_app LOGIN PASSWORD :'app_password';
CREATE SCHEMA reliefmatch_v2 AUTHORIZATION relief_app;
CREATE TABLE organization (
    id bigint PRIMARY KEY,
    name text NOT NULL,
    region varchar(16) NOT NULL
);
INSERT INTO organization VALUES
    (1, 'North Depot', 'NORTH'), (2, 'South Depot', 'SOUTH'),
    (3, 'Coordination Centre', 'CENTRAL'), (4, 'East Shelter', 'EAST');

CREATE TABLE demo_account (
    username text PRIMARY KEY,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('PROVIDER', 'COORDINATOR', 'SITE')),
    organization_id bigint NOT NULL REFERENCES organization(id)
);
INSERT INTO demo_account VALUES
    ('provider', crypt(:'provider_password', gen_salt('bf', 12)), 'PROVIDER', 1),
    ('partner', crypt(:'partner_password', gen_salt('bf', 12)), 'PROVIDER', 2),
    ('coordinator', crypt(:'coordinator_password', gen_salt('bf', 12)), 'COORDINATOR', 3),
    ('site', crypt(:'site_password', gen_salt('bf', 12)), 'SITE', 4);

CREATE TABLE supply_batch (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id bigint NOT NULL REFERENCES organization(id),
    category varchar(32) NOT NULL,
    unit varchar(16) NOT NULL,
    region varchar(16) NOT NULL CHECK (region IN ('NORTH','SOUTH','EAST','WEST','CENTRAL')),
    initial_quantity integer NOT NULL CHECK (initial_quantity > 0),
    remaining_quantity integer NOT NULL CHECK (remaining_quantity BETWEEN 0 AND initial_quantity),
    expiry_date date NOT NULL,
    version bigint NOT NULL DEFAULT 0,
    CHECK ((category, unit) IN (('WATER','BOX'), ('FOOD','PACK'), ('BLANKET','PIECE')))
);
CREATE INDEX supply_owner_idx ON supply_batch (organization_id, id);
GRANT SELECT ON organization, demo_account, supply_batch TO relief_app;
GRANT INSERT, UPDATE (remaining_quantity, version) ON supply_batch TO relief_app;
COMMIT;
