import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { CardScheduleEntry, Debt } from "@/lib/finance/types";

export async function listDebts(): Promise<Debt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Debt[];
}

export async function getDebt(id: string): Promise<Debt | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return (data as Debt) ?? null;
}

export async function listCardSchedule(
  debtId?: string,
): Promise<CardScheduleEntry[]> {
  const supabase = await createClient();
  let query = supabase
    .from("credit_card_schedule")
    .select("*")
    .order("month", { ascending: true });

  if (debtId) query = query.eq("debt_id", debtId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as CardScheduleEntry[];
}
