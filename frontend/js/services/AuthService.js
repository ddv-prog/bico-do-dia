export class AuthService {
  constructor(api, sessao) {
    this.api = api;
    this.sessao = sessao;
  }

  async entrar(email, senha) {
    const dados = await this.api.post('/auth/login', { email, senha });
    this.sessao.iniciar(dados);
    return dados.usuario;
  }

  async cadastrar(dados) {
    const resposta = await this.api.post('/auth/cadastro', dados);
    this.sessao.iniciar(resposta);
    return resposta; // { usuario, categoriaEmAnalise }
  }

  /** Usuário + perfil de prestador (se houver) do token atual. */
  async carregarEu() {
    return this.api.get('/auth/eu');
  }

  /** Ao abrir o site com um token salvo, confere se ele ainda vale. */
  async restaurarSessao() {
    if (!this.sessao.token) return;
    try {
      const { usuario } = await this.carregarEu();
      this.sessao.atualizarUsuario(usuario);
    } catch (erro) {
      if (erro.status && erro.status !== 0) this.sessao.encerrar();
    }
  }

  sair() {
    this.sessao.encerrar();
  }
}
