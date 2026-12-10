-- [S4-DBA-09] Add payment_method column and overpayment validation trigger on public.payment (#281, unblocks #178)

ALTER TABLE public.payment
  ADD COLUMN IF NOT EXISTS payment_method varchar(20);

UPDATE public.payment
SET payment_method = 'CASH'
WHERE payment_method IS NULL;

ALTER TABLE public.payment
  ALTER COLUMN payment_method SET DEFAULT 'CASH',
  ALTER COLUMN payment_method SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'payment_method_check'
      AND conrelid = 'public.payment'::regclass
  ) THEN
    ALTER TABLE public.payment
      ADD CONSTRAINT payment_method_check
      CHECK (payment_method IN ('CASH', 'CHECK', 'GCASH', 'BANK_TRANSFER', 'CARD', 'OTHER'));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.trg_validate_payment_overpayment()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_gross numeric(14, 2);
  v_paid numeric(14, 2);
  v_balance numeric(14, 2);
BEGIN
  IF COALESCE(NEW.is_deleted, false) THEN
    RETURN NEW;
  END IF;

  IF NEW.amount IS NULL OR NEW.amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.'
      USING ERRCODE = '22023';
  END IF;

  -- Lock active parent sale row to serialize concurrent payments on the same transaction
  PERFORM 1
  FROM public.sales
  WHERE transno = NEW.transno
    AND NOT COALESCE(is_deleted, false)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale transaction % was not found.', NEW.transno
      USING ERRCODE = '23503';
  END IF;

  SELECT gross_amount
  INTO v_gross
  FROM public.v_payment_balance
  WHERE transno = NEW.transno;

  IF v_gross IS NULL THEN
    RAISE EXCEPTION 'Sale transaction % was not found.', NEW.transno
      USING ERRCODE = '23503';
  END IF;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_paid
  FROM public.payment
  WHERE transno = NEW.transno
    AND NOT COALESCE(is_deleted, false)
    AND ((TG_OP = 'UPDATE' AND orno <> NEW.orno) OR TG_OP = 'INSERT');

  v_balance := ROUND(v_gross - v_paid, 2);
  IF NEW.amount > v_balance THEN
    RAISE EXCEPTION 'Payment amount exceeds the outstanding balance of %.', v_balance
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payment_biu_validate_overpayment ON public.payment;
CREATE TRIGGER payment_biu_validate_overpayment
  BEFORE INSERT OR UPDATE OF amount, transno, is_deleted
  ON public.payment
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_validate_payment_overpayment();