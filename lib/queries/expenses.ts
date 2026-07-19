import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Expense, ExpenseInstallment } from "@/lib/finance/types";

export async function listExpenses(): Promise<Expense[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function listInstallments(): Promise<ExpenseInstallment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expense_installments")
    .select("*")
    .order("due_month", { ascending: true });

  if (error) throw error;
  return (data ?? []) as ExpenseInstallment[];
}
