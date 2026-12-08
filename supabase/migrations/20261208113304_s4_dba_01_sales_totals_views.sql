CREATE OR REPLACE VIEW public.v_sales_line_amounts
WITH (security_invoker = true) AS
SELECT
  sd.transno,
  s.salesdate,
  s.custno,
  s.empno,
  sd.prodcode,
  p.description AS product_name,
  sd.quantity,
  COALESCE(
    (
      SELECT ph.unitprice
      FROM public.pricehist ph
      WHERE ph.prodcode = sd.prodcode
        AND ph.effdate <= s.salesdate
        AND NOT COALESCE(ph.is_deleted, false)
      ORDER BY ph.effdate DESC
      LIMIT 1
    ),
    0.00
  )::numeric(12, 2) AS unit_price,
  ROUND(
    sd.quantity * COALESCE(
      (
        SELECT ph.unitprice
        FROM public.pricehist ph
        WHERE ph.prodcode = sd.prodcode
          AND ph.effdate <= s.salesdate
          AND NOT COALESCE(ph.is_deleted, false)
        ORDER BY ph.effdate DESC
        LIMIT 1
      ),
      0.00
    ),
    2
  )::numeric(14, 2) AS line_amount
FROM public.salesdetail sd
JOIN public.sales s ON s.transno = sd.transno
LEFT JOIN public.product p ON p.prodcode = sd.prodcode
WHERE NOT COALESCE(sd.is_deleted, false)
  AND NOT COALESCE(s.is_deleted, false);

CREATE OR REPLACE VIEW public.v_sales_transaction_totals
WITH (security_invoker = true) AS
SELECT
  s.transno,
  s.salesdate,
  s.custno,
  c.custname,
  s.empno,
  COUNT(la.prodcode)::int AS line_count,
  COALESCE(SUM(la.quantity), 0)::int AS total_quantity,
  COALESCE(SUM(la.line_amount), 0.00)::numeric(14, 2) AS total_amount
FROM public.sales s
LEFT JOIN public.customer c ON c.custno = s.custno
LEFT JOIN public.v_sales_line_amounts la ON la.transno = s.transno
WHERE NOT COALESCE(s.is_deleted, false)
GROUP BY s.transno, s.salesdate, s.custno, c.custname, s.empno;

GRANT SELECT ON public.v_sales_line_amounts, public.v_sales_transaction_totals TO authenticated, service_role;