create table public.entradas (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    nome text not null,
    tipo text not null check (
        tipo in (
            'clt',
            'informal',
            'beneficio'
        )
    ),
    recorrente boolean not null default true,
    ativo boolean not null default true
);

-- linha do tempo de valores da entrada (vigencias)
create table public.entrada_valores (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    entrada_id uuid not null references public.entradas (id) on delete cascade,
    mes date not null,
    valor_centavos bigint not null default 0,
    constraint entrada_valores_mes_dia1 check (
        extract(
            day
            from mes
        ) = 1
    ),
    constraint entrada_valores_unico unique (entrada_id, mes)
);

create table public.despesas (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    nome text not null,
    categoria text not null check (
        categoria in (
            'moradia',
            'agua',
            'luz',
            'internet',
            'telefone',
            'mercado',
            'transporte',
            'saude',
            'educacao',
            'lazer',
            'assinaturas',
            'seguro',
            'impostos',
            'cartao_credito',
            'emprestimo_consignado',
            'emprestimo_pessoal',
            'financiamento',
            'outros'
        )
    ),
    tipo text not null default 'recorrente' check (
        tipo in (
            'recorrente',
            'parcelada',
            'variavel'
        )
    ),
    valor_centavos bigint not null default 0,
    total_parcelas int not null default 0 check (total_parcelas >= 0),
    mes_inicio date,
    vigencia_inicio date,
    vigencia_fim date,
    estimativa boolean not null default false,
    constraint despesas_parcelada_campos check (
        tipo <> 'parcelada'
        or (
            total_parcelas >= 1
            and mes_inicio is not null
            and extract(
                day
                from mes_inicio
            ) = 1
        )
    ),
    constraint despesas_vigencia_dia1 check (
        (
            vigencia_inicio is null
            or extract(
                day
                from vigencia_inicio
            ) = 1
        )
        and (
            vigencia_fim is null
            or extract(
                day
                from vigencia_fim
            ) = 1
        )
    ),
    constraint despesas_vigencia_ordem check (
        vigencia_inicio is null
        or vigencia_fim is null
        or vigencia_fim >= vigencia_inicio
    )
);

-- parcelas geradas automaticamente (despesa parcelada)
create table public.despesa_parcelas (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    despesa_id uuid not null references public.despesas (id) on delete cascade,
    numero int not null check (numero >= 1),
    mes_referencia date not null,
    valor_centavos bigint not null default 0,
    constraint despesa_parcelas_mes_dia1 check (
        extract(
            day
            from mes_referencia
        ) = 1
    ),
    constraint despesa_parcelas_unico unique (despesa_id, numero)
);

-- valores lancados por mes
create table public.despesa_valores (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    despesa_id uuid not null references public.despesas (id) on delete cascade,
    mes date not null,
    valor_centavos bigint not null default 0,
    constraint despesa_valores_mes_dia1 check (
        extract(
            day
            from mes
        ) = 1
    ),
    constraint despesa_valores_unico unique (despesa_id, mes)
);

create table public.metas (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    nome text not null,
    tipo text not null check (
        tipo in (
            'reserva_emergencia',
            'entrada_casa'
        )
    ),
    alvo_centavos bigint not null default 0 check (alvo_centavos >= 0),
    atual_centavos bigint not null default 0 check (atual_centavos >= 0),
    data_alvo date,
    observacoes text
);

create index entrada_valores_entrada_id_idx on public.entrada_valores (entrada_id);

create index entrada_valores_mes_idx on public.entrada_valores (mes);

create index despesa_parcelas_despesa_id_idx on public.despesa_parcelas (despesa_id);

create index despesa_parcelas_mes_idx on public.despesa_parcelas (mes_referencia);

create index despesa_valores_despesa_id_idx on public.despesa_valores (despesa_id);

create index despesa_valores_mes_idx on public.despesa_valores (mes);

alter table public.entradas enable row level security;

alter table public.entrada_valores enable row level security;

alter table public.despesas enable row level security;

alter table public.despesa_parcelas enable row level security;

alter table public.despesa_valores enable row level security;

alter table public.metas enable row level security;

-- household: qualquer usuario autenticado acessa todos os registros
create policy entradas_compartilhado on public.entradas for all to authenticated using (true)
with
    check (true);

create policy entrada_valores_compartilhado on public.entrada_valores for all to authenticated using (true)
with
    check (true);

create policy despesas_compartilhado on public.despesas for all to authenticated using (true)
with
    check (true);

create policy despesa_parcelas_compartilhado on public.despesa_parcelas for all to authenticated using (true)
with
    check (true);

create policy despesa_valores_compartilhado on public.despesa_valores for all to authenticated using (true)
with
    check (true);

create policy metas_compartilhado on public.metas for all to authenticated using (true)
with
    check (true);