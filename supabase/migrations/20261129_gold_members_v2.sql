-- 금값 도우미 2차 회원 연동 (moaguide). 추가만 하는 변경: 새 테이블·정책·함수.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text check (nickname is null or char_length(nickname) <= 40),
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.gold_holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id text not null check (char_length(client_id) between 1 and 64),
  purity text not null check (purity in ('24k','18k','14k')),
  product_type text check (product_type is null or char_length(product_type) <= 20),
  label text check (label is null or char_length(label) <= 40),
  weight numeric not null check (weight > 0),
  weight_unit text not null check (weight_unit in ('don','g')),
  weight_g numeric(10,3) not null check (weight_g > 0),
  quantity integer not null check (quantity > 0 and quantity <= 999),
  manual_price numeric check (manual_price is null or manual_price > 0),
  purchase_price_krw bigint check (purchase_price_krw is null or purchase_price_krw >= 0),
  purchase_date date,
  memo text check (memo is null or char_length(memo) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists gold_holdings_user_idx on public.gold_holdings(user_id);

alter table public.profiles enable row level security;
alter table public.gold_holdings enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "gold_holdings_select_own" on public.gold_holdings for select to authenticated using (user_id = (select auth.uid()));
create policy "gold_holdings_insert_own" on public.gold_holdings for insert to authenticated with check (user_id = (select auth.uid()));
create policy "gold_holdings_update_own" on public.gold_holdings for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "gold_holdings_delete_own" on public.gold_holdings for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.profiles, public.gold_holdings from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.gold_holdings to authenticated;

create or replace function public.gold_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.gold_touch_updated_at();
create trigger gold_holdings_touch before update on public.gold_holdings for each row execute function public.gold_touch_updated_at();

-- 첫 로그인 이전: 한 트랜잭션 일괄 등록. 같은 (user_id, client_id)가 있으면 서버 쪽을 유지(server wins).
create or replace function public.import_gold_holdings(items jsonb)
returns table (inserted integer, skipped integer)
language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); total integer; ins integer;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  if jsonb_typeof(items) <> 'array' then raise exception 'items must be an array'; end if;
  total := jsonb_array_length(items);
  if total > 50 then raise exception 'too many items (max 50)'; end if;
  insert into public.profiles (id) values (uid) on conflict (id) do nothing;
  with src as (
    select * from jsonb_to_recordset(items) as x(
      client_id text, purity text, product_type text, label text, weight numeric, weight_unit text,
      weight_g numeric, quantity integer, manual_price numeric)
  ), ins_rows as (
    insert into public.gold_holdings (user_id, client_id, purity, product_type, label, weight, weight_unit, weight_g, quantity, manual_price)
    select uid, client_id, purity, product_type, nullif(label, ''), weight, weight_unit, round(weight_g, 3), quantity, manual_price from src
    on conflict (user_id, client_id) do nothing
    returning 1
  ) select count(*) into ins from ins_rows;
  return query select ins, total - ins;
end $$;
revoke all on function public.import_gold_holdings(jsonb) from public, anon;
grant execute on function public.import_gold_holdings(jsonb) to authenticated;
