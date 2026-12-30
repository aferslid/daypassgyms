-- Additive migration. Records contain no email, message text, token or IP.
create table public.visitor_chat_leads (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid unique references public.visitor_chat_threads(id) on delete set null,
  received_on date not null default current_date,
  source_path text not null default '/',
  gym_id bigint,
  pass_type text not null default 'unknown' check (pass_type in ('unknown','day','week','month','other')),
  stage text not null default 'unreviewed' check (stage in ('unreviewed','not_a_lead','qualified','recommended')),
  visit_confirmed boolean not null default false,
  purchase_confirmed boolean not null default false,
  check (stage in ('qualified','recommended') or (not visit_confirmed and not purchase_confirmed))
);
alter table public.visitor_chat_leads enable row level security;
revoke all on public.visitor_chat_leads from public, anon, authenticated;
grant select,insert,update,delete on public.visitor_chat_leads to service_role;
create index visitor_chat_leads_gym_idx on public.visitor_chat_leads(gym_id,received_on desc);

-- One candidate per conversation. A candidate is NOT a qualified enquiry.
create function public.capture_chat_lead() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_path text := '/';
  v_gym bigint;
begin
  if new.page_path ~ '^/gym/[a-zA-Z0-9_-]+-[0-9]{1,15}$' then
    select id into v_gym from public.spots where id=substring(new.page_path from '-([0-9]+)$')::bigint;
    if v_gym is not null then v_path := new.page_path; end if;
  elsif new.page_path ~ '^/gyms/[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)?$' then
    v_path := new.page_path;
  end if;
  insert into public.visitor_chat_leads(thread_id,received_on,source_path,gym_id)
    values(new.id,new.created_at::date,v_path,v_gym) on conflict(thread_id) do nothing;
  return new;
end;
$$;
revoke all on function public.capture_chat_lead() from public,anon,authenticated;
grant execute on function public.capture_chat_lead() to service_role;
create trigger capture_chat_lead after insert on public.visitor_chat_threads for each row execute function public.capture_chat_lead();

-- Backfill existing, still-active conversations without sending notifications.
insert into public.visitor_chat_leads(thread_id,received_on,source_path,gym_id)
select t.id,t.created_at::date,
  case when t.page_path ~ '^/gym/[a-zA-Z0-9_-]+-[0-9]{1,15}$' and s.id is not null then t.page_path
       when t.page_path ~ '^/gyms/[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)?$' then t.page_path else '/' end,
  s.id
from public.visitor_chat_threads t left join public.spots s
  on s.id=case when t.page_path ~ '^/gym/[a-zA-Z0-9_-]+-[0-9]{1,15}$' then substring(t.page_path from '-([0-9]+)$')::bigint end
where t.updated_at >= now()-interval '30 days'
on conflict(thread_id) do nothing;

-- The two human-reviewed enquiries from launch day.
update public.visitor_chat_leads set gym_id=157314,pass_type='day',stage='recommended'
  where source_path='/gym/body-flex-gym-157314' and received_on='2026-12-30' and stage='unreviewed';
update public.visitor_chat_leads set gym_id=163664,pass_type='month',stage='recommended'
  where source_path='/gyms/chile/valparaiso' and received_on='2026-12-30' and stage='unreviewed'
  and exists(select 1 from public.spots where id=163664);

-- Long-term commercial reporting: only reviewed records count, even after chat deletion.
create function public.chat_lead_report()
returns table(gym_id bigint, gym_name text, source_path text, enquiries bigint, recommendations bigint, confirmed_visits bigint, confirmed_purchases bigint)
language sql stable security invoker set search_path = '' as $$
  select l.gym_id,max(s.name),case when l.gym_id is null then l.source_path else null end,
    count(*), count(*) filter(where l.stage='recommended'),
    count(*) filter(where l.visit_confirmed),count(*) filter(where l.purchase_confirmed)
  from public.visitor_chat_leads l left join public.spots s on s.id=l.gym_id
  where l.stage in ('qualified','recommended')
  group by l.gym_id,case when l.gym_id is null then l.source_path else null end
  order by count(*) desc, l.gym_id nulls last, case when l.gym_id is null then l.source_path else null end;
$$;
revoke all on function public.chat_lead_report() from public,anon,authenticated;
grant execute on function public.chat_lead_report() to service_role;

-- Anonymous candidates without a live chat have no commercial value.
-- Retain reviewed, de-linked lead data for up to 12 months.
select cron.schedule('daypassgyms-chat-leads-retention','23 3 * * *', $$
delete from public.visitor_chat_leads where
  (thread_id is null and stage in ('unreviewed','not_a_lead'))
  or received_on < current_date-365;
$$);

-- Transactional notification events: one per eligible message, no copied PII.
create table public.visitor_chat_notifications (
  message_id uuid primary key,
  thread_id uuid not null references public.visitor_chat_threads(id) on delete cascade,
  kind text not null check (kind in ('admin','visitor')),
  state text not null default 'pending' check(state in ('pending','sending','sent','failed','not_configured','skipped')),
  created_at timestamptz not null default now()
);
alter table public.visitor_chat_notifications enable row level security;
revoke all on public.visitor_chat_notifications from public,anon,authenticated;
grant select,insert,update,delete on public.visitor_chat_notifications to service_role;
create index visitor_chat_notifications_kind_time_idx on public.visitor_chat_notifications(kind,created_at desc);
create index visitor_chat_notifications_thread_idx on public.visitor_chat_notifications(thread_id);
create function public.queue_chat_notification() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_message_id uuid;
  v_kind text;
begin
  if TG_OP='UPDATE' then
    if jsonb_array_length(new.messages)<=jsonb_array_length(old.messages) then return new; end if;
  end if;
  if new.last_sender='visitor' then
    if TG_OP='INSERT' then v_kind:='admin';
    elsif old.last_sender='admin' or old.status='closed' then v_kind:='admin'; end if;
  elsif new.last_sender='admin' and new.email is not null then
    v_kind:='visitor';
  end if;
  if v_kind='admin' then
    -- Bound alert volume during spam bursts; chat remains usable.
    perform pg_advisory_xact_lock(834007161);
    if (select count(*) from public.visitor_chat_notifications where kind='admin' and created_at>=now()-interval '1 hour')>=25 then return new; end if;
  end if;
  if v_kind is not null then
    v_message_id := (new.messages->-1->>'id')::uuid;
    insert into public.visitor_chat_notifications(message_id,thread_id,kind) values(v_message_id,new.id,v_kind)
      on conflict(message_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.queue_chat_notification() from public,anon,authenticated;
grant execute on function public.queue_chat_notification() to service_role;
create trigger queue_chat_notification after insert or update of messages on public.visitor_chat_threads for each row execute function public.queue_chat_notification();
