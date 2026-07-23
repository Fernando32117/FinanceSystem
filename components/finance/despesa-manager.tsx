"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
	CalendarRange,
	CircleDashed,
	Eye,
	Gauge,
	Loader2,
	Pencil,
	Plus,
	Repeat,
	Trash2,
	TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

import {
	atualizarDespesa,
	criarDespesa,
	excluirDespesa,
	excluirDespesaValor,
	lancarDespesaValor,
} from "@/app/actions/despesas";
import { despesaSchema, type DespesaInput } from "@/lib/schemas";
import {
	CATEGORIAS_DESPESA,
	CATEGORIA_DESPESA_LABEL,
} from "@/lib/finance/labels";
import {
	despesaVigenteNoMes,
	periodoParcelamento,
	totalDespesasNoMes,
	valorDespesaNoMes,
} from "@/lib/finance/despesas";
import { chaveMes, formatarMes, mesAtual } from "@/lib/finance/meses";
import type {
	Despesa,
	DespesaParcela,
	DespesaValor,
	TipoDespesa,
} from "@/lib/finance/types";
import { formatBRL, sumCents } from "@/lib/money";
import { MoneyInput } from "@/components/finance/money-input";
import {
	FILTRO_TODOS,
	Filtros,
	SeletorMes,
	type CampoFiltro,
} from "@/components/finance/filtros";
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

const MODOS: { value: TipoDespesa; label: string }[] = [
	{ value: "recorrente", label: "Recorrente" },
	{ value: "parcelada", label: "Parcelada" },
	{ value: "variavel", label: "Variável (mês a mês)" },
];

