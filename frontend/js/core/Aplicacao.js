import { ApiClient } from '../services/ApiClient.js';
import { SessaoService } from '../services/SessaoService.js';
import { AuthService } from '../services/AuthService.js';
import { CategoriaService } from '../services/CategoriaService.js';
import { PrestadorService } from '../services/PrestadorService.js';
import { UsuarioService } from '../services/UsuarioService.js';
import { Header } from '../components/Header.js';
import { Toast } from '../components/Toast.js';
import { Router } from './Router.js';
import { ROTAS, ROTA_INICIAL } from './rotas.js';

/** Monta todas as peças e liga o roteador. É o "main" do front-end. */
export class Aplicacao {
  async iniciar() {
    const sessao = new SessaoService();
    const api = new ApiClient({
      obterToken: () => sessao.token,
      aoSessaoExpirar: () => sessao.encerrar(),
    });

    const toast = new Toast(document.getElementById('aviso'));
    const contexto = {
      sessao,
      servicos: {
        auth: new AuthService(api, sessao),
        categorias: new CategoriaService(api),
        prestadores: new PrestadorService(api),
        usuarios: new UsuarioService(api, sessao),
      },
      aviso: (texto) => toast.mostrar(texto),
      navegar: (destino) => this.router.navegar(destino),
      mensagemEntrada: null,
    };

    const cabecalho = new Header(contexto, document.getElementById('cabecalho'));
    this.router = new Router({
      rotas: ROTAS,
      rotaInicial: ROTA_INICIAL,
      container: document.getElementById('conteudo'),
      contexto,
      aoNavegar: (caminho) => cabecalho.renderizar(caminho),
    });

    sessao.aoMudar(() => this.router.revalidarAcesso());

    // "Pular para o conteúdo" (acessibilidade): com rotas por hash, o link não pode navegar.
    document.querySelector('.pular-conteudo')?.addEventListener('click', (evento) => {
      evento.preventDefault();
      document.getElementById('conteudo').focus();
    });

    await contexto.servicos.auth.restaurarSessao();
    await this.router.iniciar();
  }
}
