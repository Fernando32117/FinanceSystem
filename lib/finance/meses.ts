// Aritmetica de mes em string "YYYY-MM", sem passar por Date
// (Date le "2026-07-01" como UTC e volta um mes no fuso de SP).

export function chaveMes(valor: string): string {
  return valor.slice(0, 7);
}

export function somarMeses(chave: string, quantidade: number): string {
  const [ano, mes] = chave.split("-").map(Number);
  if (!Number.isFinite(ano) || !Number.isFinite(mes)) return chave;
  const total = ano * 12 + (mes - 1) + quantidade;
  const novoAno = Math.floor(total / 12);
  const novoMes = (((total % 12) + 12) % 12) + 1;
  return `${String(novoAno).padStart(4, "0")}-${String(novoMes).padStart(2, "0")}`;
}

export function mesAtual(agora: Date = new Date()): string {
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
}

const NOMES_MES = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

export function formatarMes(valor: string): string {
  const [ano, mes] = chaveMes(valor).split("-");
  const nome = NOMES_MES[Number(mes) - 1];
  return nome ? `${nome}/${ano}` : valor;
}
