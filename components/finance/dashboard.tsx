"use client";

import * as React from "react";
import {
	Area,
	AreaChart,
	Bar,
	CartesianGrid,
	Cell,
	ComposedChart,
	Line,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import {
	AlertTriangle,
	ArrowDownRight,
	ArrowUpRight,
	CalendarRange,
	CheckCircle2,
	CircleDashed,
	Landmark,
	PiggyBank,
	Target,
	TrendingDown,
	TrendingUp,
	Wallet,
} from "lucide-react";

import {
	despesasPorCategoria,
	dividasAtaque,
	mesesParaMeta,
	rendaComprovavelNoMes,
	totalDividasNoMes,
} from "@/lib/finance/dashboard";
import {
	despesaVigenteNoMes,
	totalDespesasNoMes,
} from "@/lib/finance/despesas";
import { projetarFluxo } from "@/lib/finance/cashflow";
import { totalEntradasNoMes } from "@/lib/finance/entradas";
import { CATEGORIA_DESPESA_LABEL } from "@/lib/finance/labels";
import {
	chaveMes,
	formatarMes,
	mesAtual,
	somarMeses,
} from "@/lib/finance/meses";
import type {
	Despesa,
	DespesaParcela,
	DespesaValor,
	Entrada,
	EntradaValor,
	Meta,
	MetaAporte,
} from "@/lib/finance/types";
import { TIPO_META_LABEL } from "@/lib/finance/labels";
import { atualDaMeta, ordenarMetas } from "@/lib/finance/metas";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { SeletorMes } from "@/components/finance/filtros";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

// Fatias do donut: a cor vem das classes .slice-N do globals (tokens --chart-N).
const SLICE = [
	"slice-1",
	"slice-2",
	"slice-3",
	"slice-4",
	"slice-5",
	"slice-6",
];
const SLICE_DOT = [
	"bg-chart-1",
	"bg-chart-2",
	"bg-chart-3",
	"bg-chart-4",
	"bg-chart-5",
	"bg-chart-6",
];

// Cor do ponto no tooltip, por série.
const SERIE_DOT: Record<string, string> = {
	Entradas: "bg-success",
	Despesas: "bg-destructive",
	Sobra: "bg-gold",
};

function usePrefersReducedMotion() {
	return React.useSyncExternalStore(
		(cb) => {
			const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
			mq.addEventListener("change", cb);
			return () => mq.removeEventListener("change", cb);
		},
		() => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
		() => false,
	);
}

function formatCompactBRL(cents: number): string {
	return new Intl.NumberFormat("pt-BR", {
		notation: "compact",
		style: "currency",
		currency: "BRL",
		maximumFractionDigits: 1,
	}).format((Number.isFinite(cents) ? cents : 0) / 100);
}

function pct(parte: number, total: number): string {
	if (total <= 0) return "—";
	return `${Math.round((parte / total) * 100)}%`;
}

export function Dashboard({
	entradas,
	entradaValores,
	despesas,
	parcelas,
	despesaValores,
	metas,
	aportes,
}: {
	entradas: Entrada[];
	entradaValores: EntradaValor[];
	despesas: Despesa[];
	parcelas: DespesaParcela[];
	despesaValores: DespesaValor[];
	metas: Meta[];
	aportes: MetaAporte[];
}) {
	const [mes, setMes] = React.useState(mesAtual);
	const reduzido = usePrefersReducedMotion();

	const vazio =
		entradas.length === 0 && despesas.length === 0 && metas.length === 0;

	const renda = totalEntradasNoMes(entradas, entradaValores, mes);
	const comprovavel = rendaComprovavelNoMes(entradas, entradaValores, mes);
	const gastos = totalDespesasNoMes(despesas, parcelas, despesaValores, mes);
	const sobra = renda - gastos;
	const dividas = totalDividasNoMes(despesas, parcelas, despesaValores, mes);

	const fluxo = React.useMemo(() => {
		const [ano, m] = chaveMes(mes).split("-").map(Number);
		const inicio = new Date(ano, (m || 1) - 1, 1);
		return projetarFluxo(
			12,
			entradas,
			entradaValores,
			despesas,
			parcelas,
			despesaValores,
			inicio,
		);
	}, [mes, entradas, entradaValores, despesas, parcelas, despesaValores]);

	// Séries dos últimos 6 meses (terminando no mês selecionado) para os sparklines.
	const series = React.useMemo(() => {
		const meses6 = Array.from({ length: 6 }, (_, i) => somarMeses(mes, i - 5));
		const rendaS = meses6.map((m) =>
			totalEntradasNoMes(entradas, entradaValores, m),
		);
		const despesasS = meses6.map((m) =>
			totalDespesasNoMes(despesas, parcelas, despesaValores, m),
		);
		return {
			renda: rendaS,
			despesas: despesasS,
			sobra: rendaS.map((r, i) => r - despesasS[i]),
			dividas: meses6.map((m) =>
				totalDividasNoMes(despesas, parcelas, despesaValores, m),
			),
		};
	}, [mes, entradas, entradaValores, despesas, parcelas, despesaValores]);

	const sobraMedia =
		fluxo.length > 0
			? Math.round(
					fluxo.reduce((s, f) => s + f.sobraCentavos, 0) / fluxo.length,
				)
			: 0;

	const primeiroNegativo = fluxo.find((f) => f.sobraCentavos < 0) ?? null;

	const categorias = despesasPorCategoria(
		despesas,
		parcelas,
		despesaValores,
		mes,
	);
	const dividasLista = dividasAtaque(despesas, parcelas, despesaValores, mes);

	const estimativas = despesas.filter(
		(d) => d.estimativa && despesaVigenteNoMes(d, mes),
	).length;

	const rendaInformal = renda - comprovavel;

	const metasAtivas = ordenarMetas(metas.filter((m) => m.status === "ativa"));

	if (vazio) {
		return (
			<div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
				<Cabecalho mes={mes} setMes={setMes} />
				<div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-20 text-center">
					<div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
						<Wallet className="size-6" />
					</div>
					<p className="text-sm font-medium">Seu painel começa vazio</p>
					<p className="text-muted-foreground max-w-sm text-sm">
						Cadastre suas entradas e despesas para ver renda, sobra do mês,
						projeção de fluxo e o progresso das suas metas aqui.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
			<Cabecalho mes={mes} setMes={setMes} />

			{/* KPIs */}
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<Kpi
					icon={TrendingUp}
					label={`Renda de ${formatarMes(mes)}`}
					value={formatBRL(renda)}
					tone="success"
					hint={`Comprovável ${formatBRL(comprovavel)}`}
					spark={series.renda}
					trend={trendPct(series.renda)}
					goodWhen="up"
				/>
				<Kpi
					icon={TrendingDown}
					label="Despesas do mês"
					value={formatBRL(gastos)}
					tone="danger"
					hint={`${pct(gastos, renda)} da renda`}
					spark={series.despesas}
					trend={trendPct(series.despesas)}
					goodWhen="down"
				/>
				<Kpi
					icon={PiggyBank}
					label="Sobra do mês"
					value={formatBRL(sobra)}
					tone={sobra >= 0 ? "success" : "danger"}
					hint={
						renda > 0
							? `Poupança ${pct(Math.max(sobra, 0), renda)}`
							: "Sem renda no mês"
					}
					spark={series.sobra}
					trend={trendPct(series.sobra)}
					goodWhen="up"
				/>
				<Kpi
					icon={Landmark}
					label="Comprometido com dívidas"
					value={pct(dividas, renda)}
					tone={dividas / Math.max(renda, 1) > 0.4 ? "warning" : "neutral"}
					hint={`${formatBRL(dividas)} em crédito`}
					spark={series.dividas}
					trend={trendPct(series.dividas)}
					goodWhen="down"
				/>
			</div>

			{/* Fluxo + Donut */}
			<div className="grid gap-4 lg:grid-cols-3">
				<Card className="lg:col-span-2">
					<CardContent className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<div>
								<h2 className="font-heading font-medium">Projeção de fluxo</h2>
								<p className="text-muted-foreground text-xs">
									Próximos 12 meses a partir de {formatarMes(mes)}
								</p>
							</div>
							<Legenda />
						</div>
						{renda === 0 && gastos === 0 ? (
							<VazioMini texto="Cadastre entradas e despesas para ver a projeção." />
						) : (
							<FluxoChart data={fluxo} animar={!reduzido} />
						)}
					</CardContent>
				</Card>

				<Card>
					<CardContent className="flex flex-col gap-3">
						<div>
							<h2 className="font-heading font-medium">Onde vai o dinheiro</h2>
							<p className="text-muted-foreground text-xs">
								Despesas de {formatarMes(mes)} por categoria
							</p>
						</div>
						{categorias.length === 0 ? (
							<VazioMini texto="Nenhuma despesa neste mês." />
						) : (
							<DonutCategorias categorias={categorias} animar={!reduzido} />
						)}
					</CardContent>
				</Card>
			</div>

			{/* Metas + Dívidas + Alertas */}
			<div className="grid gap-4 lg:grid-cols-3">
				<Card>
					<CardContent className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Target className="text-muted-foreground size-4" />
							<h2 className="font-heading font-medium">Metas</h2>
						</div>
						{metasAtivas.length === 0 ? (
							<VazioMini texto="Nenhuma meta ativa." />
						) : (
							<div className="flex flex-col gap-4">
								{metasAtivas.map((meta) => (
									<MetaLinha
										key={meta.id}
										meta={meta}
										atual={atualDaMeta(meta.id, aportes)}
										sobraMedia={sobraMedia}
										mes={mes}
									/>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardContent className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Landmark className="text-muted-foreground size-4" />
							<h2 className="font-heading font-medium">Ordem de ataque</h2>
						</div>
						{dividasLista.length === 0 ? (
							<div className="text-muted-foreground flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm">
								<CheckCircle2 className="size-4 text-success" />
								Sem dívidas ativas neste mês.
							</div>
						) : (
							<ol className="flex flex-col gap-2">
								{dividasLista.map((item, i) => (
									<DividaLinha
										key={item.despesa.id}
										item={item}
										posicao={i + 1}
									/>
								))}
							</ol>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardContent className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<AlertTriangle className="text-muted-foreground size-4" />
							<h2 className="font-heading font-medium">Alertas</h2>
						</div>
						<Alertas
							sobra={sobra}
							estimativas={estimativas}
							primeiroNegativo={primeiroNegativo?.mes ?? null}
							rendaInformal={rendaInformal}
							renda={renda}
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}

function Cabecalho({
	mes,
	setMes,
}: {
	mes: string;
	setMes: (m: string) => void;
}) {
	return (
		<div className="flex flex-wrap items-start justify-between gap-3">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
				<p className="text-muted-foreground mt-1 text-sm">
					Visão geral de {formatarMes(mes)} — renda, sobra, fluxo e metas.
				</p>
			</div>
			<SeletorMes mes={mes} onMesChange={setMes} />
		</div>
	);
}

// Só o VALOR carrega semântica; o tile do ícone é sempre dourado (a marca).
const TONE = {
	success: "text-success",
	danger: "text-destructive",
	warning: "text-warning",
	neutral: "text-foreground",
} as const;

// Variação mês-a-mês (último vs penúltimo) em %. null se não dá pra comparar.
function trendPct(serie: number[]): number | null {
	const n = serie.length;
	if (n < 2) return null;
	const anterior = serie[n - 2];
	const atual = serie[n - 1];
	if (anterior === 0) return null;
	return ((atual - anterior) / Math.abs(anterior)) * 100;
}

function Kpi({
	icon: Icon,
	label,
	value,
	hint,
	tone,
	spark,
	trend,
	goodWhen,
}: {
	icon: React.ComponentType<{ className?: string }>;
	label: string;
	value: string;
	hint: string;
	tone: keyof typeof TONE;
	spark: number[];
	trend: number | null;
	goodWhen: "up" | "down";
}) {
	return (
		<Card className="card-stat">
			<CardContent className="flex flex-col gap-3">
				<div className="flex items-start justify-between gap-2">
					<div className="bg-gold/15 text-gold flex size-10 items-center justify-center rounded-xl">
						<Icon className="size-5" />
					</div>
					<TrendBadge pct={trend} goodWhen={goodWhen} />
				</div>

				<div>
					<p className={cn("text-2xl font-semibold tabular-nums", TONE[tone])}>
						{value}
					</p>
					<div className="mt-1 flex items-end justify-between gap-2">
						<div className="min-w-0">
							<p className="text-muted-foreground truncate text-xs">{label}</p>
							<p className="text-muted-foreground truncate text-xs">{hint}</p>
						</div>
						<Sparkline data={spark} />
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

function TrendBadge({
	pct,
	goodWhen,
}: {
	pct: number | null;
	goodWhen: "up" | "down";
}) {
	if (pct === null || !Number.isFinite(pct)) return null;
	const subiu = pct >= 0;
	const bom = subiu === (goodWhen === "up");
	const Arrow = subiu ? ArrowUpRight : ArrowDownRight;
	return (
		<span
			className={cn(
				"flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
				bom
					? "bg-success/10 text-success"
					: "bg-destructive/10 text-destructive",
			)}
		>
			<Arrow className="size-3" />
			{subiu ? "+" : ""}
			{pct.toFixed(1).replace(".", ",")}%
		</span>
	);
}

// Sempre dourado (acento da marca) — a cor vem da classe .spark no globals.
function Sparkline({ data }: { data: number[] }) {
	const dados = data.map((v, i) => ({ i, v }));
	const plano = data.every((v) => v === data[0]);
	if (plano) {
		return <div className="h-9 w-24" aria-hidden />;
	}
	return (
		<div className="h-9 w-24 shrink-0" aria-hidden>
			<ResponsiveContainer width="100%" height="100%">
				<AreaChart
					data={dados}
					margin={{ top: 2, right: 0, bottom: 2, left: 0 }}
				>
					<Area
						className="spark"
						dataKey="v"
						strokeWidth={1.75}
						dot={false}
						isAnimationActive={false}
					/>
				</AreaChart>
			</ResponsiveContainer>
		</div>
	);
}

function Legenda() {
	return (
		<div className="flex flex-wrap items-center gap-3">
			{Object.entries(SERIE_DOT).map(([texto, dot]) => (
				<span
					key={texto}
					className="text-muted-foreground flex items-center gap-1.5 text-xs"
				>
					<span className={cn("size-2.5 rounded-full", dot)} />
					{texto}
				</span>
			))}
		</div>
	);
}

function TooltipMoeda({
	active,
	payload,
	label,
	dotClass,
}: {
	active?: boolean;
	payload?: Array<{ name?: string; value?: number }>;
	label?: string;
	// classe do ponto quando a série não está no mapa (ex.: fatias do donut)
	dotClass?: (nome: string) => string;
}) {
	if (!active || !payload?.length) return null;
	return (
		<div className="bg-popover text-popover-foreground shadow-pop rounded-lg border px-3 py-2 text-xs">
			{label && <p className="mb-1 font-medium">{label}</p>}
			{payload.map((p) => (
				<p key={p.name} className="flex items-center gap-2 tabular-nums">
					<span
						className={cn(
							"size-2 rounded-full",
							dotClass?.(p.name ?? "") ??
								SERIE_DOT[p.name ?? ""] ??
								"bg-muted-foreground",
						)}
					/>
					<span className="text-muted-foreground">{p.name}</span>
					<span className="ml-auto font-medium">{formatBRL(p.value ?? 0)}</span>
				</p>
			))}
		</div>
	);
}

function FluxoChart({
	data,
	animar,
}: {
	data: {
		mes: string;
		entradasCentavos: number;
		despesasCentavos: number;
		sobraCentavos: number;
	}[];
	animar: boolean;
}) {
	const dados = data.map((f) => ({
		mes: formatarMes(f.mes),
		entradas: f.entradasCentavos,
		despesas: f.despesasCentavos,
		sobra: f.sobraCentavos,
	}));

	return (
		<ResponsiveContainer width="100%" height={280}>
			<ComposedChart
				data={dados}
				margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
			>
				<CartesianGrid
					vertical={false}
					stroke="currentColor"
					className="text-border"
				/>
				<XAxis
					dataKey="mes"
					tickLine={false}
					axisLine={false}
					tick={{ fontSize: 11 }}
					stroke="currentColor"
					className="text-muted-foreground"
					interval="preserveStartEnd"
				/>
				<YAxis
					tickLine={false}
					axisLine={false}
					width={56}
					tick={{ fontSize: 11 }}
					stroke="currentColor"
					className="text-muted-foreground"
					tickFormatter={(v: number) => formatCompactBRL(v)}
				/>
				<Tooltip
					content={<TooltipMoeda />}
					cursor={{ className: "chart-cursor" }}
				/>
				<Bar
					className="chart-entradas"
					dataKey="entradas"
					name="Entradas"
					radius={[3, 3, 0, 0]}
					isAnimationActive={animar}
				/>
				<Bar
					className="chart-despesas"
					dataKey="despesas"
					name="Despesas"
					radius={[3, 3, 0, 0]}
					isAnimationActive={animar}
				/>
				<Line
					className="chart-sobra"
					dataKey="sobra"
					name="Sobra"
					strokeWidth={2}
					dot={false}
					isAnimationActive={animar}
				/>
			</ComposedChart>
		</ResponsiveContainer>
	);
}

function DonutCategorias({
	categorias,
	animar,
}: {
	categorias: { categoria: string; label: string; total: number }[];
	animar: boolean;
}) {
	// Top 5 + "Outros" (evita donut com fatias demais).
	const top = categorias.slice(0, 5);
	const resto = categorias.slice(5);
	const outros = resto.reduce((s, c) => s + c.total, 0);
	const dados = [
		...top.map((c) => ({ nome: c.label, valor: c.total })),
		...(outros > 0 ? [{ nome: "Outros", valor: outros }] : []),
	];
	const total = dados.reduce((s, d) => s + d.valor, 0);

	return (
		<div className="flex flex-col gap-3">
			<div className="relative">
				<ResponsiveContainer width="100%" height={180}>
					<PieChart>
						<Pie
							data={dados}
							dataKey="valor"
							nameKey="nome"
							innerRadius={54}
							outerRadius={78}
							paddingAngle={2}
							stroke="none"
							isAnimationActive={animar}
						>
							{dados.map((d, i) => (
								<Cell key={d.nome} className={SLICE[i % SLICE.length]} />
							))}
						</Pie>
						<Tooltip
							content={
								<TooltipMoeda
									dotClass={(nome) => {
										const i = dados.findIndex((d) => d.nome === nome);
										return SLICE_DOT[(i < 0 ? 0 : i) % SLICE_DOT.length];
									}}
								/>
							}
						/>
					</PieChart>
				</ResponsiveContainer>
				<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
					<span className="text-muted-foreground text-xs">Total</span>
					<span className="font-semibold tabular-nums">{formatBRL(total)}</span>
				</div>
			</div>
			<ul className="flex flex-col gap-1.5">
				{dados.map((d, i) => (
					<li
						key={d.nome}
						className="flex items-center gap-2 text-sm tabular-nums"
					>
						<span
							className={cn(
								"size-2.5 shrink-0 rounded-full",
								SLICE_DOT[i % SLICE_DOT.length],
							)}
						/>
						<span className="truncate">{d.nome}</span>
						<span className="text-muted-foreground ml-auto">
							{pct(d.valor, total)}
						</span>
						<span className="w-20 text-right font-medium">
							{formatBRL(d.valor)}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

function MetaLinha({
	meta,
	atual,
	sobraMedia,
	mes,
}: {
	meta: Meta;
	atual: number;
	sobraMedia: number;
	mes: string;
}) {
	const alvo = meta.alvo_centavos;
	const progresso = alvo > 0 ? Math.min(atual / alvo, 1) : 0;
	const meses = mesesParaMeta(atual, alvo, sobraMedia);
	const nome = meta.nome || TIPO_META_LABEL[meta.tipo];

	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between gap-2">
				<span className="text-sm font-medium">{nome}</span>
				<span className="text-muted-foreground text-xs tabular-nums">
					{formatBRL(atual)} / {formatBRL(alvo)}
				</span>
			</div>
			<div
				className="bg-muted h-2 overflow-hidden rounded-full"
				role="progressbar"
				aria-valuenow={Math.round(progresso * 100)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				{/* único style inline do app: largura é DADO (o progresso), não estilo */}
				<div
					className="bg-gold h-full rounded-full transition-all"
					style={{ width: `${Math.round(progresso * 100)}%` }}
				/>
			</div>
			<p className="text-muted-foreground text-xs">
				{alvo <= 0
					? "Defina um alvo para esta meta."
					: meses === 0
						? "Meta atingida."
						: meses === null
							? "Sem sobra média para aportar."
							: `~${meses} ${meses === 1 ? "mês" : "meses"} no ritmo atual (${formatarMes(somarMeses(mes, meses))})`}
			</p>
		</div>
	);
}

function DividaLinha({
	item,
	posicao,
}: {
	item: ReturnType<typeof dividasAtaque>[number];
	posicao: number;
}) {
	return (
		<li className="edge-gold flex items-center gap-3 rounded-lg border p-2.5">
			<span className="bg-gold/15 text-gold flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
				{posicao}
			</span>
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-1.5">
					<span className="truncate text-sm font-medium">
						{item.despesa.nome}
					</span>
					{item.emFolha && (
						<Badge variant="outline" className="shrink-0 text-[10px]">
							em folha
						</Badge>
					)}
				</div>
				<p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
					<span>{CATEGORIA_DESPESA_LABEL[item.despesa.categoria]}</span>
					{item.parcelasTotal !== null && (
						<span className="flex items-center gap-1 tabular-nums">
							<CalendarRange className="size-3" />
							{item.parcelasPagas}/{item.parcelasTotal}
							{item.quitacao && ` · fim ${formatarMes(item.quitacao)}`}
						</span>
					)}
				</p>
			</div>
			<span className="shrink-0 text-sm font-semibold tabular-nums">
				{formatBRL(item.valor)}
			</span>
		</li>
	);
}

function Alertas({
	sobra,
	estimativas,
	primeiroNegativo,
	rendaInformal,
	renda,
}: {
	sobra: number;
	estimativas: number;
	primeiroNegativo: string | null;
	rendaInformal: number;
	renda: number;
}) {
	const itens: {
		tone: "danger" | "warning";
		icon: React.ComponentType<{ className?: string }>;
		texto: string;
	}[] = [];

	if (sobra < 0) {
		itens.push({
			tone: "danger",
			icon: ArrowDownRight,
			texto: `Este mês fecha no vermelho: ${formatBRL(sobra)}.`,
		});
	}
	if (primeiroNegativo) {
		itens.push({
			tone: "warning",
			icon: TrendingDown,
			texto: `Sobra negativa projetada em ${formatarMes(primeiroNegativo)}.`,
		});
	}
	if (estimativas > 0) {
		itens.push({
			tone: "warning",
			icon: CircleDashed,
			texto: `${estimativas} ${estimativas === 1 ? "despesa em estimativa" : "despesas em estimativa"} ainda não confirmada${estimativas === 1 ? "" : "s"}.`,
		});
	}
	if (renda > 0 && rendaInformal / renda > 0.4) {
		itens.push({
			tone: "warning",
			icon: AlertTriangle,
			texto: `${pct(rendaInformal, renda)} da renda não é comprovável — pesa na análise de crédito.`,
		});
	}

	if (itens.length === 0) {
		return (
			<div className="text-muted-foreground flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm">
				<CheckCircle2 className="size-4 text-success" />
				Tudo em dia neste mês.
			</div>
		);
	}

	const cor = {
		danger: "border-destructive/30 bg-destructive/5 text-destructive",
		warning: "border-warning/30 bg-warning/5 text-warning",
	};

	return (
		<ul className="flex flex-col gap-2">
			{itens.map((a, i) => (
				<li
					key={i}
					className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${cor[a.tone]}`}
				>
					<a.icon className="mt-0.5 size-4 shrink-0" />
					<span>{a.texto}</span>
				</li>
			))}
		</ul>
	);
}

function VazioMini({ texto }: { texto: string }) {
	return (
		<div className="text-muted-foreground flex h-45 items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm">
			{texto}
		</div>
	);
}
