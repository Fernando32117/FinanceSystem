import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { IncomeSource } from "@/lib/finance/types";

export async function listIncomeSources(): Promise<IncomeSource[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("income_sources")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as IncomeSource[];
}

export async function getIncomeSource(id: string): Promise<IncomeSource | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("income_sources")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return (data as IncomeSource) ?? null;
}
