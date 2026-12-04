import { Pagina } from '../core/Pagina.js';
import { Formulario } from '../components/Formulario.js';
import { Validador } from '../utils/Validador.js';
import { html, desenhar } from '../utils/dom.js';

/**
 * Tela 3: entrar e criar conta. As duas ações ficam na mesma tela, em abas
 * (rotas "#/entrar" e "#/cadastro", ambas servidas por esta classe).
 */
export class AuthPage extends Pagina {
  get aba() {
    return this.parametros.aba;
  }

  get titulo() {
    return this.aba === 'cadastro' ? 'Criar conta' : 'Entrar';
  }

  async montar(container) {
    this.container = container;
    const mensagem = this.contexto.mensagemEntrada;
    this.contexto.mensagemEntrada = null;

    desenhar(container, html`<div class="conteudo-pagina">
      <div class="cartao-conta">
        <nav class="abas" aria-label="Entrar ou criar conta">
          <a href="#/entrar" ${this.aba === 'entrar' ? html`aria-current="page"` : ''}>Entrar</a>
          <a href="#/cadastro" ${this.aba === 'cadastro' ? html`aria-current="page"` : ''}>Criar conta</a>
        </nav>
        ${mensagem ? html`<div class="alerta alerta-info" role="status">${mensagem}</div><br>` : ''}
        <div id="formulario-area"></div>
      </div>
    </div>`);

    const area = container.querySelector('#formulario-area');
    if (this.aba === 'cadastro') await this.#montarCadastro(area);
    else this.#montarLogin(area);
  }

  // ---------- entrar ----------

  #montarLogin(area) {
    desenhar(area, html`
      <h1>Entrar</h1>
      <p class="introducao">Acesse sua conta para gerenciar seu perfil.</p>
      <form class="pilha" id="form-login" novalidate>
        ${Formulario.campo({ prefixo: 'login', nome: 'email', rotulo: 'E-mail', tipo: 'email', atributos: { autocomplete: 'email' } })}
        ${Formulario.campo({ prefixo: 'login', nome: 'senha', rotulo: 'Senha', tipo: 'password', atributos: { autocomplete: 'current-password' } })}
        <div class="alerta" data-alerta role="alert" hidden></div>
        <button class="botao botao-principal" type="submit">Entrar</button>
      </form>
      <p class="rodape-form">Ainda não tem conta? <a href="#/cadastro">Criar conta</a></p>`);

