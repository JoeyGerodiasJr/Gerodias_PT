-- [S3-DBA-04] Child-Record & Soft-Delete Dependency Checks for Employee, Department, Job
CREATE OR REPLACE FUNCTION trg_block_hr_hard_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Hard delete not allowed on %. Use soft-delete (is_deleted = true) instead.', TG_TABLE_NAME;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS blk_employee_hard_del ON employee;
CREATE TRIGGER blk_employee_hard_del
    BEFORE DELETE ON employee FOR EACH ROW EXECUTE FUNCTION trg_block_hr_hard_delete();

DROP TRIGGER IF EXISTS blk_department_hard_del ON department;
CREATE TRIGGER blk_department_hard_del
    BEFORE DELETE ON department FOR EACH ROW EXECUTE FUNCTION trg_block_hr_hard_delete();

DROP TRIGGER IF EXISTS blk_job_hard_del ON job;
CREATE TRIGGER blk_job_hard_del
    BEFORE DELETE ON job FOR EACH ROW EXECUTE FUNCTION trg_block_hr_hard_delete();

CREATE OR REPLACE FUNCTION trg_verify_hr_soft_delete()
RETURNS TRIGGER AS $$
DECLARE
    v_dep_count INT := 0;
BEGIN
    IF NEW.is_deleted = true AND COALESCE(OLD.is_deleted, false) = false THEN
        IF TG_TABLE_NAME = 'employee' THEN
            SELECT COUNT(*) INTO v_dep_count
            FROM jobhistory
            WHERE empno = OLD.empno AND NOT COALESCE(is_deleted, false);
            IF v_dep_count > 0 THEN
                RAISE EXCEPTION 'Cannot soft-delete employee %: % active jobhistory record(s) exist.', OLD.empno, v_dep_count;
            END IF;

            SELECT COUNT(*) INTO v_dep_count
            FROM app_user
            WHERE empno = OLD.empno AND NOT COALESCE(is_deleted, false);
            IF v_dep_count > 0 THEN
                RAISE EXCEPTION 'Cannot soft-delete employee %: linked to an active app_user account.', OLD.empno;
            END IF;

        ELSIF TG_TABLE_NAME = 'department' THEN
            SELECT COUNT(*) INTO v_dep_count
            FROM vw_employee_current_assignment
            WHERE deptcode = OLD.deptcode AND is_active = true;
            IF v_dep_count > 0 THEN
                RAISE EXCEPTION 'Cannot soft-delete department %: % active employee(s) currently assigned.', OLD.deptcode, v_dep_count;
            END IF;

        ELSIF TG_TABLE_NAME = 'job' THEN
            SELECT COUNT(*) INTO v_dep_count
            FROM vw_employee_current_assignment
            WHERE jobcode = OLD.jobcode AND is_active = true;
            IF v_dep_count > 0 THEN
                RAISE EXCEPTION 'Cannot soft-delete job %: % active employee(s) currently hold this role.', OLD.jobcode, v_dep_count;
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS chk_employee_soft_del ON employee;
CREATE TRIGGER chk_employee_soft_del
    BEFORE UPDATE OF is_deleted ON employee FOR EACH ROW EXECUTE FUNCTION trg_verify_hr_soft_delete();

DROP TRIGGER IF EXISTS chk_department_soft_del ON department;
CREATE TRIGGER chk_department_soft_del
    BEFORE UPDATE OF is_deleted ON department FOR EACH ROW EXECUTE FUNCTION trg_verify_hr_soft_delete();

DROP TRIGGER IF EXISTS chk_job_soft_del ON job;
CREATE TRIGGER chk_job_soft_del
    BEFORE UPDATE OF is_deleted ON job FOR EACH ROW EXECUTE FUNCTION trg_verify_hr_soft_delete();