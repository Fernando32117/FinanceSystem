"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  kind: z.enum(["emergency_reserve", "house_down_payment"]),
  target_cents: z.number().int().min(0, "Alvo inválido."),
  current_cents: z.number().int().min(0, "Valor atual inválido."),
  target_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
    .nullable(),
  notes: z.string().trim().nullable(),
});

export type GoalInput = z.input<typeof schema>;

function revalidate() {
  revalidatePath("/metas");
  revalidatePath("/dashboard");
}

export async function createGoal(input: GoalInput): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("goals").insert(parsed.data);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

export async function updateGoal(
  id: string,
  input: GoalInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("goals").update(parsed.data).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}
