export class CategoriaController {
  constructor({ categoriaService }) {
    this.categoriaService = categoriaService;
  }

  listar = async () => ({ categorias: await this.categoriaService.listar() });
}
