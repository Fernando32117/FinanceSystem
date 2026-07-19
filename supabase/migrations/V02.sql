-- V02: corrige bancos que receberam a V01 antiga (user_id NOT NULL + RLS por dono).
-- Deixa user_id como auditoria (nullable, default auth.uid(), on delete set null)
-- e troca o RLS para household (todo autenticado vê/edita tudo).
-- Idempotente: pode rodar de novo sem quebrar.

do $$
declare
  t text;
  tables text[] := array['income_sources','expenses','debts','credit_card_schedule','goals'];
begin
  foreach t in array tables loop
    execute format('alter table public.%I alter column user_id drop not null', t);
    execute format('alter table public.%I alter column user_id set default auth.uid()', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_user_id_fkey');
    execute format(
      'alter table public.%I add constraint %I foreign key (user_id) references auth.users (id) on delete set null',
      t, t || '_user_id_fkey'
    );
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- remove qualquer policy antiga dessas tabelas, seja qual for o nome
do $$
declare r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('income_sources','expenses','debts','credit_card_schedule','goals')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy income_sources_shared on public.income_sources
  for all to authenticated using (true) with check (true);
create policy expenses_shared on public.expenses
  for all to authenticated using (true) with check (true);
create policy debts_shared on public.debts
  for all to authenticated using (true) with check (true);
create policy credit_card_schedule_shared on public.credit_card_schedule
  for all to authenticated using (true) with check (true);
create policy goals_shared on public.goals
  for all to authenticated using (true) with check (true);
