import { NaoEncontrado } from '../errors/AppError.js';
import { Regras } from '../validators/Regras.js';

export class CategoriaService {
  constructor({ categoriaRepository }) {
    this.categoriaRepository = categoriaRepository;
  }

  async listar() {
    const linhas = await this.categoriaRepository.listarAtivasComContagem();
    return linhas.map((l) => ({
      id: l.id,
      nome: l.nome,
      descricao: l.descricao,
      totalPrestadores: l.total_prestadores,
    }));
  }

  // ---------- moderação (administrador) ----------

  async listarPendentes() {
    const linhas = await this.categoriaRepository.listarPendentes();
    return linhas.map((l) => ({
      id: l.id,
      nome: l.nome,
      criadoEm: l.criado_em,
      totalPrestadores: l.total_prestadores,
      prestadores: l.prestadores,
    }));
  }

  aprovar(id) {
    return this.decidir(id, 'APROVADA');
  }

  rejeitar(id) {
    return this.decidir(id, 'REJEITADA');
  }

  async decidir(id, status) {
    if (!Regras.uuidValido(id)) throw new NaoEncontrado('Categoria não encontrada.');
    const categoria = await this.categoriaRepository.definirStatus(id, status);
    if (!categoria) throw new NaoEncontrado('Essa categoria não está mais aguardando aprovação.');
    return { id: categoria.id, nome: categoria.nome, status: categoria.status };
  }
}
