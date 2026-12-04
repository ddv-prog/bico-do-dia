import { html, desenhar } from '../utils/dom.js';

/** Cabeçalho: logo, navegação e botões que mudam conforme a pessoa está logada ou não. */
export class Header {
  constructor(contexto, elemento) {
    this.contexto = contexto;
    this.elemento = elemento;
    this.caminhoAtual = '';

    contexto.sessao.aoMudar(() => this.renderizar());
    this.elemento.addEventListener('click', (evento) => {
      if (evento.target.closest('[data-sair]')) this.#sair();
    });
    this.renderizar();
  }

  renderizar(caminho = this.caminhoAtual) {
    this.caminhoAtual = caminho;
    const { sessao } = this.contexto;
    const usuario = sessao.usuario;

    const acoes = sessao.logado
      ? html`<span class="ola">Olá, ${usuario.nome.split(' ')[0]}</span>
             ${usuario.tipo === 'ADMIN'
    ? html`<a class="botao botao-contorno botao-pequeno" href="#/admin">Moderação</a>`
    : html`<a class="botao botao-contorno botao-pequeno" href="#/meu-perfil">${usuario.tipo === 'PRESTADOR' ? 'Meu perfil' : 'Minha conta'}</a>`}
             <button class="botao botao-discreto botao-pequeno" type="button" data-sair>Sair</button>`
      : html`<a class="botao botao-contorno" href="#/entrar">Entrar</a>
             <a class="botao botao-principal" href="#/cadastro">Criar conta</a>`;

    desenhar(this.elemento, html`
      <a class="marca" href="#/busca" aria-label="Bico do Dia, página inicial">
        <span class="marca-icone" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M13.5 2 4.5 13.5h6L9.5 22l9-11.5h-6z"/></svg>
        </span>
        Bico do Dia
      </a>
      <nav class="navegacao" aria-label="Principal">
        <a href="#/busca" ${caminho === '/busca' ? html`aria-current="page"` : ''}>Profissionais</a>
        <a href="#/busca?ir=como-funciona">Como funciona</a>
      </nav>
      <div class="acoes">${acoes}</div>`);
  }

  #sair() {
    this.contexto.servicos.auth.sair();
    this.contexto.aviso('Você saiu da conta.');
    this.contexto.navegar('#/busca');
  }
}
