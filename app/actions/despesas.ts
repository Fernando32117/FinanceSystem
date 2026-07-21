"use server";

import { revalidatePath } from "next/cache";

import { gerarParcelas } from "@/lib/finance/despesas";
import {
	despesaSchema,
	despesaValorSchema,
	type DespesaInput,
	type DespesaValorInput,
} from "@/lib/schemas";
import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function revalidate() {
	revalidatePath("/despesas");
	revalidatePath("/dashboard");
	revalidatePath("/fluxo");
}

function toRow(input: DespesaInput) {
	const parcelada = input.tipo === "parcelada";
	const recorrente = input.tipo === "recorrente";
	return {
		nome: input.nome,
		categoria: input.categoria,
		tipo: input.tipo,
		valor_centavos: input.valor_centavos,
		total_parcelas: parcelada ? input.total_parcelas : 0,
		mes_inicio: parcelada ? `${input.mes_inicio}-01` : null,
		vigencia_inicio:
			recorrente && input.vigencia_inicio
				? `${input.vigencia_inicio}-01`
				: null,
		vigencia_fim:
			recorrente && input.vigencia_fim ? `${input.vigencia_fim}-01` : null,
		estimativa: input.estimativa,
	};
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function gravarParcelas(
	supabase: Supabase,
	despesaId: string,
	input: DespesaInput,
) {
	// regenera do zero; se não é mais parcelada, só limpa
	await supabase.from("despesa_parcelas").delete().eq("despesa_id", despesaId);

	if (input.tipo !== "parcelada" || !input.mes_inicio) return null;

	const linhas = gerarParcelas(
		input.mes_inicio,
		input.total_parcelas,
		input.valor_centavos,
	).map((p) => ({ ...p, despesa_id: despesaId }));

	if (linhas.length === 0) return null;

	const { error } = await supabase.from("despesa_parcelas").insert(linhas);
	return error;
}

export async function criarDespesa(input: DespesaInput): Promise<ActionResult> {
	await requireAuth();
	const parsed = despesaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("despesas")
		.insert(toRow(parsed.data))
		.select("id")
		.single();
	if (error) return { ok: false, error: error.message };

	const parcelaError = await gravarParcelas(supabase, data.id, parsed.data);
	if (parcelaError) {
		await supabase.from("despesas").delete().eq("id", data.id);
		return { ok: false, error: parcelaError.message };
	}

	revalidate();
	return { ok: true };
}

export async function atualizarDespesa(
	id: string,
	input: DespesaInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = despesaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase
		.from("despesas")
		.update(toRow(parsed.data))
		.eq("id", id);
	if (error) return { ok: false, error: error.message };

	const parcelaError = await gravarParcelas(supabase, id, parsed.data);
	if (parcelaError) return { ok: false, error: parcelaError.message };

	revalidate();
	return { ok: true };
}

export async function excluirDespesa(id: string): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase.from("despesas").delete().eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

// lançamentos mensais das despesas variáveis (cartão, luz, água)
export async function lancarDespesaValor(
	input: DespesaValorInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = despesaValorSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase.from("despesa_valores").upsert(
		{
			despesa_id: parsed.data.despesa_id,
			mes: `${parsed.data.mes}-01`,
			valor_centavos: parsed.data.valor_centavos,
		},
		{ onConflict: "despesa_id,mes" },
	);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function excluirDespesaValor(id: string): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase
		.from("despesa_valores")
		.delete()
		.eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}
