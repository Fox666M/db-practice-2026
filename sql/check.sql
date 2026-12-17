BEGIN;
INSERT INTO cust(cust_id, tariff, period_start, balance)
VALUES (-1, 'Middle', current_date - 60, 100);
INSERT INTO calls(cust_from, cust_to, call_time, duration)
VALUES (-1, -1, current_date - 60, 160);
INSERT INTO payments(cust_id, paid_at, amount)
VALUES (-1, current_date - 30, 500), (-1, current_date, 900);
CALL balance_calc(-1);
CALL balance_calc(-1);
CALL set_attribute(-1, 'device', 'Android');
CALL set_attribute(-1, 'device', 'iOS');

DO $$
BEGIN
    ASSERT (SELECT balance = 180 AND period_start = current_date FROM cust WHERE cust_id = -1);
    ASSERT (SELECT device = 'iOS' AND city IS NULL FROM cust_profile WHERE cust_id = -1);
    ASSERT (SELECT sum(freq) FROM by_age) = (SELECT count(*) FROM cust);
    ASSERT (SELECT sum(freq) FROM by_origin) = (SELECT count(*) FROM cust);
    ASSERT (SELECT sum(freq) FROM by_duration) = (SELECT count(*) FROM cust);
END;
$$;
ROLLBACK;
