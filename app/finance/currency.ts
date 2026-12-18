// Mostra centavos como moeda brasileira.
// O armazenamento usa centavos para evitar erro de arredondamento com dinheiro.
export function formatCurrency(amountCents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amountCents / 100);
}

// Converte o texto digitado em centavos.
// Exemplo: "100", "R$100" ou "100,50" viram número seguro para salvar.
export function parseCurrencyToCents(value: string) {
  const input = value.trim().replace(/^R\$\s*/, "");
  // Aceita centavos brasileiros, ponto decimal e milhares agrupados.
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^-?\d+\.\d{1,2}$/.test(input)) return NaN;
  const normalizedValue = input.includes(",") || /^-?\d{1,3}(?:\.\d{3})+$/.test(input)
    ? input.replace(/\./g, "").replace(",", ".")
    : input;
  return Math.round(Number(normalizedValue) * 100);
}
