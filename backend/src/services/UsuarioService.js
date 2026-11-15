import { PrestadorValidator } from '../validators/PrestadorValidator.js';
import { UsuarioMapper } from '../mappers/Mapeadores.js';

export class UsuarioService {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async atualizarMeusDados(usuario, corpo) {
    const dados = PrestadorValidator.validarDadosConta(corpo);
    const atualizado = await this.usuarioRepository.atualizarDados(usuario.id, dados);
    return UsuarioMapper.publico(atualizado);
  }
}
