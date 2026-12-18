\set ON_ERROR_STOP on
\getenv password BUSINESS_DB_PASSWORD
CREATE ROLE coordination LOGIN PASSWORD :'password';
ALTER DATABASE coordination OWNER TO coordination;
