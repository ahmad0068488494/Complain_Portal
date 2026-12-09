-- Restrict the public complaint tracking RPC to the trusted backend only.
-- The Express API invokes this function with the Supabase service_role key.
-- Browser clients must use the rate-limited /api/public/track/:referenceId endpoint.

revoke all privileges
on function public.track_complaint_by_reference(text)
from public, anon, authenticated;

grant execute
on function public.track_complaint_by_reference(text)
to service_role;