export function DespesaManager({
	despesas,
	parcelas,
	valores,
}: {
	despesas: Despesa[];
	parcelas: DespesaParcela[];
	valores: DespesaValor[];
}) {
	const router = useRouter();
	const [formOpen, setFormOpen] = React.useState(false);
	const [formNonce, setFormNonce] = React.useState(0);
	const [editando, setEditando] = React.useState<Despesa | null>(null);
	const [excluindo, setExcluindo] = React.useState<Despesa | null>(null);
	const [vendo, setVendo] = React.useState<Despesa | null>(null);

	const [mes, setMes] = React.useState(mesAtual);
	const [busca, setBusca] = React.useState("");
	const [categoria, setCategoria] = React.useState(FILTRO_TODOS);
	const [tipoFiltro, setTipoFiltro] = React.useState(FILTRO_TODOS);

	const total = totalDespesasNoMes(despesas, parcelas, valores, mes);

	const noMes = despesas.filter((d) => despesaVigenteNoMes(d, mes));
	const estimativas = despesas.filter(
		(d) => d.estimativa && despesaVigenteNoMes(d, mes),
	);
	const estimadoCentavos = sumCents(
		estimativas.map((d) => valorDespesaNoMes(d, parcelas, valores, mes)),
	);

	const despesasFiltradas = React.useMemo(() => {
		const q = busca.trim().toLowerCase();
		return despesas.filter((d) => {
			if (q && !d.nome.toLowerCase().includes(q)) return false;
			if (categoria !== FILTRO_TODOS && d.categoria !== categoria) return false;
			if (tipoFiltro !== FILTRO_TODOS && d.tipo !== tipoFiltro) return false;
			return true;
		});
	}, [despesas, busca, categoria, tipoFiltro]);

	const filtroAtivo =
		busca.trim() !== "" ||
		categoria !== FILTRO_TODOS ||
		tipoFiltro !== FILTRO_TODOS;

	const campos: CampoFiltro[] = [
		{
			id: "categoria",
			label: "Categoria",
			valor: categoria,
			onChange: setCategoria,
			opcoes: CATEGORIAS_DESPESA,
		},
		{
			id: "tipo",
			label: "Tipo",
			valor: tipoFiltro,
			onChange: setTipoFiltro,
			opcoes: MODOS,
		},
	];

	const grupos = CATEGORIAS_DESPESA.map((categoria) => {
		const itens = despesasFiltradas.filter(
			(d) => d.categoria === categoria.value,
		);
		return {
			...categoria,
			itens,
			subtotal: sumCents(
				itens.map((d) => valorDespesaNoMes(d, parcelas, valores, mes)),
			),
		};
	}).filter((g) => g.itens.length > 0);

	const totalVisivel = sumCents(grupos.map((g) => g.subtotal));

	function abrir(despesa: Despesa | null) {
		setEditando(despesa);
		setFormNonce((n) => n + 1);
		setFormOpen(true);
	}

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Despesas</h1>
					<p className="text-muted-foreground mt-1 text-sm">
						O que sai em {formatarMes(mes)}.
					</p>
				</div>
				<div className="flex items-center gap-2">
					<SeletorMes mes={mes} onMesChange={setMes} />
					<Button onClick={() => abrir(null)}>
						<Plus className="size-4" />
						Nova despesa
					</Button>
				</div>
			</div>

			<div className="grid gap-3 sm:grid-cols-2">
				<Card>
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<TrendingDown className="size-4" />
							Total de {formatarMes(mes)}
						</div>
						<p className="mt-1 text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
							{formatBRL(total)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							{noMes.length}{" "}
							{noMes.length === 1 ? "despesa no mês" : "despesas no mês"}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardContent className="p-4">
						<div className="text-muted-foreground flex items-center gap-1.5 text-sm">
							<CircleDashed className="size-4" />
							Em estimativa
						</div>
						<p className="mt-1 text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
							{formatBRL(estimadoCentavos)}
						</p>
						<p className="text-muted-foreground mt-0.5 text-xs">
							{estimativas.length === 0
								? "Todos os valores confirmados"
								: `${estimativas.length} ${estimativas.length === 1 ? "valor ainda não confirmado" : "valores ainda não confirmados"}`}
						</p>
					</CardContent>
				</Card>
			</div>

			{despesas.length === 0 ? (
				<div className="border-border/60 bg-muted/30 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
					<div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
						<TrendingDown className="size-6" />
					</div>
					<p className="text-sm font-medium">Nenhuma despesa cadastrada</p>
					<p className="text-muted-foreground max-w-sm text-sm">
						Moradia e mercado são recorrentes; financiamentos são parcelados;
						cartão e luz são variáveis (você lança o valor de cada mês).
					</p>
					<Button variant="outline" size="sm" onClick={() => abrir(null)}>
						<Plus className="size-4" />
						Adicionar a primeira
					</Button>
				</div>
			) : (
				<div className="flex flex-col gap-5">
					<Filtros
						busca={busca}
						onBuscaChange={setBusca}
						buscaPlaceholder="Buscar despesa..."
						campos={campos}
					/>

					{grupos.length === 0 ? (
						<p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
							Nenhuma despesa corresponde aos filtros.
						</p>
					) : (
						<>
							{grupos.map((grupo) => (
								<section key={grupo.value}>
									<div className="mb-2 flex items-baseline justify-between gap-3">
										<h2 className="text-muted-foreground text-sm font-medium">
											{grupo.label}
										</h2>
										<span className="text-muted-foreground text-sm tabular-nums">
											{formatBRL(grupo.subtotal)}
										</span>
									</div>

									<ul className="divide-border divide-y rounded-xl border">
										{grupo.itens.map((despesa) => (
											<LinhaDespesa
												key={despesa.id}
												despesa={despesa}
												parcelas={parcelas}
												valores={valores}
												mes={mes}
												onVer={() => setVendo(despesa)}
												onEditar={() => abrir(despesa)}
												onExcluir={() => setExcluindo(despesa)}
											/>
										))}
									</ul>
								</section>
							))}

							<div className="flex items-baseline justify-between gap-3 rounded-xl border px-4 py-3">
								<span className="font-medium">
									{filtroAtivo
										? "Total filtrado"
										: `Total de ${formatarMes(mes)}`}
								</span>
								<span className="text-lg font-semibold tabular-nums text-rose-600 dark:text-rose-400">
									{formatBRL(totalVisivel)}
								</span>
							</div>
						</>
					)}
				</div>
			)}

			<FormDialog
				key={formNonce}
				open={formOpen}
				onOpenChange={setFormOpen}
				editando={editando}
				mesAtualChave={mes}
				onDone={() => router.refresh()}
			/>

			<VerDialog
				despesa={vendo}
				parcelas={parcelas}
				valores={valores}
				mes={mes}
				onOpenChange={(o) => !o && setVendo(null)}
				onDone={() => router.refresh()}
			/>

			<ExcluirDialog
				despesa={excluindo}
				onOpenChange={(o) => !o && setExcluindo(null)}
				onDone={() => router.refresh()}
			/>
		</div>
	);
}

