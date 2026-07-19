"use server";

import { revalidatePath } from "next/cache";

import { generateInstallments } from "@/lib/finance/installments";
import { expenseSchema, type ExpenseInput } from "@/lib/schemas";
import { requireAuth } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function revalidate() {
  revalidatePath("/despesas");
  revalidatePath("/dashboard");
  revalidatePath("/fluxo");
}

// campos da despesa no formato do banco (start_month vira dia 1)
function toRow(input: ExpenseInput) {
  return {
    name: input.name,
    category: input.category,
    amount_cents: input.amount_cents,
    is_installment: input.is_installment,
    installments_total: input.is_installment ? input.installments_total : 0,
    start_month: input.is_installment ? `${input.start_month}-01` : null,
    is_estimate: input.is_estimate,
    active: input.active,
  };
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function writeInstallments(
  supabase: Supabase,
  expenseId: string,
  input: ExpenseInput,
) {
  await supabase
    .from("expense_installments")
    .delete()
    .eq("expense_id", expenseId);

  if (!input.is_installment || !input.start_month) return null;

  const rows = generateInstallments(
    input.start_month,
    input.installments_total,
    input.amount_cents,
  ).map((p) => ({ ...p, expense_id: expenseId }));

  if (rows.length === 0) return null;

  const { error } = await supabase.from("expense_installments").insert(rows);
  return error;
}

export async function createExpense(input: ExpenseInput): Promise<ActionResult> {
  await requireAuth();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .insert(toRow(parsed.data))
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };

  const installmentError = await writeInstallments(
    supabase,
    data.id,
    parsed.data,
  );
  if (installmentError) {
    // não deixa despesa parcelada sem parcelas
    await supabase.from("expenses").delete().eq("id", data.id);
    return { ok: false, error: installmentError.message };
  }

  revalidate();
  return { ok: true };
}

export async function updateExpense(
  id: string,
  input: ExpenseInput,
): Promise<ActionResult> {
  await requireAuth();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("expenses")
    .update(toRow(parsed.data))
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  // parcelas são regeradas do zero a cada edição
  const installmentError = await writeInstallments(supabase, id, parsed.data);
  if (installmentError) {
    return { ok: false, error: installmentError.message };
  }

  revalidate();
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  await requireAuth();

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidate();
  return { ok: true };
}
