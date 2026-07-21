import {
  listarDespesaValores,
  listarDespesas,
  listarParcelas,
} from "@/lib/queries/despesas";
import { DespesaManager } from "@/components/finance/despesa-manager";

export default async function DespesasPage() {
  const [despesas, parcelas, valores] = await Promise.all([
    listarDespesas(),
    listarParcelas(),
    listarDespesaValores(),
  ]);

  return (
    <DespesaManager despesas={despesas} parcelas={parcelas} valores={valores} />
  );
}
