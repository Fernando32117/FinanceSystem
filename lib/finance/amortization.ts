import { addMonths } from "date-fns";

import { effectiveAnnualRate } from "./avalanche";
import type { Debt } from "./types";

export const CDC_AMORTIZATION_NOTE =
  "Peça ao banco o abatimento proporcional dos juros — direito garantido pelo art. 52, §2º do CDC.";

export function monthlyRateFromAnnual(annualPercent: number): number {
  if (!Number.isFinite(annualPercent) || annualPercent <= 0) return 0;
  return (1 + annualPercent / 100) ** (1 / 12) - 1;
}

// n = -ln(1 - (saldo * i) / PMT) / ln(1 + i). Infinity quando a parcela não cobre os juros.
export function remainingInstallments(
  saldoCents: number,
  pmtCents: number,
  iMensal: number,
): number {
  if (!Number.isFinite(saldoCents) || saldoCents <= 0) return 0;
  if (!Number.isFinite(pmtCents) || pmtCents <= 0) return Infinity;
  if (!Number.isFinite(iMensal) || iMensal <= 0) {
    return Math.ceil(saldoCents / pmtCents);
  }

  const ratio = (saldoCents * iMensal) / pmtCents;
  if (ratio >= 1) return Infinity;

  const n = -Math.log(1 - ratio) / Math.log(1 + iMensal);
  return Number.isFinite(n) ? Math.ceil(n) : Infinity;
}

export type AmortizationResult = {
  installmentsBefore: number;
  installmentsAfter: number;
  installmentsRemoved: number;
  interestBeforeCents: number;
  interestAfterCents: number;
  interestSavedCents: number;
  newBalanceCents: number;
  payoffDateBefore: Date | null;
  payoffDateAfter: Date | null;
  note: string;
};

// Aporte extra reduz o PRAZO (não a parcela).
export function simulateAmortization(
  debt: Debt,
  aporteCents: number,
  start: Date = new Date(),
): AmortizationResult {
  const pmt = debt.installment_cents;
  const saldo = Math.max(0, debt.balance_payoff_cents ?? 0);
  const i = monthlyRateFromAnnual(effectiveAnnualRate(debt));
  const aporte = Number.isFinite(aporteCents)
    ? Math.max(0, Math.trunc(aporteCents))
    : 0;

  const newBalance = Math.max(0, saldo - aporte);
  const before = remainingInstallments(saldo, pmt, i);
  const after = remainingInstallments(newBalance, pmt, i);
  const finite = Number.isFinite(before) && Number.isFinite(after);

  const interestBefore = Number.isFinite(before) ? before * pmt - saldo : 0;
  const interestAfter = Number.isFinite(after) ? after * pmt - newBalance : 0;

  return {
    installmentsBefore: before,
    installmentsAfter: after,
    installmentsRemoved: finite ? before - after : 0,
    interestBeforeCents: Math.round(interestBefore),
    interestAfterCents: Math.round(interestAfter),
    interestSavedCents: finite ? Math.round(interestBefore - interestAfter) : 0,
    newBalanceCents: newBalance,
    payoffDateBefore: Number.isFinite(before) ? addMonths(start, before) : null,
    payoffDateAfter: Number.isFinite(after) ? addMonths(start, after) : null,
    note: CDC_AMORTIZATION_NOTE,
  };
}
