-- 02_grants.sql  (runs after 01_schema.sql = database_setup.sql)
-- Re-grant after DROP DATABASE wiped the original per-db grant.
GRANT ALL PRIVILEGES ON mediscribe_db.* TO 'mediscribe'@'%';
FLUSH PRIVILEGES;
