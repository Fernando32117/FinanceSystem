import { listExpenses, listInstallments } from "@/lib/queries/expenses";
import { ExpenseManager } from "@/components/finance/expense-manager";

export default async function DespesasPage() {
  const [expenses, installments] = await Promise.all([
    listExpenses(),
    listInstallments(),
  ]);

  return <ExpenseManager expenses={expenses} installments={installments} />;
}
