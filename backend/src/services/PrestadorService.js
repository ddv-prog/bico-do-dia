import { ErroValidacao, NaoEncontrado } from '../errors/AppError.js';
import { PrestadorValidator } from '../validators/PrestadorValidator.js';
import { Regras } from '../validators/Regras.js';
import { PrestadorMapper, ServicoMapper, UsuarioMapper } from '../mappers/Mapeadores.js';

export class PrestadorService {
  constructor({ db, usuarioRepository, prestadorRepository, categoriaRepository, servicoRepository }) {
    this.db = db;
    this.usuarioRepository = usuarioRepository;
    this.prestadorRepository = prestadorRepository;
    this.categoriaRepository = categoriaRepository;
    this.servicoRepository = servicoRepository;
  }

  // ---------- público ----------

  async buscar(query) {
    const filtros = PrestadorValidator.validarFiltros(query);
    const linhas = await this.prestadorRepository.buscar(filtros);
    return linhas.map(PrestadorMapper.resumo);
  }

  listarCidades() {
    return this.prestadorRepository.listarCidades();
  }

  async obterPublico(id) {
    if (!Regras.uuidValido(id)) throw new NaoEncontrado('Esse profissional não existe mais.');
    const prestador = await this.prestadorRepository.buscarPublicoPorId(id);
    if (!prestador) throw new NaoEncontrado('Esse profissional não existe mais.');
    const servicos = await this.servicoRepository.listarAtivosDoPrestador(id);
    return PrestadorMapper.publico(prestador, servicos);
  }

  // ---------- área do prestador ----------

  async obterMeuPerfil(usuario) {
    const prestador = await this.exigirPrestador(usuario);
    const servicos = await this.servicoRepository.listarAtivosDoPrestador(prestador.id);
    return PrestadorMapper.privado(prestador, servicos);
  }

  async atualizarMeuPerfil(usuario, corpo) {
    const prestador = await this.exigirPrestador(usuario);
    const dados = PrestadorValidator.validarPerfil(corpo);

    // Quem está com a categoria em análise pode seguir editando o perfil; para trocar, só entre as aprovadas.
    if (dados.categoriaId !== prestador.categoria_id) {
      const categoria = await this.categoriaRepository.buscarAtivaPorId(dados.categoriaId);
      if (!categoria) throw new ErroValidacao({ categoriaId: 'Escolha uma categoria válida.' });
    }

    await this.db.transacao(async (tx) => {
      await this.prestadorRepository.atualizar(prestador.id, dados, tx);
      // O nome e o telefone ficam na conta; mantemos os dois em sincronia.
      await this.usuarioRepository.atualizarDados(usuario.id, { nome: dados.nome, telefone: dados.telefone }, tx);
    });

    return this.obterMeuPerfil(usuario);
  }

  async adicionarServico(usuario, corpo) {
    const prestador = await this.exigirPrestador(usuario);
    const dados = PrestadorValidator.validarServico(corpo);
    const criado = await this.servicoRepository.criar({ prestadorId: prestador.id, ...dados });
    return ServicoMapper.item(criado);
  }

  async removerServico(usuario, servicoId) {
    const prestador = await this.exigirPrestador(usuario);
    if (!Regras.uuidValido(servicoId)) throw new NaoEncontrado('Serviço não encontrado.');
    const removido = await this.servicoRepository.inativar(servicoId, prestador.id);
    if (!removido) throw new NaoEncontrado('Serviço não encontrado.');
  }

  /** Dados da conta + perfil, usados por GET /auth/me. */
  async obterSessao(usuario) {
    const perfil = usuario.tipo_usuario === 'PRESTADOR' ? await this.obterMeuPerfil(usuario) : null;
    return { usuario: UsuarioMapper.publico(usuario), prestador: perfil };
  }

  async exigirPrestador(usuario) {
    const prestador = await this.prestadorRepository.buscarPorUsuarioId(usuario.id);
    if (!prestador) throw new NaoEncontrado('Perfil de prestador não encontrado.');
    return prestador;
  }
}
