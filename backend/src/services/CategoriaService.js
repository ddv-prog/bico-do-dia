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
}
