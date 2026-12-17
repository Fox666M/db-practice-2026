CREATE OR REPLACE VIEW by_origin AS
WITH groups AS (
    SELECT coalesce(origin, 'Не указано') AS origin, count(*) AS freq
    FROM cust GROUP BY 1
)
SELECT origin, freq, round(100.0 * freq / sum(freq) OVER (), 2) AS pct,
       sum(freq) OVER (ORDER BY freq DESC, origin) AS cumulative
FROM groups ORDER BY freq DESC, origin;

CREATE OR REPLACE VIEW by_age AS
WITH groups AS (
    SELECT CASE WHEN c_age < 25 THEN 'до 25'
                WHEN c_age < 35 THEN '25–34'
                WHEN c_age < 45 THEN '35–44'
                WHEN c_age < 55 THEN '45–54'
                WHEN c_age < 65 THEN '55–64'
                WHEN c_age >= 65 THEN '65+'
                ELSE 'Не указан' END AS age_group,
           count(*) AS freq, min(c_age) AS first_age
    FROM cust_age GROUP BY 1
)
SELECT age_group, freq, round(100.0 * freq / sum(freq) OVER (), 2) AS pct,
       sum(freq) OVER (ORDER BY first_age) AS cumulative
FROM groups ORDER BY first_age;

CREATE OR REPLACE VIEW by_duration AS
WITH groups AS (
    SELECT floor(avg_minutes / 2) * 2 AS low, count(*) AS freq
    FROM (SELECT c.cust_id, avg(a.duration) AS avg_minutes
          FROM cust c LEFT JOIN calls a ON c.cust_id = a.cust_from
          GROUP BY c.cust_id) AS averages
    GROUP BY 1
)
SELECT CASE WHEN low IS NULL THEN 'Без звонков'
            ELSE format('[%s, %s)', low, low + 2) END AS minutes,
       freq, round(100.0 * freq / sum(freq) OVER (), 2) AS pct,
       sum(freq) OVER (ORDER BY low) AS cumulative
FROM groups ORDER BY low;
