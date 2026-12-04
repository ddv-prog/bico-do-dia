import { AuthService } from '../services/AuthService.js';

/** Controllers traduzem HTTP <-> services: leem a requisição, chamam o service, montam a resposta. */
export class AuthController {
  constructor({ authService, tokenService, prestadorService }) {
    this.authService = authService;
    this.tokenService = tokenService;
    this.prestadorService = prestadorService;
  }

  cadastrar = async (req, reply) => {
    const { usuario, categoriaEmAnalise } = await this.authService.cadastrar(req.body);
    return reply.code(201).send({ ...this.respostaDeSessao(usuario), categoriaEmAnalise });
  };

  entrar = async (req) => {
    const usuario = await this.authService.entrar(req.body);
    return this.respostaDeSessao(usuario);
  };

  eu = async (req) => this.prestadorService.obterSessao(req.usuario);

  respostaDeSessao(usuario) {
    return { token: this.tokenService.emitir(usuario), usuario: AuthService.paraResposta(usuario) };
  }
}