    const form = area.querySelector('#form-login');
    this.ouvir(form, 'submit', async (evento) => {
      evento.preventDefault();
      const dados = Formulario.valores(form);
      Formulario.alerta(form);
      const erros = Validador.login(dados);
      Formulario.mostrarErros(form, erros);
      if (Object.keys(erros).length > 0) return;

      Formulario.ocupado(form, true, 'Entrando...');
      try {
        const usuario = await this.contexto.servicos.auth.entrar(dados.email.trim(), dados.senha);
        this.contexto.aviso(`Você entrou como ${usuario.nome.split(' ')[0]}.`);
        this.contexto.navegar({ CLIENTE: '#/busca', ADMIN: '#/admin' }[usuario.tipo] ?? '#/meu-perfil');
      } catch (erro) {
        if (!this.ativa) return;
        Formulario.ocupado(form, false);
        Formulario.alerta(form, erro.message);
      }
    });
  }

  // ---------- criar conta ----------

  async #montarCadastro(area) {
    const tipoInicial = this.parametros.consulta.get('tipo') === 'prestador' ? 'PRESTADOR' : 'CLIENTE';

    let categorias = [];
    let falhaCategorias = false;
    try {
      categorias = await this.contexto.servicos.categorias.listar();
    } catch {
      falhaCategorias = true;
    }
    if (!this.ativa) return;

    const opcoesCategoria = [{ valor: '', rotulo: 'Escolha uma categoria' },
      ...categorias.map((c) => ({ valor: c.id, rotulo: c.nome })),
      { valor: 'OUTRA', rotulo: 'Outra (informar minha profissão)' }];

    desenhar(area, html`
      <h1>Criar conta</h1>
      <p class="introducao">Escolha como você vai usar o Bico do Dia.</p>
      <form class="pilha" id="form-cadastro" novalidate>
        <div class="opcoes" role="radiogroup" aria-label="Tipo de conta">
          <input type="radio" name="tipo" id="tipo-cliente" value="CLIENTE" ${tipoInicial === 'CLIENTE' ? html`checked` : ''}>
          <label for="tipo-cliente">Sou cliente<span>Quero contratar um serviço</span></label>
          <input type="radio" name="tipo" id="tipo-prestador" value="PRESTADOR" ${tipoInicial === 'PRESTADOR' ? html`checked` : ''}>
          <label for="tipo-prestador">Sou prestador<span>Quero oferecer meus serviços</span></label>
        </div>

        ${Formulario.campo({ prefixo: 'cad', nome: 'nome', rotulo: 'Nome', atributos: { autocomplete: 'name', maxlength: 150 } })}
        ${Formulario.campo({ prefixo: 'cad', nome: 'email', rotulo: 'E-mail', tipo: 'email', atributos: { autocomplete: 'email', maxlength: 150 } })}
        ${Formulario.campo({ prefixo: 'cad', nome: 'senha', rotulo: 'Senha', tipo: 'password', dica: 'Mínimo de 6 caracteres.', atributos: { autocomplete: 'new-password', maxlength: 72 } })}

        <div class="pilha" id="campos-prestador" ${tipoInicial === 'PRESTADOR' ? '' : html`hidden`}>
          ${falhaCategorias ? html`<div class="alerta" role="alert">Não foi possível carregar as categorias. Recarregue a página.</div>` : ''}
          <div class="duas-colunas">
            ${Formulario.selecao({ prefixo: 'cad', nome: 'categoriaId', rotulo: 'Categoria', opcoes: opcoesCategoria })}
            ${Formulario.campo({ prefixo: 'cad', nome: 'cidade', rotulo: 'Cidade', atributos: { autocomplete: 'address-level2', maxlength: 100 } })}
          </div>
          <div id="campo-outra-categoria" hidden>
            ${Formulario.campo({ prefixo: 'cad', nome: 'novaCategoria', rotulo: 'Qual é a sua profissão?', dica: 'Ela passa por uma análise antes de aparecer na lista de categorias.', atributos: { maxlength: 60, placeholder: 'Ex.: Mecânico' } })}
          </div>
          ${Formulario.campo({ prefixo: 'cad', nome: 'telefone', rotulo: 'Telefone com DDD (WhatsApp)', tipo: 'tel', atributos: { inputmode: 'tel', autocomplete: 'tel', placeholder: '(11) 90000-0000' } })}
          ${Formulario.areaTexto({ prefixo: 'cad', nome: 'descricao', rotulo: 'Sobre você e seu trabalho', atributos: { maxlength: 1000, placeholder: 'Conte o que você faz, onde atende e há quanto tempo.' } })}
        </div>

        <div class="alerta" data-alerta role="alert" hidden></div>
        <button class="botao botao-principal" type="submit">Criar conta</button>
      </form>
      <p class="rodape-form">Já tem conta? <a href="#/entrar">Entrar</a></p>`);

    const form = area.querySelector('#form-cadastro');
    const camposPrestador = area.querySelector('#campos-prestador');

    const campoOutra = area.querySelector('#campo-outra-categoria');

    this.ouvir(form, 'change', (evento) => {
      if (evento.target.name === 'tipo') camposPrestador.hidden = evento.target.value !== 'PRESTADOR';
      if (evento.target.name === 'categoriaId') {
        campoOutra.hidden = evento.target.value !== 'OUTRA';
        if (!campoOutra.hidden) campoOutra.querySelector('input').focus();
      }
    });

    this.ouvir(form, 'submit', async (evento) => {
      evento.preventDefault();
      Formulario.alerta(form);

      const valores = Formulario.valores(form);
      const dados = { tipo: valores.tipo, nome: valores.nome.trim(), email: valores.email.trim(), senha: valores.senha };
      if (dados.tipo === 'PRESTADOR') {
        Object.assign(dados, {
          categoriaId: valores.categoriaId,
          cidade: valores.cidade.trim(),
          telefone: valores.telefone,
          descricao: valores.descricao.trim(),
        });
        if (dados.categoriaId === 'OUTRA') dados.novaCategoria = valores.novaCategoria.trim();
      }

      const erros = Validador.cadastro(dados);
      Formulario.mostrarErros(form, erros);
      if (Object.keys(erros).length > 0) return;

      Formulario.ocupado(form, true, 'Criando conta...');
      try {
        const { usuario, categoriaEmAnalise } = await this.contexto.servicos.auth.cadastrar(dados);
        let aviso = usuario.tipo === 'PRESTADOR'
          ? 'Conta criada. Complete seu perfil para aparecer melhor nas buscas.'
          : 'Conta criada. Bem-vindo ao Bico do Dia!';
        if (categoriaEmAnalise) {
          aviso = 'Conta criada. Sua profissão foi enviada para análise e você aparece nas buscas assim que ela for aprovada.';
        }
        this.contexto.aviso(aviso);
        this.contexto.navegar(usuario.tipo === 'PRESTADOR' ? '#/meu-perfil' : '#/busca');
      } catch (erro) {
        if (!this.ativa) return;
        Formulario.ocupado(form, false);
        if (erro.campos) Formulario.mostrarErros(form, erro.campos);
        Formulario.alerta(form, erro.message);
      }
    });
  }
}
