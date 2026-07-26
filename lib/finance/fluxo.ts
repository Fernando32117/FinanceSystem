import { sumCents } from "../money";
import { periodoParcelamento, valorDespesaNoMes } from "./despesas";
import { valorEntradaNoMes } from "./entradas";
import { aporteNecessarioPorMes, atualDaMeta, mesesAteData } from "./metas";
import { chaveMes, mesAtual, somarMeses } from "./meses";
import type {
	Despesa,
	DespesaParcela,
	DespesaValor,
	Entrada,
	EntradaValor,
	Meta,
	MetaAporte,
} from "./types";

export type ItemEntradaMes = {
	entrada: Entrada;
	valor: number;
	comprovavel: boolean;
};

export type ItemDespesaMes = {
	despesa: Despesa;
	valor: number;
	// valor ainda não confirmado (flag da despesa ou variável futura sem lançamento)
	estimativa: boolean;
	parcela: { numero: number; total: number } | null;
};

export type MesFluxoDetalhado = {
	mes: string;
	entradasCentavos: number;
	despesasCentavos: number;
	sobraCentavos: number;
	acumuladoCentavos: number;
	temEstimativa: boolean;
	itensEntrada: ItemEntradaMes[];
	itensDespesa: ItemDespesaMes[];
};

export type DadosFluxo = {
	entradas: Entrada[];
	entradaValores: EntradaValor[];
	despesas: Despesa[];
	parcelas: DespesaParcela[];
	despesaValores: DespesaValor[];
};

// Projeção mês a mês com decomposição e saldo acumulado.
// apenasComprovavel: só renda formal (teste de estresse / visão da Caixa).
export function projetarFluxoDetalhado(
	meses: number,
	dados: DadosFluxo,
	opts: { apenasComprovavel?: boolean; mesHoje?: string } = {},
): MesFluxoDetalhado[] {
	const total = Number.isFinite(meses) && meses > 0 ? Math.trunc(meses) : 0;
	if (total === 0) return [];

	const mesHoje = opts.mesHoje ?? mesAtual();
	const entradas = opts.apenasComprovavel
		? dados.entradas.filter((e) => e.tipo === "clt")
		: dados.entradas;

	let acumulado = 0;
	const resultado: MesFluxoDetalhado[] = [];

	for (let k = 0; k < total; k++) {
		const mes = somarMeses(mesHoje, k);

		const itensEntrada: ItemEntradaMes[] = entradas
			.map((entrada) => ({
				entrada,
				valor: valorEntradaNoMes(entrada, dados.entradaValores, mes),
				comprovavel: entrada.tipo === "clt",
			}))
			.filter((i) => i.valor > 0);

		const itensDespesa: ItemDespesaMes[] = dados.despesas
			.map((despesa) => {
				const valor = valorDespesaNoMes(
					despesa,
					dados.parcelas,
					dados.despesaValores,
					mes,
					mesHoje,
				);
				const lancado = dados.despesaValores.some(
					(v) => v.despesa_id === despesa.id && chaveMes(v.mes) === mes,
				);
				const parcela =
					despesa.tipo === "parcelada"
						? (dados.parcelas.find(
								(p) =>
									p.despesa_id === despesa.id &&
									chaveMes(p.mes_referencia) === mes,
							) ?? null)
						: null;
				return {
					despesa,
					valor,
					estimativa:
						despesa.estimativa ||
						(despesa.tipo === "variavel" && mes > mesHoje && !lancado),
					parcela: parcela
						? { numero: parcela.numero, total: despesa.total_parcelas }
						: null,
				};
			})
			.filter((i) => i.valor > 0);

		const entradasCentavos = sumCents(itensEntrada.map((i) => i.valor));
		const despesasCentavos = sumCents(itensDespesa.map((i) => i.valor));
		const sobra = entradasCentavos - despesasCentavos;
		acumulado += sobra;

		resultado.push({
			mes,
			entradasCentavos,
			despesasCentavos,
			sobraCentavos: sobra,
			acumuladoCentavos: acumulado,
			temEstimativa: itensDespesa.some((i) => i.estimativa),
			itensEntrada,
			itensDespesa,
		});
	}

	return resultado;
}

export type MarcoAlivio = {
	mes: string; // primeiro mês SEM a despesa
	despesa: Despesa;
	alivioCentavos: number; // quanto a sobra mensal aumenta
};

// Meses em que uma despesa com fim conhecido sai da projeção ("aqui a vida
// melhora"). Variáveis nunca acabam; só parceladas e recorrentes com fim.
export function marcosAlivio(
	despesas: Despesa[],
	horizonte: number,
	mesHoje: string = mesAtual(),
): MarcoAlivio[] {
	const ultimo = somarMeses(mesHoje, horizonte - 1);

	return despesas
		.map((despesa) => {
			const fim =
				despesa.tipo === "parcelada"
					? (periodoParcelamento(despesa)?.fim ?? null)
					: despesa.tipo === "recorrente" && despesa.vigencia_fim
						? chaveMes(despesa.vigencia_fim)
						: null;
			if (!fim || despesa.valor_centavos <= 0) return null;

			const marco = somarMeses(fim, 1);
			if (fim < mesHoje || marco > ultimo) return null;

			return { mes: marco, despesa, alivioCentavos: despesa.valor_centavos };
		})
		.filter((m): m is MarcoAlivio => m !== null)
		.sort(
			(a, b) =>
				a.mes.localeCompare(b.mes) || b.alivioCentavos - a.alivioCentavos,
		);
}

// Soma dos aportes mensais que as metas ativas pedem num dado mês. O valor de
// cada meta é fixado hoje (faltante atual / meses até a data) e ela sai da
// conta depois da data alvo. Metas sem data não pedem valor mensal.
export function aportesNecessariosPorMes(
	metas: Meta[],
	aportes: MetaAporte[],
	mesHoje: string = mesAtual(),
): { mesAlvo: string; valorMensal: number }[] {
	return metas
		.filter((m) => m.status === "ativa" && m.data_alvo)
		.map((m) => {
			const falta = Math.max(
				m.alvo_centavos - atualDaMeta(m.id, aportes),
				0,
			);
			const mesAlvo = chaveMes(m.data_alvo!);
			const valor = aporteNecessarioPorMes(
				falta,
				mesesAteData(mesHoje, m.data_alvo!),
			);
			return valor === null || valor === 0
				? null
				: { mesAlvo, valorMensal: valor };
		})
		.filter((m): m is { mesAlvo: string; valorMensal: number } => m !== null);
}

export function aportesNecessariosNoMes(
	necessarios: { mesAlvo: string; valorMensal: number }[],
	mes: string,
): number {
	return sumCents(
		necessarios.filter((n) => mes <= n.mesAlvo).map((n) => n.valorMensal),
	);
}
