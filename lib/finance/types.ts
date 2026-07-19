export type IncomeKind = "formal_clt" | "informal" | "benefit";
export type ExpenseCategory =
  | "housing"
  | "utilities"
  | "transport"
  | "insurance"
  | "variable"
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

export type Goal = Base & {
  name: string;
  kind: GoalKind;
  target_cents: number;
  current_cents: number;
  target_date: string | null;
  notes: string | null;
};
