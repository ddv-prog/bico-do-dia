import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import fastifyStatic from '@fastify/static';
import rateLimit from '@fastify/rate-limit';
import { AppError } from './errors/AppError.js';
import { criarContainer } from './container.js';
import { registrarRotas } from './routes/rotas.js';

/** Cabeçalhos de segurança. O CSP só aceita scripts e estilos do próprio site e as fontes do Google. */
const CABECALHOS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; "
    + "font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; "
    + "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

/** Monta o servidor. Recebe o banco por parâmetro para que os testes usem outro. */
export async function construirApp({ db, config }) {
  const app = Fastify({
    logger: config.logger
      ? { level: 'info', redact: ['req.headers.authorization'] }
      : false,
    trustProxy: true, // atrás de proxy (Render, Railway), o IP real vem no cabeçalho
  });

  await app.register(fastifyJwt, {
    secret: config.jwtSecret,
    sign: { expiresIn: config.jwtExpiraEm },
  });
  await app.register(rateLimit, { global: false });

  app.addHook('onSend', async (req, reply) => {
    for (const [nome, valor] of Object.entries(CABECALHOS)) reply.header(nome, valor);
  });

  app.setErrorHandler((erro, req, reply) => {
    if (erro instanceof AppError) {
      return reply.code(erro.status).send({
        erro: { mensagem: erro.message, codigo: erro.codigo, campos: erro.campos },
      });
    }
    if (erro.statusCode === 429) {
      return reply.code(429).send({
        erro: { mensagem: 'Muitas tentativas. Aguarde um minuto e tente de novo.', codigo: 'LIMITE' },
      });
    }
    if (erro.statusCode && erro.statusCode < 500) {
      // erros de requisição do próprio Fastify (JSON malformado, corpo grande demais...)
      return reply.code(erro.statusCode).send({
        erro: { mensagem: 'Requisição inválida.', codigo: 'REQUISICAO_INVALIDA' },
      });
    }
    req.log.error(erro);
    return reply.code(500).send({
      erro: { mensagem: 'Algo deu errado do nosso lado. Tente novamente em instantes.', codigo: 'ERRO_INTERNO' },
    });
  });

  const container = criarContainer({ db, config, jwt: app.jwt });

  await app.register(async (api) => {
    registrarRotas(api, { ...container, limiteAuth: config.limiteAuth });
  }, { prefix: '/api' });

  // O mesmo servidor entrega as páginas do front-end (pasta /frontend).
  await app.register(fastifyStatic, { root: config.frontendDir, prefix: '/' });

  // Endereço que não existe: JSON para a API, texto simples para o resto.
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) {
      return reply.code(404).send({ erro: { mensagem: 'Rota não encontrada.', codigo: 'NAO_ENCONTRADO' } });
    }
    return reply.code(404).type('text/plain; charset=utf-8').send('Página não encontrada.');
  });

  return app;
}
