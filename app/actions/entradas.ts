"use server";

import { revalidatePath } from "next/cache";

import {
	entradaSchema,
	entradaValorSchema,
	type EntradaInput,
	type EntradaValorInput,
} from "@/lib/schemas";
import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function revalidate() {
	revalidatePath("/entradas");
	revalidatePath("/dashboard");
	revalidatePath("/fluxo");
}

export async function criarEntrada(input: EntradaInput): Promise<ActionResult> {
	await requireAuth();
	const parsed = entradaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("entradas")
		.insert({
			nome: parsed.data.nome,
			tipo: parsed.data.tipo,
			recorrente: parsed.data.recorrente,
		})
		.select("id")
		.single();
	if (error) return { ok: false, error: error.message };

	const { error: valorError } = await supabase.from("entrada_valores").insert({
		entrada_id: data.id,
		mes: `${parsed.data.mes}-01`,
		valor_centavos: parsed.data.valor_centavos,
	});
	if (valorError) {
		// não deixa entrada sem nenhum valor
		await supabase.from("entradas").delete().eq("id", data.id);
		return { ok: false, error: valorError.message };
	}

	revalidate();
	return { ok: true };
}

export async function atualizarEntrada(
	id: string,
	input: EntradaInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = entradaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase
		.from("entradas")
		.update({
			nome: parsed.data.nome,
			tipo: parsed.data.tipo,
			recorrente: parsed.data.recorrente,
		})
		.eq("id", id);
	if (error) return { ok: false, error: error.message };

	const { error: valorError } = await supabase.from("entrada_valores").upsert(
		{
			entrada_id: id,
			mes: `${parsed.data.mes}-01`,
			valor_centavos: parsed.data.valor_centavos,
		},
		{ onConflict: "entrada_id,mes" },
	);
	if (valorError) return { ok: false, error: valorError.message };

	revalidate();
	return { ok: true };
}

export async function lancarEntradaValor(
	input: EntradaValorInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = entradaValorSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase.from("entrada_valores").upsert(
		{
			entrada_id: parsed.data.entrada_id,
			mes: `${parsed.data.mes}-01`,
			valor_centavos: parsed.data.valor_centavos,
		},
		{ onConflict: "entrada_id,mes" },
	);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function excluirEntrada(id: string): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase.from("entradas").delete().eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function excluirValorEntrada(
	valorId: string,
): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase
		.from("entrada_valores")
		.delete()
		.eq("id", valorId);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}
