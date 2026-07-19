import { listExpenses } from "@/lib/queries/expenses";
import { ExpenseManager } from "@/components/finance/expense-manager";

export default async function DespesasPage() {
  const expenses = await listExpenses();
  return <ExpenseManager expenses={expenses} />;
}
