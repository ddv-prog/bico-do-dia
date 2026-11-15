import { PGlite } from '@electric-sql/pglite';

/**
 * Banco PostgreSQL de verdade (WebAssembly) rodando em memória, só para os testes.
 * Tem a mesma interface da classe Database, então a API não percebe a diferença.
 */
export class PgliteDatabase {
  constructor() {
    this.pg = new PGlite();
  }

  async consultar(sql, parametros = []) {
    return (await this.pg.query(sql, parametros)).rows;
  }

  transacao(callback) {
    return this.pg.transaction((tx) => callback({
      consultar: async (sql, parametros = []) => (await tx.query(sql, parametros)).rows,
    }));
  }

  async executarScript(sql) {
    await this.pg.exec(sql);
  }

  encerrar() {
    return this.pg.close();
  }
}
