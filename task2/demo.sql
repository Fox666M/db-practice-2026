BEGIN;
INSERT INTO cust(cust_id,tariff,period_start,balance)
VALUES (-1,'Middle',current_date-60,100);
INSERT INTO calls(cust_from,cust_to,call_time,duration)
VALUES (-1,-1,current_date-60,160);
INSERT INTO payments(cust_id,paid_at,amount)
VALUES (-1,current_date-30,500),(-1,current_date,900);
SELECT period_start,balance FROM cust WHERE cust_id=-1;
CALL balance_calc(-1);
SELECT period_start,balance FROM cust WHERE cust_id=-1;
CALL balance_calc(-1);
SELECT period_start,balance FROM cust WHERE cust_id=-1;
ROLLBACK;
