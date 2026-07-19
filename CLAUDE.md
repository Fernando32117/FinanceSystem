# CLAUDE.md — Finances (sistema financeiro pessoal do Fernando)

Contexto e regras para o Claude Code trabalhar neste repositório. Leia isto antes de gerar qualquer código.

---

## 0. Revisão (2026-07-16) — ressalvas que sobrescrevem o que vier abaixo

- **Multi-user, não single-user.** Depois de pronto vou dar acesso à minha esposa. **Login por e-mail + senha** (`signInWithPassword`), sem magic link. Há uma aba **Usuários** (`/usuarios`) com CRUD (criar/editar/excluir) via **service_role no servidor** (`SUPABASE_SERVICE_ROLE_KEY` no `.env`, nunca no client).
- **Dados são COMPARTILHADOS (household).** O RLS é `to authenticated using (true)`: todo usuário logado vê e edita **todos** os registros (as despesas/dívidas/metas são do casal). `user_id` é só "quem cadastrou" (auditoria), preenchido por `default auth.uid()`, `on delete set null` (excluir uma conta não apaga os lançamentos dela). **Todas as tabelas de dados seguem esse modelo — não filtrar por `user_id = auth.uid()`.**
- **A aba Usuários ainda não tem papel/admin** — qualquer usuário logado consegue gerenciar usuários (só não dá pra excluir a própria conta) e ver/editar todos os dados financeiros. Como só eu e minha esposa teremos conta, tudo bem por ora; endurecer se abrir pra terceiros.
- **Dívidas ficaram FORA da v1.** Ter "Despesas" e "Dívidas" como abas separadas ficou ambíguo (parcela de financiamento é uma saída mensal como qualquer outra). Por ora **tudo que sai é despesa**. Foram removidos: aba/telas de dívidas, tabelas `debts` e `credit_card_schedule`, cronograma do cartão, ordenação avalanche e simulador de amortização. As seções §4 e §5 abaixo que falam de dívidas/cartão/amortização **não valem para a v1** — servem de referência se eu reintroduzir isso depois.
- **Escopo da v1:** Entradas, Despesas, Metas, Fluxo, Dashboard e Usuários. Prioridade é subir no ar rápido.
- **SQL da v1 num arquivo só:** `supabase/migrations/V01.sql` (income_sources, expenses, goals). Não espalhar em vários arquivos nesta fase.
- **Comentários mínimos.** Só o essencial, de preferência em 1 linha. Nada de JSDoc verboso nem blocos grandes de teste comentados no código.

---

## 1. O que é este projeto

Um sistema financeiro pessoal, single-user (só eu uso), para **reorganizar dívidas, projetar o fluxo de caixa e acompanhar metas** (reserva de emergência e, no horizonte de ~3 anos, entrada de um terreno + construção via Caixa).

Não é um app genérico de "controle de gastos". Ele modela a **minha realidade específica**: múltiplas fontes de renda (formal + informal), empréstimos consignados em folha, um cartão de crédito com cronograma de faturas decrescente, e um financiamento de carro que está no nome da minha mãe mas é meu. As regras de negócio abaixo refletem isso.

**O sistema nasce vazio.** Não faça seed com dados meus. Eu vou preenchendo tudo gradualmente pela interface. Então **cada entidade tem uma tela de CRUD** (criar / editar / excluir) com os **campos específicos daquela entidade** (uma despesa tem valor e categoria; um empréstimo tem quantidade de parcelas e taxa; uma entrada tem tipo e se conta como renda comprovável). Toda listagem começa com **empty state** que me convida a cadastrar o primeiro registro, e todas as telas calculadas (dashboard, fluxo) precisam funcionar com zero dados — sem `NaN`, sem divisão por zero, sem quebrar.

Prioridade: clareza e corretude dos números > features. É melhor uma tela simples com o valor certo do que um dashboard bonito com centavo errado.

---

## 2. Stack e versões

- **Next.js** (App Router, Server Components) + **TypeScript** (strict).
- **Tailwind CSS v4** (config CSS-first via `@theme` no `globals.css`; **não** existe `tailwind.config.js`).
- **shadcn/ui** (estilo `new-york`, base color `neutral`, ícones `lucide-react`). Componentes são copiados pro repo em `components/ui` — pode editar à vontade.
- **Supabase**: Postgres + Auth + RLS. Cliente via **`@supabase/ssr`** (nunca os `auth-helpers` antigos).
- **react-hook-form + zod** para formulários e validação.
- **recharts** para gráficos (projeção de fluxo de caixa).
- **date-fns** para datas (timezone `America/Sao_Paulo`).
- **next-themes** para dark mode (com `suppressHydrationWarning` no `<html>`).

