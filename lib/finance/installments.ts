import { sumCents } from "../money";
import type { Expense, ExpenseInstallment } from "./types";

export function monthKey(value: string): string {
	return value.slice(0, 7);
}

export function addMonths(key: string, add: number): string {
	const [y, m] = key.split("-").map(Number);
	if (!Number.isFinite(y) || !Number.isFinite(m)) return key;
	const total = y * 12 + (m - 1) + add;
	const year = Math.floor(total / 12);
	const month = (((total % 12) + 12) % 12) + 1;
	return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

export function currentMonthKey(now: Date = new Date()): string {
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonth(value: string): string {
	const [year, m] = monthKey(value).split("-");
	const names = [
		"jan",
		"fev",
		"mar",
		"abr",
		"mai",
		"jun",
		"jul",
		"ago",
		"set",
		"out",
		"nov",
		"dez",
	];
	const name = names[Number(m) - 1];
	return name ? `${name}/${year}` : value;
}

export type GeneratedInstallment = {
	number: number;
	due_month: string;
	amount_cents: number;
};

// Gera as N parcelas a partir do mês de início.
export function generateInstallments(
	startMonth: string,
	total: number,
	amountCents: number,
): GeneratedInstallment[] {
	const count = Number.isFinite(total) ? Math.trunc(total) : 0;
	if (count < 1) return [];

	const start = monthKey(startMonth);
	const amount = Number.isFinite(amountCents) ? Math.trunc(amountCents) : 0;

	return Array.from({ length: count }, (_, i) => ({
		number: i + 1,
		due_month: `${addMonths(start, i)}-01`,
		amount_cents: amount,
	}));
}

// Primeiro e último mês de uma despesa parcelada (para o dashboard).
export function installmentRange(
	expense: Expense,
): { start: string; end: string } | null {
	if (!expense.is_installment || !expense.start_month) return null;
	if (expense.installments_total < 1) return null;

	const start = monthKey(expense.start_month);
	return { start, end: addMonths(start, expense.installments_total - 1) };
}

// Quanto essa despesa pesa num mês específico.
export function expenseAmountForMonth(
	expense: Expense,
	installments: ExpenseInstallment[],
	month: string,
): number {
	if (!expense.active) return 0;

	if (!expense.is_installment) return expense.amount_cents;

	return sumCents(
		installments
			.filter(
				(i) => i.expense_id === expense.id && monthKey(i.due_month) === month,
			)
			.map((i) => i.amount_cents),
	);
}

// Total que sai no mês: recorrentes ativas + parcelas que caem nesse mês.
export function totalForMonth(
	expenses: Expense[],
	installments: ExpenseInstallment[],
	month: string,
): number {
	return sumCents(
		expenses.map((e) => expenseAmountForMonth(e, installments, month)),
	);
}
