export class CategoriaService {
  constructor(api) {
    this.api = api;
    this.cache = null;
  }

  // ---------- moderação (administrador) ----------

  async listarPendentes() {
    const { categorias } = await this.api.get('/admin/categorias/pendentes');
    return categorias;
  }

  async aprovar(id) {
    await this.api.post(`/admin/categorias/${encodeURIComponent(id)}/aprovar`);
    this.limpar(); // a categoria aprovada passa a valer na lista e no carrossel
  }

  async rejeitar(id) {
    await this.api.post(`/admin/categorias/${encodeURIComponent(id)}/rejeitar`);
  }

  /** Descarta a lista guardada, para a próxima consulta trazer também as categorias novas. */
  limpar() {
    this.cache = null;
  }

  /** Categorias mudam pouco: busca uma vez e reaproveita. */
  async listar() {
    if (!this.cache) {
      const { categorias } = await this.api.get('/categorias');
      this.cache = categorias;
    }
    return this.cache;
  }
}
