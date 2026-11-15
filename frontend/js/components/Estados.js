import { html } from '../utils/dom.js';

/** Telas de "carregando", "nada encontrado" e "erro", para nunca deixar a pessoa sem resposta. */
export class Estados {
  static carregando(texto = 'Carregando...') {
    return html`<div class="estado" role="status"><div class="girando" aria-hidden="true"></div><p>${texto}</p></div>`;
  }

  static vazio(titulo, texto, acao = '') {
    return html`<div class="estado"><strong>${titulo}</strong><p>${texto}</p>${acao}</div>`;
  }

  static erro(mensagem) {
    return html`<div class="estado estado-erro" role="alert">
      <strong>Não foi possível carregar</strong><p>${mensagem}</p>
      <button class="botao botao-contorno" type="button" data-tentar-novamente>Tentar de novo</button>
    </div>`;
  }

  /** Erro que ocupa a página inteira. */
  static erroDePagina(mensagem) {
    return html`<div class="conteudo-pagina">${Estados.erro(mensagem)}</div>`;
  }
}
