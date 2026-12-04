import { Pagina } from '../core/Pagina.js';
import { Estados } from '../components/Estados.js';
import { html, desenhar } from '../utils/dom.js';

/**
 * Tela 5: moderação de categorias (só administrador).
 * Profissões digitadas em "Outra" no cadastro chegam aqui como pendentes.
 * Aprovar coloca a categoria na lista e no carrossel; rejeitar mantém os prestadores fora das buscas.
 */
export class AdminPage extends Pagina {
  pendentes = [];

  get titulo() {
    return 'Moderação de categorias';
  }

  async montar(container) {
    this.container = container;
    this.ouvir(container, 'click', (evento) => this.#aoClicar(evento));
    await this.#carregar();
  }

  async #carregar() {
    desenhar(this.container, html`<div class="conteudo-pagina">${Estados.carregando('Carregando categorias pendentes...')}</div>`);
    try {
      this.pendentes = await this.contexto.servicos.categorias.listarPendentes();
      if (!this.ativa) return;
      this.#desenhar();
    } catch (erro) {
      if (!this.ativa) return;
      desenhar(this.container, Estados.erroDePagina(erro.message));
    }
  }

  #desenhar() {
    const lista = this.pendentes.length === 0
      ? Estados.vazio('Nenhuma categoria aguardando aprovação', 'Quando um prestador cadastrar uma profissão nova, ela aparece aqui.')
      : html`<ul class="lista-servicos moderacao">${this.pendentes.map((c) => this.#item(c))}</ul>`;

    desenhar(this.container, html`<div class="conteudo-pagina">
      <div class="cabecalho-pagina">
        <h1>Moderação de categorias</h1>
        <p>Profissões novas cadastradas por prestadores. Enquanto não forem aprovadas, esses prestadores ficam fora das buscas.</p>
      </div>
      ${lista}
    </div>`);
  }

  #item(c) {
    const n = c.totalPrestadores;
    return html`<li>
      <div class="titulo-servico">
        <strong>${c.nome}</strong>
        <span>${n} ${n === 1 ? 'prestador' : 'prestadores'}${c.prestadores ? html`: ${c.prestadores}` : ''}</span>
      </div>
      <div class="acoes-linha">
        <button class="botao botao-principal botao-pequeno" type="button" data-aprovar="${c.id}">Aprovar</button>
        <button class="botao botao-discreto botao-pequeno" type="button" data-rejeitar="${c.id}">Rejeitar</button>
      </div>
    </li>`;
  }

  async #aoClicar(evento) {
    if (evento.target.closest('[data-tentar-novamente]')) {
      await this.#carregar();
      return;
    }

    const botao = evento.target.closest('[data-aprovar], [data-rejeitar]');
    if (!botao) return;
    const aprovar = botao.dataset.aprovar !== undefined;
    const id = aprovar ? botao.dataset.aprovar : botao.dataset.rejeitar;
    const categoria = this.pendentes.find((c) => c.id === id);
    if (!categoria) return;

    if (!aprovar && !window.confirm(
      `Rejeitar "${categoria.nome}"? Os prestadores dela ficam fora das buscas até escolherem outra categoria.`,
    )) return;

    botao.disabled = true;
    try {
      const { categorias } = this.contexto.servicos;
      await (aprovar ? categorias.aprovar(id) : categorias.rejeitar(id));
      if (!this.ativa) return;
      this.pendentes = this.pendentes.filter((c) => c.id !== id);
      this.#desenhar();
      this.contexto.aviso(aprovar ? `"${categoria.nome}" aprovada. Já aparece no carrossel.` : `"${categoria.nome}" rejeitada.`);
    } catch (erro) {
      if (!this.ativa) return;
      botao.disabled = false;
      this.contexto.aviso(erro.message);
    }
  }
}
