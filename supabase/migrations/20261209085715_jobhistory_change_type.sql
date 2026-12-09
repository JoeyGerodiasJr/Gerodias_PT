-- Additive schema enhancement: add change_type to public.jobhistory
-- Preserves existing rows (NULL = Legacy/Unclassified) and leaves views, indexes, and audit triggers intact.

ALTER TABLE public.jobhistory
  ADD COLUMN IF NOT EXISTS change_type varchar(30);

COMMENT ON COLUMN public.jobhistory.change_type IS
  'Classification of job/salary change (Hire, Promotion, Transfer, Salary Adjustment, Demotion, Reinstatement, Other). NULL indicates legacy pre-classification records.';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.jobhistory'::regclass
      AND conname = 'chk_jobhistory_change_type'
  ) THEN
    ALTER TABLE public.jobhistory
      ADD CONSTRAINT chk_jobhistory_change_type
      CHECK (
        change_type IS NULL
        OR change_type IN (
          'Hire',
          'Promotion',
          'Transfer',
          'Salary Adjustment',
          'Demotion',
          'Reinstatement',
          'Other'
        )
      );
  END IF;
END
$$;