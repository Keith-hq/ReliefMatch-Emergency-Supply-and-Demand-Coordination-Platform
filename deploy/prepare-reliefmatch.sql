BEGIN;
CREATE SCHEMA IF NOT EXISTS reliefmatch_v2 AUTHORIZATION relief_app;
ALTER SCHEMA reliefmatch_v2 OWNER TO relief_app;
GRANT USAGE, CREATE ON SCHEMA reliefmatch_v2 TO relief_app;
COMMIT;
