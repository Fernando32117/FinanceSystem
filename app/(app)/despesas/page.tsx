import { listarDespesas, listarParcelas } from "@/lib/queries/despesas";
import { DespesaManager } from "@/components/finance/despesa-manager";

export default async function DespesasPage() {
  const [despesas, parcelas] = await Promise.all([
    listarDespesas(),
    listarParcelas(),
  ]);

  return <DespesaManager despesas={despesas} parcelas={parcelas} />;
}
