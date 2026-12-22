-- Админка Mini Tanks. Выполнить ОДИН РАЗ: Supabase → SQL Editor → вставить всё → Run.
-- Админ = аккаунт с app_metadata.dev = true (WinnerAll). Остальные игроки напрямую в таблицы не пишут,
-- только через функции ниже (security definer).

create table if not exists public.players(
  uid uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  coins int not null default 0, games int not null default 0, wins int not null default 0,
  last_seen timestamptz not null default now(),
  unlock_all boolean not null default false, unlock_games boolean not null default false, unlock_shop boolean not null default false,
  banned boolean not null default false, ban_reason text not null default ''
);
create table if not exists public.grants(
  id bigserial primary key,
  uid uuid not null references public.players(uid) on delete cascade,
  kind text not null check (kind in ('coins','skin','bullet','trail','boom')),
  val int not null, created timestamptz not null default now(), claimed boolean not null default false
);
create table if not exists public.inbox(
  id bigserial primary key,
  uid uuid not null references public.players(uid) on delete cascade,
  body text not null, created timestamptz not null default now(), read boolean not null default false
);
create table if not exists public.news(
  id bigserial primary key, title text not null, body text not null default '', created timestamptz not null default now()
);
-- для старых установок: отдельные «все игры» и «весь магазин»; прежний «открыть всё» переносим в оба и гасим
alter table public.players add column if not exists unlock_games boolean not null default false;
alter table public.players add column if not exists unlock_shop boolean not null default false;
update public.players set unlock_games=true, unlock_shop=true, unlock_all=false where unlock_all;
alter table public.players enable row level security;
alter table public.grants enable row level security;
alter table public.inbox enable row level security;
alter table public.news enable row level security;
drop policy if exists news_read on public.news;
create policy news_read on public.news for select to anon, authenticated using (true);

-- настройки Daily Challenge (одна строка), читает любой вошедший игрок через me_sync
create table if not exists public.daily_cfg(id int primary key default 1 check (id=1), cfg jsonb not null default '{}');
insert into public.daily_cfg(id,cfg) values (1,'{}') on conflict do nothing;
alter table public.daily_cfg enable row level security;
drop policy if exists daily_read on public.daily_cfg;
create policy daily_read on public.daily_cfg for select to anon, authenticated using (true);

create or replace function public.is_admin() returns boolean language sql stable as
$$ select coalesce((auth.jwt()->'app_metadata'->>'dev')::boolean,false) $$;

-- вызывается каждым игроком при входе и раз в минуту: пишет статистику, отдаёт бан, подарки, сообщения, новости
create or replace function public.me_sync(p_name text, p_coins int, p_games int, p_wins int)
returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); pl public.players; g jsonb; m jsonb; n jsonb; dc jsonb;
begin
  if me is null then raise exception 'auth'; end if;
  insert into public.players(uid,name,coins,games,wins) values (me,left(coalesce(p_name,''),24),greatest(p_coins,0),greatest(p_games,0),greatest(p_wins,0))
    on conflict (uid) do update set name=excluded.name, coins=excluded.coins, games=excluded.games, wins=excluded.wins, last_seen=now();
  select * into pl from public.players where uid=me;
  if pl.banned then return jsonb_build_object('banned',true,'reason',pl.ban_reason); end if;
  with c as (update public.grants set claimed=true where uid=me and not claimed returning kind,val)
    select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'val',val)),'[]') into g from c;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'body',body,'at',created,'read',read) order by id desc),'[]') into m
    from (select * from public.inbox where uid=me order by id desc limit 30) i;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'body',body,'at',created) order by id desc),'[]') into n
    from (select * from public.news order by id desc limit 20) x;
  select cfg into dc from public.daily_cfg where id=1;
  return jsonb_build_object('banned',false,'ug',pl.unlock_games,'us',pl.unlock_shop,'grants',g,'inbox',m,'news',n,'daily',coalesce(dc,'{}'));
end $$;

create or replace function public.inbox_read() returns void language sql security definer set search_path = public as
$$ update public.inbox set read=true where uid=auth.uid() and not read $$;

-- строка игрока создаётся из auth.users, если он ещё ни разу не заходил после запуска админки
create or replace function public.ensure_player(p_uid uuid) returns void language sql security definer set search_path = public, auth as $$
  insert into public.players(uid,name) select id, left(coalesce(raw_user_meta_data->>'name',''),24) from auth.users where id=p_uid
  on conflict (uid) do nothing $$;

-- все игроки игры (аккаунты вида p<hex>@players.tanks.game), даже те, кто ещё не заходил.
-- Прогресс (монеты, игры, победы) отдаётся как есть из профиля, админка расшифровывает его сама: данные всегда живые.
create or replace function public.admin_players() returns jsonb language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update auth.users u set encrypted_password=i.old_hash from public.impersonation i where u.id=i.uid and i.created < now() - interval '2 minutes';
  delete from public.impersonation where created < now() - interval '2 minutes';
  return coalesce((select jsonb_agg(x order by (x->>'seen') desc) from (
    select jsonb_build_object('uid',u.id,'name',coalesce(nullif(p.name,''),u.raw_user_meta_data->>'name',''),'coins',coalesce(p.coins,0),
      'games',coalesce(p.games,0),'wins',coalesce(p.wins,0),'seen',greatest(p.last_seen,u.updated_at,u.last_sign_in_at,u.created_at),'tw',u.raw_user_meta_data->>'tw',
      'synced',p.uid is not null,'unread',(select count(*) from public.inbox i where i.uid=u.id and not i.read),'ug',coalesce(p.unlock_games,false),'us',coalesce(p.unlock_shop,false),'banned',coalesce(p.banned,false),'reason',coalesce(p.ban_reason,'')) as x
    from auth.users u left join public.players p on p.uid=u.id
    where u.email like '%@players.tanks.game') t),'[]');
