import { z } from "zod";

import { EXPENSE_CATEGORY_VALUES } from "@/lib/finance/labels";

export const incomeSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  amount_cents: z.number().int().min(0, "Valor inválido."),
  kind: z.enum(["formal_clt", "informal", "benefit"]),
  active: z.boolean(),
});

export type IncomeInput = z.infer<typeof incomeSchema>;

export const expenseSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORY_VALUES),
    name: z.string().trim().min(1, "Informe o nome."),
    amount_cents: z.number().int().min(0, "Valor inválido."),
    is_installment: z.boolean(),
    installments_total: z.number().int().min(0),
    start_month: z
      .string()
      .regex(/^\d{4}-\d{2}$/, "Mês inválido.")
      .nullable(),
    is_estimate: z.boolean(),
    active: z.boolean(),
  })
  .refine((v) => !v.is_installment || v.installments_total >= 1, {
    message: "Informe quantas parcelas.",
    path: ["installments_total"],
  })
  .refine((v) => !v.is_installment || !!v.start_month, {
    message: "Informe o mês da primeira parcela.",
    path: ["start_month"],
  });

export type ExpenseInput = z.infer<typeof expenseSchema>;
