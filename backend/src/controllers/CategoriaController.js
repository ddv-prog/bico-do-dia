export class CategoriaController {
  constructor({ categoriaService }) {
    this.categoriaService = categoriaService;
  }

  listar = async () => ({ categorias: await this.categoriaService.listar() });

  // moderação (rotas exclusivas do administrador)
  listarPendentes = async () => ({ categorias: await this.categoriaService.listarPendentes() });
  aprovar = async (req) => ({ categoria: await this.categoriaService.aprovar(req.params.id) });
  rejeitar = async (req) => ({ categoria: await this.categoriaService.rejeitar(req.params.id) });
}
