import { listIncomeSources } from "@/lib/queries/income";
import { IncomeManager } from "@/components/finance/income-manager";

export default async function EntradasPage() {
  const incomes = await listIncomeSources();
  return <IncomeManager incomes={incomes} />;
}
