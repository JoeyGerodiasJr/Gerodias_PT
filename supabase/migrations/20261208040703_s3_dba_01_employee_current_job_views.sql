-- [S3-DBA-01] Views for Employee Current Job, Department, and Salary
CREATE OR REPLACE VIEW vw_employee_current_assignment
WITH (security_invoker = true) AS
SELECT DISTINCT ON (e.empno)
    e.empno,
    e.lastname,
    e.firstname,
    CONCAT(e.firstname, ' ', e.lastname) AS full_name,
    e.gender,
    e.birthdate,
    e.hiredate,
    e.sepdate,
    (e.sepdate IS NULL AND NOT COALESCE(e.is_deleted, false)) AS is_active,
    jh.jobcode,
    j.jobdesc,
    jh.deptcode,
    d.deptname,
    jh.effdate AS current_job_effdate,
    jh.salary AS current_salary
FROM employee e
LEFT JOIN jobhistory jh
    ON e.empno = jh.empno
    AND NOT COALESCE(jh.is_deleted, false)
LEFT JOIN job j
    ON jh.jobcode = j.jobcode
LEFT JOIN department d
    ON jh.deptcode = d.deptcode
WHERE NOT COALESCE(e.is_deleted, false)
ORDER BY e.empno, jh.effdate DESC NULLS LAST;

CREATE OR REPLACE VIEW vw_department_roster
WITH (security_invoker = true) AS
SELECT
    d.deptcode,
    d.deptname,
    COUNT(v.empno) FILTER (WHERE v.is_active) AS active_employee_count,
    COALESCE(AVG(v.current_salary) FILTER (WHERE v.is_active), 0.00)::NUMERIC(10,2) AS avg_department_salary
FROM department d
LEFT JOIN vw_employee_current_assignment v
    ON d.deptcode = v.deptcode
WHERE NOT COALESCE(d.is_deleted, false)
GROUP BY d.deptcode, d.deptname;