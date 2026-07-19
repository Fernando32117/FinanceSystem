import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Meta } from "@/lib/finance/types";

export async function listarMetas(): Promise<Meta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("metas")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Meta[];
}
