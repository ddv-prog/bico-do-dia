import { Pagina } from '../core/Pagina.js';
import { Estados } from '../components/Estados.js';
import { CartaoPrestador } from '../components/CartaoPrestador.js';
import { html, desenhar, adiar } from '../utils/dom.js';

/**
 * Tela 1: busca de profissionais (página inicial).
 * Reúne a busca por texto, os filtros de categoria e cidade e a lista de resultados.
 */
export class BuscaPage extends Pagina {
  filtros = { texto: '', categoriaId: '', cidade: '' };
  categorias = [];
  sequencia = 0; // descarta respostas antigas quando a pessoa digita rápido

  get titulo() {
    return 'Encontre um profissional';
  }

  async montar(container) {
    this.container = container;
    desenhar(container, this.#esqueleto());
    this.#ligarEventos();

    const { categorias, prestadores } = this.contexto.servicos;
    try {
      const [listaCategorias, cidades] = await Promise.all([categorias.listar(), prestadores.listarCidades()]);
      if (!this.ativa) return;
      this.categorias = listaCategorias;
      this.#desenharChips();
      this.#desenharCidades(cidades);
    } catch {
      // Os filtros são opcionais: a busca em si mostra o erro de conexão, se houver.
    }

    await this.#buscar();

    if (this.parametros.consulta.get('ir') === 'como-funciona') {
      document.getElementById('como-funciona')?.scrollIntoView();
    }
  }

  #esqueleto() {
    const mostrarConvite = !this.contexto.sessao.logado;
    return html`<div class="conteudo-pagina">
      <section class="apresentacao">
        <span class="etiqueta-topo">Serviços perto de você</span>
        <h1>Precisou de um serviço? <em>Achou quem faz.</em></h1>
        <p class="introducao">Encontre profissionais para pequenos serviços, reparos e necessidades do dia a dia, e chame direto pelo WhatsApp.</p>

        <form class="barra-busca" id="form-busca" role="search">
          <label class="so-leitor" for="busca-texto">O que você precisa?</label>
          <input id="busca-texto" type="search" placeholder="O que você precisa? Ex.: trocar chuveiro" autocomplete="off" maxlength="100">
          <button class="botao botao-principal" type="submit">Buscar</button>
        </form>

        <div class="filtros">
          <div>
            <div class="rotulo" id="rotulo-categorias">Categoria</div>
            <div class="carrossel" id="chips-categorias" role="group" aria-labelledby="rotulo-categorias"></div>
          </div>
          <div class="campo">
            <label for="filtro-cidade">Cidade</label>
            <select id="filtro-cidade"><option value="">Todas as cidades</option></select>
          </div>
        </div>
      </section>

      <section aria-label="Resultados da busca">
        <p class="contagem" id="contagem" aria-live="polite"></p>
        <div id="resultados"></div>
      </section>

      <section class="secao" id="como-funciona">
        <h2>Como funciona</h2>
        <ol class="passos">
          <li><h3>Busque o serviço</h3><p>Digite o que precisa ou escolha uma categoria e a cidade.</p></li>
          <li><h3>Veja o perfil</h3><p>Confira a descrição, os anos de experiência e os valores de cada serviço.</p></li>
          <li><h3>Chame no WhatsApp</h3><p>Combine os detalhes e o orçamento direto com o profissional.</p></li>
        </ol>
      </section>

      ${mostrarConvite ? html`<section class="convite">
        <div>
          <h2>Você presta serviços? Apareça nas buscas.</h2>
          <p>Crie seu perfil profissional, liste o que você faz e quanto cobra. Leva poucos minutos.</p>
        </div>
        <a class="botao botao-principal" href="#/cadastro?tipo=prestador">Cadastrar como prestador</a>
      </section>` : ''}
    </div>`;
  }

  #ligarEventos() {
    const campoTexto = this.container.querySelector('#busca-texto');
    const buscarDepoisDeDigitar = adiar(() => {
      this.filtros.texto = campoTexto.value.trim();
      this.#buscar();
    });

    this.ouvir(campoTexto, 'input', buscarDepoisDeDigitar);

    this.ouvir(this.container.querySelector('#form-busca'), 'submit', (evento) => {
      evento.preventDefault();
      this.filtros.texto = campoTexto.value.trim();
      this.#buscar();
    });

