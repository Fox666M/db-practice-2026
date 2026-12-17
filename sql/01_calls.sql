-- Случайный номер строки соответствует существующему абоненту.
REFRESH MATERIALIZED VIEW cust_numrow;
ANALYZE cust_numrow;
CREATE OR REPLACE FUNCTION random_cust() RETURNS integer
LANGUAGE plpgsql AS $$
DECLARE
    pos bigint;
BEGIN
    SELECT 1 + floor(random() * max(cust_row)) INTO pos FROM cust_numrow;
    RETURN (SELECT cust_id FROM cust_numrow WHERE cust_row = pos);
END;
$$;

CREATE OR REPLACE VIEW subscriber_totals AS
SELECT c.cust_id, c.tariff, count(a.call_id) AS calls_count,
       coalesce(sum(a.duration), 0) AS total_minutes,
       round(avg(a.duration), 2) AS avg_minutes
FROM cust c LEFT JOIN calls a ON a.cust_from = c.cust_id
GROUP BY c.cust_id;

CREATE TABLE IF NOT EXISTS measurements (
    calls_count integer PRIMARY KEY,
    generation_ms numeric, totals_ms numeric, customers integer
);

CREATE OR REPLACE PROCEDURE measure_calls(n integer)
LANGUAGE plpgsql AS $$
DECLARE
    started timestamptz;
    generated timestamptz;
    finished timestamptz;
BEGIN
    TRUNCATE calls RESTART IDENTITY;
    started := clock_timestamp();
    CALL generate_calls(n);
    generated := clock_timestamp();
    CREATE TEMP TABLE totals ON COMMIT DROP AS SELECT * FROM subscriber_totals;
    finished := clock_timestamp();

    IF (SELECT sum(calls_count) FROM totals) <> n OR EXISTS
        (SELECT FROM calls WHERE cust_to IS NULL OR cust_from IS NULL) THEN
        RAISE EXCEPTION 'Ошибка генерации звонков';
    END IF;
    INSERT INTO measurements
    SELECT n, extract(epoch FROM generated-started)*1000,
           extract(epoch FROM finished-generated)*1000, count(*) FROM totals;
    DROP TABLE totals;
END;
$$;
