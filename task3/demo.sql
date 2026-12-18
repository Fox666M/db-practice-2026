BEGIN;
INSERT INTO cust(cust_id,tariff) VALUES (-1,'Middle');
CALL add_attribute('city');
CALL set_attribute(-1,'city','Казань');
CALL set_attribute(-1,'device','Android');
SELECT * FROM cust_profile WHERE cust_id=-1;
CALL set_attribute(-1,'device','iOS');
SELECT * FROM cust_profile WHERE cust_id=-1;
ROLLBACK;
