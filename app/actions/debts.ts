"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const schema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome."),
    institution: z.string().trim().nullable(),
    kind: z.enum(["financing", "consignado", "credit_card", "personal_loan"]),
    holder: z.enum(["me", "spouse", "mother"]),
    payment_method: z.enum(["manual_boleto", "payroll_auto"]),
    installment_cents: z.number().int().min(0, "Parcela inválida."),
    installments_paid: z.number().int().min(0),
    installments_total: z.number().int().min(0),
    annual_interest_rate: z.number().min(0).nullable(),
    cet_annual: z.number().min(0).nullable(),
    balance_payoff_cents: z.number().int().min(0).nullable(),
    priority: z.number().int(),
    notes: z.string().trim().nullable(),
    active: z.boolean(),
  })
  .refine((v) => v.installments_paid <= v.installments_total, {
    message: "Parcelas pagas não podem passar do total.",
    path: ["installments_paid"],
  });

export type DebtInput = z.input<typeof schema>;

function revalidate() {
  revalidatePath("/dividas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
}

export async function createDebt(input: DebtInput): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("debts").insert(parsed.data);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

export async function updateDebt(
  id: string,
  input: DebtInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("debts").update(parsed.data).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

const scheduleSchema = z.object({
  debt_id: z.string().uuid(),
  // sempre dia 1 do mês
  month: z.string().regex(/^\d{4}-\d{2}-01$/, "Mês deve ser o dia 1 (YYYY-MM-01)."),
  amount_cents: z.number().int().min(0, "Valor inválido."),
});

export type CardScheduleInput = z.input<typeof scheduleSchema>;

export async function upsertCardScheduleEntry(
  input: CardScheduleInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = scheduleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("credit_card_schedule")
    .upsert(parsed.data, { onConflict: "debt_id,month" });
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}

export async function deleteCardScheduleEntry(
  id: string,
): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase
    .from("credit_card_schedule")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}
