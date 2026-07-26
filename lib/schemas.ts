import { z } from "zod";

import {
	CATEGORIAS_DESPESA_VALUES,
	TIPOS_ENTRADA_VALUES,
	TIPOS_META_VALUES,
} from "@/lib/finance/labels";

const mes = z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido.");

export const entradaSchema = z.object({
	nome: z.string().trim().min(1, "Informe o nome."),
	tipo: z.enum(TIPOS_ENTRADA_VALUES),
	recorrente: z.boolean(),
	valor_centavos: z.number().int().min(0, "Valor inválido."),
	mes,
});

export type EntradaInput = z.infer<typeof entradaSchema>;

export const entradaValorSchema = z.object({
	entrada_id: z.uuid(),
	mes,
	valor_centavos: z.number().int().min(0, "Valor inválido."),
});

export type EntradaValorInput = z.infer<typeof entradaValorSchema>;

export const despesaSchema = z
	.object({
		categoria: z.enum(CATEGORIAS_DESPESA_VALUES),
		nome: z.string().trim().min(1, "Informe o nome."),
		tipo: z.enum(["recorrente", "parcelada", "variavel"]),
		valor_centavos: z.number().int().min(0, "Valor inválido."),
		total_parcelas: z.number().int().min(0),
		mes_inicio: mes.nullable(),
		vigencia_inicio: mes.nullable(),
		vigencia_fim: mes.nullable(),
		estimativa: z.boolean(),
	})
	.refine((v) => v.tipo !== "parcelada" || v.total_parcelas >= 1, {
		message: "Informe quantas parcelas.",
		path: ["total_parcelas"],
	})
	.refine((v) => v.tipo !== "parcelada" || !!v.mes_inicio, {
		message: "Informe o mês da primeira parcela.",
		path: ["mes_inicio"],
	})
	.refine(
		(v) =>
			!v.vigencia_inicio ||
			!v.vigencia_fim ||
			v.vigencia_fim >= v.vigencia_inicio,
		{ message: "O fim não pode ser antes do início.", path: ["vigencia_fim"] },
	);

export type DespesaInput = z.infer<typeof despesaSchema>;

export const despesaValorSchema = z.object({
	despesa_id: z.uuid(),
	mes,
	valor_centavos: z.number().int().min(0, "Valor inválido."),
});

export type DespesaValorInput = z.infer<typeof despesaValorSchema>;

export const metaSchema = z.object({
	nome: z.string().trim().min(1, "Informe o nome."),
	tipo: z.enum(TIPOS_META_VALUES),
	alvo_centavos: z.number().int().min(1, "Informe o valor alvo."),
	data_alvo: mes.nullable(),
	observacoes: z.string().trim().nullable(),
});

export type MetaInput = z.infer<typeof metaSchema>;

export const metaAporteSchema = z.object({
	meta_id: z.uuid(),
	mes,
	valor_centavos: z
		.number()
		.int()
		.refine((v) => v !== 0, "Informe o valor."),
});

export type MetaAporteInput = z.infer<typeof metaAporteSchema>;

export const metaStatusSchema = z.object({
	id: z.uuid(),
	status: z.enum(["ativa", "pausada", "concluida", "arquivada"]),
});

export type MetaStatusInput = z.infer<typeof metaStatusSchema>;
