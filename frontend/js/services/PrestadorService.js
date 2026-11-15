export class PrestadorService {
  constructor(api) {
    this.api = api;
  }

  async buscar({ texto, categoriaId, cidade }) {
    const { prestadores } = await this.api.get('/prestadores', { q: texto, categoriaId, cidade });
    return prestadores;
  }

  async listarCidades() {
    const { cidades } = await this.api.get('/prestadores/cidades');
    return cidades;
  }

  async obter(id) {
    const { prestador } = await this.api.get(`/prestadores/${encodeURIComponent(id)}`);
    return prestador;
  }

  async atualizarPerfil(dados) {
    const { prestador } = await this.api.put('/prestadores/eu', dados);
    return prestador;
  }

  async adicionarServico(dados) {
    const { servico } = await this.api.post('/prestadores/eu/servicos', dados);
    return servico;
  }

  removerServico(id) {
    return this.api.delete(`/prestadores/eu/servicos/${encodeURIComponent(id)}`);
  }
}