function LinhaDespesa({
	despesa,
	parcelas,
	valores,
	mes,
	onVer,
	onEditar,
	onExcluir,
}: {
	despesa: Despesa;
	parcelas: DespesaParcela[];
	valores: DespesaValor[];
	mes: string;
	onVer: () => void;
	onEditar: () => void;
	onExcluir: () => void;
}) {
	const valor = valorDespesaNoMes(despesa, parcelas, valores, mes);
	const periodo = periodoParcelamento(despesa);
	const pagas = parcelas.filter(
		(p) => p.despesa_id === despesa.id && chaveMes(p.mes_referencia) <= mes,
	).length;
	const lancado = valores.some(
		(v) => v.despesa_id === despesa.id && chaveMes(v.mes) === mes,
	);

	return (
		<li className="hover:bg-muted/40 flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between">
			<div className="min-w-0">
				<div className="flex flex-wrap items-center gap-2">
					<span className="font-medium wrap-break-word">{despesa.nome}</span>
					{despesa.estimativa && (
						<Badge
							variant="outline"
							className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400"
						>
							<CircleDashed className="size-3" />
							Estimativa
						</Badge>
					)}
				</div>

				<div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
					{despesa.tipo === "parcelada" && periodo ? (
						<>
							<Badge variant="secondary" className="gap-1">
								<CalendarRange className="size-3" />
								{Math.min(pagas, despesa.total_parcelas)}/
								{despesa.total_parcelas}
							</Badge>
							<span className="tabular-nums">
								{formatarMes(periodo.inicio)} → {formatarMes(periodo.fim)}
							</span>
						</>
					) : despesa.tipo === "variavel" ? (
						<>
							<Badge variant="secondary" className="gap-1">
								<Gauge className="size-3" />
								Variável
							</Badge>
							{!lancado && <span>sem lançamento neste mês</span>}
						</>
					) : (
						<>
							<Badge variant="secondary" className="gap-1">
								<Repeat className="size-3" />
								Recorrente
							</Badge>
							{despesa.vigencia_fim && (
								<span>até {formatarMes(despesa.vigencia_fim)}</span>
							)}
						</>
					)}
				</div>
			</div>

			<div className="flex items-center justify-between gap-2 sm:justify-end">
				<span
					className={`font-semibold tabular-nums ${
						valor === 0
							? "text-muted-foreground"
							: despesa.estimativa
								? "text-amber-600 dark:text-amber-400"
								: ""
					}`}
				>
					{formatBRL(valor)}
				</span>
				<div className="flex gap-1">
					<Button
						variant="ghost"
						size="icon"
						onClick={onVer}
						aria-label={`Ver detalhes de ${despesa.nome}`}
					>
						<Eye className="size-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						onClick={onEditar}
						aria-label={`Editar ${despesa.nome}`}
					>
						<Pencil className="size-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						onClick={onExcluir}
						aria-label={`Excluir ${despesa.nome}`}
					>
						<Trash2 className="size-4" />
					</Button>
				</div>
			</div>
		</li>
	);
}

