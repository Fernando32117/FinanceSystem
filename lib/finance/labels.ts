import type { ExpenseCategory } from "./types";

// ordem usada no select e no agrupamento da lista
export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "housing", label: "Moradia" },
  { value: "water", label: "Água" },
  { value: "electricity", label: "Luz" },
  { value: "internet", label: "Internet" },
  { value: "phone", label: "Telefone / Celular" },
  { value: "groceries", label: "Alimentação / Mercado" },
  { value: "transport", label: "Transporte / Combustível" },
  { value: "health", label: "Saúde" },
  { value: "education", label: "Educação" },
  { value: "leisure", label: "Lazer" },
  { value: "subscriptions", label: "Assinaturas" },
  { value: "insurance", label: "Seguro" },
  { value: "taxes", label: "Impostos / Taxas" },
  { value: "credit_card", label: "Cartão de Crédito" },
  { value: "loan_payroll", label: "Empréstimo Consignado" },
  { value: "loan_personal", label: "Empréstimo Pessoal" },
  { value: "financing", label: "Financiamento" },
  { value: "other", label: "Outros" },
];

export const EXPENSE_CATEGORY_LABEL = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<ExpenseCategory, string>;

export const EXPENSE_CATEGORY_VALUES = EXPENSE_CATEGORIES.map(
  (c) => c.value,
) as [ExpenseCategory, ...ExpenseCategory[]];
