import { sumCents } from "../money";
import { valorDespesaNoMes, despesaVigenteNoMes, periodoParcelamento } from "./despesas";
import { valorEntradaNoMes } from "./entradas";
import { CATEGORIA_DESPESA_LABEL } from "./labels";
import { chaveMes } from "./meses";
import type {
	CategoriaDespesa,
	Despesa,
	DespesaParcela,
	DespesaValor,
	Entrada,
	EntradaValor,
} from "./types";

// Categorias que representam crédito/dívida, na ordem de ataque (mais caro
// primeiro): cartão > pessoal > financiamento > consignado (em folha, barato).
export const CATEGORIAS_DIVIDA: CategoriaDespesa[] = [
	"cartao_credito",
	"emprestimo_pessoal",
	"financiamento",
	"emprestimo_consignado",
];

// Renda comprovável = só a formal (CLT). É o que a Caixa aceita para crédito.
export function rendaComprovavelNoMes(
	entradas: Entrada[],
	valores: EntradaValor[],
	mes: string,
): number {
	return sumCents(
		entradas
			.filter((e) => e.tipo === "clt")
			.map((e) => valorEntradaNoMes(e, valores, mes)),
	);
}

export type FatiaCategoria = {
	categoria: CategoriaDespesa;
	label: string;
	total: number;
};

// Despesas do mês agrupadas por categoria (só as com valor > 0), maior primeiro.
export function despesasPorCategoria(
	despesas: Despesa[],
	parcelas: DespesaParcela[],
	valores: DespesaValor[],
	mes: string,
): FatiaCategoria[] {
	const mapa = new Map<CategoriaDespesa, number>();
	for (const d of despesas) {
		const v = valorDespesaNoMes(d, parcelas, valores, mes);
		if (v <= 0) continue;
		mapa.set(d.categoria, (mapa.get(d.categoria) ?? 0) + v);
	}
	return [...mapa.entries()]
		.map(([categoria, total]) => ({
			categoria,
			label: CATEGORIA_DESPESA_LABEL[categoria],
			total,
		}))
		.sort((a, b) => b.total - a.total);
}

export function totalDividasNoMes(
	despesas: Despesa[],
	parcelas: DespesaParcela[],
	valores: DespesaValor[],
	mes: string,
): number {
	return sumCents(
		despesas
			.filter((d) => CATEGORIAS_DIVIDA.includes(d.categoria))
			.map((d) => valorDespesaNoMes(d, parcelas, valores, mes)),
	);
}

export type ItemDivida = {
	despesa: Despesa;
	valor: number;
	parcelasPagas: number | null;
	parcelasTotal: number | null;
	quitacao: string | null;
	emFolha: boolean;
};

// Dívidas vigentes no mês, ordenadas pela ordem de ataque (e valor como desempate).
export function dividasAtaque(
	despesas: Despesa[],
	parcelas: DespesaParcela[],
	valores: DespesaValor[],
	mes: string,
): ItemDivida[] {
	return despesas
		.filter(
			(d) => CATEGORIAS_DIVIDA.includes(d.categoria) && despesaVigenteNoMes(d, mes),
		)
		.map((d) => {
			const periodo = d.tipo === "parcelada" ? periodoParcelamento(d) : null;
			const pagas =
				d.tipo === "parcelada"
					? parcelas.filter(
							(p) => p.despesa_id === d.id && chaveMes(p.mes_referencia) <= mes,
						).length
					: null;
			return {
				despesa: d,
				valor: valorDespesaNoMes(d, parcelas, valores, mes),
				parcelasPagas: pagas === null ? null : Math.min(pagas, d.total_parcelas),
				parcelasTotal: d.tipo === "parcelada" ? d.total_parcelas : null,
				quitacao: periodo?.fim ?? null,
				emFolha: d.categoria === "emprestimo_consignado",
			};
		})
		.sort(
			(a, b) =>
				CATEGORIAS_DIVIDA.indexOf(a.despesa.categoria) -
					CATEGORIAS_DIVIDA.indexOf(b.despesa.categoria) || b.valor - a.valor,
		);
}

// Meses até atingir a meta, dado um aporte mensal. 0 = já atingida; null = sem
// aporte (sobra <= 0), logo prazo indefinido.
export function mesesParaMeta(
	atual: number,
	alvo: number,
	aporteMensal: number,
): number | null {
	const falta = alvo - atual;
	if (falta <= 0) return 0;
	if (aporteMensal <= 0) return null;
	return Math.ceil(falta / aporteMensal);
}
