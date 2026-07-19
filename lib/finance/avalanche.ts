import type { Debt } from "./types";

// Taxa efetiva anual: CET quando existir, senão o juro anual, senão 0.
export function effectiveAnnualRate(debt: Debt): number {
  const rate = debt.cet_annual ?? debt.annual_interest_rate ?? 0;
  return Number.isFinite(rate) ? rate : 0;
}

// Avalanche: cartão sempre no topo, depois maior taxa efetiva primeiro.
export function avalancheSort(debts: Debt[]): Debt[] {
  return [...debts].sort((a, b) => {
    const aCard = a.kind === "credit_card" ? 1 : 0;
    const bCard = b.kind === "credit_card" ? 1 : 0;
    if (aCard !== bCard) return bCard - aCard;

    const byRate = effectiveAnnualRate(b) - effectiveAnnualRate(a);
    if (byRate !== 0) return byRate;

    return a.name.localeCompare(b.name, "pt-BR");
  });
}
