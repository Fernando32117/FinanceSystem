import { z } from "zod";

import {
  CATEGORIAS_DESPESA_VALUES,
  TIPOS_ENTRADA_VALUES,
} from "@/lib/finance/labels";

const mes = z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido.");

export const entradaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome."),
  tipo: z.enum(TIPOS_ENTRADA_VALUES),
  recorrente: z.boolean(),
  ativo: z.boolean(),
  valor_centavos: z.number().int().min(0, "Valor inválido."),
  // recorrente: mês em que esse valor passa a valer. pontual: mês do lançamento.
  mes,
});

export type EntradaInput = z.infer<typeof entradaSchema>;

export const despesaSchema = z
  .object({
    categoria: z.enum(CATEGORIAS_DESPESA_VALUES),
    nome: z.string().trim().min(1, "Informe o nome."),
    valor_centavos: z.number().int().min(0, "Valor inválido."),
    parcelada: z.boolean(),
    total_parcelas: z.number().int().min(0),
    mes_inicio: mes.nullable(),
    estimativa: z.boolean(),
    ativo: z.boolean(),
  })
  .refine((v) => !v.parcelada || v.total_parcelas >= 1, {
    message: "Informe quantas parcelas.",
    path: ["total_parcelas"],
  })
  .refine((v) => !v.parcelada || !!v.mes_inicio, {
    message: "Informe o mês da primeira parcela.",
    path: ["mes_inicio"],
  });

export type DespesaInput = z.infer<typeof despesaSchema>;

export const metaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome."),
  tipo: z.enum(["reserva_emergencia", "entrada_casa"]),
  alvo_centavos: z.number().int().min(0, "Alvo inválido."),
  atual_centavos: z.number().int().min(0, "Valor inválido."),
  data_alvo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.").nullable(),
  observacoes: z.string().trim().nullable(),
});

export type MetaInput = z.infer<typeof metaSchema>;
