"use server";

import { revalidatePath } from "next/cache";

import { incomeSchema as schema, type IncomeInput } from "@/lib/schemas";
import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function createIncomeSource(
  input: IncomeInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("income_sources").insert(parsed.data);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/entradas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}

export async function updateIncomeSource(
  id: string,
  input: IncomeInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("income_sources")
    .update(parsed.data)
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/entradas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}

export async function deleteIncomeSource(id: string): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase.from("income_sources").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/entradas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}
