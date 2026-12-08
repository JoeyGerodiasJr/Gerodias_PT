CREATE OR REPLACE FUNCTION public.trg_prevent_sales_hard_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Hard DELETE on % is prohibited by Hope ERP audit rules; set is_deleted = true instead.', TG_TABLE_NAME
    USING ERRCODE = '23503';
END;
$$;

DROP TRIGGER IF EXISTS sales_bd_prevent_hard_delete ON public.sales;
CREATE TRIGGER sales_bd_prevent_hard_delete
  BEFORE DELETE ON public.sales FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_sales_hard_delete();

DROP TRIGGER IF EXISTS salesdetail_bd_prevent_hard_delete ON public.salesdetail;
CREATE TRIGGER salesdetail_bd_prevent_hard_delete
  BEFORE DELETE ON public.salesdetail FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_sales_hard_delete();

DROP TRIGGER IF EXISTS payment_bd_prevent_hard_delete ON public.payment;
CREATE TRIGGER payment_bd_prevent_hard_delete
  BEFORE DELETE ON public.payment FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_sales_hard_delete();

CREATE OR REPLACE FUNCTION public.trg_sales_soft_delete_rules()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_active_payments INT;
BEGIN
  IF NOT COALESCE(OLD.is_deleted, false) AND COALESCE(NEW.is_deleted, false) THEN
    SELECT COUNT(*)::int INTO v_active_payments
    FROM public.payment p
    WHERE p.transno = OLD.transno AND NOT COALESCE(p.is_deleted, false);

    IF v_active_payments > 0 THEN
      RAISE EXCEPTION 'Cannot delete sales transaction % because % active payment(s) exist.', OLD.transno, v_active_payments
        USING ERRCODE = '23503';
    END IF;

    UPDATE public.salesdetail
    SET is_deleted = true
    WHERE transno = OLD.transno AND NOT COALESCE(is_deleted, false);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sales_bu_soft_delete_rules ON public.sales;
CREATE TRIGGER sales_bu_soft_delete_rules
  BEFORE UPDATE OF is_deleted ON public.sales FOR EACH ROW EXECUTE FUNCTION public.trg_sales_soft_delete_rules();

CREATE OR REPLACE FUNCTION public.trg_salesdetail_payment_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_active_payments INT;
BEGIN
  IF NOT COALESCE(OLD.is_deleted, false) AND COALESCE(NEW.is_deleted, false) THEN
    SELECT COUNT(*)::int INTO v_active_payments
    FROM public.payment p
    WHERE p.transno = OLD.transno AND NOT COALESCE(p.is_deleted, false);

    IF v_active_payments > 0 THEN
      RAISE EXCEPTION 'Cannot delete sales detail (%) for transaction % because active payment(s) exist.', OLD.prodcode, OLD.transno
        USING ERRCODE = '23503';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS salesdetail_bu_payment_guard ON public.salesdetail;
CREATE TRIGGER salesdetail_bu_payment_guard
  BEFORE UPDATE OF is_deleted ON public.salesdetail FOR EACH ROW EXECUTE FUNCTION public.trg_salesdetail_payment_guard();