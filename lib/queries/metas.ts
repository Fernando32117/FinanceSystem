import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Meta, MetaAporte } from "@/lib/finance/types";

export async function listarMetas(): Promise<Meta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("metas")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Meta[];
}

export async function listarAportes(): Promise<MetaAporte[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meta_aportes")
    .select("*")
    .order("mes", { ascending: true });

  if (error) throw error;
  return (data ?? []) as MetaAporte[];
}
