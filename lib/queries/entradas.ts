import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Entrada, EntradaValor } from "@/lib/finance/types";

export async function listarEntradas(): Promise<Entrada[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entradas")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Entrada[];
}

export async function listarEntradaValores(): Promise<EntradaValor[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entrada_valores")
    .select("*")
    .order("mes", { ascending: true });

  if (error) throw error;
  return (data ?? []) as EntradaValor[];
}
