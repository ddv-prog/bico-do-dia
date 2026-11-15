import { NaoAutorizado, Proibido } from '../errors/AppError.js';

/**
 * Hooks do Fastify que protegem rotas.
 *  - exigirLogin: confere o JWT e recarrega o usuário do banco, assim uma conta
 *    bloqueada perde o acesso na hora, mesmo com um token ainda válido.
 *  - exigirTipo('PRESTADOR'): além de logado, precisa ter o papel certo.
 */
export class Autenticador {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  exigirLogin = async (req) => {
    try {
      await req.jwtVerify();
    } catch {
      throw new NaoAutorizado('Sua sessão expirou. Entre novamente.');
    }
    const usuario = await this.usuarioRepository.buscarPorId(req.user.sub);
    if (!usuario) throw new NaoAutorizado('Sua sessão expirou. Entre novamente.');
    if (usuario.status !== 'ATIVO') throw new Proibido('Esta conta está inativa ou bloqueada.');
    req.usuario = usuario;
  };

  exigirTipo(tipo) {
    return async (req) => {
      await this.exigirLogin(req);
      if (req.usuario.tipo_usuario !== tipo) throw new Proibido();
    };
  }
}
