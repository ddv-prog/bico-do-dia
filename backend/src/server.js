import { Configuracao } from './config/Configuracao.js';
import { Database } from './database/Database.js';
import { construirApp } from './app.js';

const config = Configuracao.carregar();
const db = Database.doNeon(config.databaseUrl);
const app = await construirApp({ db, config });

async function encerrar(sinal) {
  app.log.info(`Recebi ${sinal}, encerrando...`);
  await app.close();
  await db.encerrar();
  process.exit(0);
}
process.on('SIGINT', () => encerrar('SIGINT'));
process.on('SIGTERM', () => encerrar('SIGTERM'));

try {
  await app.listen({ port: config.porta, host: config.host });
} catch (erro) {
  app.log.error(erro);
  process.exit(1);
}
