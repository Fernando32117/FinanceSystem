"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
	Archive,
	CalendarClock,
	CheckCircle2,
	Loader2,
	MoreHorizontal,
	Pause,
	Pencil,
	PiggyBank,
	Play,
	Plus,
	Target,
	Trash2,
	TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import {
	Area,
	AreaChart,
	ResponsiveContainer,
	Tooltip as ChartTooltip,
	XAxis,
} from "recharts";

import {
	alterarStatusMeta,
	atualizarMeta,
	criarMeta,
	excluirAporte,
	excluirMeta,
	lancarAporte,
} from "@/app/actions/metas";
import { metaSchema, type MetaInput } from "@/lib/schemas";
import { TIPOS_META, TIPO_META_LABEL } from "@/lib/finance/labels";
import {
	aporteNecessarioPorMes,
	aportesDaMeta,
	atualDaMeta,
	mesProjetado,
	mesesAteData,
	ordenarMetas,
	progressoMeta,
	ritmoMensal,
	situacaoMeta,
	type SituacaoMeta,
} from "@/lib/finance/metas";
import { rendaComprovavelNoMes } from "@/lib/finance/dashboard";
import { totalEntradasNoMes } from "@/lib/finance/entradas";
import { chaveMes, formatarMes, mesAtual } from "@/lib/finance/meses";
import type {
	Entrada,
	EntradaValor,
	Meta,
	MetaAporte,
	StatusMeta,
} from "@/lib/finance/types";
import { formatBRL, sumCents } from "@/lib/money";
import { MoneyInput } from "@/components/finance/money-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const SITUACAO_BADGE: Record<
	SituacaoMeta,
	{ label: string; className: string }
> = {
	no_prazo: { label: "No prazo", className: "border-success/40 text-success" },
	em_risco: {
		label: "Ritmo insuficiente",
		className: "border-warning/40 text-warning",
	},
	atrasada: {
		label: "Prazo estourado",
		className: "border-destructive/40 text-destructive",
	},
	sem_data: { label: "Sem data alvo", className: "text-muted-foreground" },
	pausada: { label: "Pausada", className: "text-muted-foreground" },
	concluida: {
		label: "Concluída",
		className: "border-success/40 text-success",
	},
	arquivada: { label: "Arquivada", className: "text-muted-foreground" },
};

