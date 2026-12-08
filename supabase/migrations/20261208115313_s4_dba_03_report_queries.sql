CREATE OR REPLACE VIEW public.v_report_customer_master
WITH (security_invoker = true) AS
SELECT
  c.custno, c.custname, c.address, c.payterm,
  COUNT(DISTINCT pb.transno)::int AS total_transactions,
  COALESCE(SUM(pb.gross_amount), 0.00)::numeric(14, 2) AS lifetime_sales,
  COALESCE(SUM(pb.balance_due), 0.00)::numeric(14, 2) AS outstanding_balance
FROM public.customer c
LEFT JOIN public.v_payment_balance pb ON pb.custno = c.custno
WHERE NOT COALESCE(c.is_deleted, false)
GROUP BY c.custno, c.custname, c.address, c.payterm
ORDER BY c.custname;

CREATE OR REPLACE VIEW public.v_report_product_master
WITH (security_invoker = true) AS
SELECT
  p.prodcode, p.description, p.unit,
  COALESCE(
    (SELECT ph.unitprice FROM public.pricehist ph
     WHERE ph.prodcode = p.prodcode AND NOT COALESCE(ph.is_deleted, false)
     ORDER BY ph.effdate DESC LIMIT 1), 0.00
  )::numeric(12, 2) AS current_unit_price,
  (SELECT MAX(ph.effdate) FROM public.pricehist ph
   WHERE ph.prodcode = p.prodcode AND NOT COALESCE(ph.is_deleted, false)) AS price_effective_date
FROM public.product p
WHERE NOT COALESCE(p.is_deleted, false)
ORDER BY p.prodcode;

CREATE OR REPLACE FUNCTION public.rpt_employees(p_active_only BOOLEAN DEFAULT TRUE)
RETURNS TABLE (
  empno VARCHAR, full_name TEXT, gender VARCHAR, birthdate DATE, hiredate DATE, sepdate DATE,
  employment_status TEXT, current_deptcode VARCHAR, current_deptname VARCHAR,
  current_jobcode VARCHAR, current_jobdesc VARCHAR, current_salary NUMERIC
)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT
    e.empno, CONCAT_WS(', ', e.lastname, e.firstname), e.gender, e.birthdate, e.hiredate, e.sepdate,
    CASE WHEN e.sepdate IS NULL THEN 'ACTIVE' ELSE 'SEPARATED' END,
    jh.deptcode, d.deptname, jh.jobcode, j.jobdesc, jh.salary
  FROM public.employee e
  LEFT JOIN LATERAL (
    SELECT h.deptcode, h.jobcode, h.salary FROM public.jobhistory h
    WHERE h.empno = e.empno AND NOT COALESCE(h.is_deleted, false)
    ORDER BY h.effdate DESC LIMIT 1
  ) jh ON true
  LEFT JOIN public.department d ON d.deptcode = jh.deptcode
  LEFT JOIN public.job j ON j.jobcode = jh.jobcode
  WHERE NOT COALESCE(e.is_deleted, false) AND (NOT p_active_only OR e.sepdate IS NULL)
  ORDER BY e.lastname, e.firstname;
$$;

CREATE OR REPLACE FUNCTION public.rpt_employee_job_history(p_empno VARCHAR DEFAULT NULL)
RETURNS TABLE (
  empno VARCHAR, full_name TEXT, effdate DATE, deptcode VARCHAR, deptname VARCHAR,
  jobcode VARCHAR, jobdesc VARCHAR, salary NUMERIC
)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT
    e.empno, CONCAT_WS(', ', e.lastname, e.firstname), jh.effdate,
    jh.deptcode, d.deptname, jh.jobcode, j.jobdesc, jh.salary
  FROM public.jobhistory jh
  JOIN public.employee e ON e.empno = jh.empno
  LEFT JOIN public.department d ON d.deptcode = jh.deptcode
  LEFT JOIN public.job j ON j.jobcode = jh.jobcode
  WHERE NOT COALESCE(jh.is_deleted, false) AND NOT COALESCE(e.is_deleted, false)
    AND (p_empno IS NULL OR jh.empno = p_empno)
  ORDER BY e.lastname, e.firstname, jh.effdate DESC;
$$;

CREATE OR REPLACE FUNCTION public.rpt_top_customers(p_start_date DATE DEFAULT NULL, p_end_date DATE DEFAULT NULL, p_top_n INT DEFAULT 10)
RETURNS TABLE (custno VARCHAR, custname VARCHAR, transaction_count BIGINT, total_sales NUMERIC)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT st.custno, st.custname, COUNT(DISTINCT st.transno), COALESCE(SUM(st.total_amount), 0.00)::numeric(14, 2)
  FROM public.v_sales_transaction_totals st
  WHERE (p_start_date IS NULL OR st.salesdate >= p_start_date)
    AND (p_end_date IS NULL OR st.salesdate <= p_end_date)
  GROUP BY st.custno, st.custname
  ORDER BY 4 DESC, st.custname
  LIMIT GREATEST(COALESCE(p_top_n, 10), 1);
$$;

CREATE OR REPLACE FUNCTION public.rpt_top_products(p_start_date DATE DEFAULT NULL, p_end_date DATE DEFAULT NULL, p_top_n INT DEFAULT 10)
RETURNS TABLE (prodcode VARCHAR, product_name VARCHAR, total_quantity BIGINT, total_revenue NUMERIC)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT la.prodcode, la.product_name, COALESCE(SUM(la.quantity), 0)::bigint, COALESCE(SUM(la.line_amount), 0.00)::numeric(14, 2)
  FROM public.v_sales_line_amounts la
  WHERE (p_start_date IS NULL OR la.salesdate >= p_start_date)
    AND (p_end_date IS NULL OR la.salesdate <= p_end_date)
  GROUP BY la.prodcode, la.product_name
  ORDER BY 4 DESC, 3 DESC
  LIMIT GREATEST(COALESCE(p_top_n, 10), 1);
$$;

CREATE OR REPLACE FUNCTION public.rpt_top_sales(p_start_date DATE DEFAULT NULL, p_end_date DATE DEFAULT NULL, p_top_n INT DEFAULT 10)
RETURNS TABLE (transno VARCHAR, salesdate DATE, custno VARCHAR, custname VARCHAR, empno VARCHAR, salesperson_name TEXT, total_amount NUMERIC)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  SELECT st.transno, st.salesdate, st.custno, st.custname, st.empno, CONCAT_WS(', ', e.lastname, e.firstname), st.total_amount
  FROM public.v_sales_transaction_totals st
  LEFT JOIN public.employee e ON e.empno = st.empno
  WHERE (p_start_date IS NULL OR st.salesdate >= p_start_date)
    AND (p_end_date IS NULL OR st.salesdate <= p_end_date)
  ORDER BY st.total_amount DESC, st.salesdate DESC
  LIMIT GREATEST(COALESCE(p_top_n, 10), 1);
$$;

GRANT SELECT ON public.v_report_customer_master, public.v_report_product_master TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpt_employees(BOOLEAN) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpt_employee_job_history(VARCHAR) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpt_top_customers(DATE, DATE, INT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpt_top_products(DATE, DATE, INT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpt_top_sales(DATE, DATE, INT) TO authenticated, service_role;