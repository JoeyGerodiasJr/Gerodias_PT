-- [S3-DBA-06] HR Foreign Key & Job History Composite Indexes
CREATE INDEX IF NOT EXISTS idx_jobhistory_empno_effdate_desc
  ON jobhistory (empno, effdate DESC);

CREATE INDEX IF NOT EXISTS idx_jobhistory_deptcode
  ON jobhistory (deptcode);

CREATE INDEX IF NOT EXISTS idx_jobhistory_jobcode
  ON jobhistory (jobcode);

CREATE INDEX IF NOT EXISTS idx_employee_lastname_firstname
  ON employee (lastname, firstname);

CREATE INDEX IF NOT EXISTS idx_sales_empno
  ON sales (empno);

ANALYZE employee;
ANALYZE department;
ANALYZE job;
ANALYZE jobhistory;
ANALYZE sales;