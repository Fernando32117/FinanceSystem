import { sumCents } from "../money";
import { chaveMes, mesAtual, somarMeses } from "./meses";
import type { Meta, MetaAporte } from "./types";

export function aportesDaMeta(
	metaId: string,
	aportes: MetaAporte[],
): MetaAporte[] {
	return aportes
		.filter((a) => a.meta_id === metaId)
		.sort(
			(a, b) =>
				chaveMes(a.mes).localeCompare(chaveMes(b.mes)) ||
				a.criado_em.localeCompare(b.criado_em),
		);
}

// Saldo da meta = soma dos aportes (negativo = retirada), nunca abaixo de zero.
export function atualDaMeta(metaId: string, aportes: MetaAporte[]): number {
	return Math.max(0, sumCents(aportesDaMeta(metaId, aportes).map((a) => a.valor_centavos)));
}

// Fração 0..1 para barra de progresso, protegida contra alvo <= 0.
export function progressoMeta(atual: number, alvo: number): number {
	if (!Number.isFinite(atual) || !Number.isFinite(alvo) || alvo <= 0) return 0;
	return Math.min(Math.max(atual / alvo, 0), 1);
}

// Meses do mês atual até o mês alvo (0 = este mês; negativo = já passou).
export function mesesAteData(mesHoje: string, dataAlvo: string): number {
	const [anoH, mesH] = chaveMes(mesHoje).split("-").map(Number);
	const [anoA, mesA] = chaveMes(dataAlvo).split("-").map(Number);
	return (anoA - anoH) * 12 + (mesA - mesH);
}

// Quanto guardar por mês para fechar a meta até a data. null = data já passou.
export function aporteNecessarioPorMes(
	faltante: number,
	mesesRestantes: number,
): number | null {
	if (faltante <= 0) return 0;
	if (mesesRestantes <= 0) return null;
	return Math.ceil(faltante / mesesRestantes);
}

// Ritmo médio: aportes dos últimos `janela` meses (até mesHoje) divididos pelos
// meses desde o primeiro aporte dentro da janela — quem começou há 2 meses não
// é diluído por 6.
export function ritmoMensal(
	aportes: MetaAporte[],
	mesHoje: string = mesAtual(),
	janela = 6,
): number {
	const inicioJanela = somarMeses(mesHoje, -(janela - 1));
	const noPeriodo = aportes.filter((a) => {
		const m = chaveMes(a.mes);
		return m >= inicioJanela && m <= mesHoje;
	});
	if (noPeriodo.length === 0) return 0;

	const primeiro = noPeriodo.reduce(
		(min, a) => (chaveMes(a.mes) < min ? chaveMes(a.mes) : min),
		chaveMes(noPeriodo[0].mes),
	);
	const meses = mesesAteData(primeiro, mesHoje) + 1;
	const total = sumCents(noPeriodo.map((a) => a.valor_centavos));
	return meses > 0 ? Math.round(total / meses) : 0;
}

// Mês projetado de conclusão no ritmo atual. null = sem ritmo (não dá pra projetar).
export function mesProjetado(
	faltante: number,
	ritmo: number,
	mesHoje: string = mesAtual(),
): string | null {
	if (faltante <= 0) return mesHoje;
	if (ritmo <= 0) return null;
	return somarMeses(mesHoje, Math.ceil(faltante / ritmo));
}

// Situação exibida no card. Os status gravados (pausada/concluida/arquivada)
// prevalecem; para metas ativas deriva de progresso, data e ritmo.
export type SituacaoMeta =
	| "concluida"
	| "pausada"
	| "arquivada"
	| "atrasada"
	| "em_risco"
	| "no_prazo"
	| "sem_data";

export function situacaoMeta(
	meta: Pick<Meta, "status" | "alvo_centavos" | "data_alvo">,
	atual: number,
	ritmo: number,
	mesHoje: string = mesAtual(),
): SituacaoMeta {
	if (meta.status !== "ativa") return meta.status;
	if (meta.alvo_centavos > 0 && atual >= meta.alvo_centavos) return "concluida";
	if (!meta.data_alvo) return "sem_data";

	const mesAlvo = chaveMes(meta.data_alvo);
	if (mesAlvo < mesHoje) return "atrasada";

	const projecao = mesProjetado(meta.alvo_centavos - atual, ritmo, mesHoje);
	return projecao === null || projecao > mesAlvo ? "em_risco" : "no_prazo";
}

// Reserva de emergência sempre primeiro; depois ordem de cadastro.
export function ordenarMetas<T extends Pick<Meta, "tipo" | "criado_em">>(
	metas: T[],
): T[] {
	return [...metas].sort(
		(a, b) =>
			Number(b.tipo === "reserva_emergencia") -
				Number(a.tipo === "reserva_emergencia") ||
			a.criado_em.localeCompare(b.criado_em),
	);
}
