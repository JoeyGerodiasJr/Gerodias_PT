-- [S3-DBA-05] Idempotent HR Demo Data (Departments, Jobs, Employees, Promotion/Transfer Timelines)
INSERT INTO department (deptcode, deptname)
SELECT 'QA1', 'Quality Assurance'
WHERE NOT EXISTS (SELECT 1 FROM department WHERE deptcode = 'QA1');

INSERT INTO department (deptcode, deptname)
SELECT 'OPS', 'Operations Support'
WHERE NOT EXISTS (SELECT 1 FROM department WHERE deptcode = 'OPS');

INSERT INTO job (jobcode, jobdesc)
SELECT 'QAE1', 'QA Engineer 1'
WHERE NOT EXISTS (SELECT 1 FROM job WHERE jobcode = 'QAE1');

INSERT INTO job (jobcode, jobdesc)
SELECT 'QALD', 'QA Team Lead'
WHERE NOT EXISTS (SELECT 1 FROM job WHERE jobcode = 'QALD');

INSERT INTO employee (empno, lastname, firstname, gender, birthdate, hiredate, sepdate)
SELECT '00901', 'Reyes', 'Mateo', 'M', '1994-04-12', '2023-01-15', NULL
WHERE NOT EXISTS (SELECT 1 FROM employee WHERE empno = '00901');

INSERT INTO employee (empno, lastname, firstname, gender, birthdate, hiredate, sepdate)
SELECT '00902', 'Santos', 'Clarissa', 'F', '1996-08-22', '2023-06-01', NULL
WHERE NOT EXISTS (SELECT 1 FROM employee WHERE empno = '00902');

-- Mateo Reyes: Hired in IT as PR1 -> Transferred to QA1 as QAE1 -> Promoted to QALD
INSERT INTO jobhistory (empno, jobcode, effdate, salary, deptcode)
SELECT '00901', 'PR1', '2023-01-15', 45000.00, 'IT'
WHERE NOT EXISTS (SELECT 1 FROM jobhistory WHERE empno = '00901' AND effdate = '2023-01-15');

INSERT INTO jobhistory (empno, jobcode, effdate, salary, deptcode)
SELECT '00901', 'QAE1', '2024-01-15', 52000.00, 'QA1'
WHERE NOT EXISTS (SELECT 1 FROM jobhistory WHERE empno = '00901' AND effdate = '2024-01-15');

INSERT INTO jobhistory (empno, jobcode, effdate, salary, deptcode)
SELECT '00901', 'QALD', '2025-06-01', 65000.00, 'QA1'
WHERE NOT EXISTS (SELECT 1 FROM jobhistory WHERE empno = '00901' AND effdate = '2025-06-01');

-- Clarissa Santos: Hired in OPS as CLK1 -> Promoted to SPVR in OPS
INSERT INTO jobhistory (empno, jobcode, effdate, salary, deptcode)
SELECT '00902', 'CLK1', '2023-06-01', 35000.00, 'OPS'
WHERE NOT EXISTS (SELECT 1 FROM jobhistory WHERE empno = '00902' AND effdate = '2023-06-01');

INSERT INTO jobhistory (empno, jobcode, effdate, salary, deptcode)
SELECT '00902', 'SPVR', '2024-11-01', 44000.00, 'OPS'
WHERE NOT EXISTS (SELECT 1 FROM jobhistory WHERE empno = '00902' AND effdate = '2024-11-01');