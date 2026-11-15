/**
 * Template seguro para HTML.
 * Tudo que você interpola em html`...${valor}...` é escapado automaticamente,
 * então texto digitado por usuários nunca vira código (proteção contra XSS).
 * Para inserir um trecho que já é HTML confiável, use outro html`...` (ele é reconhecido).
 */
class HtmlSeguro {
  constructor(texto) {
    this.texto = texto;
  }

  toString() {
    return this.texto;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const bruto = (texto) => new HtmlSeguro(texto);

export function escapar(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

function converter(valor) {
  if (valor instanceof HtmlSeguro) return valor.texto;
  if (Array.isArray(valor)) return valor.map(converter).join('');
  if (valor === null || valor === undefined || valor === false) return '';
  return escapar(valor);
}

export function html(partes, ...valores) {
  let resultado = '';
  partes.forEach((parte, i) => {
    resultado += parte;
    if (i < valores.length) resultado += converter(valores[i]);
  });
  return new HtmlSeguro(resultado);
}

/** Troca o conteúdo de um elemento por um trecho criado com html`...`. */
export function desenhar(elemento, conteudo) {
  elemento.innerHTML = String(conteudo);
}

/** Atrasa a execução até o usuário parar de digitar por "ms" milissegundos. */
export function adiar(funcao, ms = 250) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcao(...args), ms);
  };
}
