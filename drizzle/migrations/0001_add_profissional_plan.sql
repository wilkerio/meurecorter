ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_check CHECK (plan = ANY (ARRAY['essencial','profissional','total']));
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS pix_payload text, ADD COLUMN IF NOT EXISTS pix_qr text;

CREATE OR REPLACE FUNCTION public.get_admin_stats()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_email text; v_result jsonb;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is distinct from 'wilkergpt@gmail.com' then
    raise exception 'not authorized';
  end if;
  select jsonb_build_object(
    'total_accounts', (select count(*) from public.recorte_workspaces),
    'active_accounts_30d', (select count(*) from public.recorte_workspaces where updated_at > now() - interval '30 days'),
    'total_end_clients', (select coalesce(sum(jsonb_array_length(coalesce(data->'clients', '[]'::jsonb))), 0) from public.recorte_workspaces),
    'active_subs_essencial', (select count(*) from public.subscriptions where status = 'active' and plan = 'essencial'),
    'active_subs_profissional', (select count(*) from public.subscriptions where status = 'active' and plan = 'profissional'),
    'active_subs_total', (select count(*) from public.subscriptions where status = 'active' and plan = 'total'),
    'pending_subs', (select count(*) from public.subscriptions where status = 'pending'),
    'overdue_subs', (select count(*) from public.subscriptions where status = 'overdue'),
    'mrr', (select coalesce(sum(case when plan = 'essencial' then 14.9 when plan = 'profissional' then 49.9 when plan = 'total' then 75.9 else 0 end), 0)
      from public.subscriptions where status = 'active')
  ) into v_result;
  return v_result;
end;
$function$;