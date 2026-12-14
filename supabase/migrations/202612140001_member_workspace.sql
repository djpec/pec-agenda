create table public.receipt_history (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 number text not null, payer text not null, issued_on date not null,
 document jsonb not null check(jsonb_typeof(document)='object'),
 created_at timestamptz not null default now(), primary key(user_id,number)
);
create table public.member_items (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,
 kind text not null check(kind in ('show','quote','contract')), title text not null,
 day date not null, details text not null default '', amount numeric(14,2) not null default 0,
 issuer text not null default '', created_at timestamptz not null default now()
);
create table public.member_public_dates (
 id uuid primary key references public.member_items on delete cascade,
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null, day date not null
);
alter table public.receipt_history enable row level security;
alter table public.member_items enable row level security;
alter table public.member_public_dates enable row level security;
revoke all on public.receipt_history,public.member_items,public.member_public_dates from public,anon,authenticated;
grant select,insert on public.receipt_history to authenticated;
grant select,insert,update,delete on public.member_items to authenticated;
grant select on public.member_public_dates to anon,authenticated;
grant insert,delete on public.member_public_dates to authenticated;
create policy receipts_own on public.receipt_history for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy items_own on public.member_items for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy dates_read on public.member_public_dates for select using(true);
create policy dates_publish on public.member_public_dates for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.member_items i where i.id=member_public_dates.id and i.user_id=(select auth.uid()) and i.kind='show'));
create policy dates_remove on public.member_public_dates for delete to authenticated using(user_id=(select auth.uid()));
create index on public.member_items(user_id,day);
create index on public.member_public_dates(user_id,day);
create index on public.receipt_history(user_id,created_at desc);