export function MetaManager({
	metas,
	aportes,
	entradas,
	entradaValores,
}: {
	metas: Meta[];
	aportes: MetaAporte[];
	entradas: Entrada[];
	entradaValores: EntradaValor[];
}) {
	const router = useRouter();
	const [formOpen, setFormOpen] = React.useState(false);
	const [formNonce, setFormNonce] = React.useState(0);
	const [editando, setEditando] = React.useState<Meta | null>(null);
	const [aportando, setAportando] = React.useState<Meta | null>(null);
	const [excluindo, setExcluindo] = React.useState<Meta | null>(null);

	const hoje = mesAtual();

	const emAndamento = ordenarMetas(
		metas.filter((m) => m.status === "ativa" || m.status === "pausada"),
	);
	const concluidas = metas.filter((m) => m.status === "concluida");
	const arquivadas = metas.filter((m) => m.status === "arquivada");

	const guardado = sumCents(
		metas
			.filter((m) => m.status !== "arquivada")
			.map((m) => atualDaMeta(m.id, aportes)),
	);
	const faltante = sumCents(
		metas
			.filter((m) => m.status === "ativa")
			.map((m) => Math.max(m.alvo_centavos - atualDaMeta(m.id, aportes), 0)),
	);

	const comprovavel = rendaComprovavelNoMes(entradas, entradaValores, hoje);
	const rendaTotal = totalEntradasNoMes(entradas, entradaValores, hoje);

	function abrir(meta: Meta | null) {
		setEditando(meta);
		setFormNonce((n) => n + 1);
		setFormOpen(true);
	}

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Metas</h1>
					<p className="text-muted-foreground mt-1 text-sm">
						O que você está guardando e quando chega lá.
					</p>
				</div>
				<Button onClick={() => abrir(null)}>
					<Plus className="size-4" />
					Nova meta
				</Button>
			</div>

			<div className="grid gap-3 sm:grid-cols-2">
				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<PiggyBank className="size-4" />
							Guardado
						</div>
						<p className="text-success mt-1 text-2xl font-semibold tabular-nums">
							{formatBRL(guardado)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							Soma de todas as metas não arquivadas
						</p>
					</CardContent>
				</Card>

				<Card className="card-stat">
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<Target className="size-4" />
							Falta para os alvos
						</div>
						<p className="mt-1 text-2xl font-semibold tabular-nums">
							{formatBRL(faltante)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							Somando as metas ativas
						</p>
					</CardContent>
				</Card>
			</div>

			{metas.length === 0 ? (
				<div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
					<div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
						<Target className="size-6" />
					</div>
					<p className="text-sm font-medium">Nenhuma meta cadastrada</p>
					<p className="text-muted-foreground max-w-sm text-sm">
						Comece pela reserva de emergência — depois entrada do imóvel,
						quitações e o que mais você quiser juntar.
					</p>
					<Button variant="outline" size="sm" onClick={() => abrir(null)}>
						<Plus className="size-4" />
						Criar a primeira
					</Button>
				</div>
			) : (
				<div className="flex flex-col gap-6">
					{emAndamento.length > 0 && (
						<div className="grid gap-4 lg:grid-cols-2">
							{emAndamento.map((meta) => (
								<MetaCard
									key={meta.id}
									meta={meta}
									aportes={aportes}
									hoje={hoje}
									comprovavel={comprovavel}
									rendaTotal={rendaTotal}
									onAporte={() => setAportando(meta)}
									onEditar={() => abrir(meta)}
									onExcluir={() => setExcluindo(meta)}
									onDone={() => router.refresh()}
								/>
							))}
						</div>
					)}

					{concluidas.length > 0 && (
						<SecaoCompacta
							titulo="Concluídas"
							metas={concluidas}
							aportes={aportes}
							onEditar={abrir}
							onExcluir={setExcluindo}
							onDone={() => router.refresh()}
						/>
					)}

					{arquivadas.length > 0 && (
						<SecaoCompacta
							titulo="Arquivadas"
							metas={arquivadas}
							aportes={aportes}
							onEditar={abrir}
							onExcluir={setExcluindo}
							onDone={() => router.refresh()}
						/>
					)}
				</div>
			)}

			<FormDialog
				key={formNonce}
				open={formOpen}
				onOpenChange={setFormOpen}
				editando={editando}
				onDone={() => router.refresh()}
			/>

			<AportesDialog
				key={aportando?.id ?? "sem-meta"}
				meta={aportando}
				aportes={aportes}
				onOpenChange={(o) => !o && setAportando(null)}
				onDone={() => router.refresh()}
			/>

			<ExcluirDialog
				meta={excluindo}
				onOpenChange={(o) => !o && setExcluindo(null)}
				onDone={() => router.refresh()}
			/>
		</div>
	);
}

function MetaCard({
	meta,
	aportes,
	hoje,
	comprovavel,
	rendaTotal,
	onAporte,
	onEditar,
	onExcluir,
	onDone,
}: {
	meta: Meta;
	aportes: MetaAporte[];
	hoje: string;
	comprovavel: number;
	rendaTotal: number;
	onAporte: () => void;
	onEditar: () => void;
	onExcluir: () => void;
	onDone: () => void;
}) {
	const atual = atualDaMeta(meta.id, aportes);
	const alvo = meta.alvo_centavos;
	const falta = Math.max(alvo - atual, 0);
	const progresso = progressoMeta(atual, alvo);
	const meus = aportesDaMeta(meta.id, aportes);
	const ritmo = ritmoMensal(meus, hoje);
	const situacao = situacaoMeta(meta, atual, ritmo, hoje);
	const projecao = mesProjetado(falta, ritmo, hoje);
	const necessario = meta.data_alvo
		? aporteNecessarioPorMes(falta, mesesAteData(hoje, meta.data_alvo))
		: null;

	const badge = SITUACAO_BADGE[situacao];
	const batida = alvo > 0 && atual >= alvo;
	const pausada = meta.status === "pausada";

	return (
		<Card className={cn("edge-gold", pausada && "opacity-70")}>
			<CardContent className="flex flex-col gap-4 p-5">
				<div className="flex items-start justify-between gap-2">
					<div className="min-w-0">
						<h2 className="font-heading font-medium wrap-break-word">
							{meta.nome}
						</h2>
						<div className="mt-1.5 flex flex-wrap items-center gap-1.5">
							<Badge variant="secondary">{TIPO_META_LABEL[meta.tipo]}</Badge>
							<Badge variant="outline" className={badge.className}>
								{badge.label}
							</Badge>
						</div>
					</div>
					<MenuMeta
						meta={meta}
						onEditar={onEditar}
						onExcluir={onExcluir}
						onDone={onDone}
					/>
				</div>

				<div>
					<div className="flex items-baseline justify-between gap-2">
						<span
							className={cn(
								"text-3xl font-semibold tabular-nums",
								batida && "text-success",
							)}
						>
							{Math.round(progresso * 100)}%
						</span>
						<span className="text-muted-foreground text-sm tabular-nums">
							{formatBRL(atual)} / {formatBRL(alvo)}
						</span>
					</div>
					<div
						className="bg-muted mt-2 h-2.5 overflow-hidden rounded-full"
						role="progressbar"
						aria-valuenow={Math.round(progresso * 100)}
						aria-valuemin={0}
						aria-valuemax={100}
					>
						{/* largura é dado (progresso), não estilo */}
						<div
							className={cn(
								"h-full rounded-full transition-all",
								batida ? "bg-success" : "bg-gold",
							)}
							style={{ width: `${Math.round(progresso * 100)}%` }}
						/>
					</div>
					{!batida && (
						<p className="text-muted-foreground mt-1.5 text-xs tabular-nums">
							Faltam{" "}
							<span className="text-foreground font-medium">
								{formatBRL(falta)}
							</span>
							{meta.data_alvo && ` até ${formatarMes(meta.data_alvo)}`}
						</p>
					)}
				</div>

				<div className="flex flex-col gap-1.5 text-sm">
					{batida ? (
						<p className="text-success flex items-center gap-1.5">
							<CheckCircle2 className="size-4 shrink-0" />
							Alvo atingido — marque como concluída no menu.
						</p>
					) : situacao === "atrasada" ? (
						<p className="text-destructive flex items-center gap-1.5">
							<CalendarClock className="size-4 shrink-0" />
							Prazo estourou. Estenda a data, aumente o aporte ou reduza o alvo.
						</p>
					) : (
						<>
							{necessario !== null && necessario > 0 && (
								<p className="flex items-center gap-1.5">
									<Target className="text-muted-foreground size-4 shrink-0" />
									<span>
										Precisa guardar{" "}
										<span className="font-medium tabular-nums">
											{formatBRL(necessario)}/mês
										</span>{" "}
										para chegar até {formatarMes(meta.data_alvo!)}.
									</span>
								</p>
							)}
							<p className="flex items-center gap-1.5">
								<TrendingUp className="text-muted-foreground size-4 shrink-0" />
								{ritmo > 0 && projecao ? (
									<span>
										No ritmo atual (
										<span className="tabular-nums">{formatBRL(ritmo)}/mês</span>
										), você chega em{" "}
										<span className="font-medium">{formatarMes(projecao)}</span>
										.
									</span>
								) : (
									<span className="text-muted-foreground">
										Sem aportes nos últimos 6 meses para projetar.
									</span>
								)}
							</p>
						</>
					)}

					{meta.tipo === "entrada_imovel" && rendaTotal > 0 && (
						<p className="text-muted-foreground text-xs">
							Renda comprovável hoje:{" "}
							<span className="text-foreground font-medium tabular-nums">
								{formatBRL(comprovavel)}
							</span>{" "}
							— é o que a Caixa considera na análise de crédito.
						</p>
					)}
				</div>

				<div className="flex items-center gap-2">
					<Button size="sm" onClick={onAporte} disabled={pausada}>
						<PiggyBank className="size-4" />
						Registrar aporte
					</Button>
					<Button variant="ghost" size="sm" onClick={onEditar}>
						<Pencil className="size-4" />
						Editar
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}

function MenuMeta({
	meta,
	onEditar,
	onExcluir,
	onDone,
}: {
	meta: Meta;
	onEditar: () => void;
	onExcluir: () => void;
	onDone: () => void;
}) {
	const [pending, setPending] = React.useState(false);

	async function mudar(status: StatusMeta, msg: string) {
		setPending(true);
		const result = await alterarStatusMeta({ id: meta.id, status });
		setPending(false);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success(msg);
		onDone();
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					disabled={pending}
					aria-label={`Ações de ${meta.nome}`}
				>
					{pending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<MoreHorizontal className="size-4" />
					)}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={onEditar}>
					<Pencil className="size-4" />
					Editar
				</DropdownMenuItem>
				{meta.status === "ativa" && (
					<>
						<DropdownMenuItem
							onClick={() => mudar("concluida", "Meta concluída. 🎉")}
						>
							<CheckCircle2 className="size-4" />
							Marcar como concluída
						</DropdownMenuItem>
						<DropdownMenuItem onClick={() => mudar("pausada", "Meta pausada.")}>
							<Pause className="size-4" />
							Pausar
						</DropdownMenuItem>
					</>
				)}
				{meta.status !== "ativa" && (
					<DropdownMenuItem onClick={() => mudar("ativa", "Meta reativada.")}>
						<Play className="size-4" />
						Reativar
					</DropdownMenuItem>
				)}
				{meta.status !== "arquivada" && (
					<DropdownMenuItem
						onClick={() => mudar("arquivada", "Meta arquivada.")}
					>
						<Archive className="size-4" />
						Arquivar
					</DropdownMenuItem>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" onClick={onExcluir}>
					<Trash2 className="size-4" />
					Excluir
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function SecaoCompacta({
	titulo,
	metas,
	aportes,
	onEditar,
	onExcluir,
	onDone,
}: {
	titulo: string;
	metas: Meta[];
	aportes: MetaAporte[];
	onEditar: (meta: Meta) => void;
	onExcluir: (meta: Meta) => void;
	onDone: () => void;
}) {
	return (
		<section>
			<h2 className="text-muted-foreground mb-2 text-sm font-medium">
				{titulo}
			</h2>
			<ul className="divide-border divide-y overflow-hidden rounded-xl border">
				{metas.map((meta) => {
					const atual = atualDaMeta(meta.id, aportes);
					const concluida = meta.status === "concluida";
					return (
						<li
							key={meta.id}
							className="row-gold flex items-center justify-between gap-3 p-4"
						>
							<div className="flex min-w-0 items-center gap-2.5">
								{concluida ? (
									<CheckCircle2 className="text-success size-4 shrink-0" />
								) : (
									<Archive className="text-muted-foreground size-4 shrink-0" />
								)}
								<div className="min-w-0">
									<p className="truncate text-sm font-medium">{meta.nome}</p>
									<p className="text-muted-foreground text-xs">
										{TIPO_META_LABEL[meta.tipo]}
										{concluida &&
											meta.concluida_em &&
											` · concluída em ${new Date(meta.concluida_em).toLocaleDateString("pt-BR")}`}
									</p>
								</div>
							</div>
							<div className="flex items-center gap-2">
								<span className="text-sm font-medium tabular-nums">
									{formatBRL(atual)}
								</span>
								<MenuMeta
									meta={meta}
									onEditar={() => onEditar(meta)}
									onExcluir={() => onExcluir(meta)}
									onDone={onDone}
								/>
							</div>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

function AportesDialog({
	meta,
	aportes,
	onOpenChange,
	onDone,
}: {
	meta: Meta | null;
	aportes: MetaAporte[];
	onOpenChange: (open: boolean) => void;
	onDone: () => void;
}) {
	const [mes, setMes] = React.useState(mesAtual());
	const [valorCentavos, setValorCentavos] = React.useState(0);
	const [retirada, setRetirada] = React.useState(false);
	const [salvando, setSalvando] = React.useState(false);
	const [excluindoId, setExcluindoId] = React.useState<string | null>(null);

	if (!meta) return null;

	const meus = aportesDaMeta(meta.id, aportes);
	const atual = atualDaMeta(meta.id, aportes);

	// acumulado por mês para o gráfico de evolução
	const porMes = new Map<string, number>();
	for (const a of meus) {
		const m = chaveMes(a.mes);
		porMes.set(m, (porMes.get(m) ?? 0) + a.valor_centavos);
	}
	const serie = [...porMes.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.reduce<{ raw: number; itens: { mes: string; total: number }[] }>(
			(acc, [m, v]) => {
				const raw = acc.raw + v;
				acc.itens.push({ mes: formatarMes(m), total: Math.max(raw, 0) / 100 });
				return { raw, itens: acc.itens };
			},
			{ raw: 0, itens: [] },
		).itens;

	async function lancar(e: React.FormEvent) {
		e.preventDefault();
		if (!meta) return;
		setSalvando(true);
		const result = await lancarAporte({
			meta_id: meta.id,
			mes,
			valor_centavos: retirada ? -valorCentavos : valorCentavos,
		});
		setSalvando(false);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success(retirada ? "Retirada registrada." : "Aporte registrado.");
		setValorCentavos(0);
		setRetirada(false);
		onDone();
	}

	async function remover(id: string) {
		setExcluindoId(id);
		const result = await excluirAporte(id);
		setExcluindoId(null);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success("Lançamento removido.");
		onDone();
	}

	return (
		<Dialog open={!!meta} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>{meta.nome}</DialogTitle>
					<DialogDescription>
						Guardado até agora:{" "}
						<span className="text-foreground font-medium tabular-nums">
							{formatBRL(atual)}
						</span>{" "}
						de {formatBRL(meta.alvo_centavos)}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={lancar}
					className="flex flex-col gap-3 sm:flex-row sm:items-end"
				>
					<div className="flex flex-col gap-2 sm:w-40">
						<Label htmlFor="a-mes">Mês</Label>
						<Input
							id="a-mes"
							type="month"
							value={mes}
							onChange={(e) => setMes(e.target.value)}
							disabled={salvando}
						/>
					</div>
					<div className="flex flex-1 flex-col gap-2">
						<Label htmlFor="a-valor">Valor</Label>
						<MoneyInput
							id="a-valor"
							value={valorCentavos}
							onValueChange={setValorCentavos}
							disabled={salvando}
						/>
					</div>
					<Button type="submit" disabled={salvando || valorCentavos === 0}>
						{salvando ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Plus className="size-4" />
						)}
						Lançar
					</Button>
				</form>

				<div className="flex items-center justify-between gap-4 rounded-lg border p-3">
					<div>
						<Label htmlFor="a-retirada">É retirada?</Label>
						<p className="text-muted-foreground mt-0.5 text-xs">
							Sacou desse dinheiro — o valor sai do saldo da meta.
						</p>
					</div>
					<Switch
						id="a-retirada"
						checked={retirada}
						onCheckedChange={setRetirada}
					/>
				</div>

				{serie.length >= 2 && (
					<div className="h-36">
						<ResponsiveContainer width="100%" height="100%">
							<AreaChart
								data={serie}
								margin={{ top: 4, right: 4, bottom: 0, left: 4 }}
							>
								<XAxis
									dataKey="mes"
									tickLine={false}
									axisLine={false}
									tick={{ fontSize: 11 }}
									interval="preserveStartEnd"
								/>
								<ChartTooltip
									formatter={(v) => [
										formatBRL(Math.round(Number(v) * 100)),
										"Acumulado",
									]}
									cursor={{ className: "chart-cursor" }}
								/>
								<Area
									type="monotone"
									dataKey="total"
									stroke="var(--gold)"
									fill="var(--gold)"
									fillOpacity={0.15}
									strokeWidth={2}
									isAnimationActive={false}
								/>
							</AreaChart>
						</ResponsiveContainer>
					</div>
				)}

				{meus.length === 0 ? (
					<p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
						Nenhum aporte ainda. Registre o primeiro acima.
					</p>
				) : (
					<ul className="divide-border max-h-60 divide-y overflow-y-auto rounded-lg border">
						{[...meus].reverse().map((a) => (
							<li
								key={a.id}
								className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
							>
								<span>{formatarMes(a.mes)}</span>
								<span className="flex items-center gap-2">
									<span
										className={cn(
											"font-medium tabular-nums",
											a.valor_centavos < 0 && "text-destructive",
										)}
									>
										{formatBRL(a.valor_centavos)}
									</span>
									<Button
										variant="ghost"
										size="icon"
										onClick={() => remover(a.id)}
										disabled={excluindoId === a.id}
										aria-label={`Remover lançamento de ${formatarMes(a.mes)}`}
									>
										{excluindoId === a.id ? (
											<Loader2 className="size-4 animate-spin" />
										) : (
											<Trash2 className="size-4" />
										)}
									</Button>
								</span>
							</li>
						))}
					</ul>
				)}
			</DialogContent>
		</Dialog>
	);
}

function FormDialog({
	open,
	onOpenChange,
	editando,
	onDone,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	editando: Meta | null;
	onDone: () => void;
}) {
	const {
		control,
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<MetaInput>({
		resolver: zodResolver(metaSchema),
		mode: "onBlur",
		defaultValues: editando
			? {
					nome: editando.nome,
					tipo: editando.tipo,
					alvo_centavos: editando.alvo_centavos,
					data_alvo: editando.data_alvo ? chaveMes(editando.data_alvo) : null,
					observacoes: editando.observacoes,
				}
			: {
					nome: "",
					tipo: "reserva_emergencia",
					alvo_centavos: 0,
					data_alvo: null,
					observacoes: null,
				},
	});

	async function onSubmit(values: MetaInput) {
		const result = editando
			? await atualizarMeta(editando.id, values)
			: await criarMeta(values);

		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success(editando ? "Meta atualizada." : "Meta criada.");
		onOpenChange(false);
		onDone();
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{editando ? "Editar meta" : "Nova meta"}</DialogTitle>
					<DialogDescription>
						Defina o alvo e, se quiser, uma data — o sistema calcula quanto
						guardar por mês.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="m-nome">Nome</Label>
							<Input
								id="m-nome"
								placeholder="Reserva, entrada do apê..."
								aria-invalid={!!errors.nome}
								{...register("nome")}
							/>
							{errors.nome && (
								<p className="text-destructive text-sm" role="alert">
									{errors.nome.message}
								</p>
							)}
						</div>

						<div className="flex flex-col gap-2">
							<Label htmlFor="m-tipo">Tipo</Label>
							<Controller
								control={control}
								name="tipo"
								render={({ field }) => (
									<Select value={field.value} onValueChange={field.onChange}>
										<SelectTrigger id="m-tipo" className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{TIPOS_META.map((t) => (
												<SelectItem key={t.value} value={t.value}>
													{t.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								)}
							/>
						</div>
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="m-alvo">Valor alvo</Label>
							<Controller
								control={control}
								name="alvo_centavos"
								render={({ field }) => (
									<MoneyInput
										id="m-alvo"
										value={field.value}
										onValueChange={field.onChange}
										onBlur={field.onBlur}
										aria-invalid={!!errors.alvo_centavos}
									/>
								)}
							/>
							{errors.alvo_centavos && (
								<p className="text-destructive text-sm" role="alert">
									{errors.alvo_centavos.message}
								</p>
							)}
						</div>

						<div className="flex flex-col gap-2">
							<Label htmlFor="m-data">Data alvo (opcional)</Label>
							<Controller
								control={control}
								name="data_alvo"
								render={({ field }) => (
									<Input
										id="m-data"
										type="month"
										value={field.value ?? ""}
										onChange={(e) =>
											field.onChange(
												e.target.value === "" ? null : e.target.value,
											)
										}
										onBlur={field.onBlur}
									/>
								)}
							/>
							<p className="text-muted-foreground text-xs">
								Com data, o card mostra quanto guardar por mês.
							</p>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="m-obs">Observações (opcional)</Label>
						<Input
							id="m-obs"
							placeholder="Ex.: valor de quitação consultado em julho"
							{...register("observacoes", {
								setValueAs: (v) => (v === "" ? null : v),
							})}
						/>
					</div>

					<DialogFooter>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting && <Loader2 className="size-4 animate-spin" />}
							{editando ? "Salvar" : "Criar"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function ExcluirDialog({
	meta,
	onOpenChange,
	onDone,
}: {
	meta: Meta | null;
	onOpenChange: (open: boolean) => void;
	onDone: () => void;
}) {
	const [pending, setPending] = React.useState(false);

	async function handleDelete() {
		if (!meta) return;
		setPending(true);
		const result = await excluirMeta(meta.id);
		setPending(false);

		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success("Meta excluída.");
		onOpenChange(false);
		onDone();
	}

	return (
		<AlertDialog open={!!meta} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Excluir meta</AlertDialogTitle>
					<AlertDialogDescription>
						{meta?.nome} será removida junto com todo o histórico de aportes.
						Esta ação não pode ser desfeita. Se só quer tirá-la da frente,
						prefira arquivar.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
					<AlertDialogAction
						onClick={(e) => {
							e.preventDefault();
							handleDelete();
						}}
						disabled={pending}
					>
						{pending && <Loader2 className="size-4 animate-spin" />}
						Excluir
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
