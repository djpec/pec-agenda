do $$ declare t text; begin
 foreach t in array array['events','quotes','contracts','user_preferences'] loop
  execute format('alter policy artist_access_guard on public.%I using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',t);
 end loop;
end $$;
alter table public.user_preferences add column logo text check (logo is null or (logo like 'data:image/png;base64,%' and octet_length(logo)<=800000));
create table public.artist_agenda_months (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 events jsonb not null check(jsonb_typeof(events)='array' and jsonb_array_length(events)<=100 and octet_length(events::text)<=60000),
 photo text check(photo is null or (photo like 'data:image/jpeg;base64,%' and octet_length(photo)<=1700000)),
 logo text check(logo is null or (logo like 'data:image/png;base64,%' and octet_length(logo)<=800000)),
 primary key(user_id,month)
);
alter table public.artist_agenda_months enable row level security;
revoke all on public.artist_agenda_months from public,anon,authenticated;
grant select on public.artist_agenda_months to anon,authenticated;
grant insert,update,delete on public.artist_agenda_months to authenticated;
create policy month_read on public.artist_agenda_months for select using(true);
create policy month_manage on public.artist_agenda_months for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
insert into public.artist_agenda_months(user_id,month,events)
 select user_id,to_char(day,'YYYY-MM'),jsonb_agg(jsonb_build_object('date',day,'title',title,'place','') order by day)
 from public.member_public_dates group by user_id,to_char(day,'YYYY-MM');
insert into public.events(id,user_id,title,date,time_type,notes,completed,updated_at)
 select id::text,user_id,title,day,'tbd',details,false,created_at from public.member_items where kind='show';
insert into public.quotes(id,user_id,client_name,event_date,total_value,status,payload,created_at,updated_at)
 select id::text,user_id,title,day,amount,'draft',jsonb_build_object('client',title,'eventDate',day,'total',amount::text,'intro',details,'scope','[]'::jsonb,'notes',issuer),created_at,created_at from public.member_items where kind='quote';
insert into public.contracts(id,user_id,client_name,event_date,total_value,status,payload,created_at,updated_at)
 select id::text,user_id,title,day,amount,'draft',jsonb_build_object('clientName',title,'startDate',day,'baseValue',amount::text,'providerName',issuer,'customClause',details),created_at,created_at from public.member_items where kind='contract';
