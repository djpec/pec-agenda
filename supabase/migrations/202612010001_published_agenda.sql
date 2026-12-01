begin;

create table public.published_agenda (
  month text primary key check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  events jsonb not null check (jsonb_typeof(events) = 'array' and jsonb_array_length(events) <= 100 and octet_length(events::text) <= 60000),
  photo text check (photo is null or (photo like 'data:image/jpeg;base64,%' and octet_length(photo) <= 1700000))
);

alter table public.published_agenda enable row level security;
revoke all on public.published_agenda from public, anon, authenticated;
grant select on public.published_agenda to anon, authenticated;
grant insert, update, delete on public.published_agenda to authenticated;

create policy published_agenda_read on public.published_agenda
  for select to anon, authenticated using (true);

-- Only the existing verified owner can edit snapshots. Existing agenda policies are independent.
do $$
declare owner_id uuid;
begin
  select id into strict owner_id from auth.users
    where lower(email) = 'contato@djpec.com' and email_confirmed_at is not null;
  execute format(
    'create policy published_agenda_owner on public.published_agenda for all to authenticated using ((select auth.uid()) = %L::uuid) with check ((select auth.uid()) = %L::uuid)',
    owner_id, owner_id
  );
end $$;

commit;
