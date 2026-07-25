"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

import { chaveMes, mesAtual, somarMeses } from "@/lib/finance/meses";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

// Valor sentinela de "sem filtro" — Radix Select não aceita value vazio.
export const FILTRO_TODOS = "__todos__";

export type OpcaoFiltro = { value: string; label: string };

export type CampoFiltro = {
	id: string;
	// texto mostrado no trigger quando nada está selecionado (ex.: "Categoria")
	label: string;
	valor: string;
	opcoes: OpcaoFiltro[];
	onChange: (valor: string) => void;
};

const MESES_NOME = [
	"Janeiro",
	"Fevereiro",
	"Março",
	"Abril",
	"Maio",
	"Junho",
	"Julho",
	"Agosto",
	"Setembro",
	"Outubro",
	"Novembro",
	"Dezembro",
];

// Seletor de mês: ‹ [mês] [ano] › — setas andam ±1 mês; os selects escolhem
// mês e ano direto. Reaproveitável em entradas, despesas e dashboard.
export function SeletorMes({
	mes,
	onMesChange,
	anosAntes = 10,
	anosDepois = 15,
	className,
}: {
	mes: string;
	onMesChange: (mes: string) => void;
	anosAntes?: number;
	anosDepois?: number;
	className?: string;
}) {
	const [anoStr, mesStr] = chaveMes(mes).split("-");
	const ano = Number(anoStr);

	const anos = React.useMemo(() => {
		const base = Number(mesAtual().slice(0, 4));
		const inicio = Math.min(base - anosAntes, ano);
		const fim = Math.max(base + anosDepois, ano);
		return Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
	}, [ano, anosAntes, anosDepois]);

	function comMes(novoMes: number) {
		onMesChange(`${anoStr}-${String(novoMes).padStart(2, "0")}`);
	}

	function comAno(novoAno: number) {
		onMesChange(`${String(novoAno).padStart(4, "0")}-${mesStr}`);
	}

	return (
		<div
			className={cn(
				"flex w-full items-center gap-1 rounded-xl border bg-card p-1 shadow-raised sm:inline-flex sm:w-auto",
				className,
			)}
		>
			<Button
				variant="default"
				size="icon"
				className="size-8 cursor-pointer"
				onClick={() => onMesChange(somarMeses(mes, -1))}
				aria-label="Mês anterior"
			>
				<ChevronLeft className="size-4" />
			</Button>

			<Select value={mesStr} onValueChange={(v) => comMes(Number(v))}>
				<SelectTrigger
					className="h-8 min-w-0 flex-1 border-0 bg-transparent font-medium shadow-none hover:bg-accent sm:w-28 sm:flex-none"
					aria-label="Mês"
				>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{MESES_NOME.map((nome, i) => (
						<SelectItem key={nome} value={String(i + 1).padStart(2, "0")}>
							{nome}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<Select value={anoStr} onValueChange={(v) => comAno(Number(v))}>
				<SelectTrigger
					className="h-8 min-w-0 flex-1 border-0 bg-transparent font-medium tabular-nums shadow-none hover:bg-accent sm:w-20 sm:flex-none"
					aria-label="Ano"
				>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{anos.map((a) => (
						<SelectItem key={a} value={String(a)}>
							{a}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<Button
				variant="default"
				size="icon"
				className="size-8 cursor-pointer"
				onClick={() => onMesChange(somarMeses(mes, 1))}
				aria-label="Próximo mês"
			>
				<ChevronRight className="size-4" />
			</Button>
		</div>
	);
}

// Barra de filtros: busca por nome + selects configuráveis + limpar.
export function Filtros({
	busca,
	onBuscaChange,
	buscaPlaceholder = "Buscar por nome...",
	campos = [],
	className,
}: {
	busca: string;
	onBuscaChange: (valor: string) => void;
	buscaPlaceholder?: string;
	campos?: CampoFiltro[];
	className?: string;
}) {
	const ativo =
		busca.trim() !== "" || campos.some((c) => c.valor !== FILTRO_TODOS);

	function limpar() {
		onBuscaChange("");
		campos.forEach((c) => c.onChange(FILTRO_TODOS));
	}

	return (
		<div
			className={cn(
				"flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center",
				className,
			)}
		>
			<div className="relative flex-1 sm:min-w-48">
				<Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
				<Input
					value={busca}
					onChange={(e) => onBuscaChange(e.target.value)}
					placeholder={buscaPlaceholder}
					className="pl-9"
					aria-label="Buscar por nome"
				/>
			</div>

			{campos.map((campo) => (
				<Select
					key={campo.id}
					value={campo.valor}
					onValueChange={campo.onChange}
				>
					<SelectTrigger className="w-full sm:w-auto">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value={FILTRO_TODOS}>{campo.label}</SelectItem>
						{campo.opcoes.map((opcao) => (
							<SelectItem key={opcao.value} value={opcao.value}>
								{opcao.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			))}

			{ativo && (
				<Button variant="ghost" size="sm" onClick={limpar}>
					<X className="size-4" />
					Limpar
				</Button>
			)}
		</div>
	);
}
