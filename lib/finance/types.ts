export type TipoEntrada = "clt" | "informal" | "beneficio";

export type CategoriaDespesa =
  | "moradia"
  | "agua"
  | "luz"
  | "internet"
  | "telefone"
  | "mercado"
  | "transporte"
  | "saude"
  | "educacao"
  | "lazer"
  | "assinaturas"
  | "seguro"
  | "impostos"
  | "cartao_credito"
  | "emprestimo_consignado"
  | "emprestimo_pessoal"
  | "financiamento"
  | "outros";

export type TipoMeta = "reserva_emergencia" | "entrada_casa";

type Base = {
  id: string;
  usuario_id: string | null;
  criado_em: string;
};

export type Entrada = Base & {
  nome: string;
  tipo: TipoEntrada;
  recorrente: boolean;
  ativo: boolean;
};

export type EntradaValor = Base & {
  entrada_id: string;
  mes: string;
  valor_centavos: number;
};

export type TipoDespesa = "recorrente" | "parcelada" | "variavel";

export type Despesa = Base & {
  nome: string;
  categoria: CategoriaDespesa;
  tipo: TipoDespesa;
  valor_centavos: number;
  total_parcelas: number;
  mes_inicio: string | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  estimativa: boolean;
};

export type DespesaParcela = Base & {
  despesa_id: string;
  numero: number;
  mes_referencia: string;
  valor_centavos: number;
};

export type DespesaValor = Base & {
  despesa_id: string;
  mes: string;
  valor_centavos: number;
};

export type Meta = Base & {
  nome: string;
  tipo: TipoMeta;
  alvo_centavos: number;
  atual_centavos: number;
  data_alvo: string | null;
  observacoes: string | null;
};
