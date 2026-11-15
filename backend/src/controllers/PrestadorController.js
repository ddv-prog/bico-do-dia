export class PrestadorController {
  constructor({ prestadorService }) {
    this.prestadorService = prestadorService;
  }

  buscar = async (req) => ({ prestadores: await this.prestadorService.buscar(req.query) });

  cidades = async () => ({ cidades: await this.prestadorService.listarCidades() });

  obter = async (req) => ({ prestador: await this.prestadorService.obterPublico(req.params.id) });

  atualizarMeuPerfil = async (req) => ({
    prestador: await this.prestadorService.atualizarMeuPerfil(req.usuario, req.body),
  });

  adicionarServico = async (req, reply) => {
    const servico = await this.prestadorService.adicionarServico(req.usuario, req.body);
    return reply.code(201).send({ servico });
  };

  removerServico = async (req, reply) => {
    await this.prestadorService.removerServico(req.usuario, req.params.id);
    return reply.code(204).send();
  };
}
