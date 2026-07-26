"use server";

import { revalidatePath } from "next/cache";

import {
	metaAporteSchema,
	metaSchema,
	metaStatusSchema,
	type MetaAporteInput,
	type MetaInput,
	type MetaStatusInput,
} from "@/lib/schemas";
import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function revalidate() {
	revalidatePath("/metas");
	revalidatePath("/dashboard");
}

function toRow(input: MetaInput) {
	return {
		nome: input.nome,
		tipo: input.tipo,
		alvo_centavos: input.alvo_centavos,
		data_alvo: input.data_alvo ? `${input.data_alvo}-01` : null,
		observacoes: input.observacoes || null,
	};
}

export async function criarMeta(input: MetaInput): Promise<ActionResult> {
	await requireAuth();
	const parsed = metaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase.from("metas").insert(toRow(parsed.data));
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function atualizarMeta(
	id: string,
	input: MetaInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = metaSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase
		.from("metas")
		.update(toRow(parsed.data))
		.eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function excluirMeta(id: string): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase.from("metas").delete().eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

// concluir/pausar/reativar/arquivar
export async function alterarStatusMeta(
	input: MetaStatusInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = metaStatusSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase
		.from("metas")
		.update({
			status: parsed.data.status,
			concluida_em:
				parsed.data.status === "concluida" ? new Date().toISOString() : null,
		})
		.eq("id", parsed.data.id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function lancarAporte(
	input: MetaAporteInput,
): Promise<ActionResult> {
	await requireAuth();
	const parsed = metaAporteSchema.safeParse(input);
	if (!parsed.success)
		return { ok: false, error: parsed.error.issues[0].message };

	const supabase = await createClient();
	const { error } = await supabase.from("meta_aportes").insert({
		meta_id: parsed.data.meta_id,
		mes: `${parsed.data.mes}-01`,
		valor_centavos: parsed.data.valor_centavos,
	});
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}

export async function excluirAporte(id: string): Promise<ActionResult> {
	await requireAuth();

	const supabase = await createClient();
	const { error } = await supabase.from("meta_aportes").delete().eq("id", id);
	if (error) return { ok: false, error: error.message };

	revalidate();
	return { ok: true };
}
