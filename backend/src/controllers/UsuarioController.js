export class UsuarioController {
  constructor({ usuarioService }) {
    this.usuarioService = usuarioService;
  }

  atualizarMeusDados = async (req) => ({
    usuario: await this.usuarioService.atualizarMeusDados(req.usuario, req.body),
  });
}
