import { Conflito, ErroValidacao, Proibido, NaoAutorizado } from '../errors/AppError.js';
import { CadastroValidator } from '../validators/CadastroValidator.js';
import { UsuarioMapper } from '../mappers/Mapeadores.js';

const MENSAGEM_LOGIN_INVALIDO = 'E-mail ou senha incorretos. Confira os dados e tente de novo.';
const MENSAGEM_EMAIL_EM_USO = 'Este e-mail já está cadastrado. Entre na sua conta ou use outro e-mail.';

/** Regras de cadastro e login. Não sabe nada de HTTP nem de SQL. */
export class AuthService {
  constructor({ db, usuarioRepository, prestadorRepository, categoriaRepository, passwordHasher }) {
    this.db = db;
    this.usuarioRepository = usuarioRepository;
    this.prestadorRepository = prestadorRepository;
    this.categoriaRepository = categoriaRepository;
    this.passwordHasher = passwordHasher;
    this.hashFalso = null;
  }

  async cadastrar(corpo) {
    const dados = CadastroValidator.validar(corpo);

    if (dados.tipo === 'PRESTADOR' && !dados.novaCategoria) {
      const categoria = await this.categoriaRepository.buscarAtivaPorId(dados.categoriaId);
      if (!categoria) throw new ErroValidacao({ categoriaId: 'Escolha uma categoria válida.' });
    }

    if (await this.usuarioRepository.buscarPorEmail(dados.email)) {
      throw new Conflito(MENSAGEM_EMAIL_EM_USO, { email: MENSAGEM_EMAIL_EM_USO });
    }

    const senhaHash = await this.passwordHasher.gerarHash(dados.senha);

    try {
      // Usuário e perfil de prestador são gravados juntos: ou os dois, ou nenhum.
      return await this.db.transacao(async (tx) => {
        const usuario = await this.usuarioRepository.criar(
          { nome: dados.nome, email: dados.email, senhaHash, telefone: dados.telefone, tipo: dados.tipo },
          tx,
        );
        let categoriaEmAnalise = false;
        if (dados.tipo === 'PRESTADOR') {
          let categoriaId = dados.categoriaId;
          if (dados.novaCategoria) {
            const categoria = await this.obterOuCriarCategoria(dados.novaCategoria, tx);
            categoriaId = categoria.id;
            categoriaEmAnalise = categoria.status === 'PENDENTE';
          }
          await this.prestadorRepository.criar({ ...dados, categoriaId, usuarioId: usuario.id }, tx);
        }
        return { usuario, categoriaEmAnalise };
      });
    } catch (erro) {
      // 23505 = violação de unicidade (duas pessoas cadastrando o mesmo e-mail ao mesmo tempo)
      if (erro.code === '23505') throw new Conflito(MENSAGEM_EMAIL_EM_USO, { email: MENSAGEM_EMAIL_EM_USO });
      throw erro;
    }
  }

  /**
   * Profissão digitada em "Outra": reaproveita a categoria se já existir (evita duplicar
   * "Mecânico" e "mecanico") e cria uma nova, PENDENTE de aprovação, só quando ainda não existe.
   * Devolve a categoria inteira (o chamador usa o id e o status).
   */
  async obterOuCriarCategoria(nome, executor) {
    const existente = (await this.categoriaRepository.buscarPorNome(nome, executor))
      ?? (await this.categoriaRepository.criar(nome, executor))
      ?? (await this.categoriaRepository.buscarPorNome(nome, executor));
    if (!existente?.ativo || existente.status === 'REJEITADA') {
      throw new ErroValidacao({ novaCategoria: 'Esta profissão não está disponível. Escolha outra da lista.' });
    }
    return existente;
  }

  async entrar(corpo) {
    const { email, senha } = CadastroValidator.validarLogin(corpo);
    const usuario = await this.usuarioRepository.buscarPorEmail(email);

    // Compara sempre contra algum hash, para que "e-mail inexistente" e "senha errada"
    // levem o mesmo tempo e devolvam a mesma mensagem (não revela quais e-mails existem).
    const hash = usuario?.senha_hash ?? (await this.obterHashFalso());
    const senhaCorreta = await this.passwordHasher.comparar(senha, hash);
    if (!usuario || !senhaCorreta) throw new NaoAutorizado(MENSAGEM_LOGIN_INVALIDO);

    if (usuario.status !== 'ATIVO') {
      throw new Proibido('Esta conta está inativa ou bloqueada. Entre em contato com o suporte.');
    }

    await this.usuarioRepository.registrarLogin(usuario.id);
    return usuario;
  }

  async obterHashFalso() {
    this.hashFalso ??= await this.passwordHasher.gerarHash('senha-que-nunca-sera-usada');
    return this.hashFalso;
  }

  static paraResposta(usuario) {
    return UsuarioMapper.publico(usuario);
  }
}
