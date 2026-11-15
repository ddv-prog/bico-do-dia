import pg from 'pg';

/**
 * Camada fina sobre o driver "pg". Todo o restante do sistema fala apenas com
 * esta interface (consultar, transacao, executarScript, encerrar), o que permite
 * trocar o banco nos testes sem mexer em repositories e services.
 */
export class Database {
  constructor(pool) {
    this.pool = pool;
  }

  /** Conecta ao Neon usando a connection string (já traz sslmode=require). */
  static doNeon(connectionString) {
    const pool = new pg.Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000, // o Neon pode "acordar" depois de ficar parado
    });
    pool.on('error', (erro) => console.error('Erro inesperado no pool do banco:', erro.message));
    return new Database(pool);
  }

  /** Executa um SELECT/INSERT/UPDATE com parâmetros ($1, $2...) e devolve as linhas. */
  async consultar(sql, parametros = []) {
    const resultado = await this.pool.query(sql, parametros);
    return resultado.rows;
  }

  /**
   * Executa vários comandos como uma unidade: se algum falhar, nada é gravado.
   * O callback recebe um objeto com o mesmo método "consultar".
   */
  async transacao(callback) {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await callback({
        consultar: async (sql, parametros = []) => (await cliente.query(sql, parametros)).rows,
      });
      await cliente.query('COMMIT');
      return resultado;
    } catch (erro) {
      await cliente.query('ROLLBACK');
      throw erro;
    } finally {
      cliente.release();
    }
  }

  /** Executa um arquivo .sql inteiro (vários comandos), sem parâmetros. */
  async executarScript(sql) {
    await this.pool.query(sql);
  }

  async encerrar() {
    await this.pool.end();
  }
}
