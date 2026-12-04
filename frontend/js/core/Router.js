import { Estados } from '../components/Estados.js';
import { desenhar } from '../utils/dom.js';

/**
 * Roteador por hash: o endereço "#/prestador/123" mostra a tela do prestador 123.
 * Funciona sem configurar o servidor, porque o navegador não envia o "#" ao servidor.
 *
 * Cada rota tem um nível de acesso:
 *   publico   qualquer pessoa
 *   logado    só quem entrou (senão vai para a tela de entrar)
 *   admin     só o administrador (outros perfis voltam para a busca)
 *   visitante só quem NÃO entrou (quem já entrou vai para "Meu perfil")
 */
export class Router {
  constructor({ rotas, rotaInicial, container, contexto, aoNavegar = () => {} }) {
    this.rotas = rotas.map((rota) => ({ ...rota, ...Router.compilar(rota.caminho) }));
    this.rotaInicial = rotaInicial;
    this.container = container;
    this.contexto = contexto;
    this.aoNavegar = aoNavegar;
    this.paginaAtual = null;
    this.rotaAtual = null;
    this.contador = 0;
  }

  /** "/prestador/:id" -> { regex, nomes: ['id'] } */
  static compilar(caminho) {
    const nomes = [];
    const padrao = caminho.replace(/:([A-Za-z]+)/g, (_, nome) => {
      nomes.push(nome);
      return '([^/]+)';
    });
    return { regex: new RegExp(`^${padrao}/?$`), nomes };
  }

  iniciar() {
    window.addEventListener('hashchange', () => this.resolver());
    return this.resolver();
  }

  navegar(destino) {
    if (window.location.hash === destino) return this.resolver();
    window.location.hash = destino;
    return null;
  }

  /** Se a sessão acabar com a tela privada aberta, volta para o login. */
  revalidarAcesso() {
    if (['logado', 'admin'].includes(this.rotaAtual?.acesso) && !this.contexto.sessao.logado) {
      this.contexto.mensagemEntrada = 'Sua sessão terminou. Entre novamente para continuar.';
      this.navegar('#/entrar');
    }
  }

  #encontrar(caminho) {
    for (const rota of this.rotas) {
      const resultado = rota.regex.exec(caminho);
      if (resultado) {
        const parametros = {};
        rota.nomes.forEach((nome, i) => { parametros[nome] = decodeURIComponent(resultado[i + 1]); });
        return { rota, parametros };
      }
    }
    return null;
  }

  async resolver() {
    const bruto = window.location.hash.replace(/^#/, '') || this.rotaInicial;
    const [caminho, consulta = ''] = bruto.split('?');
    const alvo = this.#encontrar(caminho);
    if (!alvo) {
      this.navegar(`#${this.rotaInicial}`);
      return;
    }

    const { rota, parametros } = alvo;
    const { sessao } = this.contexto;

    if (rota.acesso === 'logado' && !sessao.logado) {
      this.contexto.mensagemEntrada ??= 'Entre na sua conta para acessar essa página.';
      this.navegar('#/entrar');
      return;
    }
    if (rota.acesso === 'admin' && sessao.tipo !== 'ADMIN') {
      if (sessao.logado) {
        this.navegar('#/busca');
      } else {
        this.contexto.mensagemEntrada ??= 'Entre na sua conta para acessar essa página.';
        this.navegar('#/entrar');
      }
      return;
    }
    if (rota.acesso === 'visitante' && sessao.logado) {
      this.navegar('#/meu-perfil');
      return;
    }

    const numero = ++this.contador;
    this.paginaAtual?.destruir();
    this.rotaAtual = rota;
    this.aoNavegar(rota.caminho);

    const pagina = new rota.pagina(this.contexto, {
      ...rota.opcoes,
      ...parametros,
      consulta: new URLSearchParams(consulta),
    });
    this.paginaAtual = pagina;

    document.title = `${pagina.titulo} | Bico do Dia`;
    window.scrollTo(0, 0);
    this.container.focus({ preventScroll: true });

    try {
      await pagina.montar(this.container);
    } catch (erro) {
      if (numero !== this.contador) return; // o usuário já foi para outra tela
      console.error(erro);
      desenhar(this.container, Estados.erroDePagina(erro.message));
    }
  }
}
