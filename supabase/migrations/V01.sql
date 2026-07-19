create table public.income_sources (
    id uuid primary key default gen_random_uuid (),
    user_id uuid references auth.users (id) on delete set null default auth.uid (),
    created_at timestamptz not null default now(),
    name text not null,
    amount_cents bigint not null default 0,
    kind text not null check (
        kind in (
            'formal_clt',
            'informal',
            'benefit'
        )
    ),
    active boolean not null default true
);

create table public.expenses (
    id uuid primary key default gen_random_uuid (),
    user_id uuid references auth.users (id) on delete set null default auth.uid (),
    created_at timestamptz not null default now(),
    name text not null,
    category text not null check (
        category in (
            'housing',
            'water',
            'electricity',
            'internet',
            'phone',
            'groceries',
            'transport',
            'health',
            'education',
            'leisure',
            'subscriptions',
            'insurance',
            'taxes',
            'credit_card',
            'loan_payroll',
            'loan_personal',
            'financing',
            'other'
        )
    ),
    -- recorrente: valor mensal. parcelada: valor de cada parcela.
    amount_cents bigint not null default 0,
    is_installment boolean not null default false,
    installments_total int not null default 0 check (installments_total >= 0),
    start_month date,
    is_estimate boolean not null default false,
    active boolean not null default true,
    -- parcelada exige nº de parcelas e mês de início (dia 1)
    constraint expenses_installment_fields check (
        is_installment = false
        or (
            installments_total >= 1
            and start_month is not null
            and extract(
                day
                from start_month
            ) = 1
        )
    )
);

-- parcelas geradas automaticamente a partir da despesa parcelada
create table public.expense_installments (
    id uuid primary key default gen_random_uuid (),
    user_id uuid references auth.users (id) on delete set null default auth.uid (),
    created_at timestamptz not null default now(),
    expense_id uuid not null references public.expenses (id) on delete cascade,
    number int not null check (number >= 1),
    due_month date not null,
    amount_cents bigint not null default 0,
    constraint expense_installments_month_day1 check (
        extract(
            day
            from due_month
        ) = 1
    ),
    constraint expense_installments_unique unique (expense_id, number)
);

create table public.goals (
    id uuid primary key default gen_random_uuid (),
    user_id uuid references auth.users (id) on delete set null default auth.uid (),
    created_at timestamptz not null default now(),
    name text not null,
    kind text not null check (
        kind in (
            'emergency_reserve',
            'house_down_payment'
        )
    ),
    target_cents bigint not null default 0 check (target_cents >= 0),
    current_cents bigint not null default 0 check (current_cents >= 0),
    target_date date,
    notes text
);

create index expense_installments_expense_id_idx on public.expense_installments (expense_id);

create index expense_installments_due_month_idx on public.expense_installments (due_month);

alter table public.income_sources enable row level security;

alter table public.expenses enable row level security;

alter table public.expense_installments enable row level security;

alter table public.goals enable row level security;

-- household: qualquer usuário autenticado acessa todos os registros
create policy income_sources_shared on public.income_sources for all to authenticated using (true)
with
    check (true);

create policy expenses_shared on public.expenses for all to authenticated using (true)
with
    check (true);

create policy expense_installments_shared on public.expense_installments for all to authenticated using (true)
with
    check (true);

create policy goals_shared on public.goals for all to authenticated using (true)
with
    check (true);