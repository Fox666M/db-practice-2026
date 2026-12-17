ALTER TABLE cust
    ADD COLUMN IF NOT EXISTS period_start date NOT NULL DEFAULT current_date,
    ADD COLUMN IF NOT EXISTS balance numeric(14,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS payments (
    id_payment serial PRIMARY KEY,
    cust_id integer NOT NULL REFERENCES cust,
    paid_at timestamp NOT NULL DEFAULT localtimestamp,
    amount numeric(12,2) NOT NULL CHECK (amount > 0)
);
CREATE INDEX IF NOT EXISTS calls_by_date ON calls(cust_from, call_time);
CREATE INDEX IF NOT EXISTS payments_by_date ON payments(cust_id, paid_at);

CREATE OR REPLACE PROCEDURE balance_calc(p_id integer)
LANGUAGE plpgsql AS $$
DECLARE
    client cust%ROWTYPE;
    plan tariffs%ROWTYPE;
    paid numeric;
    used_minutes bigint;
    debt numeric;
BEGIN
    SELECT * INTO STRICT client FROM cust WHERE cust_id = p_id FOR UPDATE;
    IF client.period_start + 30 > current_date THEN
        RETURN;
    END IF;
    SELECT * INTO STRICT plan FROM tariffs WHERE tariff = client.tariff;
    WHILE client.period_start + 30 <= current_date LOOP
        SELECT coalesce(sum(amount), 0) INTO paid FROM payments
        WHERE cust_id = p_id AND paid_at >= client.period_start
              AND paid_at < client.period_start + 30;

        SELECT coalesce(sum(duration), 0) INTO used_minutes FROM calls
        WHERE cust_from = p_id AND call_time >= client.period_start
              AND call_time < client.period_start + 30;

        debt := plan.month_fee + greatest(used_minutes - plan.minutes, 0) * plan.min_fee;
        client.balance := client.balance + paid - debt;
        client.period_start := client.period_start + 30;
    END LOOP;
    UPDATE cust SET balance = client.balance, period_start = client.period_start
    WHERE cust_id = p_id;
END;
$$;
