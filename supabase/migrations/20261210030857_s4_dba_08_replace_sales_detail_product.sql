-- [S4-DBA-08] Atomic PL/pgSQL function for line-item product replacement (#276, unblocks #164)

CREATE OR REPLACE FUNCTION public.replace_sales_detail_product(
  p_transno VARCHAR(8),
  p_old_prodcode VARCHAR(6),
  p_prodcode VARCHAR(6),
  p_quantity NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_target_is_deleted BOOLEAN;
  v_target_exists BOOLEAN;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 99999999.99 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero and within the supported range.'
      USING ERRCODE = '22023';
  END IF;

  PERFORM 1
  FROM public.sales
  WHERE transno = p_transno AND NOT COALESCE(is_deleted, false)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale transaction was not found.'
      USING ERRCODE = '23503';
  END IF;

  PERFORM 1
  FROM public.salesdetail
  WHERE transno = p_transno
    AND prodcode = p_old_prodcode
    AND NOT COALESCE(is_deleted, false)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale detail was not found.'
      USING ERRCODE = '23503';
  END IF;

  IF p_old_prodcode = p_prodcode THEN
    UPDATE public.salesdetail
    SET quantity = p_quantity
    WHERE transno = p_transno AND prodcode = p_old_prodcode;
    RETURN;
  END IF;

  SELECT COALESCE(is_deleted, false)
  INTO v_target_is_deleted
  FROM public.salesdetail
  WHERE transno = p_transno AND prodcode = p_prodcode
  FOR UPDATE;
  v_target_exists := FOUND;

  IF v_target_exists AND NOT v_target_is_deleted THEN
    RAISE EXCEPTION 'This product is already on the sale.'
      USING ERRCODE = '23505';
  END IF;

  UPDATE public.salesdetail
  SET is_deleted = true
  WHERE transno = p_transno AND prodcode = p_old_prodcode;

  IF v_target_exists THEN
    UPDATE public.salesdetail
    SET quantity = p_quantity, is_deleted = false
    WHERE transno = p_transno AND prodcode = p_prodcode;
  ELSE
    INSERT INTO public.salesdetail (transno, prodcode, quantity, is_deleted)
    VALUES (p_transno, p_prodcode, p_quantity, false);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_sales_detail_product(VARCHAR, VARCHAR, VARCHAR, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_sales_detail_product(VARCHAR, VARCHAR, VARCHAR, NUMERIC) TO service_role;
