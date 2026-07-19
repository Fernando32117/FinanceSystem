import { sumCents } from "../money";
import { addMonths, currentMonthKey, totalForMonth } from "./installments";
import type { Expense, ExpenseInstallment, IncomeSource } from "./types";

export type CashflowMonth = {
  month: string;
  incomeCents: number;
  expensesCents: number;
  leftoverCents: number;
};

// sobra = renda - (recorrentes + parcelas daquele mês)
export function projectCashflow(
  months: number,
  income: IncomeSource[],
  expenses: Expense[],
  installments: ExpenseInstallment[],
  start: Date = new Date(),
): CashflowMonth[] {
  const total = Number.isFinite(months) && months > 0 ? Math.trunc(months) : 0;
  if (total === 0) return [];

  const incomeCents = sumCents(
    income.filter((i) => i.active).map((i) => i.amount_cents),
  );
  const first = currentMonthKey(start);

  return Array.from({ length: total }, (_, k) => {
    const month = addMonths(first, k);
    const expensesCents = totalForMonth(expenses, installments, month);
    return {
      month,
      incomeCents,
      expensesCents,
      leftoverCents: incomeCents - expensesCents,
    };
  });
}
