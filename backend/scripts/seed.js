// Dados iniciais: npm run db:seed          (categorias + administrador)
//                 npm run db:seed:demo     (também cria contas e prestadores de exemplo)
//                 npm run db:admin:redefinir (troca a senha do administrador pela do .env)
import { Configuracao } from '../src/config/Configuracao.js';
import { Database } from '../src/database/Database.js';
import { PasswordHasher } from '../src/utils/PasswordHasher.js';
import { Seeder } from '../src/database/Seeder.js';

const config = Configuracao.carregar();
const db = Database.doNeon(config.databaseUrl);
const seeder = new Seeder({ db, passwordHasher: new PasswordHasher(config.bcryptCusto) });
const quererDemo = process.argv.includes('--demo');

try {
  console.log(`Categorias garantidas: ${await seeder.categorias()}`);

  const { ADMIN_EMAIL, ADMIN_SENHA, ADMIN_NOME } = process.env;
  if (ADMIN_EMAIL && ADMIN_SENHA) {
    if (process.argv.includes('--redefinir-admin')) {
      const trocou = await seeder.redefinirSenhaAdministrador({ email: ADMIN_EMAIL, senha: ADMIN_SENHA });
      console.log(trocou
        ? `Senha do administrador ${ADMIN_EMAIL} redefinida para a do .env.`
        : `${ADMIN_EMAIL} não é uma conta de administrador: nada foi alterado.`);
    } else {
      const criou = await seeder.administrador({ nome: ADMIN_NOME ?? 'Administrador', email: ADMIN_EMAIL, senha: ADMIN_SENHA });
      console.log(criou ? `Administrador criado: ${ADMIN_EMAIL}` : 'Administrador já existia (use npm run db:admin:redefinir para trocar a senha).');
    }
  } else {
    console.log('ADMIN_EMAIL e ADMIN_SENHA não definidos: administrador não criado.');
  }

  if (quererDemo) {
    if (config.producao) throw new Error('Dados de demonstração não podem ser criados em produção.');
    console.log(`Prestadores de exemplo criados: ${await seeder.demonstracao()} (senha: demo1234)`);
  }
} catch (erro) {
  console.error('Falha no seed:', erro.message);
  process.exitCode = 1;
} finally {
  await db.encerrar();
}
