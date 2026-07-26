"use client";

import * as React from "react";
import Link from "next/link";
import {
	CalendarClock,
	CheckCircle2,
	ChevronDown,
	CircleDashed,
	Target,
	TrendingDown,
	TrendingUp,
	Wallet,
} from "lucide-react";
import {
	Bar,
	Cell,
	ComposedChart,
	Line,
	ResponsiveContainer,
	Tooltip as ChartTooltip,
	XAxis,
} from "recharts";

import {
	aportesNecessariosNoMes,
	aportesNecessariosPorMes,
	marcosAlivio,
	projetarFluxoDetalhado,
	type MesFluxoDetalhado,
} from "@/lib/finance/fluxo";
import { formatarMes, mesAtual } from "@/lib/finance/meses";
import type {
	Despesa,
	DespesaParcela,
	DespesaValor,
	Entrada,
	EntradaValor,
	Meta,
	MetaAporte,
} from "@/lib/finance/types";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const HORIZONTES = [12, 24, 36];

export function FluxoManager({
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
	const [horizonte, setHorizonte] = React.useState(36);
	const [soComprovavel, setSoComprovavel] = React.useState(false);
	const [abertos, setAbertos] = React.useState<Set<string>>(new Set());

	const hoje = mesAtual();

	const fluxo = React.useMemo(
		() =>
			projetarFluxoDetalhado(
				horizonte,
				{ entradas, entradaValores, despesas, parcelas, despesaValores },
				{ apenasComprovavel: soComprovavel, mesHoje: hoje },
			),
		[
			horizonte,
			soComprovavel,
			hoje,
			entradas,
			entradaValores,
			despesas,
			parcelas,
			despesaValores,
		],
	);

	const marcos = React.useMemo(
		() => marcosAlivio(despesas, horizonte, hoje),
		[despesas, horizonte, hoje],
	);

	const necessarios = React.useMemo(
		() => aportesNecessariosPorMes(metas, aportes, hoje),
		[metas, aportes, hoje],
	);

	const sobraMedia =
		fluxo.length > 0
			? Math.round(fluxo.reduce((s, f) => s + f.sobraCentavos, 0) / fluxo.length)
			: 0;
	const primeiroNegativo = fluxo.find((f) => f.sobraCentavos < 0) ?? null;
	const acumuladoFinal =
		fluxo.length > 0 ? fluxo[fluxo.length - 1].acumuladoCentavos : 0;
	const proximoMarco = marcos[0] ?? null;

	const vazio = entradas.length === 0 && despesas.length === 0;

	function alternar(mes: string) {
		setAbertos((atual) => {
			const novo = new Set(atual);
			if (novo.has(mes)) novo.delete(mes);
			else novo.add(mes);
			return novo;
		});
	}

	if (vazio) {
		return (
			<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
				<Cabecalho />
				<div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
					<div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
						<Wallet className="size-6" />
					</div>
					<p className="text-sm font-medium">Nada para projetar ainda</p>
					<p className="text-muted-foreground max-w-sm text-sm">
						A projeção nasce das suas entradas e despesas. Cadastre-as primeiro
						e volte aqui.
					</p>
					<div className="flex gap-2">
						<Button variant="outline" size="sm" asChild>
							<Link href="/entradas">Cadastrar entradas</Link>
						</Button>
						<Button variant="outline" size="sm" asChild>
							<Link href="/despesas">Cadastrar despesas</Link>
						</Button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<Cabecalho />
				<div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
					<div className="flex items-center gap-2">
						<Switch
							id="so-comprovavel"
							checked={soComprovavel}
							onCheckedChange={setSoComprovavel}
						/>
						<Label
							htmlFor="so-comprovavel"
							className="text-muted-foreground text-sm font-normal"
						>
							Só renda comprovável
						</Label>
					</div>
					<Select
						value={String(horizonte)}
						onValueChange={(v) => setHorizonte(Number(v))}
					>
						<SelectTrigger className="w-full sm:w-32" aria-label="Horizonte">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{HORIZONTES.map((h) => (
								<SelectItem key={h} value={String(h)}>
									{h} meses
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>

			{/* KPIs */}
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<TrendingUp className="size-4" />
							Sobra média/mês
						</div>
						<p
							className={cn(
								"mt-1 text-2xl font-semibold tabular-nums",
								sobraMedia >= 0 ? "text-success" : "text-destructive",
							)}
						>
							{formatBRL(sobraMedia)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							Nos próximos {horizonte} meses
						</p>
					</CardContent>
				</Card>

				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<Wallet className="size-4" />
							Acumulado ao final
						</div>
						<p
							className={cn(
								"mt-1 text-2xl font-semibold tabular-nums",
								acumuladoFinal >= 0 ? "text-success" : "text-destructive",
							)}
						>
							{formatBRL(acumuladoFinal)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							{fluxo.length > 0
								? `Se tudo se confirmar, em ${formatarMes(fluxo[fluxo.length - 1].mes)}`
								: "—"}
						</p>
					</CardContent>
				</Card>

				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<CalendarClock className="size-4" />
							Primeiro mês no vermelho
						</div>
						{primeiroNegativo ? (
							<p className="text-destructive mt-1 text-2xl font-semibold">
								{formatarMes(primeiroNegativo.mes)}
							</p>
						) : (
							<p className="text-success mt-1 flex items-center gap-1.5 text-2xl font-semibold">
								<CheckCircle2 className="size-5" />
								Nenhum
							</p>
						)}
						<p className="text-muted-foreground mt-0.5 text-xs">
							{primeiroNegativo
								? `Sobra de ${formatBRL(primeiroNegativo.sobraCentavos)}`
								: "Todos os meses fecham no azul"}
						</p>
					</CardContent>
				</Card>

				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<TrendingDown className="size-4" />
							Próximo alívio
						</div>
						{proximoMarco ? (
							<>
								<p className="mt-1 text-2xl font-semibold">
									{formatarMes(proximoMarco.mes)}
								</p>
								<p className="text-muted-foreground mt-0.5 text-xs">
									{proximoMarco.despesa.nome} acaba (+
									{formatBRL(proximoMarco.alivioCentavos)}/mês)
								</p>
							</>
						) : (
							<>
								<p className="text-muted-foreground mt-1 text-2xl font-semibold">
									—
								</p>
								<p className="text-muted-foreground mt-0.5 text-xs">
									Nenhuma despesa com fim no horizonte
								</p>
							</>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Gráfico */}
			<Card>
				<CardContent className="flex flex-col gap-3">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<div>
							<h2 className="font-heading font-medium">Sobra e acumulado</h2>
							<p className="text-muted-foreground text-xs">
								Barras = sobra do mês · linha = quanto você terá juntado
							</p>
						</div>
						<div className="text-muted-foreground flex items-center gap-3 text-xs">
							<span className="flex items-center gap-1.5">
								<span className="bg-success size-2.5 rounded-full" />
								Sobra
							</span>
							<span className="flex items-center gap-1.5">
								<span className="bg-gold size-2.5 rounded-full" />
								Acumulado
							</span>
						</div>
					</div>
					<FluxoAcumuladoChart data={fluxo} />
				</CardContent>
			</Card>

			{/* Marcos de alívio */}
			{marcos.length > 0 && (
				<Card>
					<CardContent className="flex flex-col gap-3">
						<div>
							<h2 className="font-heading font-medium">Aqui a vida melhora</h2>
							<p className="text-muted-foreground text-xs">
								Despesas com fim conhecido dentro do horizonte
							</p>
						</div>
						<ol className="flex flex-col gap-2">
							{marcos.map((marco) => (
								<li
									key={`${marco.mes}-${marco.despesa.id}`}
									className="edge-gold flex items-center justify-between gap-3 rounded-lg border p-3"
								>
									<div className="flex min-w-0 items-center gap-3">
										<Badge variant="secondary" className="shrink-0 tabular-nums">
											{formatarMes(marco.mes)}
										</Badge>
										<span className="truncate text-sm">
											{marco.despesa.nome} acaba
										</span>
									</div>
									<span className="text-success shrink-0 text-sm font-semibold tabular-nums">
										+{formatBRL(marco.alivioCentavos)}/mês
									</span>
								</li>
							))}
						</ol>
					</CardContent>
				</Card>
			)}

			{/* Tabela mês a mês */}
			<section>
				<div className="mb-2 flex items-baseline justify-between gap-3">
					<h2 className="text-muted-foreground text-sm font-medium">
						Mês a mês
					</h2>
					<span className="text-muted-foreground text-xs">
						Toque num mês para ver a composição
					</span>
				</div>

				<div className="text-muted-foreground hidden grid-cols-[6rem_1fr_1fr_1fr_1fr_2rem] gap-2 px-4 pb-1.5 text-xs sm:grid">
					<span>Mês</span>
					<span className="text-right">Entradas</span>
					<span className="text-right">Despesas</span>
					<span className="text-right">Sobra</span>
					<span className="text-right">Acumulado</span>
					<span />
				</div>

				<ul className="divide-border divide-y overflow-hidden rounded-xl border">
					{fluxo.map((f) => (
						<LinhaMes
							key={f.mes}
							f={f}
							atual={f.mes === hoje}
							aberto={abertos.has(f.mes)}
							necessarioMetas={aportesNecessariosNoMes(necessarios, f.mes)}
							onToggle={() => alternar(f.mes)}
						/>
					))}
				</ul>
			</section>

			<p className="text-muted-foreground text-xs">
				A projeção assume os valores estimados para despesas variáveis sem
				lançamento, nenhuma compra nova no cartão e as entradas atuais se
				repetindo. Meses com{" "}
				<CircleDashed className="text-warning inline size-3 align-[-2px]" />{" "}
				dependem de estimativa.
			</p>
		</div>
	);
}

function Cabecalho() {
	return (
		<div>
			<h1 className="text-2xl font-semibold tracking-tight">Fluxo de caixa</h1>
			<p className="text-muted-foreground mt-1 text-sm">
				O que vai acontecer, quando, e por quê.
			</p>
		</div>
	);
}

function FluxoAcumuladoChart({ data }: { data: MesFluxoDetalhado[] }) {
	const serie = data.map((f) => ({
		mes: formatarMes(f.mes),
		sobra: f.sobraCentavos / 100,
		acumulado: f.acumuladoCentavos / 100,
	}));

	return (
		<div className="h-56">
			<ResponsiveContainer width="100%" height="100%">
				<ComposedChart
					data={serie}
					margin={{ top: 4, right: 4, bottom: 0, left: 4 }}
				>
					<XAxis
						dataKey="mes"
						tickLine={false}
						axisLine={false}
						tick={{ fontSize: 11 }}
						interval="preserveStartEnd"
						minTickGap={24}
					/>
					<ChartTooltip
						formatter={(v, nome) => [
							formatBRL(Math.round(Number(v) * 100)),
							nome === "sobra" ? "Sobra" : "Acumulado",
						]}
						cursor={{ className: "chart-cursor" }}
					/>
					<Bar dataKey="sobra" radius={[3, 3, 0, 0]} isAnimationActive={false}>
						{serie.map((s) => (
							<Cell
								key={s.mes}
								fill={s.sobra >= 0 ? "var(--success)" : "var(--destructive)"}
							/>
						))}
					</Bar>
					<Line
						type="monotone"
						dataKey="acumulado"
						stroke="var(--gold)"
						strokeWidth={2}
						dot={false}
						isAnimationActive={false}
					/>
				</ComposedChart>
			</ResponsiveContainer>
		</div>
	);
}

function LinhaMes({
	f,
	atual,
	aberto,
	necessarioMetas,
	onToggle,
}: {
	f: MesFluxoDetalhado;
	atual: boolean;
	aberto: boolean;
	necessarioMetas: number;
	onToggle: () => void;
}) {
	const cobreMetas = necessarioMetas === 0 || f.sobraCentavos >= necessarioMetas;

	return (
		<li className={cn(atual && "bg-muted/40")}>
			<button
				type="button"
				onClick={onToggle}
				aria-expanded={aberto}
				className="row-gold flex w-full cursor-pointer items-center gap-2 p-4 text-left text-sm"
			>
				<span className="flex w-24 shrink-0 items-center gap-1.5 font-medium">
					{formatarMes(f.mes)}
					{atual && (
						<Badge variant="secondary" className="hidden lg:inline-flex">
							atual
						</Badge>
					)}
				</span>

				<span className="text-muted-foreground hidden flex-1 text-right tabular-nums sm:block">
					{formatBRL(f.entradasCentavos)}
				</span>
				<span className="text-muted-foreground hidden flex-1 text-right tabular-nums sm:block">
					{formatBRL(f.despesasCentavos)}
				</span>

				<span
					className={cn(
						"flex flex-1 items-center justify-end gap-1.5 text-right font-semibold tabular-nums",
						f.sobraCentavos >= 0 ? "text-success" : "text-destructive",
					)}
				>
					{f.temEstimativa && (
						<CircleDashed
							className="text-warning size-3 shrink-0"
							aria-label="Depende de estimativa"
						/>
					)}
					{!cobreMetas && (
						<Target
							className="text-warning size-3 shrink-0"
							aria-label="Sobra não cobre os aportes das metas"
						/>
					)}
					{formatBRL(f.sobraCentavos)}
				</span>

				<span
					className={cn(
						"flex-1 text-right tabular-nums",
						f.acumuladoCentavos < 0 && "text-destructive",
					)}
				>
					{formatBRL(f.acumuladoCentavos)}
				</span>

				<ChevronDown
					className={cn(
						"text-muted-foreground size-4 shrink-0 transition-transform",
						aberto && "rotate-180",
					)}
				/>
			</button>

			{aberto && (
				<div className="border-border/60 grid gap-4 border-t border-dashed p-4 sm:grid-cols-2">
					<div>
						<h3 className="text-muted-foreground mb-1.5 text-xs font-medium">
							Entradas · {formatBRL(f.entradasCentavos)}
						</h3>
						{f.itensEntrada.length === 0 ? (
							<p className="text-muted-foreground text-sm">Nenhuma entrada.</p>
						) : (
							<ul className="flex flex-col gap-1 text-sm">
								{f.itensEntrada.map((i) => (
									<li
										key={i.entrada.id}
										className="flex items-center justify-between gap-2"
									>
										<span className="flex min-w-0 items-center gap-1.5">
											<span className="truncate">{i.entrada.nome}</span>
											{!i.comprovavel && (
												<Badge
													variant="outline"
													className="shrink-0 text-[10px]"
												>
													por fora
												</Badge>
											)}
										</span>
										<span className="text-success shrink-0 tabular-nums">
											{formatBRL(i.valor)}
										</span>
									</li>
								))}
							</ul>
						)}
					</div>

					<div>
						<h3 className="text-muted-foreground mb-1.5 text-xs font-medium">
							Despesas · {formatBRL(f.despesasCentavos)}
						</h3>
						{f.itensDespesa.length === 0 ? (
							<p className="text-muted-foreground text-sm">Nenhuma despesa.</p>
						) : (
							<ul className="flex flex-col gap-1 text-sm">
								{f.itensDespesa.map((i) => (
									<li
										key={i.despesa.id}
										className="flex items-center justify-between gap-2"
									>
										<span className="flex min-w-0 items-center gap-1.5">
											<span className="truncate">{i.despesa.nome}</span>
											{i.parcela && (
												<span className="text-muted-foreground shrink-0 text-xs tabular-nums">
													{i.parcela.numero}/{i.parcela.total}
												</span>
											)}
											{i.estimativa && (
												<CircleDashed
													className="text-warning size-3 shrink-0"
													aria-label="Estimativa"
												/>
											)}
										</span>
										<span className="text-destructive shrink-0 tabular-nums">
											{formatBRL(i.valor)}
										</span>
									</li>
								))}
							</ul>
						)}
					</div>

					{necessarioMetas > 0 && (
						<p
							className={cn(
								"flex items-center gap-1.5 text-xs sm:col-span-2",
								cobreMetas ? "text-muted-foreground" : "text-warning",
							)}
						>
							<Target className="size-3.5 shrink-0" />
							{cobreMetas
								? `Sobra cobre os ${formatBRL(necessarioMetas)}/mês que as metas pedem.`
								: `As metas pedem ${formatBRL(necessarioMetas)}/mês — a sobra deste mês não cobre.`}
						</p>
					)}
				</div>
			)}
		</li>
	);
}
