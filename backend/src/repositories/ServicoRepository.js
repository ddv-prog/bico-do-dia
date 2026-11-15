export class ServicoRepository {
  constructor(db) {
    this.db = db;
  }

  async listarAtivosDoPrestador(prestadorId) {
    return this.db.consultar(
      'SELECT * FROM servicos WHERE prestador_id = $1 AND ativo ORDER BY criado_em, titulo',
      [prestadorId],
    );
  }

  async criar({ prestadorId, titulo, valorBase, unidadeCobranca }) {
    const [linha] = await this.db.consultar(
      `INSERT INTO servicos (prestador_id, titulo, valor_base, unidade_cobranca)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [prestadorId, titulo, valorBase, unidadeCobranca],
    );
    return linha;
  }

  /** Inativa em vez de apagar, para preservar o histórico (RF026). Só o dono do serviço consegue. */
  async inativar(id, prestadorId) {
    const linhas = await this.db.consultar(
      `UPDATE servicos SET ativo = FALSE, atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1 AND prestador_id = $2 AND ativo
        RETURNING id`,
      [id, prestadorId],
    );
    return linhas.length > 0;
  }
}
