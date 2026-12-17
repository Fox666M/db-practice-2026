CREATE EXTENSION IF NOT EXISTS tablefunc;

CREATE TABLE IF NOT EXISTS attributes (
    attr_id serial PRIMARY KEY,
    name text UNIQUE NOT NULL CHECK (trim(name) <> '')
);
CREATE TABLE IF NOT EXISTS cust_values (
    cust_id integer REFERENCES cust,
    attr_id integer REFERENCES attributes,
    value text NOT NULL,
    PRIMARY KEY(cust_id, attr_id)
);

CREATE OR REPLACE PROCEDURE add_attribute(p_name text)
LANGUAGE sql AS $$
    INSERT INTO attributes(name) VALUES (p_name) ON CONFLICT DO NOTHING;
$$;

CREATE OR REPLACE PROCEDURE set_attribute(p_id integer, p_name text, p_value text)
LANGUAGE plpgsql AS $$
DECLARE
    code integer;
BEGIN
    SELECT attr_id INTO STRICT code FROM attributes WHERE name = p_name;
    INSERT INTO cust_values VALUES (p_id, code, p_value)
    ON CONFLICT (cust_id, attr_id) DO UPDATE SET value = excluded.value;
END;
$$;

CALL add_attribute('city');
CALL add_attribute('device');
DO $$
DECLARE
    first_id integer := (SELECT min(cust_id) FROM cust);
BEGIN
    CALL set_attribute(first_id, 'city', 'Казань');
    CALL set_attribute(first_id, 'device', 'Android');
END;
$$;

CREATE OR REPLACE VIEW cust_profile AS
SELECT c.cust_id, c.cname, t.city, t.device
FROM cust c LEFT JOIN crosstab(
    'SELECT cust_id, name, value FROM cust_values JOIN attributes USING(attr_id)
     WHERE name IN (''city'', ''device'') ORDER BY cust_id, name',
    'VALUES (''city''), (''device'')'
) AS t(cust_id integer, city text, device text) USING (cust_id);
