-- Schema v1: income_sources, expenses, goals.
-- Dinheiro em centavos (bigint). Dados COMPARTILHADOS: todo usuário autenticado
-- vê/edita tudo. user_id = quem cadastrou (auditoria), default auth.uid().

-- Rodar do zero: descomente as 3 linhas abaixo para apagar tudo antes.
-- drop table if exists public.goals cascade;
-- drop table if exists public.expenses cascade;
-- drop table if exists public.income_sources cascade;

create table public.income_sources (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  name              text not null,
  amount_cents      bigint not null default 0,
  kind              text not null check (kind in ('formal_clt', 'informal', 'benefit')),
  counts_for_credit boolean not null default false,
  active            boolean not null default true,
  -- só renda formal pode contar para crédito
  constraint income_sources_credit_only_formal
    check (counts_for_credit = false or kind = 'formal_clt')
);

create table public.expenses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  name         text not null,
  amount_cents bigint not null default 0,
  category     text not null check (category in ('housing', 'utilities', 'transport', 'insurance', 'variable', 'other')),
  is_estimate  boolean not null default false,
  active       boolean not null default true
);

create table public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  name          text not null,
  kind          text not null check (kind in ('emergency_reserve', 'house_down_payment')),
  target_cents  bigint not null default 0 check (target_cents >= 0),
  current_cents bigint not null default 0 check (current_cents >= 0),
  target_date   date,
  notes         text
);

alter table public.income_sources enable row level security;
alter table public.expenses enable row level security;
alter table public.goals enable row level security;

-- household: qualquer usuário autenticado acessa todos os registros
create policy income_sources_shared on public.income_sources
  for all to authenticated using (true) with check (true);
create policy expenses_shared on public.expenses
  for all to authenticated using (true) with check (true);
create policy goals_shared on public.goals
  for all to authenticated using (true) with check (true);
