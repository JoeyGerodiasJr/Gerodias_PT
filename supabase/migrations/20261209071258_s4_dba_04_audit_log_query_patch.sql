-- [S4-DBA-04 Patch] Align query_audit_log RBAC guard with app_user.role_id -> role & Express session auth

DROP FUNCTION IF EXISTS public.query_audit_log(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT);

CREATE OR REPLACE FUNCTION public.query_audit_log(
  p_caller_user_id INT DEFAULT NULL,
  p_table_name TEXT DEFAULT NULL,
  p_action TEXT DEFAULT NULL,
  p_start_at TIMESTAMPTZ DEFAULT NULL,
  p_end_at TIMESTAMPTZ DEFAULT NULL,
  p_limit INT DEFAULT 100,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  audit_id BIGINT,
  table_name TEXT,
  action TEXT,
  record_key TEXT,
  old_values_pretty TEXT,
  new_values_pretty TEXT,
  old_values JSONB,
  new_values JSONB,
  action_by TEXT,
  action_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- 1. Block direct browser calls (anon / unmapped authenticated JWTs)
  IF auth.role() IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'Access denied: audit_log inspection must be invoked through the authenticated server session.'
      USING ERRCODE = '42501';
  END IF;

  -- 2. When Express (service_role) passes p_caller_user_id, verify active administrative role in app_user -> role
  IF p_caller_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.app_user u
      JOIN public.role r ON r.role_id = u.role_id
      WHERE u.user_id = p_caller_user_id
        AND NOT COALESCE(u.is_deleted, false)
        AND NOT COALESCE(r.is_deleted, false)
        AND (
          LOWER(r.role_name) LIKE '%admin%'
          OR r.role_id IN (1, 2)
        )
    ) THEN
      RAISE EXCEPTION 'Access denied: administrative role required to inspect audit_log.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN QUERY
  SELECT
    al.audit_id::bigint,
    al.table_name::text,
    al.action::text,
    al.record_key::text,
    CASE WHEN al.old_values IS NOT NULL THEN jsonb_pretty(al.old_values) ELSE NULL END,
    CASE WHEN al.new_values IS NOT NULL THEN jsonb_pretty(al.new_values) ELSE NULL END,
    al.old_values,
    al.new_values,
    al.action_by::text,
    al.action_at
  FROM public.audit_log al
  WHERE (p_table_name IS NULL OR BTRIM(p_table_name) = '' OR LOWER(al.table_name) = LOWER(BTRIM(p_table_name)))
    AND (p_action IS NULL OR BTRIM(p_action) = '' OR UPPER(al.action) = UPPER(BTRIM(p_action)))
    AND (p_start_at IS NULL OR al.action_at >= p_start_at)
    AND (p_end_at IS NULL OR al.action_at <= p_end_at)
  ORDER BY al.action_at DESC, al.audit_id DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 500)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;

REVOKE ALL ON FUNCTION public.query_audit_log(INT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.query_audit_log(INT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, INT, INT) TO service_role;  