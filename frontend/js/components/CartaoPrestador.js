import { html } from '../utils/dom.js';
import { Formatar } from '../utils/formatar.js';

/** Cartão de um prestador na lista de resultados. Todo o cartão é um link para o perfil. */
export class CartaoPrestador {
  static html(prestador) {
    const resumo = prestador.descricao.length > 110
      ? `${prestador.descricao.slice(0, 108).trim()}…`
      : prestador.descricao;
    const experiencia = Formatar.anosDeExperiencia(prestador.experienciaAnos);

    return html`<a class="cartao-prestador" href="#/prestador/${prestador.id}">
      <div class="cartao-topo">
        <span class="avatar" aria-hidden="true">${Formatar.iniciais(prestador.nome)}</span>
        <div>
          <strong>${prestador.nome}</strong>
          <span class="meta">${prestador.cidade}, ${prestador.uf}${experiencia ? ` · ${experiencia}` : ''}</span>
        </div>
      </div>
      <div><span class="etiqueta">${prestador.categoria.nome}</span></div>
      <p class="meta">${resumo}</p>
      <div class="preco">${prestador.aPartirDe === null
        ? 'Valores combinados com o profissional'
        : html`A partir de <b>${Formatar.moeda(prestador.aPartirDe)}</b>`}</div>
    </a>`;
  }
}
