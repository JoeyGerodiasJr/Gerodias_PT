-- [S3-DBA-03] Link app_user.empno to employee.empno (Nullable & Soft-Delete Aware)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'app_user') THEN
        -- Keep empno NULLABLE for unmapped/pending registrations
        ALTER TABLE app_user ADD COLUMN IF NOT EXISTS empno VARCHAR(5) NULL;

        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'fk_app_user_employee'
        ) THEN
            ALTER TABLE app_user
                ADD CONSTRAINT fk_app_user_employee
                FOREIGN KEY (empno) REFERENCES employee(empno)
                ON UPDATE CASCADE
                ON DELETE RESTRICT;
        END IF;

        -- Prevent duplicate active mappings while allowing multiple NULLs
        CREATE UNIQUE INDEX IF NOT EXISTS uq_app_user_empno_active
            ON app_user (empno)
            WHERE empno IS NOT NULL;
    END IF;
END $$;

-- Block assigning soft-deleted or separated employees when empno is provided
CREATE OR REPLACE FUNCTION trg_check_active_employee_for_user()
RETURNS TRIGGER AS $$
DECLARE
    v_is_deleted BOOLEAN;
    v_sepdate DATE;
BEGIN
    IF NEW.empno IS NOT NULL THEN
        SELECT COALESCE(is_deleted, false), sepdate
        INTO v_is_deleted, v_sepdate
        FROM employee
        WHERE empno = NEW.empno;

        IF v_is_deleted OR v_sepdate IS NOT NULL THEN
            RAISE EXCEPTION 'Cannot link user account to inactive or soft-deleted employee (%).', NEW.empno;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS chk_app_user_active_employee ON app_user;
CREATE TRIGGER chk_app_user_active_employee
    BEFORE INSERT OR UPDATE OF empno ON app_user
    FOR EACH ROW
    EXECUTE FUNCTION trg_check_active_employee_for_user();