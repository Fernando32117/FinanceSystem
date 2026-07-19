export type IncomeKind = "formal_clt" | "informal" | "benefit";

export type ExpenseCategory =
  | "housing"
  | "water"
  | "electricity"
  | "internet"
  | "phone"
  | "groceries"
  | "transport"
  | "health"
  | "education"
  | "leisure"
  | "subscriptions"
  | "insurance"
  | "taxes"
  | "credit_card"
  | "loan_payroll"
  | "loan_personal"
  | "financing"
  | "other";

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
  active: boolean;
};

export type Expense = Base & {
  name: string;
  category: ExpenseCategory;
  amount_cents: number;
  is_installment: boolean;
  installments_total: number;
  start_month: string | null;
  is_estimate: boolean;
  active: boolean;
};

export type ExpenseInstallment = Base & {
  expense_id: string;
  number: number;
  due_month: string;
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
