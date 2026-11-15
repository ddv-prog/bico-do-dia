const COM_ACENTO = 'áàâãäéèêëíìîïóòôõöúùûüçñ';
const SEM_ACENTO = 'aaaaaeeeeiiiiooooouuuucn';

/** Pares usados pelo translate() do PostgreSQL (minúsculas e maiúsculas). */
export const SQL_DE = COM_ACENTO + COM_ACENTO.toUpperCase();
export const SQL_PARA = SEM_ACENTO + SEM_ACENTO;

/** "Elétrica" -> "eletrica". Usado para buscar sem se preocupar com acentos. */
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Expressão SQL equivalente a normalizarTexto(), aplicada a uma coluna ou expressão. */
export function sqlNormalizado(expressao) {
  return `lower(translate(${expressao}, '${SQL_DE}', '${SQL_PARA}'))`;
}

/** Escapa % e _ para que o usuário não "digite" curingas do LIKE. */
export function escaparLike(termo) {
  return termo.replace(/[\\%_]/g, (c) => `\\${c}`);
}
