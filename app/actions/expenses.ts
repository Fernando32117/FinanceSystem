"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  amount_cents: z.number().int().min(0, "Valor inválido."),
  category: z.enum([
    "housing",
    "utilities",
    "transport",
    "insurance",
    "variable",
    "other",
  ]),
  is_estimate: z.boolean(),
  active: z.boolean(),
});

export type ExpenseInput = z.input<typeof schema>;

export async function createExpense(input: ExpenseInput): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").insert(parsed.data);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/despesas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}

export async function updateExpense(
  id: string,
  input: ExpenseInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("expenses")
    .update(parsed.data)
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/despesas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/despesas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
  return { ok: true };
}
