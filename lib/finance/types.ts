export type IncomeKind = "formal_clt" | "informal" | "benefit";
export type ExpenseCategory =
  | "housing"
  | "utilities"
  | "transport"
  | "insurance"
  | "variable"
  | "other";
export type DebtKind =
  | "financing"
  | "consignado"
  | "credit_card"
  | "personal_loan";
export type DebtHolder = "me" | "spouse" | "mother";
export type PaymentMethod = "manual_boleto" | "payroll_auto";
export type GoalKind = "emergency_reserve" | "house_down_payment";

type Base = {
  id: string;
  user_id: string | null;
  created_at: string;
};

export type IncomeSource = Base & {
  name: string;
  amount_cents: number;
  kind: IncomeKind;
  counts_for_credit: boolean;
  active: boolean;
};

export type Expense = Base & {
  name: string;
  amount_cents: number;
  category: ExpenseCategory;
  is_estimate: boolean;
  active: boolean;
};

export type Debt = Base & {
  name: string;
  institution: string | null;
  kind: DebtKind;
  holder: DebtHolder;
  payment_method: PaymentMethod;
  installment_cents: number;
  installments_paid: number;
  installments_total: number;
  annual_interest_rate: number | null;
  cet_annual: number | null;
  balance_payoff_cents: number | null;
  priority: number;
  notes: string | null;
  active: boolean;
};

export type CardScheduleEntry = Base & {
  debt_id: string;
  month: string;
  amount_cents: number;
};

export type Goal = Base & {
  name: string;
  kind: GoalKind;
  target_cents: number;
  current_cents: number;
  target_date: string | null;
  notes: string | null;
};

export function installmentsRemaining(debt: Debt): number {
  return Math.max(0, debt.installments_total - debt.installments_paid);
}

export function totalIfFinishedCents(debt: Debt): number {
  return debt.installment_cents * installmentsRemaining(debt);
}
