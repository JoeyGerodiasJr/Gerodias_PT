-- [S3-DBA-02] Job History Validation (No Duplicate Effective Dates & Chronological Consistency)
DO $$
BEGIN
    -- Prevent multiple job entries on the exact same effdate for the same employee
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_jobhistory_empno_effdate'
    ) THEN
        ALTER TABLE jobhistory
            ADD CONSTRAINT uq_jobhistory_empno_effdate UNIQUE (empno, effdate);
    END IF;

    -- Enforce valid non-negative salary range
    ALTER TABLE jobhistory DROP CONSTRAINT IF EXISTS salary_ck;
    ALTER TABLE jobhistory DROP CONSTRAINT IF EXISTS chk_jobhistory_salary_range;
    ALTER TABLE jobhistory
        ADD CONSTRAINT chk_jobhistory_salary_range CHECK (salary >= 0.00 AND salary <= 10000000.00);
END $$;

-- Ensure effdate falls between employee hiredate and sepdate
CREATE OR REPLACE FUNCTION trg_validate_jobhistory_dates()
RETURNS TRIGGER AS $$
DECLARE
    v_hiredate DATE;
    v_sepdate DATE;
BEGIN
    SELECT hiredate, sepdate INTO v_hiredate, v_sepdate
    FROM employee
    WHERE empno = NEW.empno;

    IF v_hiredate IS NOT NULL AND NEW.effdate < v_hiredate THEN
        RAISE EXCEPTION 'Job history effective date (%) cannot be earlier than employee hire date (%).', NEW.effdate, v_hiredate;
    END IF;

    IF v_sepdate IS NOT NULL AND NEW.effdate > v_sepdate THEN
        RAISE EXCEPTION 'Job history effective date (%) cannot be later than employee separation date (%).', NEW.effdate, v_sepdate;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS chk_jobhistory_chronology ON jobhistory;
CREATE TRIGGER chk_jobhistory_chronology
    BEFORE INSERT OR UPDATE ON jobhistory
    FOR EACH ROW
    EXECUTE FUNCTION trg_validate_jobhistory_dates();