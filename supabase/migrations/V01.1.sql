-- V01.1 — metas: novos tipos, ciclo de vida e historico de aportes

-- tipos novos (entrada_casa vira entrada_imovel); solta o check antigo antes
-- do update, senao ele barra o valor novo
alter table public.metas
drop constraint metas_tipo_check;

update public.metas
set
    tipo = 'entrada_imovel'
where
    tipo = 'entrada_casa';

alter table public.metas
add constraint metas_tipo_check check (
    tipo in (
        'reserva_emergencia',
        'entrada_imovel',
        'quitacao',
        'compra',
        'viagem',
        'outro'
    )
);

-- ciclo de vida (atrasada/em risco sao derivadas na app, nao gravadas)
alter table public.metas
add column status text not null default 'ativa' check (
    status in (
        'ativa',
        'pausada',
        'concluida',
        'arquivada'
    )
),
add column concluida_em timestamptz;

-- historico de aportes (negativo = retirada)
create table public.meta_aportes (
    id uuid primary key default gen_random_uuid (),
    usuario_id uuid references auth.users (id) on delete set null default auth.uid (),
    criado_em timestamptz not null default now(),
    meta_id uuid not null references public.metas (id) on delete cascade,
    mes date not null,
    valor_centavos bigint not null default 0,
    constraint meta_aportes_mes_dia1 check (
        extract(
            day
            from mes
        ) = 1
    )
);

create index meta_aportes_meta_id_idx on public.meta_aportes (meta_id);

create index meta_aportes_mes_idx on public.meta_aportes (mes);

-- preserva saldo ja digitado como aporte inicial e aposenta a coluna
insert into
    public.meta_aportes (meta_id, mes, valor_centavos)
select id, date_trunc('month', now())::date, atual_centavos
from public.metas
where
    atual_centavos > 0;

alter table public.metas
drop column atual_centavos;

alter table public.meta_aportes enable row level security;

create policy meta_aportes_compartilhado on public.meta_aportes for all to authenticated using (true)
with
    check (true);
