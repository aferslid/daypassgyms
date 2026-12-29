-- Apply once to the production database, before enabling the widget.
create table public.visitor_chat_threads (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  email text check (email is null or char_length(email) <= 254),
  page_path text not null check (char_length(page_path) <= 300 and left(page_path,1) = '/'),
  messages jsonb not null default '[]'::jsonb check (jsonb_typeof(messages) = 'array' and jsonb_array_length(messages) <= 100),
  last_message text not null,
  last_sender text not null check (last_sender in ('visitor','admin')),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index visitor_chat_threads_updated_idx on public.visitor_chat_threads(updated_at desc);
create table public.visitor_chat_rate (
  bucket timestamptz not null,
  rate_key text not null check (char_length(rate_key) <= 64),
  hits integer not null check (hits between 1 and 200),
  primary key (bucket, rate_key)
);
alter table public.visitor_chat_threads enable row level security;
alter table public.visitor_chat_rate enable row level security;
revoke all on public.visitor_chat_threads, public.visitor_chat_rate from public, anon, authenticated;
grant select, insert, update, delete on public.visitor_chat_threads, public.visitor_chat_rate to service_role;

create function public.send_visitor_chat(p_token_hash text, p_rate_key text, p_message text, p_page_path text, p_email text, p_message_id uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  v_bucket timestamptz := to_timestamp(floor(extract(epoch from now()) / 600) * 600);
  v_hits integer;
  v_message jsonb;
  v_thread public.visitor_chat_threads%rowtype;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or p_rate_key is null or p_rate_key !~ '^[0-9a-f]{64}$' or p_message_id is null or p_message is null or char_length(trim(p_message)) not between 1 and 2000 or p_page_path is null or left(p_page_path,1) <> '/' or char_length(p_page_path)>300 or char_length(coalesce(p_email,''))>254 then
    return 'invalid';
  end if;
  -- Serialize writes to one conversation, including simultaneous first sends.
  perform pg_advisory_xact_lock(hashtextextended(p_token_hash, 17));
  delete from public.visitor_chat_threads where token_hash=p_token_hash and updated_at < now() - interval '30 days';
  select * into v_thread from public.visitor_chat_threads where token_hash=p_token_hash for update;
  if found and v_thread.messages @> jsonb_build_array(jsonb_build_object('id',p_message_id)) then return 'ok'; end if;
  if found and jsonb_array_length(v_thread.messages)>=100 then return 'full'; end if;
  insert into public.visitor_chat_rate as r(bucket,rate_key,hits) values(v_bucket,p_rate_key,1)
    on conflict (bucket,rate_key) do update set hits=r.hits+1 where r.hits<12 returning hits into v_hits;
  if not found then return 'limited'; end if;
  insert into public.visitor_chat_rate as r(bucket,rate_key,hits) values(v_bucket,'global',1)
    on conflict (bucket,rate_key) do update set hits=r.hits+1 where r.hits<200 returning hits into v_hits;
  if not found then return 'limited'; end if;
  v_message := jsonb_build_object('id',p_message_id,'sender','visitor','body',trim(p_message),'at',now());
  insert into public.visitor_chat_threads as t(token_hash,email,page_path,messages,last_message,last_sender,status)
    values(p_token_hash,nullif(p_email,''),p_page_path,jsonb_build_array(v_message),trim(p_message),'visitor','open')
    on conflict(token_hash) do update set messages=t.messages || jsonb_build_array(v_message),
      email=coalesce(nullif(p_email,''),t.email), last_message=trim(p_message),last_sender='visitor',status='open',updated_at=now();
  return 'ok';
end;
$$;
revoke all on function public.send_visitor_chat(text,text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.send_visitor_chat(text,text,text,text,text,uuid) to service_role;

create function public.reply_visitor_chat(p_thread_id uuid,p_message text,p_message_id uuid)
returns text language plpgsql security invoker set search_path = '' as $$
begin
  if p_thread_id is null or p_message_id is null or p_message is null or char_length(trim(p_message)) not between 1 and 2000 then return 'invalid'; end if;
  update public.visitor_chat_threads set messages=messages || jsonb_build_array(jsonb_build_object('id',p_message_id,'sender','admin','body',trim(p_message),'at',now())),
    last_message=trim(p_message),last_sender='admin',status='open',updated_at=now()
    where id=p_thread_id and updated_at >= now() - interval '30 days' and jsonb_array_length(messages)<100 and not (messages @> jsonb_build_array(jsonb_build_object('id',p_message_id)));
  if found then return 'ok'; end if;
  if exists(select 1 from public.visitor_chat_threads where id=p_thread_id and messages @> jsonb_build_array(jsonb_build_object('id',p_message_id))) then return 'ok'; end if;
  return 'unavailable';
end;
$$;
revoke all on function public.reply_visitor_chat(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.reply_visitor_chat(uuid,text,uuid) to service_role;

-- Anonymous sessions expire after inactivity. No raw IP is stored.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('daypassgyms-visitor-chat-retention','17 3 * * *', $$
  delete from public.visitor_chat_threads where updated_at < now() - interval '30 days';
  delete from public.visitor_chat_rate where bucket < now() - interval '1 day';
$$);
