import type {
  CategoriaDespesa,
  StatusMeta,
  TipoEntrada,
  TipoMeta,
} from "./types";

export const TIPOS_ENTRADA: { value: TipoEntrada; label: string }[] = [
  { value: "clt", label: "Formal (CLT)" },
  { value: "informal", label: "Informal" },
  { value: "beneficio", label: "Benefício" },
];

export const TIPO_ENTRADA_LABEL = Object.fromEntries(
  TIPOS_ENTRADA.map((t) => [t.value, t.label]),
) as Record<TipoEntrada, string>;

export const TIPOS_ENTRADA_VALUES = TIPOS_ENTRADA.map((t) => t.value) as [
  TipoEntrada,
  ...TipoEntrada[],
];

// ordem usada no select e no agrupamento da lista
export const CATEGORIAS_DESPESA: {
  value: CategoriaDespesa;
  label: string;
}[] = [
  { value: "moradia", label: "Moradia" },
  { value: "agua", label: "Água" },
  { value: "luz", label: "Luz" },
  { value: "internet", label: "Internet" },
  { value: "telefone", label: "Telefone / Celular" },
  { value: "mercado", label: "Alimentação / Mercado" },
  { value: "transporte", label: "Transporte / Combustível" },
  { value: "saude", label: "Saúde" },
  { value: "educacao", label: "Educação" },
  { value: "lazer", label: "Lazer" },
  { value: "assinaturas", label: "Assinaturas" },
  { value: "seguro", label: "Seguro" },
  { value: "impostos", label: "Impostos / Taxas" },
  { value: "cartao_credito", label: "Cartão de Crédito" },
  { value: "emprestimo_consignado", label: "Empréstimo Consignado" },
  { value: "emprestimo_pessoal", label: "Empréstimo Pessoal" },
  { value: "financiamento", label: "Financiamento" },
  { value: "outros", label: "Outros" },
];

export const CATEGORIA_DESPESA_LABEL = Object.fromEntries(
  CATEGORIAS_DESPESA.map((c) => [c.value, c.label]),
) as Record<CategoriaDespesa, string>;

export const CATEGORIAS_DESPESA_VALUES = CATEGORIAS_DESPESA.map(
  (c) => c.value,
) as [CategoriaDespesa, ...CategoriaDespesa[]];

// reserva sempre primeiro (reserva antes da casa); o resto e cosmetico
export const TIPOS_META: { value: TipoMeta; label: string }[] = [
  { value: "reserva_emergencia", label: "Reserva de emergência" },
  { value: "entrada_imovel", label: "Entrada de imóvel" },
  { value: "quitacao", label: "Quitação" },
  { value: "compra", label: "Compra" },
  { value: "viagem", label: "Viagem" },
  { value: "outro", label: "Outro" },
];

export const TIPO_META_LABEL = Object.fromEntries(
  TIPOS_META.map((t) => [t.value, t.label]),
) as Record<TipoMeta, string>;

export const TIPOS_META_VALUES = TIPOS_META.map((t) => t.value) as [
  TipoMeta,
  ...TipoMeta[],
];

export const STATUS_META_LABEL: Record<StatusMeta, string> = {
  ativa: "Ativa",
  pausada: "Pausada",
  concluida: "Concluída",
  arquivada: "Arquivada",
};
