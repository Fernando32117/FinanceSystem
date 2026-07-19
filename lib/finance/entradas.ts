import { sumCents } from "../money";
import { chaveMes } from "./meses";
import type { Entrada, EntradaValor } from "./types";

// Valores de uma entrada, do mais antigo para o mais novo.
export function valoresDaEntrada(
  entradaId: string,
  valores: EntradaValor[],
): EntradaValor[] {
  return valores
    .filter((v) => v.entrada_id === entradaId)
    .sort((a, b) => chaveMes(a.mes).localeCompare(chaveMes(b.mes)));
}

// Vigencia aplicavel a um mes: a mais recente que comecou ate ele.
// Antes da primeira vigencia a entrada ainda nao existia -> null.
export function vigenciaNoMes(
  entradaId: string,
  valores: EntradaValor[],
  mes: string,
): EntradaValor | null {
  const anteriores = valoresDaEntrada(entradaId, valores).filter(
    (v) => chaveMes(v.mes) <= mes,
  );
  return anteriores.length > 0 ? anteriores[anteriores.length - 1] : null;
}

// Quanto essa entrada rende num mes.
// Recorrente: a vigencia vigente carrega adiante. Pontual: so no mes exato.
export function valorEntradaNoMes(
  entrada: Entrada,
  valores: EntradaValor[],
  mes: string,
): number {
  if (!entrada.ativo) return 0;

  if (entrada.recorrente) {
    return vigenciaNoMes(entrada.id, valores, mes)?.valor_centavos ?? 0;
  }

  return sumCents(
    valoresDaEntrada(entrada.id, valores)
      .filter((v) => chaveMes(v.mes) === mes)
      .map((v) => v.valor_centavos),
  );
}

export function totalEntradasNoMes(
  entradas: Entrada[],
  valores: EntradaValor[],
  mes: string,
): number {
  return sumCents(entradas.map((e) => valorEntradaNoMes(e, valores, mes)));
}
