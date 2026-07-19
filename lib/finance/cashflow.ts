import { totalDespesasNoMes } from "./despesas";
import { totalEntradasNoMes } from "./entradas";
import { mesAtual, somarMeses } from "./meses";
import type {
  Despesa,
  DespesaParcela,
  Entrada,
  EntradaValor,
} from "./types";

export type MesFluxo = {
  mes: string;
  entradasCentavos: number;
  despesasCentavos: number;
  sobraCentavos: number;
};

// sobra = entradas do mes - despesas do mes
export function projetarFluxo(
  meses: number,
  entradas: Entrada[],
  valores: EntradaValor[],
  despesas: Despesa[],
  parcelas: DespesaParcela[],
  inicio: Date = new Date(),
): MesFluxo[] {
  const total = Number.isFinite(meses) && meses > 0 ? Math.trunc(meses) : 0;
  if (total === 0) return [];

  const primeiro = mesAtual(inicio);

  return Array.from({ length: total }, (_, k) => {
    const mes = somarMeses(primeiro, k);
    const entradasCentavos = totalEntradasNoMes(entradas, valores, mes);
    const despesasCentavos = totalDespesasNoMes(despesas, parcelas, mes);
    return {
      mes,
      entradasCentavos,
      despesasCentavos,
      sobraCentavos: entradasCentavos - despesasCentavos,
    };
  });
}
