/**
 * Mapa completo da API. Cada linha liga um endereço a um método de controller.
 * Todas as rotas ficam sob o prefixo /api (definido em app.js).
 */
export function registrarRotas(api, { controllers, autenticador, limiteAuth }) {
  const { auth, categorias, prestadores, usuarios } = controllers;
  const limite = { config: { rateLimit: { max: limiteAuth.max, timeWindow: limiteAuth.janela } } };
  const prestadorLogado = { preHandler: autenticador.exigirTipo('PRESTADOR') };
  const logado = { preHandler: autenticador.exigirLogin };
  const administrador = { preHandler: autenticador.exigirTipo('ADMIN') };

  api.get('/saude', async () => ({ status: 'ok' }));

  // autenticação (com limite de tentativas por IP)
  api.post('/auth/cadastro', limite, auth.cadastrar);
  api.post('/auth/login', limite, auth.entrar);
  api.get('/auth/eu', logado, auth.eu);

  // público
  api.get('/categorias', categorias.listar);
  api.get('/prestadores', prestadores.buscar);
  api.get('/prestadores/cidades', prestadores.cidades);
  api.get('/prestadores/:id', prestadores.obter);

  // área do prestador
  api.put('/prestadores/eu', prestadorLogado, prestadores.atualizarMeuPerfil);
  api.post('/prestadores/eu/servicos', prestadorLogado, prestadores.adicionarServico);
  api.delete('/prestadores/eu/servicos/:id', prestadorLogado, prestadores.removerServico);

  // moderação de categorias novas (só administrador)
  api.get('/admin/categorias/pendentes', administrador, categorias.listarPendentes);
  api.post('/admin/categorias/:id/aprovar', administrador, categorias.aprovar);
  api.post('/admin/categorias/:id/rejeitar', administrador, categorias.rejeitar);

  // conta (qualquer usuário logado)
  api.put('/usuarios/eu', logado, usuarios.atualizarMeusDados);
}
