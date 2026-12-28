-- TEST 2027, once after 13d. Does not replace either version of the guards.
CREATE TABLE velin_names(
 year INTEGER REFERENCES tournaments, account TEXT REFERENCES users ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 60),
 PRIMARY KEY(year,account)
) STRICT;
INSERT INTO velin_names(year,account,name)
 SELECT DISTINCT year,account,CASE account WHEN 'radek' THEN 'Radek' ELSE 'Petr' END
 FROM velin_roles WHERE year=2027 AND account IN ('radek','test-petr');
ALTER TABLE duties ADD COLUMN return_reason TEXT CHECK(return_reason IS NULL OR length(return_reason) BETWEEN 1 AND 400);
