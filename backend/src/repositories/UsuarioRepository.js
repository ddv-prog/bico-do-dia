/**
 * Repositories só conhecem SQL. Nenhuma regra de negócio mora aqui.
 * O parâmetro "executor" permite rodar a mesma consulta dentro de uma transação.
 */
export class UsuarioRepository {
  constructor(db) {
    this.db = db;
  }

  async criar({ nome, email, senhaHash, telefone, tipo }, executor = this.db) {
    const [linha] = await executor.consultar(
      `INSERT INTO usuarios (nome, email, senha_hash, telefone, tipo_usuario)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nome, email, senhaHash, telefone ?? null, tipo],
    );
    return linha;
  }

  async buscarPorEmail(email, executor = this.db) {
    const [linha] = await executor.consultar('SELECT * FROM usuarios WHERE lower(email) = lower($1)', [email]);
    return linha ?? null;
  }

  async buscarPorId(id, executor = this.db) {
    const [linha] = await executor.consultar('SELECT * FROM usuarios WHERE id = $1', [id]);
    return linha ?? null;
  }

  async atualizarDados(id, { nome, telefone }, executor = this.db) {
    const [linha] = await executor.consultar(
      `UPDATE usuarios SET nome = $2, telefone = $3, atualizado_em = CURRENT_TIMESTAMP
       WHERE id = $1 RETURNING *`,
      [id, nome, telefone],
    );
    return linha;
  }

  async registrarLogin(id) {
    await this.db.consultar('UPDATE usuarios SET ultimo_login = CURRENT_TIMESTAMP WHERE id = $1', [id]);
  }
}
