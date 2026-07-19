import { sumCents } from "../money";
import { chaveMes, somarMeses } from "./meses";
import type { Despesa, DespesaParcela } from "./types";

export type ParcelaGerada = {
  numero: number;
  mes_referencia: string;
  valor_centavos: number;
};

// Gera as N parcelas a partir do mes de inicio.
export function gerarParcelas(
  mesInicio: string,
  total: number,
  valorCentavos: number,
): ParcelaGerada[] {
  const quantidade = Number.isFinite(total) ? Math.trunc(total) : 0;
  if (quantidade < 1) return [];

  const inicio = chaveMes(mesInicio);
  const valor = Number.isFinite(valorCentavos) ? Math.trunc(valorCentavos) : 0;

  return Array.from({ length: quantidade }, (_, i) => ({
    numero: i + 1,
    mes_referencia: `${somarMeses(inicio, i)}-01`,
    valor_centavos: valor,
  }));
}

// Primeiro e ultimo mes de uma despesa parcelada.
export function periodoParcelamento(
  despesa: Despesa,
): { inicio: string; fim: string } | null {
  if (!despesa.parcelada || !despesa.mes_inicio) return null;
  if (despesa.total_parcelas < 1) return null;

  const inicio = chaveMes(despesa.mes_inicio);
  return { inicio, fim: somarMeses(inicio, despesa.total_parcelas - 1) };
}

// Quanto essa despesa pesa num mes.
export function valorDespesaNoMes(
  despesa: Despesa,
  parcelas: DespesaParcela[],
  mes: string,
): number {
  if (!despesa.ativo) return 0;
  if (!despesa.parcelada) return despesa.valor_centavos;

  return sumCents(
    parcelas
      .filter(
        (p) =>
          p.despesa_id === despesa.id && chaveMes(p.mes_referencia) === mes,
      )
      .map((p) => p.valor_centavos),
  );
}

export function totalDespesasNoMes(
  despesas: Despesa[],
  parcelas: DespesaParcela[],
  mes: string,
): number {
  return sumCents(despesas.map((d) => valorDespesaNoMes(d, parcelas, mes)));
}
