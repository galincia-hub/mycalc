-- 금값 도우미: 산 시기/받은 시기(연도) 이전 지원. 추가만 하는 변경.
-- gold_holdings.purchase_date(date, null 허용)는 20261129 마이그레이션에 이미 있음. 새 컬럼 없음.
-- import_gold_holdings가 purchase_date를 받아 넣도록 함수만 교체. purchase_date가 없는 예전 항목은 null로 들어감.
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
      weight_g numeric, quantity integer, manual_price numeric, purchase_date date)
  ), ins_rows as (
    insert into public.gold_holdings (user_id, client_id, purity, product_type, label, weight, weight_unit, weight_g, quantity, manual_price, purchase_date)
    select uid, client_id, purity, product_type, nullif(label, ''), weight, weight_unit, round(weight_g, 3), quantity, manual_price, purchase_date from src
    on conflict (user_id, client_id) do nothing
    returning 1
  ) select count(*) into ins from ins_rows;
  return query select ins, total - ins;
end $$;
revoke all on function public.import_gold_holdings(jsonb) from public, anon;
grant execute on function public.import_gold_holdings(jsonb) to authenticated;
