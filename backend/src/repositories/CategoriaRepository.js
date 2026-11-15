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
        WHERE c.ativo
        GROUP BY c.id
        ORDER BY c.nome`,
    );
  }

  async buscarAtivaPorId(id, executor = this.db) {
    const [linha] = await executor.consultar('SELECT * FROM categorias WHERE id = $1 AND ativo', [id]);
    return linha ?? null;
  }
}
