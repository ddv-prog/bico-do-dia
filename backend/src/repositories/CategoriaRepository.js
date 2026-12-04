import { normalizarTexto, sqlNormalizado } from '../utils/normalizarTexto.js';

export class CategoriaRepository {
  constructor(db) {
    this.db = db;
  }

  /** Categorias ativas com a quantidade de prestadores visíveis em cada uma. */
  async listarAtivasComContagem() {
    return this.db.consultar(
      `SELECT c.id, c.nome, c.descricao,
              COUNT(u.id)::int AS total_prestadores
         FROM categorias c
         LEFT JOIN prestadores p ON p.categoria_id = c.id AND p.status = 'ATIVO'
         LEFT JOIN usuarios u ON u.id = p.usuario_id AND u.status = 'ATIVO'
        WHERE c.ativo AND c.status = 'APROVADA'
        GROUP BY c.id
        ORDER BY c.nome`,
    );
  }

  /** Categorias que esperam aprovação, da mais antiga para a mais nova, com quem as escolheu. */
  async listarPendentes() {
    return this.db.consultar(
      `SELECT c.id, c.nome, c.criado_em,
              COUNT(p.id)::int AS total_prestadores,
              COALESCE(string_agg(p.nome_profissional, ', ' ORDER BY p.nome_profissional), '') AS prestadores
         FROM categorias c
         LEFT JOIN prestadores p ON p.categoria_id = c.id
        WHERE c.status = 'PENDENTE'
        GROUP BY c.id
        ORDER BY c.criado_em`,
    );
  }

  /** Aprova ou rejeita. Só age em categoria pendente: devolve null se já foi decidida. */
  async definirStatus(id, status) {
    const [linha] = await this.db.consultar(
      "UPDATE categorias SET status = $2 WHERE id = $1 AND status = 'PENDENTE' RETURNING *",
      [id, status],
    );
    return linha ?? null;
  }

  /** Procura pelo nome sem diferenciar maiúsculas nem acentos ("mecanico" acha "Mecânico"). */
  async buscarPorNome(nome, executor = this.db) {
    const [linha] = await executor.consultar(
      `SELECT * FROM categorias WHERE ${sqlNormalizado('nome')} = $1`,
      [normalizarTexto(nome)],
    );
    return linha ?? null;
  }

  /** Cria a categoria; se outra pessoa criou o mesmo nome no mesmo instante, devolve null. */
  async criar(nome, executor = this.db) {
    const [linha] = await executor.consultar(
      "INSERT INTO categorias (nome, status) VALUES ($1, 'PENDENTE') ON CONFLICT (nome) DO NOTHING RETURNING *",
      [nome],
    );
    return linha ?? null;
  }

  async buscarAtivaPorId(id, executor = this.db) {
    const [linha] = await executor.consultar("SELECT * FROM categorias WHERE id = $1 AND ativo AND status = 'APROVADA'", [id]);
    return linha ?? null;
  }
}