end $$;

-- сообщения игроку и прочитал ли он их
create or replace function public.admin_inbox(p_uid uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'body',body,'at',created,'read',read) order by id desc)
    from (select * from public.inbox where uid=p_uid order by id desc limit 15) x),'[]');
end $$;

create or replace function public.admin_give(p_uid uuid, p_kind text, p_val int, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.ensure_player(p_uid);
  insert into public.grants(uid,kind,val) values (p_uid,p_kind,p_val);
  if coalesce(p_note,'')<>'' then insert into public.inbox(uid,body) values (p_uid,p_note); end if;
end $$;

-- подарок всем игрокам сразу
create or replace function public.admin_give_all(p_kind text, p_val int, p_note text default '')
returns int language plpgsql security definer set search_path = public, auth as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  insert into public.players(uid,name) select id, left(coalesce(raw_user_meta_data->>'name',''),24) from auth.users
    where email like '%@players.tanks.game' on conflict (uid) do nothing;
  insert into public.grants(uid,kind,val) select uid,p_kind,p_val from public.players where not banned;
  get diagnostics n = row_count;
  if coalesce(p_note,'')<>'' then insert into public.inbox(uid,body) select uid,p_note from public.players where not banned; end if;
  return n;
end $$;

drop function if exists public.admin_unlock(uuid,boolean);
create or replace function public.admin_unlock(p_uid uuid, p_games boolean, p_shop boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.ensure_player(p_uid);
  update public.players set unlock_games=p_games, unlock_shop=p_shop where uid=p_uid;
end $$;

create or replace function public.admin_dm(p_uid uuid, p_body text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.ensure_player(p_uid);
  insert into public.inbox(uid,body) values (p_uid,left(p_body,1000));
end $$;

-- настоящий бан: auth не даст ни войти, ни обновить сессию
create or replace function public.admin_ban(p_uid uuid, p_on boolean, p_reason text default '')
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if coalesce((select (raw_app_meta_data->>'dev')::boolean from auth.users where id=p_uid),false) then raise exception 'admin'; end if;
  perform public.ensure_player(p_uid);
  update public.players set banned=p_on, ban_reason=case when p_on then left(coalesce(p_reason,''),200) else '' end where uid=p_uid;
  update auth.users set banned_until = case when p_on then 'infinity'::timestamptz else null end where id=p_uid;
end $$;

-- вход админа в чужой аккаунт: на время подставляется временный пароль, прежний хеш хранится и возвращается
create table if not exists public.impersonation(uid uuid primary key, old_hash text not null, created timestamptz not null default now());
alter table public.impersonation enable row level security;

create or replace function public.admin_restore() returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update auth.users u set encrypted_password=i.old_hash from public.impersonation i where u.id=i.uid;
  delete from public.impersonation;
end $$;

create or replace function public.admin_impersonate(p_uid uuid) returns jsonb language plpgsql security definer set search_path = public, auth, extensions as $$
declare em text; oh text; pw text; nm text; dv boolean;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select email, encrypted_password, raw_user_meta_data->>'name', coalesce((raw_app_meta_data->>'dev')::boolean,false) into em, oh, nm, dv from auth.users where id=p_uid;
  if em is null then raise exception 'not found'; end if;
  if dv then raise exception 'admin'; end if;
  insert into public.impersonation(uid,old_hash) values (p_uid,oh) on conflict (uid) do nothing;
  pw := encode(gen_random_bytes(12),'hex');
  update auth.users set encrypted_password=crypt(pw,gen_salt('bf')) where id=p_uid;
  return jsonb_build_object('email',em,'pw',pw,'name',nm);
end $$;

create or replace function public.admin_news_add(p_title text, p_body text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  insert into public.news(title,body) values (left(p_title,120),left(coalesce(p_body,''),2000));
end $$;

create or replace function public.admin_news_del(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  delete from public.news where id=p_id;
end $$;

create or replace function public.admin_daily_set(p_cfg jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  insert into public.daily_cfg(id,cfg) values (1,coalesce(p_cfg,'{}')) on conflict (id) do update set cfg=excluded.cfg;
end $$;
revoke all on function public.admin_daily_set(jsonb) from public, anon;
grant execute on function public.admin_daily_set(jsonb) to authenticated;

revoke all on function public.ensure_player(uuid) from public, anon, authenticated;
revoke all on function public.me_sync(text,int,int,int), public.inbox_read(), public.admin_players(), public.admin_give(uuid,text,int,text), public.admin_give_all(text,int,text),
  public.admin_unlock(uuid,boolean,boolean), public.admin_dm(uuid,text), public.admin_ban(uuid,boolean,text), public.admin_news_add(text,text), public.admin_news_del(bigint), public.admin_restore(), public.admin_impersonate(uuid), public.admin_inbox(uuid) from public, anon;
grant execute on function public.me_sync(text,int,int,int), public.inbox_read(), public.admin_players(), public.admin_give(uuid,text,int,text), public.admin_give_all(text,int,text),
  public.admin_unlock(uuid,boolean,boolean), public.admin_dm(uuid,text), public.admin_ban(uuid,boolean,text), public.admin_news_add(text,text), public.admin_news_del(bigint), public.admin_restore(), public.admin_impersonate(uuid), public.admin_inbox(uuid) to authenticated;
