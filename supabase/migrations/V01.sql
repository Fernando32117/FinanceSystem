-- Schema v1: income_sources, expenses, debts, credit_card_schedule, goals.
-- Dinheiro em centavos (bigint), taxas em % ao ano (numeric).
-- Dados COMPARTILHADOS: todo usuário autenticado vê/edita tudo (household).
-- user_id = quem cadastrou (auditoria), preenchido por default com auth.uid().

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

create table public.debts (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid references auth.users (id) on delete set null default auth.uid(),
  created_at           timestamptz not null default now(),
  name                 text not null,
  institution          text,
  kind                 text not null check (kind in ('financing', 'consignado', 'credit_card', 'personal_loan')),
  holder               text not null default 'me' check (holder in ('me', 'spouse', 'mother')),
  payment_method       text not null check (payment_method in ('manual_boleto', 'payroll_auto')),
  installment_cents    bigint not null default 0,
  installments_paid    int not null default 0 check (installments_paid >= 0),
  installments_total   int not null default 0 check (installments_total >= 0),
  annual_interest_rate numeric,
  cet_annual           numeric,
  balance_payoff_cents bigint check (balance_payoff_cents is null or balance_payoff_cents >= 0),
  priority             int not null default 0,
  notes                text,
  active               boolean not null default true,
  constraint debts_paid_within_total check (installments_paid <= installments_total)
);

create table public.credit_card_schedule (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  debt_id      uuid not null references public.debts (id) on delete cascade,
  month        date not null,
  amount_cents bigint not null default 0,
  -- 'month' sempre no dia 1; uma fatura por mês por dívida
  constraint credit_card_schedule_month_is_first_day check (extract(day from month) = 1),
  constraint credit_card_schedule_unique_debt_month unique (debt_id, month)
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

create index credit_card_schedule_debt_id_idx on public.credit_card_schedule (debt_id);

alter table public.income_sources enable row level security;
alter table public.expenses enable row level security;
alter table public.debts enable row level security;
alter table public.credit_card_schedule enable row level security;
alter table public.goals enable row level security;

-- household: qualquer usuário autenticado acessa todos os registros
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
