SELECT * FROM measurements ORDER BY calls_count;
SELECT * FROM subscriber_totals ORDER BY cust_id LIMIT 5;
SELECT cust_id, period_start, balance FROM cust ORDER BY cust_id LIMIT 5;
SELECT * FROM cust_profile WHERE city IS NOT NULL LIMIT 5;
SELECT * FROM by_origin LIMIT 10;
SELECT * FROM by_age;
SELECT * FROM by_duration;
