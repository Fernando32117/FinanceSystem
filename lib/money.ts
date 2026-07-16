// Dinheiro sempre em centavos (inteiro). Divide por 100 só para exibir.

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  return BRL.format(safe / 100);
}

// Converte texto em reais ("1.234,56", "R$ 10", "10.5") para centavos inteiros.
export function parseBRL(str: string): number {
  if (typeof str !== "string") return 0;

  let s = str.trim().replace(/[^\d.,-]/g, "");
  if (s === "" || s === "-") return 0;

  const negative = s.startsWith("-");
  s = s.replace(/-/g, "");

  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  let decimalSep: "," | "." | null = null;

  if (hasComma && hasDot) {
    decimalSep = s.lastIndexOf(",") > s.lastIndexOf(".") ? "," : ".";
  } else if (hasComma) {
    decimalSep = ",";
  } else if (hasDot) {
    // ponto isolado: 3 casas = milhar ("1.234"); senão decimal ("10.5")
    const afterDot = s.slice(s.lastIndexOf(".") + 1);
    decimalSep = afterDot.length === 3 ? null : ".";
  }

  let intPart: string;
  let fracPart: string;
  if (decimalSep) {
    const idx = s.lastIndexOf(decimalSep);
    intPart = s.slice(0, idx).replace(/[.,]/g, "");
    fracPart = s.slice(idx + 1).replace(/[.,]/g, "");
  } else {
    intPart = s.replace(/[.,]/g, "");
    fracPart = "";
  }

  fracPart = (fracPart + "00").slice(0, 2);
  const cents = Number(intPart || "0") * 100 + Number(fracPart || "0");
  if (!Number.isFinite(cents)) return 0;
  return negative ? -cents : cents;
}

export function reaisToCents(reais: number): number {
  if (!Number.isFinite(reais)) return 0;
  return Math.round(reais * 100);
}

export function centsToReais(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return Math.trunc(cents) / 100;
}

// Centavos como número em reais, sem "R$" (para inputs): "1.234,56".
export function formatCentsPlain(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe / 100);
}

export function sumCents(values: Array<number | null | undefined>): number {
  return values.reduce<number>(
    (acc, v) =>
      acc + (typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : 0),
    0,
  );
}
