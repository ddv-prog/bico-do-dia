export class UsuarioService {
  constructor(api, sessao) {
    this.api = api;
    this.sessao = sessao;
  }

  async atualizarDados(dados) {
    const { usuario } = await this.api.put('/usuarios/eu', dados);
    this.sessao.atualizarUsuario(usuario);
    return usuario;
  }
}