function VerDialog({
	despesa,
	parcelas,
	valores,
	mes,
	onOpenChange,
	onDone,
}: {
	despesa: Despesa | null;
	parcelas: DespesaParcela[];
	valores: DespesaValor[];
	mes: string;
	onOpenChange: (open: boolean) => void;
	onDone: () => void;
}) {
	if (!despesa) return null;

	return (
		<Dialog open={!!despesa} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>{despesa.nome}</DialogTitle>
					<DialogDescription>
						{CATEGORIA_DESPESA_LABEL[despesa.categoria]} ·{" "}
						{despesa.tipo === "parcelada"
							? `${despesa.total_parcelas}x de ${formatBRL(despesa.valor_centavos)}`
							: despesa.tipo === "variavel"
								? "variável — valor lançado por mês"
								: "recorrente"}
					</DialogDescription>
				</DialogHeader>

				{despesa.tipo === "parcelada" ? (
					<ParcelasView despesa={despesa} parcelas={parcelas} mes={mes} />
				) : despesa.tipo === "variavel" ? (
					<VariavelView
						despesa={despesa}
						valores={valores}
						mes={mes}
						onDone={onDone}
					/>
				) : (
					<RecorrenteView despesa={despesa} />
				)}
			</DialogContent>
		</Dialog>
	);
}

function RecorrenteView({ despesa }: { despesa: Despesa }) {
	return (
		<div className="flex flex-col gap-3">
			<div className="grid grid-cols-2 gap-3">
				<div className="rounded-lg border p-3">
					<p className="text-muted-foreground text-xs">Valor mensal</p>
					<p className="mt-0.5 text-lg font-semibold tabular-nums">
						{formatBRL(despesa.valor_centavos)}
					</p>
				</div>
				<div className="rounded-lg border p-3">
					<p className="text-muted-foreground text-xs">Vigência</p>
					<p className="mt-0.5 font-medium">
						{despesa.vigencia_inicio
							? formatarMes(despesa.vigencia_inicio)
							: "desde sempre"}{" "}
						→{" "}
						{despesa.vigencia_fim
							? formatarMes(despesa.vigencia_fim)
							: "sem fim"}
					</p>
				</div>
			</div>
			<p className="text-muted-foreground text-sm">
				Para encerrar, edite e informe o mês final na vigência — os meses
				anteriores continuam contando.
			</p>
		</div>
	);
}

