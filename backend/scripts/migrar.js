// Cria as tabelas no banco: npm run db:migrar
import { readFile } from 'node:fs/promises';
import { Configuracao } from '../src/config/Configuracao.js';
import { Database } from '../src/database/Database.js';

const config = Configuracao.carregar();
const db = Database.doNeon(config.databaseUrl);

try {
  const sql = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
  await db.executarScript(sql);
  console.log('Tabelas criadas ou já existentes: usuarios, categorias, prestadores, servicos.');
} catch (erro) {
  console.error('Falha ao criar as tabelas:', erro.message);
  process.exitCode = 1;
} finally {
  await db.encerrar();
}
