import { fileURLToPath } from 'node:url';

/**
 * Lê e valida as variáveis de ambiente uma única vez, na inicialização.
 * Assim o resto do código recebe um objeto pronto e nunca lê process.env direto.
 */
export class Configuracao {
  static carregar(env = process.env) {
    const faltando = ['DATABASE_URL', 'JWT_SECRET'].filter((nome) => !env[nome]);
    if (faltando.length > 0) {
      throw new Error(
        `Variáveis de ambiente ausentes: ${faltando.join(', ')}. Copie .env.example para .env e preencha.`,
      );
    }
    if (env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres.');
    }

    return Object.freeze({
      porta: Number(env.PORT ?? 3000),
      host: env.HOST ?? '0.0.0.0',
      databaseUrl: env.DATABASE_URL,
      jwtSecret: env.JWT_SECRET,
      jwtExpiraEm: env.JWT_EXPIRA_EM ?? '2h',
      bcryptCusto: Number(env.BCRYPT_CUSTO ?? 10),
      limiteAuth: {
        max: Number(env.LIMITE_AUTH_MAX ?? 10),
        janela: env.LIMITE_AUTH_JANELA ?? '1 minute',
      },
      frontendDir: env.FRONTEND_DIR ?? fileURLToPath(new URL('../../../frontend', import.meta.url)),
      logger: env.NODE_ENV !== 'test',
      producao: env.NODE_ENV === 'production',
    });
  }
}
