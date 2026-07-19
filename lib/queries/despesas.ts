import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Despesa, DespesaParcela } from "@/lib/finance/types";

export async function listarDespesas(): Promise<Despesa[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("despesas")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Despesa[];
}

export async function listarParcelas(): Promise<DespesaParcela[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("despesa_parcelas")
    .select("*")
    .order("mes_referencia", { ascending: true });

  if (error) throw error;
  return (data ?? []) as DespesaParcela[];
}
