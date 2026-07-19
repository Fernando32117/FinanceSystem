import { addMonths, format, startOfMonth } from "date-fns";

import { sumCents } from "../money";
import type { Expense, IncomeSource } from "./types";

export type CashflowMonth = {
  month: string;
  date: Date;
  incomeCents: number;
  provableIncomeCents: number;
  expensesCents: number;
  leftoverCents: number;
};

// sobra = renda - despesas, mês a mês
export function projectCashflow(
  months: number,
  income: IncomeSource[],
  expenses: Expense[],
  start: Date = new Date(),
): CashflowMonth[] {
  const total = Number.isFinite(months) && months > 0 ? Math.trunc(months) : 0;
  if (total === 0) return [];

  const activeIncome = income.filter((i) => i.active);
  const incomeCents = sumCents(activeIncome.map((i) => i.amount_cents));
  const provableIncomeCents = sumCents(
    activeIncome.filter((i) => i.counts_for_credit).map((i) => i.amount_cents),
  );
  const expensesCents = sumCents(
    expenses.filter((e) => e.active).map((e) => e.amount_cents),
  );

  const first = startOfMonth(start);

  return Array.from({ length: total }, (_, k) => {
    const date = addMonths(first, k);
    return {
      month: format(date, "yyyy-MM"),
      date,
      incomeCents,
      provableIncomeCents,
      expensesCents,
      leftoverCents: incomeCents - expensesCents,
    };
  });
}