Sempre use as versões mais recentes estáveis; se algo divergir da doc oficial, siga a doc oficial e me avise no resumo.

---

## 3. Regras inegociáveis de dinheiro

1. **Todo valor monetário é `bigint` em centavos** no banco (`amount_cents`), nunca `float`/`numeric` com casas decimais para dinheiro. Cálculos em inteiro; divide por 100 só na hora de exibir.
2. **Formatação** sempre com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`. Centralize num helper `formatBRL(cents: number)`.
3. **Taxas de juros** guardadas como `numeric` em % ao ano (ex.: `25.07`). Derive a taxa mensal quando precisar: `iMensal = (1 + anual/100) ** (1/12) - 1`.
4. Nunca arredonde no meio de uma conta encadeada; arredonde só no final, para centavo.

---

## 4. Modelo de dados (Supabase)

Todas as tabelas têm `id uuid pk default gen_random_uuid()`, `user_id uuid references auth.users` e `created_at timestamptz default now()`. **RLS ligado em todas**, com policy `user_id = auth.uid()` para select/insert/update/delete.

- **income_sources**: `name`, `amount_cents bigint`, `kind` (`'formal_clt' | 'informal' | 'benefit'`), `counts_for_credit boolean`, `active boolean`.
  - `informal` e `benefit` têm `counts_for_credit = false` (não entram na análise de crédito da Caixa).
- **expenses**: `name`, `amount_cents bigint`, `category` (`'housing' | 'utilities' | 'transport' | 'insurance' | 'variable' | 'other'`), `is_estimate boolean`, `active boolean`.
- **debts**: `name`, `institution`, `kind` (`'financing' | 'consignado' | 'credit_card' | 'personal_loan'`), `holder` (`'me' | 'spouse' | 'mother'`), `payment_method` (`'manual_boleto' | 'payroll_auto'`), `installment_cents bigint`, `installments_paid int`, `installments_total int`, `annual_interest_rate numeric` (nullable), `cet_annual numeric` (nullable), `balance_payoff_cents bigint` (nullable, saldo de quitação à vista), `priority int`, `notes text`, `active boolean`.
  - Derivados (computados na app, não colunas): `installments_remaining = total - paid`; `total_if_finished_cents = installment_cents * installments_remaining`.
- **credit_card_schedule**: `debt_id uuid references debts`, `month date` (sempre dia 1), `amount_cents bigint`. É o cronograma decrescente das faturas conhecidas do cartão.
- **goals**: `name`, `kind` (`'emergency_reserve' | 'house_down_payment'`), `target_cents bigint`, `current_cents bigint`, `target_date date` (nullable), `notes`.
- **transactions** (fase 2, opcional): `date date`, `description`, `amount_cents bigint` (com sinal), `kind` (`'income' | 'expense' | 'debt_payment' | 'goal_contribution'`), `related_debt_id` (nullable), `related_goal_id` (nullable).

---

## 5. Regras de negócio (o coração do sistema)

- **Ordem de ataque das dívidas (avalanche):** sempre da maior taxa efetiva para a menor. Na minha realidade: **1º cartão de crédito** (rotativo/atraso = crédito mais caro que existe), **2º o carro** (25,07% a.a., CET 34,68%), e **por último os consignados** (juro baixo, descontados em folha). O dashboard deve deixar essa ordem explícita.
- **Cartão x consignado — risco de atraso:** dívidas com `payment_method = 'manual_boleto'` (cartão e o carnê do carro) podem atrasar e devem gerar **alerta de vencimento**. As `payroll_auto` (consignados) nunca atrasam — não alertar nem priorizar.
- **Simulador de amortização** (principalmente do carro): dado `balance_payoff_cents`, `installment_cents` e a taxa mensal, calcular o nº de parcelas restantes por
  `n = -ln(1 - (saldo * i) / PMT) / ln(1 + i)`.
  Ao aplicar um aporte extra (reduzindo o saldo), recalcular `n` e mostrar **quantas parcelas somem, quanto de juros economiza e a nova data de quitação**. Sempre assumir amortização que **reduz o prazo**, não a parcela. Incluir uma nota fixa: *"Peça ao banco o abatimento proporcional dos juros — direito garantido pelo art. 52, §2º do CDC."*
- **Projeção de fluxo de caixa (12+ meses):** para cada mês, `sobra = renda_total − (gastos_fixos + variáveis) − parcelas_de_dívidas_ativas_naquele_mês − fatura_do_cartão_daquele_mês`. Uma dívida deixa de entrar quando `installments_remaining` chega a zero naquele mês. O cartão vem do `credit_card_schedule` (e zera quando acabam as parcelas conhecidas, assumindo que não gero novas compras).
- **Renda "por fora":** entra no caixa real, mas é marcada `counts_for_credit = false`. Em qualquer tela ligada ao objetivo da casa, mostrar **renda comprovável** (só a formal) separada da renda total.
- **Metas:** reserva mínima primeiro, depois entrada da casa — os alvos são definidos por mim na tela, sem valores fixos no código. Barra de progresso = `current_cents / target_cents` (protegida contra `target = 0`).

---

## 6. Arquitetura e convenções

- **App Router.** Server Components por padrão; `"use client"` só onde há interatividade (forms, gráficos, botões com estado).
- **Mutations via Server Actions** (`app/actions/*.ts`), sempre validando input com zod antes de tocar no banco. Nada de rota de API só pra CRUD interno.
- **Supabase clients** separados:
  - `lib/supabase/server.ts` → `createServerClient` (`@supabase/ssr`, lê cookies) para Server Components e Actions.
  - `lib/supabase/client.ts` → `createBrowserClient` para componentes client.
- **Nunca** exponha a `service_role key` no client. Só `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` vão pro browser.
- **Tipos:** gere os tipos do banco (`supabase gen types typescript`) em `lib/database.types.ts` e use-os nos clients.
- **Camada de dados** em `lib/queries/*.ts` (leituras) — funções puras que recebem o supabase client e retornam dados já tipados e em formato de domínio.
- Componentes de UI em `components/`, os do shadcn em `components/ui/`, os de domínio em `components/finance/`.

### Estrutura de pastas
```
app/
  (auth)/login/
  (app)/
    dashboard/
    dividas/
    fluxo/
    metas/
    layout.tsx        # layout protegido (checa sessão)
  actions/
  globals.css
components/
  ui/                 # shadcn
  finance/            # domínio (DebtCard, CashflowChart, GoalProgress...)
lib/
  supabase/ {server,client}.ts
  queries/
  money.ts            # formatBRL, parseBRL, helpers de centavos
  finance/            # amortização, projeção de fluxo, ordenação avalanche
  database.types.ts
supabase/
  migrations/
  seed.sql
```

---

## 7. UI/UX

- **Use a minha skill de UI/UX ("ui ux pro max") para toda a camada visual** — invoque-a antes de construir qualquer tela.
- Dark mode por padrão, com toggle. Densidade de "painel financeiro": números grandes e legíveis, cor semântica (verde = sobra/positivo, vermelho = falta/dívida cara, âmbar = atenção/vencimento próximo).
- Mobile-first (vou consultar bastante no celular). Tabelas viram cards no mobile.
- Sem `<form>` que dá full reload; use handlers e Server Actions. Estados de loading e empty state em toda listagem.
- Acessível: componentes shadcn/Radix já ajudam; mantenha labels e foco.

---

## 8. Comandos

```bash
npm run dev            # desenvolvimento
npm run build          # build de produção
npm run lint
npx shadcn@latest add <componente>
npx supabase gen types typescript --local > lib/database.types.ts
```

---

## 9. O que NÃO fazer

- Não usar `localStorage`/`sessionStorage` para dados que deveriam estar no Supabase.
- Não guardar dinheiro como float, nem formatar valor "na mão" (sempre `formatBRL`).
- Não colocar a `service_role key` no client nem commitar `.env`.
- Não criar dependência nova sem necessidade — prefira o que já está na stack.
- Não implementar o app inteiro num prompt só. Uma feature por vez, com commit no meio (ver `PROMPTS.md`).
- Ao mexer em cálculo financeiro, escreva 2–3 casos de teste primeiro e confira o resultado antes de sair construindo em cima.

---

## Nota do scaffold (Next.js 16)

O `create-next-app` gerou um `AGENTS.md` com uma regra própria: *"esta versão do Next.js tem breaking changes — leia a doc em `node_modules/next/dist/docs/` antes de escrever código"*. Vale seguir. O import abaixo puxa esse conteúdo para cá.

@AGENTS.md
