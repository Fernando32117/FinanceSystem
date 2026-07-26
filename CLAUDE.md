# CLAUDE.md — Finances (sistema financeiro pessoal do Fernando)

Contexto e regras para o Claude Code trabalhar neste repositório. Leia isto antes de gerar qualquer código. Revisado em 2026-07-26 para refletir o sistema como ele **é** — o schema real está em `supabase/migrations/`.

---

## 1. O que é este projeto

Sistema financeiro do casal (eu e minha esposa) para **organizar o mês, projetar o fluxo de caixa e acompanhar metas** (reserva de emergência e, no horizonte de ~3 anos, entrada de um terreno + construção via Caixa).

Não é um app genérico de "controle de gastos". Ele modela a **minha realidade específica**: múltiplas fontes de renda (formal + informal), consignados em folha, financiamentos com fim conhecido. Regras que nascem disso:

- **Renda "por fora"** entra no caixa real, mas é marcada (`tipo != 'clt'`) e **não conta como renda comprovável** — em qualquer tela ligada ao objetivo do imóvel, a renda comprovável (só CLT) aparece separada da renda total.
- **Tudo que sai é despesa.** Não existe aba "Dívidas" — parcela de financiamento é uma saída mensal como outra qualquer, modelada como despesa parcelada. As categorias de crédito (`cartao_credito`, `emprestimo_*`, `financiamento`) são a base da "ordem de ataque" no dashboard.
- **O sistema nasce vazio.** Sem seed de produção; tudo entra pela interface. Toda listagem tem empty state; toda tela calculada funciona com zero dados — sem `NaN`, sem divisão por zero.

Prioridade: clareza e corretude dos números > features. Melhor tela simples com valor certo do que dashboard bonito com centavo errado.

## 2. Multi-user (household)

- **Login por e-mail + senha** (`signInWithPassword`), sem magic link. Aba **Usuários** (`/usuarios`) com CRUD via **service_role só no servidor** (`SUPABASE_SERVICE_ROLE_KEY` no `.env`, nunca no client).
- **Dados compartilhados.** RLS de todas as tabelas é `to authenticated using (true)`: todo usuário logado vê e edita tudo. `usuario_id` é só auditoria (`default auth.uid()`, `on delete set null`). **Nunca filtrar por `usuario_id = auth.uid()`.**
- Sem papéis/admin por ora (só nós dois temos conta). Endurecer se abrir pra terceiros.

## 3. Stack

- **Next.js 16** (App Router, Server Components, Turbopack) + **TypeScript** strict.
- **Tailwind CSS v4** (config CSS-first via `@theme` no `globals.css`; não existe `tailwind.config.js`). Tokens semânticos: `--success`, `--warning`, `--destructive`, `--gold` (acento da marca), `--chart-N`; utilitários próprios `.card-stat`, `.row-gold`, `.edge-gold`.
- **shadcn/ui** (`new-york`, ícones `lucide-react`) copiado em `components/ui` — pode editar.
- **Supabase** (Postgres + Auth + RLS) via **`@supabase/ssr`** (nunca os auth-helpers antigos).
- **react-hook-form + zod** (schemas centralizados em `lib/schemas.ts`).
- **recharts** para gráficos; **date-fns** disponível; **next-themes** (dark por padrão).

## 4. Regras inegociáveis de dinheiro

1. **Todo valor monetário é `bigint` em centavos** (`*_centavos`). Cálculo em inteiro; divide por 100 só na exibição.
2. **Formatação** sempre via `formatBRL(cents)` de `lib/money.ts` (nunca formatar na mão). Entrada de valores via `<MoneyInput>` (digita em reais, emite centavos).
3. Nunca arredonde no meio de conta encadeada; só no final, para centavo.
4. **Ao mexer em cálculo financeiro: escreva os casos de teste primeiro**, rode (`npx tsx` num script de scratch) e só depois construa a UI em cima. As funções de cálculo são puras, em `lib/finance/`, exatamente para serem testáveis.

## 5. Modelo de dados real (Supabase, nomes em português)

Migrations: `supabase/migrations/V01.sql` (base) + `V01.1.sql` (metas v2). Próximas mudanças de schema: novo arquivo `V01.x.sql` — os anteriores já rodaram no banco e não podem ser editados. `supabase/seed.sql` é seed de **teste** (trunca tudo; nunca em produção).

Todas as tabelas: `id uuid pk`, `usuario_id` (auditoria), `criado_em`. Datas de mês são sempre **dia 1** (constraints `_dia1`); no app o mês circula como chave `"YYYY-MM"` (`lib/finance/meses.ts`).

- **entradas**: `nome`, `tipo` (`clt | informal | beneficio`), `recorrente`.
  - **entrada_valores**: linha do tempo de valores (`entrada_id`, `mes`, `valor_centavos`). Recorrente usa o último valor vigente ≤ mês; não-recorrente soma só os lançamentos do mês exato.
- **despesas**: `nome`, `categoria` (18 valores — ver `CATEGORIAS_DESPESA` em `lib/finance/labels.ts`), `tipo` (`recorrente | parcelada | variavel`), `valor_centavos`, `total_parcelas`, `mes_inicio`, `vigencia_inicio/fim`, `estimativa`.
  - **despesa_parcelas**: parcelas geradas da parcelada (regeradas ao salvar).
  - **despesa_valores**: lançamentos mensais da variável (cartão, luz). Mês futuro sem lançamento usa a estimativa; mês atual/passado sem lançamento = 0.
