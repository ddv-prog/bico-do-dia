import { readFile } from 'node:fs/promises';
import { Configuracao } from '../../src/config/Configuracao.js';
import { construirApp } from '../../src/app.js';
import { PasswordHasher } from '../../src/utils/PasswordHasher.js';
import { Seeder } from '../../src/database/Seeder.js';
import { PgliteDatabase } from './PgliteDatabase.js';

export const CONFIG_TESTE = Configuracao.carregar({
  NODE_ENV: 'test',
  DATABASE_URL: 'nao-usado-nos-testes',
  JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
  BCRYPT_CUSTO: '4', // rápido: só para testes
  LIMITE_AUTH_MAX: '1000',
});

/** Sobe a API com um banco novo e limpo (esquema + categorias). */
export async function criarAppDeTeste(opcoes = {}) {
  const db = new PgliteDatabase();
  await db.executarScript(await readFile(new URL('../../sql/schema.sql', import.meta.url), 'utf8'));
  const seeder = new Seeder({ db, passwordHasher: new PasswordHasher(4) });
  await seeder.categorias();

  const config = opcoes.config ?? CONFIG_TESTE;
  const app = await construirApp({ db, config });
  await app.ready();

  const fechar = async () => {
    await app.close();
    await db.encerrar();
  };
  return { app, db, seeder, fechar };
}

/** Atalho: faz uma requisição JSON e devolve { status, corpo }. */
export async function chamar(app, metodo, url, { corpo, token } = {}) {
  const resposta = await app.inject({
    method: metodo,
    url,
    payload: corpo,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  let json = null;
  try { json = resposta.json(); } catch { /* resposta sem corpo (204) */ }
  return { status: resposta.statusCode, corpo: json };
}