function ParcelasView({
	despesa,
	parcelas,
	mes,
}: {
	despesa: Despesa;
	parcelas: DespesaParcela[];
	mes: string;
}) {
	const linhas = parcelas
		.filter((p) => p.despesa_id === despesa.id)
		.sort((a, b) => a.numero - b.numero);
	const periodo = periodoParcelamento(despesa);
	const total = sumCents(linhas.map((l) => l.valor_centavos));

	return (
		<div className="flex flex-col gap-3">
			<div className="grid grid-cols-2 gap-3">
				<div className="rounded-lg border p-3">
					<p className="text-muted-foreground text-xs">Período</p>
					<p className="mt-0.5 font-medium">
						{periodo
							? `${formatarMes(periodo.inicio)} → ${formatarMes(periodo.fim)}`
							: "—"}
					</p>
				</div>
				<div className="rounded-lg border p-3">
					<p className="text-muted-foreground text-xs">Total do parcelamento</p>
					<p className="mt-0.5 font-medium tabular-nums">{formatBRL(total)}</p>
				</div>
			</div>

			{linhas.length === 0 ? (
				<p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
					Nenhuma parcela gerada.
				</p>
			) : (
				<ul className="divide-border max-h-72 divide-y overflow-y-auto rounded-lg border">
					{linhas.map((linha) => {
						const atual = chaveMes(linha.mes_referencia) === mes;
						const passada = chaveMes(linha.mes_referencia) < mes;
						return (
							<li
								key={linha.id}
								className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${atual ? "bg-muted/60" : ""}`}
							>
								<span className="flex items-center gap-2">
									<span className="text-muted-foreground tabular-nums">
										{linha.numero}/{despesa.total_parcelas}
									</span>
									<span className={passada ? "text-muted-foreground" : ""}>
										{formatarMes(linha.mes_referencia)}
									</span>
									{atual && <Badge variant="secondary">este mês</Badge>}
								</span>
								<span
									className={`tabular-nums ${passada ? "text-muted-foreground" : "font-medium"}`}
								>
									{formatBRL(linha.valor_centavos)}
								</span>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}

function VariavelView({
	despesa,
	valores,
	mes,
	onDone,
}: {
	despesa: Despesa;
	valores: DespesaValor[];
	mes: string;
	onDone: () => void;
}) {
	const [novoMes, setNovoMes] = React.useState(mes);
	const [valorCentavos, setValorCentavos] = React.useState(0);
	const [salvando, setSalvando] = React.useState(false);
	const [excluindoId, setExcluindoId] = React.useState<string | null>(null);

	const linhas = valores
		.filter((v) => v.despesa_id === despesa.id)
		.sort((a, b) => chaveMes(b.mes).localeCompare(chaveMes(a.mes)));

	async function lancar(e: React.FormEvent) {
		e.preventDefault();
		if (!novoMes) {
			toast.error("Escolha o mês.");
			return;
		}
		setSalvando(true);
		const result = await lancarDespesaValor({
			despesa_id: despesa.id,
			mes: novoMes,
			valor_centavos: valorCentavos,
		});
		setSalvando(false);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success("Valor lançado.");
		setValorCentavos(0);
		onDone();
	}

	async function remover(id: string) {
		setExcluindoId(id);
		const result = await excluirDespesaValor(id);
		setExcluindoId(null);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success("Lançamento removido.");
		onDone();
	}

	return (
		<div className="flex flex-col gap-4">
			<form
				onSubmit={lancar}
				className="flex flex-col gap-3 sm:flex-row sm:items-end"
			>
				<div className="flex flex-col gap-2 sm:w-40">
					<Label htmlFor="v-mes">Mês</Label>
					<Input
						id="v-mes"
						type="month"
						value={novoMes}
						onChange={(e) => setNovoMes(e.target.value)}
						disabled={salvando}
					/>
				</div>
				<div className="flex flex-1 flex-col gap-2">
					<Label htmlFor="v-valor">Valor</Label>
					<MoneyInput
						id="v-valor"
						value={valorCentavos}
						onValueChange={setValorCentavos}
						disabled={salvando}
					/>
				</div>
				<Button type="submit" disabled={salvando}>
					{salvando ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					Lançar
				</Button>
			</form>

			{despesa.valor_centavos > 0 && (
				<p className="text-muted-foreground text-xs">
					Meses futuros sem lançamento usam a estimativa de{" "}
					{formatBRL(despesa.valor_centavos)} na projeção.
				</p>
			)}

			{linhas.length === 0 ? (
				<p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
					Nenhum valor lançado ainda.
				</p>
			) : (
				<ul className="divide-border max-h-72 divide-y overflow-y-auto rounded-lg border">
					{linhas.map((linha) => {
						const atual = chaveMes(linha.mes) === mes;
						return (
							<li
								key={linha.id}
								className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${atual ? "bg-muted/60" : ""}`}
							>
								<span className="flex items-center gap-2">
									{formatarMes(linha.mes)}
									{atual && <Badge variant="secondary">este mês</Badge>}
								</span>
								<span className="flex items-center gap-2">
									<span className="font-medium tabular-nums">
										{formatBRL(linha.valor_centavos)}
									</span>
									<Button
										variant="ghost"
										size="icon"
										onClick={() => remover(linha.id)}
										disabled={excluindoId === linha.id}
										aria-label={`Remover ${formatarMes(linha.mes)}`}
									>
										{excluindoId === linha.id ? (
											<Loader2 className="size-4 animate-spin" />
										) : (
											<Trash2 className="size-4" />
										)}
									</Button>
								</span>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}

function FormDialog({
	open,
	onOpenChange,
	editando,
	mesAtualChave,
	onDone,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	editando: Despesa | null;
	mesAtualChave: string;
	onDone: () => void;
}) {
	const {
		control,
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<DespesaInput>({
		resolver: zodResolver(despesaSchema),
		mode: "onBlur",
		defaultValues: editando
			? {
					categoria: editando.categoria,
					nome: editando.nome,
					tipo: editando.tipo,
					valor_centavos: editando.valor_centavos,
					total_parcelas: editando.total_parcelas,
					mes_inicio: editando.mes_inicio
						? chaveMes(editando.mes_inicio)
						: null,
					vigencia_inicio: editando.vigencia_inicio
						? chaveMes(editando.vigencia_inicio)
						: null,
					vigencia_fim: editando.vigencia_fim
						? chaveMes(editando.vigencia_fim)
						: null,
					estimativa: editando.estimativa,
				}
			: {
					categoria: "moradia",
					nome: "",
					tipo: "recorrente",
					valor_centavos: 0,
					total_parcelas: 0,
					mes_inicio: null,
					vigencia_inicio: mesAtualChave,
					vigencia_fim: null,
					estimativa: false,
				},
	});

	const tipo = useWatch({ control, name: "tipo" });

	async function onSubmit(values: DespesaInput) {
		const result = editando
			? await atualizarDespesa(editando.id, values)
			: await criarDespesa(values);

		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success(editando ? "Despesa atualizada." : "Despesa criada.");
		onOpenChange(false);
		onDone();
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>
						{editando ? "Editar despesa" : "Nova despesa"}
					</DialogTitle>
					<DialogDescription>
						Recorrente é fixa; parcelada tem fim; variável você lança por mês.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="categoria">Categoria</Label>
							<Controller
								control={control}
								name="categoria"
								render={({ field }) => (
									<Select value={field.value} onValueChange={field.onChange}>
										<SelectTrigger id="categoria" className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{CATEGORIAS_DESPESA.map((c) => (
												<SelectItem key={c.value} value={c.value}>
													{c.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								)}
							/>
						</div>

						<div className="flex flex-col gap-2">
							<Label htmlFor="nome">Nome</Label>
							<Input
								id="nome"
								placeholder="Aluguel, Nubank, financiamento..."
								aria-invalid={!!errors.nome}
								{...register("nome")}
							/>
							{errors.nome && (
								<p className="text-destructive text-sm" role="alert">
									{errors.nome.message}
								</p>
							)}
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="tipo">Tipo</Label>
						<Controller
							control={control}
							name="tipo"
							render={({ field }) => (
								<Select value={field.value} onValueChange={field.onChange}>
									<SelectTrigger id="tipo" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{MODOS.map((m) => (
											<SelectItem key={m.value} value={m.value}>
												{m.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						/>
						<p className="text-muted-foreground text-xs">
							{tipo === "parcelada"
								? "Gera as parcelas e some quando acabam. Ex.: financiamento."
								: tipo === "variavel"
									? "Muda todo mês; você lança o valor de cada fatura no ícone de olho. Ex.: cartão, luz."
									: "Mesmo valor todo mês, dentro da vigência. Ex.: aluguel, assinatura."}
						</p>
					</div>

					<div
						className={`grid gap-4 ${tipo === "parcelada" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
					>
						<div className="flex flex-col gap-2">
							<Label htmlFor="valor">
								{tipo === "parcelada"
									? "Valor da parcela"
									: tipo === "variavel"
										? "Estimativa mensal"
										: "Valor mensal"}
							</Label>
							<Controller
								control={control}
								name="valor_centavos"
								render={({ field }) => (
									<MoneyInput
										id="valor"
										value={field.value}
										onValueChange={field.onChange}
										onBlur={field.onBlur}
										aria-invalid={!!errors.valor_centavos}
									/>
								)}
							/>
							{errors.valor_centavos ? (
								<p className="text-destructive text-sm" role="alert">
									{errors.valor_centavos.message}
								</p>
							) : (
								tipo === "variavel" && (
									<p className="text-muted-foreground text-xs">
										Opcional. Usada só na projeção de meses futuros.
									</p>
								)
							)}
						</div>

						{tipo === "parcelada" && (
							<>
								<div className="flex flex-col gap-2">
									<Label htmlFor="total">Nº de parcelas</Label>
									<Controller
										control={control}
										name="total_parcelas"
										render={({ field }) => (
											<Input
												id="total"
												type="number"
												min={1}
												step={1}
												value={field.value || ""}
												onChange={(e) =>
													field.onChange(Number(e.target.value || 0))
												}
												onBlur={field.onBlur}
												aria-invalid={!!errors.total_parcelas}
											/>
										)}
									/>
									{errors.total_parcelas && (
										<p className="text-destructive text-sm" role="alert">
											{errors.total_parcelas.message}
										</p>
									)}
								</div>

								<div className="flex flex-col gap-2">
									<Label htmlFor="inicio">1ª parcela</Label>
									<Controller
										control={control}
										name="mes_inicio"
										render={({ field }) => (
											<Input
												id="inicio"
												type="month"
												value={field.value ?? ""}
												onChange={(e) =>
													field.onChange(
														e.target.value === "" ? null : e.target.value,
													)
												}
												onBlur={field.onBlur}
												aria-invalid={!!errors.mes_inicio}
											/>
										)}
									/>
									{errors.mes_inicio && (
										<p className="text-destructive text-sm" role="alert">
											{errors.mes_inicio.message}
										</p>
									)}
								</div>
							</>
						)}
					</div>

					{tipo === "recorrente" && (
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="vig-inicio">Vale a partir de</Label>
								<Controller
									control={control}
									name="vigencia_inicio"
									render={({ field }) => (
										<Input
											id="vig-inicio"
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
									Vazio = desde sempre.
								</p>
							</div>

							<div className="flex flex-col gap-2">
								<Label htmlFor="vig-fim">Até (opcional)</Label>
								<Controller
									control={control}
									name="vigencia_fim"
									render={({ field }) => (
										<Input
											id="vig-fim"
											type="month"
											value={field.value ?? ""}
											onChange={(e) =>
												field.onChange(
													e.target.value === "" ? null : e.target.value,
												)
											}
											onBlur={field.onBlur}
											aria-invalid={!!errors.vigencia_fim}
										/>
									)}
								/>
								{errors.vigencia_fim ? (
									<p className="text-destructive text-sm" role="alert">
										{errors.vigencia_fim.message}
									</p>
								) : (
									<p className="text-muted-foreground text-xs">
										Preencha para encerrar sem apagar o histórico.
									</p>
								)}
							</div>
						</div>
					)}

					{tipo !== "variavel" && (
						<div className="flex items-start justify-between gap-4 rounded-lg border p-3">
							<div className="min-w-0">
								<Label htmlFor="estimativa">É estimativa?</Label>
								<p className="text-muted-foreground mt-1 text-xs">
									Quando você ainda não tem o valor exato.
								</p>
							</div>
							<Controller
								control={control}
								name="estimativa"
								render={({ field }) => (
									<Switch
										id="estimativa"
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
								)}
							/>
						</div>
					)}

					{editando?.tipo === "parcelada" && (
						<p className="text-muted-foreground rounded-lg border p-3 text-xs">
							Salvar regera todas as parcelas a partir dos valores acima.
						</p>
					)}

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
	despesa,
	onOpenChange,
	onDone,
}: {
	despesa: Despesa | null;
	onOpenChange: (open: boolean) => void;
	onDone: () => void;
}) {
	const [pending, setPending] = React.useState(false);

	async function handleDelete() {
		if (!despesa) return;
		setPending(true);
		const result = await excluirDespesa(despesa.id);
		setPending(false);

		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		toast.success("Despesa excluída.");
		onOpenChange(false);
		onDone();
	}

	return (
		<AlertDialog open={!!despesa} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Excluir despesa</AlertDialogTitle>
					<AlertDialogDescription>
						{despesa?.nome} será removida, junto com todo o histórico (parcelas
						ou lançamentos). Esta ação não pode ser desfeita.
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
