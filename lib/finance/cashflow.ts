import { addMonths, format, startOfMonth } from "date-fns";

import { sumCents } from "../money";
import { installmentsRemaining } from "./types";
import type { CardScheduleEntry, Debt, Expense, IncomeSource } from "./types";

export type CashflowMonth = {
  month: string;
  date: Date;
  incomeCents: number;
  provableIncomeCents: number;
  expensesCents: number;
  debtsCents: number;
  cardCents: number;
  leftoverCents: number;
};

// sobra = renda - despesas - parcelas ativas no mês - fatura do cartão no mês
export function projectCashflow(
  months: number,
  income: IncomeSource[],
  expenses: Expense[],
  debts: Debt[],
  cardSchedule: CardScheduleEntry[],
  start: Date = new Date(),
): CashflowMonth[] {
  const total =
    Number.isFinite(months) && months > 0 ? Math.trunc(months) : 0;
  if (total === 0) return [];

  const activeIncome = income.filter((i) => i.active);
  const incomeCents = sumCents(activeIncome.map((i) => i.amount_cents));
  const provableIncomeCents = sumCents(
    activeIncome.filter((i) => i.counts_for_credit).map((i) => i.amount_cents),
  );
  const expensesCents = sumCents(
    expenses.filter((e) => e.active).map((e) => e.amount_cents),
  );

  // cartão vem do cronograma, não da parcela da dívida
  const activeDebts = debts.filter((d) => d.active && d.kind !== "credit_card");

  const cardByMonth = new Map<string, number>();
  for (const entry of cardSchedule) {
    const key = String(entry.month).slice(0, 7);
    cardByMonth.set(key, (cardByMonth.get(key) ?? 0) + entry.amount_cents);
  }

  const first = startOfMonth(start);

  return Array.from({ length: total }, (_, k) => {
    const date = addMonths(first, k);
    const month = format(date, "yyyy-MM");
    const debtsCents = sumCents(
      activeDebts
        .filter((d) => installmentsRemaining(d) > k)
        .map((d) => d.installment_cents),
    );
    const cardCents = cardByMonth.get(month) ?? 0;

    return {
      month,
      date,
      incomeCents,
      provableIncomeCents,
      expensesCents,
      debtsCents,
      cardCents,
      leftoverCents: incomeCents - expensesCents - debtsCents - cardCents,
    };
  });
}
