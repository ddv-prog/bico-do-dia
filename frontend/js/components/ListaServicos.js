import { html } from '../utils/dom.js';
import { Formatar } from '../utils/formatar.js';

export class ListaServicos {
  /** Versão do perfil público: só leitura. */
  static publica(servicos) {
    return html`<ul class="lista-servicos">${servicos.map((s) => html`
      <li><span>${s.titulo}</span>
        <span class="valor-servico">${Formatar.moeda(s.valorBase)}<small>${s.unidadeCobranca}</small></span></li>`)}
    </ul>`;
  }

  /** Versão da tela "Meu perfil": cada linha tem um botão Remover. */
  static editavel(servicos) {
    if (servicos.length === 0) {
      return html`<div class="estado"><strong>Nenhum serviço listado</strong>
        <p>Adicione abaixo o primeiro serviço que você faz, com um valor de referência.</p></div>`;
    }
    return html`<ul class="lista-servicos editavel">${servicos.map((s) => html`
      <li><div class="titulo-servico">${s.titulo}<span>${Formatar.moeda(s.valorBase)} ${s.unidadeCobranca}</span></div>
        <button class="botao botao-discreto botao-pequeno" type="button" data-remover="${s.id}"
                aria-label="Remover ${s.titulo}">Remover</button></li>`)}
    </ul>`;
  }
}
