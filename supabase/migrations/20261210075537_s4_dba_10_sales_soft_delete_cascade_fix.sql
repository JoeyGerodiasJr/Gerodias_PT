-- [S4-DBA-10] Sales soft-delete cascade trigger fix and deleted_with_sale tracking (#298, unblocks #169)

-- 1. Add tracking flag on salesdetail to distinguish cascaded sale deletions from individual line-item deletions
ALTER TABLE public.salesdetail
  ADD COLUMN IF NOT EXISTS deleted_with_sale boolean NOT NULL DEFAULT false;

-- 2. Remove legacy sales_bu_check trigger (trg_check_children) that blocks soft-deleting sales with active line items
DROP TRIGGER IF EXISTS sales_bu_check ON public.sales;

-- 3. Harden parent sales soft-delete / restore cascade trigger
CREATE OR REPLACE FUNCTION public.trg_sales_soft_delete_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_active_payments INT;
BEGIN
  -- Sale soft-delete (false -> true): block if active payments exist; otherwise cascade to active line items
  IF NOT COALESCE(OLD.is_deleted, false) AND COALESCE(NEW.is_deleted, false) THEN
    SELECT COUNT(*)::int
    INTO v_active_payments
    FROM public.payment p
    WHERE p.transno = OLD.transno
      AND NOT COALESCE(p.is_deleted, false);

    IF v_active_payments > 0 THEN
      RAISE EXCEPTION 'Cannot delete sales transaction % because % active payment(s) exist.', OLD.transno, v_active_payments
        USING ERRCODE = '23503';
    END IF;

    UPDATE public.salesdetail
    SET is_deleted = true,
        deleted_with_sale = true
    WHERE transno = OLD.transno
      AND NOT COALESCE(is_deleted, false);

  -- Sale restore (true -> false): restore only line items cascaded with the parent sale
  ELSIF COALESCE(OLD.is_deleted, false) AND NOT COALESCE(NEW.is_deleted, false) THEN
    UPDATE public.salesdetail
    SET is_deleted = false,
        deleted_with_sale = false
    WHERE transno = OLD.transno
      AND COALESCE(is_deleted, false)
      AND deleted_with_sale;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sales_bu_soft_delete_rules ON public.sales;
CREATE TRIGGER sales_bu_soft_delete_rules
  BEFORE UPDATE OF is_deleted ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sales_soft_delete_rules();

-- 4. Reset deleted_with_sale = false whenever an individual salesdetail row is restored (true -> false)
CREATE OR REPLACE FUNCTION public.trg_salesdetail_clear_deleted_with_sale()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF COALESCE(OLD.is_deleted, false) AND NOT COALESCE(NEW.is_deleted, false) THEN
    NEW.deleted_with_sale := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS salesdetail_bu_clear_deleted_with_sale ON public.salesdetail;
CREATE TRIGGER salesdetail_bu_clear_deleted_with_sale
  BEFORE UPDATE OF is_deleted ON public.salesdetail
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_salesdetail_clear_deleted_with_sale();