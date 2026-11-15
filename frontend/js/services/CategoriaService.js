export class CategoriaService {
  constructor(api) {
    this.api = api;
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
