SELECT calls_count, round(generation_ms/1000,3) AS generation_s,
       round(totals_ms/1000,3) AS totals_s, customers
FROM measurements ORDER BY calls_count;
SELECT * FROM subscriber_totals ORDER BY cust_id LIMIT 5;