    this.ouvir(this.container.querySelector('#filtro-cidade'), 'change', (evento) => {
      this.filtros.cidade = evento.target.value;
      this.#buscar();
    });

    this.ouvir(this.container.querySelector('#chips-categorias'), 'click', (evento) => {
      const chip = evento.target.closest('[data-categoria]');
      if (!chip) return;
      this.filtros.categoriaId = chip.dataset.categoria;
      this.#marcarChips(); // só atualiza o destaque, para o carrossel não reiniciar
      this.#buscar();
    });

    // Botões criados dinamicamente dentro dos resultados ("Tentar de novo", "Limpar filtros").
    this.ouvir(this.container.querySelector('#resultados'), 'click', (evento) => {
      if (evento.target.closest('[data-tentar-novamente]')) this.#buscar();
      if (evento.target.closest('[data-limpar]')) this.#limparFiltros();
    });
  }

  /**
   * Carrossel infinito de categorias. A lista é repetida 4 vezes e a trilha anda
   * metade do próprio tamanho (2 listas), então o laço não mostra emenda.
   * Só a primeira cópia é lida por leitores de tela e recebe foco do teclado.
   */
  #desenharChips() {
    const { categoriaId } = this.filtros;
    const chip = (valor, rotulo, total, copia) => html`
      <button class="chip" type="button" data-categoria="${valor}" aria-pressed="${String(valor === categoriaId)}"${copia ? html` tabindex="-1"` : ''}>
        ${rotulo}${total === null ? '' : html` <small>${total}</small>`}
      </button>`;

    const lista = (copia) => html`<div class="carrossel-lista"${copia ? html` aria-hidden="true"` : ''}>
      ${chip('', 'Todas', null, copia)}${this.categorias.map((c) => chip(c.id, c.nome, c.totalPrestadores, copia))}
    </div>`;

    const area = this.container.querySelector('#chips-categorias');
    desenhar(area, html`<div class="carrossel-trilha">${lista(false)}${lista(true)}${lista(true)}${lista(true)}</div>`);

    // Velocidade constante: quanto mais categorias, mais tempo para dar a volta.
    area.style.setProperty('--duracao', `${(this.categorias.length + 1) * 6}s`);
  }

  #marcarChips() {
    const { categoriaId } = this.filtros;
    this.container.querySelectorAll('#chips-categorias [data-categoria]').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.categoria === categoriaId));
    });
  }

  #desenharCidades(cidades) {
    const select = this.container.querySelector('#filtro-cidade');
    desenhar(select, html`<option value="">Todas as cidades</option>${cidades.map((c) => html`<option>${c}</option>`)}`);
    select.value = this.filtros.cidade;
  }

  #limparFiltros() {
    this.filtros = { texto: '', categoriaId: '', cidade: '' };
    this.container.querySelector('#busca-texto').value = '';
    this.container.querySelector('#filtro-cidade').value = '';
    this.#marcarChips();
    this.#buscar();
  }

  async #buscar() {
    const numero = ++this.sequencia;
    const area = this.container.querySelector('#resultados');
    const contagem = this.container.querySelector('#contagem');
    contagem.textContent = '';
    desenhar(area, Estados.carregando('Buscando profissionais...'));

    try {
      const lista = await this.contexto.servicos.prestadores.buscar(this.filtros);
      if (numero !== this.sequencia || !this.ativa) return;

      if (lista.length === 0) {
        contagem.textContent = '0 profissionais encontrados';
        const temFiltro = Object.values(this.filtros).some(Boolean);
        desenhar(area, Estados.vazio(
          'Nenhum profissional encontrado',
          'Tente outra palavra ou escolha outra cidade ou categoria.',
          temFiltro ? html`<button class="botao botao-contorno" type="button" data-limpar>Limpar filtros</button>` : '',
        ));
        return;
      }

      contagem.textContent = `${lista.length} ${lista.length === 1 ? 'profissional encontrado' : 'profissionais encontrados'}`;
      desenhar(area, html`<div class="grade-cartoes">${lista.map(CartaoPrestador.html)}</div>`);
    } catch (erro) {
      if (numero !== this.sequencia || !this.ativa) return;
      desenhar(area, Estados.erro(erro.message));
    }
  }
}
