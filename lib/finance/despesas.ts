import { sumCents } from "../money";
import { chaveMes, mesAtual, somarMeses } from "./meses";
import type { Despesa, DespesaParcela, DespesaValor } from "./types";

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
  if (despesa.tipo !== "parcelada" || !despesa.mes_inicio) return null;
  if (despesa.total_parcelas < 1) return null;

  const inicio = chaveMes(despesa.mes_inicio);
  return { inicio, fim: somarMeses(inicio, despesa.total_parcelas - 1) };
}

// A despesa "existe" nesse mes? (para contagem/agrupamento, ignora o valor)
export function despesaVigenteNoMes(despesa: Despesa, mes: string): boolean {
  switch (despesa.tipo) {
    case "recorrente": {
      const inicio = despesa.vigencia_inicio
        ? chaveMes(despesa.vigencia_inicio)
        : null;
      const fim = despesa.vigencia_fim ? chaveMes(despesa.vigencia_fim) : null;
      if (inicio && mes < inicio) return false;
      if (fim && mes > fim) return false;
      return true;
    }
    case "parcelada": {
      const periodo = periodoParcelamento(despesa);
      return !!periodo && mes >= periodo.inicio && mes <= periodo.fim;
    }
    case "variavel":
      return true;
  }
}

// Quanto essa despesa pesa num mes.
// variavel: valor lancado do mes; se nao houver e o mes for FUTURO, usa a
// estimativa (valor_centavos); mes atual/passado sem lancamento = 0.
export function valorDespesaNoMes(
  despesa: Despesa,
  parcelas: DespesaParcela[],
  valores: DespesaValor[],
  mes: string,
  mesHoje: string = mesAtual(),
): number {
  switch (despesa.tipo) {
    case "recorrente":
      return despesaVigenteNoMes(despesa, mes) ? despesa.valor_centavos : 0;

    case "parcelada":
      return sumCents(
        parcelas
          .filter(
            (p) =>
              p.despesa_id === despesa.id &&
              chaveMes(p.mes_referencia) === mes,
          )
          .map((p) => p.valor_centavos),
      );

    case "variavel": {
      const lancados = valores.filter(
        (v) => v.despesa_id === despesa.id && chaveMes(v.mes) === mes,
      );
      if (lancados.length > 0) {
        return sumCents(lancados.map((v) => v.valor_centavos));
      }
      return mes > mesHoje ? despesa.valor_centavos : 0;
    }
  }
}

export function totalDespesasNoMes(
  despesas: Despesa[],
  parcelas: DespesaParcela[],
  valores: DespesaValor[],
  mes: string,
  mesHoje: string = mesAtual(),
): number {
  return sumCents(
    despesas.map((d) => valorDespesaNoMes(d, parcelas, valores, mes, mesHoje)),
  );
}