- **metas**: `nome`, `tipo` (`reserva_emergencia | entrada_imovel | quitacao | compra | viagem | outro`), `alvo_centavos`, `data_alvo`, `observacoes`, `status` (`ativa | pausada | concluida | arquivada`), `concluida_em`. **Não existe `atual_centavos`** — o saldo é derivado dos aportes.
  - **meta_aportes**: `meta_id`, `mes`, `valor_centavos` (**negativo = retirada**).
  - Só `reserva_emergencia` e `entrada_imovel` têm comportamento especial (reserva ordena primeiro; imóvel mostra renda comprovável). Os demais tipos são cosméticos.
  - Situações **derivadas, nunca gravadas**: atrasada, em risco, no prazo (`situacaoMeta` em `lib/finance/metas.ts`).

## 6. Camada de cálculo (`lib/finance/`)

Funções puras, testadas antes da UI. Não duplicar essa lógica em componentes:

- `meses.ts` — aritmética de chaves `"YYYY-MM"` (`somarMeses`, `chaveMes`, `formatarMes`).
- `entradas.ts` / `despesas.ts` — valor de cada entidade num mês (vigências, parcelas, estimativas).
- `dashboard.ts` — renda comprovável, despesas por categoria, ordem de ataque (`CATEGORIAS_DIVIDA`: cartão > pessoal > financiamento > consignado), `mesesParaMeta`.
- `metas.ts` — saldo por aportes, progresso (protegido contra alvo 0), aporte mensal necessário, ritmo médio (janela 6m sem diluir iniciante), mês projetado, situação, ordenação.
- `cashflow.ts` — projeção simples usada no dashboard.
- `fluxo.ts` — projeção detalhada da tela de fluxo: decomposição por mês, acumulado, filtro "só comprovável", marcos de alívio (fim de parcelamento/vigência), aportes necessários das metas por mês.

## 7. Arquitetura e convenções

- Server Components por padrão; `"use client"` só nos managers (interatividade). Páginas em `app/(app)/*/page.tsx` só buscam dados (`lib/queries/*.ts`, com `import "server-only"`) e passam pro manager.
- **Mutations via Server Actions** (`app/actions/*.ts`): `requireAuth()` → `schema.safeParse` → Supabase → `revalidatePath`. Retorno padronizado `ActionResult` (`lib/types.ts`). Nada de rota de API pra CRUD interno.
- Supabase clients: `lib/supabase/server.ts` (Server Components/Actions), `client.ts` (browser), `admin.ts` (service_role, só servidor), `auth.ts` (`requireAuth`).
- Labels/enums centralizados em `lib/finance/labels.ts`; schemas zod em `lib/schemas.ts`; types de domínio em `lib/finance/types.ts`.
- **Comentários mínimos** (1 linha quando necessário). Sem JSDoc verboso.

### Estrutura real

```
app/
  (auth)/login/
  (app)/                # layout protegido (checa sessão)
    dashboard/ entradas/ despesas/ metas/ fluxo/ usuarios/
  actions/              # auth, users, entradas, despesas, metas
components/
  ui/                   # shadcn
  finance/              # dashboard, *-manager, filtros, money-input, app-sidebar
lib/
  supabase/ queries/ finance/
  money.ts schemas.ts types.ts database.types.ts
supabase/
  migrations/V01.sql V01.1.sql
  seed.sql              # só banco de teste
```

## 8. UI/UX

- **Invocar a skill "ui ux pro max" antes de construir qualquer tela.** O design system, porém, já existe — seguir os tokens do `globals.css` e os padrões das telas prontas, não inventar outro.
- Padrões estabelecidos (copiar dos managers existentes): header com título + ação primária; cards de stat (`card-stat`); empty state em toda listagem; dialogs de form (react-hook-form + zod + `formNonce` pra resetar); `AlertDialog` de confirmação em exclusão; `toast` (sonner) de sucesso/erro; listas `divide-y` com `row-gold`; tabelas viram cards no mobile (mobile-first — uso muito no celular).
- Cor semântica: verde = positivo/sobra, vermelho = negativo/saída, âmbar = atenção/estimativa, dourado = acento neutro da marca (sparklines, acumulado, progresso).
- Acessível: labels, `aria-label` em botão de ícone, `role="progressbar"`/`aria-expanded` onde couber, `prefers-reduced-motion` respeitado.

## 9. Comandos

```bash
npm run dev
npm run build
npm run lint
npx shadcn@latest add <componente>
npx supabase gen types typescript --local > lib/database.types.ts
npx tsx <script>       # rodar casos de teste de cálculo (scratch)
```

## 10. O que NÃO fazer

- Não usar `localStorage`/`sessionStorage` para dados que deveriam estar no Supabase.
- Não guardar dinheiro como float, nem formatar valor na mão.
- Não colocar a service_role key no client nem commitar `.env`.
- Não criar dependência nova sem necessidade.
- Não editar migrations já rodadas — mudança de schema é arquivo novo `V01.x.sql`.
- Não implementar o app inteiro num prompt só. Uma feature por vez, com commit no meio.

## 11. Fora da v1 (referência futura)

- **Dívidas como entidade própria** (saldo devedor, taxa, CET), cronograma de faturas do cartão, **simulador de amortização** do carro (`n = -ln(1 - (saldo·i)/PMT) / ln(1+i)`, sempre reduzindo prazo; citar art. 52 §2º do CDC). Se voltar, a meta `quitacao` passa a se ligar à dívida real.
- Simulador "e se" no fluxo (despesa/renda hipotética).
- Papéis/admin na aba Usuários.

---

## Nota do scaffold (Next.js 16)

O `create-next-app` gerou um `AGENTS.md` com regra própria: _"esta versão do Next.js tem breaking changes — leia a doc em `node_modules/next/dist/docs/` antes de escrever código"_. Vale seguir. O import abaixo puxa esse conteúdo para cá.

@AGENTS.md
