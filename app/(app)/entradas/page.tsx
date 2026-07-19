import { listarEntradas, listarEntradaValores } from "@/lib/queries/entradas";
import { EntradaManager } from "@/components/finance/entrada-manager";

export default async function EntradasPage() {
  const [entradas, valores] = await Promise.all([
    listarEntradas(),
    listarEntradaValores(),
  ]);

  return <EntradaManager entradas={entradas} valores={valores} />;
}
