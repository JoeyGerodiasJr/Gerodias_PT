CREATE INDEX IF NOT EXISTS idx_sales_custno_transno_active
  ON public.sales (custno, transno) WHERE NOT COALESCE(is_deleted, false);

CREATE INDEX IF NOT EXISTS idx_salesdetail_transno_prodcode_active
  ON public.salesdetail (transno, prodcode) WHERE NOT COALESCE(is_deleted, false);

CREATE INDEX IF NOT EXISTS idx_payment_transno_paydate_active
  ON public.payment (transno, paydate DESC) WHERE NOT COALESCE(is_deleted, false);

CREATE OR REPLACE VIEW public.v_payment_balance
WITH (security_invoker = true) AS
WITH payment_totals AS (
  SELECT
    p.transno,
    COUNT(p.orno)::int AS payment_count,
    COALESCE(SUM(p.amount), 0.00)::numeric(14, 2) AS total_paid,
    MAX(p.paydate) AS last_payment_date
  FROM public.payment p
  WHERE NOT COALESCE(p.is_deleted, false)
  GROUP BY p.transno
)
SELECT
  st.transno,
  st.salesdate,
  st.custno,
  st.custname,
  st.total_amount AS gross_amount,
  COALESCE(pt.payment_count, 0) AS payment_count,
  COALESCE(pt.total_paid, 0.00)::numeric(14, 2) AS total_paid,
  ROUND(st.total_amount - COALESCE(pt.total_paid, 0.00), 2)::numeric(14, 2) AS balance_due,
  pt.last_payment_date,
  CASE
    WHEN ROUND(st.total_amount - COALESCE(pt.total_paid, 0.00), 2) <= 0 THEN 'PAID'
    WHEN COALESCE(pt.total_paid, 0.00) > 0 THEN 'PARTIAL'
    ELSE 'UNPAID'
  END AS payment_status
FROM public.v_sales_transaction_totals st
LEFT JOIN payment_totals pt ON pt.transno = st.transno;

GRANT SELECT ON public.v_payment_balance TO authenticated, service_role;