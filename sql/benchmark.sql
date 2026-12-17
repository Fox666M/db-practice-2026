-- Только для учебной базы. Каждый замер очищает calls.
TRUNCATE measurements;
SELECT setseed(0.26);
CALL measure_calls(50000);
CALL measure_calls(100000);
CALL measure_calls(200000);
CALL measure_calls(500000);
CALL measure_calls(1000000);
SELECT * FROM measurements ORDER BY calls_count;
