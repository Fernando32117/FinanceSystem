import { z } from "zod";

export const incomeSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome."),
    amount_cents: z.number().int().min(0, "Valor inválido."),
    kind: z.enum(["formal_clt", "informal", "benefit"]),
    counts_for_credit: z.boolean(),
    active: z.boolean(),
  })
  .refine((v) => !v.counts_for_credit || v.kind === "formal_clt", {
    message: "Só renda formal (CLT) pode contar para crédito.",
    path: ["counts_for_credit"],
  });

export type IncomeInput = z.infer<typeof incomeSchema>;

export const expenseSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  amount_cents: z.number().int().min(0, "Valor inválido."),
  category: z.enum([
    "housing",
    "utilities",
    "transport",
    "insurance",
    "variable",
    "other",
  ]),
  is_estimate: z.boolean(),
  active: z.boolean(),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
