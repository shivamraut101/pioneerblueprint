-- Harden Founder OS helper functions (clears Supabase security-advisor WARNs).
--
-- 1. rls_auto_enable() is an event-trigger function (fired by the `ensure_rls`
--    event trigger to auto-enable RLS on new public tables). It must never be
--    callable via the public REST API (/rest/v1/rpc/...). Event-trigger firing
--    does NOT require an EXECUTE grant, so revoking it is safe.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;

-- 2. Pin search_path on the updated_at trigger function (was role-mutable).
--    Body only calls now() (pg_catalog, always implicitly searched), so an empty
--    search_path is safe.
alter function public.set_updated_at() set search_path = '';
