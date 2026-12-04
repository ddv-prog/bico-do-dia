import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { criarAppDeTeste, chamar } from './helpers/criarAppDeTeste.js';

let ctx;
let categorias;

before(async () => {
  ctx = await criarAppDeTeste();
  const r = await chamar(ctx.app, 'GET', '/api/categorias');
  categorias = r.corpo.categorias;
});
after(() => ctx.fechar());

const eletrica = () => categorias.find((c) => c.nome === 'Elétrica').id;
const pintura = () => categorias.find((c) => c.nome === 'Pintura').id;

const novoPrestador = (extra = {}) => ({
  tipo: 'PRESTADOR',
  nome: 'Beto Pintor',
  email: 'beto@teste.com',
  senha: 'abcdef',
  categoriaId: pintura(),
  cidade: 'Campinas',
  uf: 'SP',
  telefone: '(19) 98888-7777',
  descricao: 'Pintura residencial com acabamento fino e prazo combinado.',
  ...extra,
});

describe('cadastro e login', () => {
  test('cadastra um cliente e devolve token sem expor a senha', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: { tipo: 'CLIENTE', nome: 'Camila', email: 'Camila@Teste.com', senha: '123456' },
    });
    assert.equal(r.status, 201);
    assert.ok(r.corpo.token);
    assert.equal(r.corpo.usuario.email, 'camila@teste.com');
    assert.equal(r.corpo.usuario.tipo, 'CLIENTE');
    assert.equal(JSON.stringify(r.corpo).includes('senha'), false);
  });

  test('guarda apenas o hash da senha no banco', async () => {
    const [linha] = await ctx.db.consultar("SELECT senha_hash FROM usuarios WHERE email = 'camila@teste.com'");
    assert.notEqual(linha.senha_hash, '123456');
    assert.match(linha.senha_hash, /^\$2[aby]\$/);
  });

  test('rejeita e-mail repetido, ignorando maiúsculas', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: { tipo: 'CLIENTE', nome: 'Outra', email: 'CAMILA@teste.com', senha: '123456' },
    });
    assert.equal(r.status, 409);
    assert.ok(r.corpo.erro.campos.email);
  });

  test('valida os campos e devolve uma mensagem por campo', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: { tipo: 'PRESTADOR', nome: '', email: 'x', senha: '123' },
    });
    assert.equal(r.status, 400);
    for (const campo of ['nome', 'email', 'senha', 'categoriaId', 'cidade', 'telefone', 'descricao']) {
      assert.ok(r.corpo.erro.campos[campo], `faltou erro em ${campo}`);
    }
  });

  test('não permite criar administrador pelo cadastro público', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: { tipo: 'ADMIN', nome: 'Hacker', email: 'hacker@teste.com', senha: '123456' },
    });
    assert.equal(r.status, 400);
    assert.ok(r.corpo.erro.campos.tipo);
  });

  test('cadastra prestador com perfil completo e aparece na busca', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', { corpo: novoPrestador() });
    assert.equal(r.status, 201);
    const busca = await chamar(ctx.app, 'GET', '/api/prestadores?q=pintor');
    assert.equal(busca.corpo.prestadores.length, 1);
    assert.equal(busca.corpo.prestadores[0].nome, 'Beto Pintor');
    assert.equal(busca.corpo.prestadores[0].categoria.nome, 'Pintura');
  });

  test('prestador com categoria inexistente não é criado e não deixa usuário órfão', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'orfao@teste.com', categoriaId: '11111111-1111-4111-8111-111111111111' }),
    });
    assert.equal(r.status, 400);
    const [{ total }] = await ctx.db.consultar("SELECT COUNT(*)::int AS total FROM usuarios WHERE email = 'orfao@teste.com'");
    assert.equal(total, 0);
  });

  test('profissão digitada em "Outra" cria categoria pendente e esconde o prestador até a aprovação', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'mec@teste.com', nome: 'Zeca Mecânico', categoriaId: 'OUTRA', novaCategoria: '  MECÂNICO ' }),
    });
    assert.equal(r.status, 201);
    assert.equal(r.corpo.categoriaEmAnalise, true);

    const lista = await chamar(ctx.app, 'GET', '/api/categorias');
    assert.equal(lista.corpo.categorias.some((c) => c.nome === 'Mecânico'), false, 'pendente não aparece na lista pública');
    const busca = await chamar(ctx.app, 'GET', '/api/prestadores?q=zeca');
    assert.equal(busca.corpo.prestadores.length, 0, 'prestador com categoria pendente não aparece nas buscas');

    const eu = await chamar(ctx.app, 'GET', '/api/auth/eu', { token: r.corpo.token });
    assert.equal(eu.corpo.prestador.categoria.nome, 'Mecânico');
    assert.equal(eu.corpo.prestador.categoria.status, 'PENDENTE');
  });

  test('"Outra" com profissão já pendente reaproveita a categoria, sem duplicar', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'mec2@teste.com', nome: 'Rui Mecânico', categoriaId: 'OUTRA', novaCategoria: 'mecanico' }),
    });
    assert.equal(r.status, 201);
    assert.equal(r.corpo.categoriaEmAnalise, true);
    const [{ total }] = await ctx.db.consultar("SELECT COUNT(*)::int AS total FROM categorias WHERE nome ILIKE 'mec%nico'");
    assert.equal(total, 1);
  });

  test('"Outra" com profissão que já é aprovada usa a existente e não precisa de análise', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'eva@teste.com', nome: 'Eva Eletricista', cidade: 'Jundiaí', categoriaId: 'OUTRA', novaCategoria: 'ELETRICA' }),
    });
    assert.equal(r.status, 201);
    assert.equal(r.corpo.categoriaEmAnalise, false);
    const [{ total }] = await ctx.db.consultar("SELECT COUNT(*)::int AS total FROM categorias WHERE nome ILIKE 'el%trica'");
    assert.equal(total, 1);
    const busca = await chamar(ctx.app, 'GET', '/api/prestadores?q=eva');
    assert.equal(busca.corpo.prestadores.length, 1);
  });

  test('"Outra" sem profissão ou com texto inválido é recusada', async () => {
    for (const novaCategoria of [undefined, '', 'ab', '123 456', '<script>alert(1)</script>', 'a'.repeat(61)]) {
      const r = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
        corpo: novoPrestador({ email: 'invalido@teste.com', categoriaId: 'OUTRA', novaCategoria }),
      });
      assert.equal(r.status, 400, `deveria recusar: ${novaCategoria}`);
      assert.ok(r.corpo.erro.campos.novaCategoria);
    }
    const [{ total }] = await ctx.db.consultar("SELECT COUNT(*)::int AS total FROM usuarios WHERE email = 'invalido@teste.com'");
    assert.equal(total, 0);
  });

  test('login correto devolve token; GET /auth/eu mostra o perfil', async () => {
    const login = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'beto@teste.com', senha: 'abcdef' } });
    assert.equal(login.status, 200);
    const eu = await chamar(ctx.app, 'GET', '/api/auth/eu', { token: login.corpo.token });
    assert.equal(eu.status, 200);
    assert.equal(eu.corpo.prestador.nome, 'Beto Pintor');
  });

  test('senha errada e e-mail inexistente dão a mesma resposta', async () => {
    const a = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'beto@teste.com', senha: 'errada1' } });
    const b = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'ninguem@teste.com', senha: 'errada1' } });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.corpo.erro.mensagem, b.corpo.erro.mensagem);
  });

  test('rotas privadas exigem token válido', async () => {
    assert.equal((await chamar(ctx.app, 'GET', '/api/auth/eu')).status, 401);
    assert.equal((await chamar(ctx.app, 'GET', '/api/auth/eu', { token: 'lixo' })).status, 401);
  });
});

describe('status da conta', () => {
  test('conta BLOQUEADA não entra e perde o acesso mesmo com token antigo', async () => {
    const login = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'beto@teste.com', senha: 'abcdef' } });
    await ctx.db.consultar("UPDATE usuarios SET status = 'BLOQUEADO' WHERE email = 'beto@teste.com'");

    const novoLogin = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'beto@teste.com', senha: 'abcdef' } });
    assert.equal(novoLogin.status, 403);
    const antigo = await chamar(ctx.app, 'GET', '/api/auth/eu', { token: login.corpo.token });
    assert.equal(antigo.status, 403);

    const busca = await chamar(ctx.app, 'GET', '/api/prestadores?q=pintor');
    assert.equal(busca.corpo.prestadores.length, 0, 'bloqueado some da busca');

    await ctx.db.consultar("UPDATE usuarios SET status = 'ATIVO' WHERE email = 'beto@teste.com'");
  });

  test('o banco recusa status fora da lista', async () => {
    await assert.rejects(ctx.db.consultar("UPDATE usuarios SET status = 'QUALQUER' WHERE email = 'beto@teste.com'"));
  });
});

describe('perfil e serviços do prestador', () => {
  let token;
  let prestadorId;

  before(async () => {
    const login = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'beto@teste.com', senha: 'abcdef' } });
    token = login.corpo.token;
    prestadorId = (await chamar(ctx.app, 'GET', '/api/auth/eu', { token })).corpo.prestador.id;
  });

  test('atualiza o perfil e a mudança aparece no perfil público', async () => {
    const r = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', {
      token,
      corpo: {
        nome: 'Beto Pinturas', categoriaId: pintura(), cidade: 'Sorocaba', uf: 'sp',
        telefone: '15 97777-6666', experienciaAnos: 7,
        descricao: 'Pintura de casas e apartamentos, com garantia por escrito.',
      },
    });
    assert.equal(r.status, 200);
    const publico = await chamar(ctx.app, 'GET', `/api/prestadores/${prestadorId}`);
    assert.equal(publico.corpo.prestador.nome, 'Beto Pinturas');
    assert.equal(publico.corpo.prestador.uf, 'SP');
    assert.equal(publico.corpo.prestador.telefone, '15977776666');
    assert.equal(publico.corpo.prestador.experienciaAnos, 7);
  });

  test('perfil inválido devolve erros por campo', async () => {
    const r = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', {
      token, corpo: { nome: 'B', categoriaId: 'x', cidade: '', uf: '1', telefone: '1', experienciaAnos: 99, descricao: 'curta' },
    });
    assert.equal(r.status, 400);
    assert.equal(Object.keys(r.corpo.erro.campos).length, 7);
  });

  test('adiciona serviços, mostra "a partir de" e remove', async () => {
    const a = await chamar(ctx.app, 'POST', '/api/prestadores/eu/servicos', {
      token, corpo: { titulo: 'Pintura de quarto', valorBase: 450, unidadeCobranca: 'por serviço' },
    });
    assert.equal(a.status, 201);
    await chamar(ctx.app, 'POST', '/api/prestadores/eu/servicos', {
      token, corpo: { titulo: 'Pintura de parede', valorBase: '28,50', unidadeCobranca: 'por m²' },
    });

    const lista = await chamar(ctx.app, 'GET', '/api/prestadores?q=pintura');
    const item = lista.corpo.prestadores.find((p) => p.id === prestadorId);
    assert.equal(item.aPartirDe, 28.5);

    const del = await chamar(ctx.app, 'DELETE', `/api/prestadores/eu/servicos/${a.corpo.servico.id}`, { token });
    assert.equal(del.status, 204);
    const publico = await chamar(ctx.app, 'GET', `/api/prestadores/${prestadorId}`);
    assert.equal(publico.corpo.prestador.servicos.length, 1);
  });

  test('serviço inválido é recusado', async () => {
    const r = await chamar(ctx.app, 'POST', '/api/prestadores/eu/servicos', {
      token, corpo: { titulo: 'x', valorBase: -5, unidadeCobranca: 'por mês' },
    });
    assert.equal(r.status, 400);
    assert.equal(Object.keys(r.corpo.erro.campos).length, 3);
  });

  test('cliente não acessa a área do prestador', async () => {
    const cliente = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'camila@teste.com', senha: '123456' } });
    const r = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', { token: cliente.corpo.token, corpo: {} });
    assert.equal(r.status, 403);
  });

  test('um prestador não consegue remover o serviço de outro', async () => {
    const outro = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'ana@teste.com', nome: 'Ana Elétrica', categoriaId: eletrica() }),
    });
    const meu = await chamar(ctx.app, 'POST', '/api/prestadores/eu/servicos', {
      token, corpo: { titulo: 'Pintura de sala', valorBase: 300, unidadeCobranca: 'por serviço' },
    });
    const r = await chamar(ctx.app, 'DELETE', `/api/prestadores/eu/servicos/${meu.corpo.servico.id}`, { token: outro.corpo.token });
    assert.equal(r.status, 404);
  });

  test('cliente atualiza nome e telefone', async () => {
    const cliente = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'camila@teste.com', senha: '123456' } });
    const r = await chamar(ctx.app, 'PUT', '/api/usuarios/eu', {
      token: cliente.corpo.token, corpo: { nome: 'Camila Duarte', telefone: '(11) 91111-2222' },
    });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.usuario.nome, 'Camila Duarte');
    assert.equal(r.corpo.usuario.telefone, '11911112222');
  });
});

describe('busca pública', () => {
  before(async () => {
    await ctx.seeder.demonstracao();
  });

  test('ignora acentos e maiúsculas', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/prestadores?q=' + encodeURIComponent('ELETRICA'));
    assert.ok(r.corpo.prestadores.some((p) => p.nome === 'Marcos Almeida'));
  });

  test('encontra pelo nome de um serviço', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/prestadores?q=chuveiro');
    assert.deepEqual(r.corpo.prestadores.map((p) => p.nome), ['Marcos Almeida']);
  });

  test('várias palavras precisam aparecer todas', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/prestadores?q=limpeza+santos');
    assert.equal(r.corpo.prestadores.length, 0);
  });

  test('filtra por categoria e cidade e lista as cidades', async () => {
    const r = await chamar(ctx.app, 'GET', `/api/prestadores?categoriaId=${eletrica()}&cidade=Campinas`);
    assert.deepEqual(r.corpo.prestadores.map((p) => p.nome).sort(), ['Ana Elétrica', 'Marcos Almeida']);
    const cidades = (await chamar(ctx.app, 'GET', '/api/prestadores/cidades')).corpo.cidades;
    assert.ok(cidades.includes('Campinas') && cidades.includes('Santos'));
  });

  test('curingas do LIKE digitados pelo usuário não casam tudo', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/prestadores?q=' + encodeURIComponent('%'));
    assert.equal(r.corpo.prestadores.length, 0);
  });

  test('tentativa de SQL injection é tratada como texto comum', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/prestadores?q=' + encodeURIComponent("'; DROP TABLE usuarios; --"));
    assert.equal(r.status, 200);
    assert.equal(r.corpo.prestadores.length, 0);
    const [{ total }] = await ctx.db.consultar('SELECT COUNT(*)::int AS total FROM usuarios');
    assert.ok(total > 0);
  });

  test('id inválido ou inexistente dá 404', async () => {
    assert.equal((await chamar(ctx.app, 'GET', '/api/prestadores/abc')).status, 404);
    assert.equal((await chamar(ctx.app, 'GET', '/api/prestadores/11111111-1111-4111-8111-111111111111')).status, 404);
  });

  test('categorias trazem a contagem de profissionais', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/categorias');
    const limpeza = r.corpo.categorias.find((c) => c.nome === 'Limpeza');
    assert.equal(limpeza.totalPrestadores, 1);
  });
});

describe('segurança geral', () => {
  test('envia cabeçalhos de segurança', async () => {
    const r = await ctx.app.inject({ method: 'GET', url: '/api/saude' });
    assert.match(r.headers['content-security-policy'], /default-src 'self'/);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
  });

  test('JSON malformado vira 400 sem vazar detalhes', async () => {
    const r = await ctx.app.inject({
      method: 'POST', url: '/api/auth/login', payload: '{ruim', headers: { 'content-type': 'application/json' },
    });
    assert.equal(r.statusCode, 400);
    assert.equal(r.json().erro.codigo, 'REQUISICAO_INVALIDA');
  });

  test('rota inexistente da API devolve JSON 404', async () => {
    const r = await chamar(ctx.app, 'GET', '/api/nao-existe');
    assert.equal(r.status, 404);
    assert.equal(r.corpo.erro.codigo, 'NAO_ENCONTRADO');
  });
});

describe('limite de tentativas', () => {
  test('bloqueia depois de muitas tentativas de login', async () => {
    const { Configuracao } = await import('../src/config/Configuracao.js');
    const config = Configuracao.carregar({
      NODE_ENV: 'test', DATABASE_URL: 'x', JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
      BCRYPT_CUSTO: '4', LIMITE_AUTH_MAX: '3',
    });
    const outro = await criarAppDeTeste({ config });
    try {
      const status = [];
      for (let i = 0; i < 5; i += 1) {
        status.push((await chamar(outro.app, 'POST', '/api/auth/login', { corpo: { email: 'a@a.com', senha: 'x' } })).status);
      }
      assert.deepEqual(status, [401, 401, 401, 429, 429]);
    } finally {
      await outro.fechar();
    }
  });
});

describe('aprovação de categorias novas', () => {
  let tokenAdmin;
  let tokenZeca;
  let idMecanico;

  const entrar = async (email, senha) => (await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email, senha } })).corpo.token;

  before(async () => {
    await ctx.seeder.administrador({ nome: 'Admin', email: 'admin@teste.com', senha: 'admin123' });
    tokenAdmin = await entrar('admin@teste.com', 'admin123');
    tokenZeca = await entrar('mec@teste.com', 'abcdef');
  });

  test('só o administrador vê as categorias pendentes', async () => {
    assert.equal((await chamar(ctx.app, 'GET', '/api/admin/categorias/pendentes')).status, 401);
    assert.equal((await chamar(ctx.app, 'GET', '/api/admin/categorias/pendentes', { token: tokenZeca })).status, 403);

    const r = await chamar(ctx.app, 'GET', '/api/admin/categorias/pendentes', { token: tokenAdmin });
    assert.equal(r.status, 200);
    const mecanico = r.corpo.categorias.find((c) => c.nome === 'Mecânico');
    assert.ok(mecanico);
    assert.equal(mecanico.totalPrestadores, 2);
    assert.match(mecanico.prestadores, /Zeca Mecânico/);
    idMecanico = mecanico.id;
  });

  test('cliente e prestador não conseguem aprovar nem rejeitar', async () => {
    for (const acao of ['aprovar', 'rejeitar']) {
      const r = await chamar(ctx.app, 'POST', `/api/admin/categorias/${idMecanico}/${acao}`, { token: tokenZeca });
      assert.equal(r.status, 403);
    }
  });

  test('prestador com categoria em análise continua podendo editar o perfil', async () => {
    const eu = await chamar(ctx.app, 'GET', '/api/auth/eu', { token: tokenZeca });
    const p = eu.corpo.prestador;
    const r = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', {
      token: tokenZeca,
      corpo: {
        nome: p.nome, categoriaId: p.categoria.id, cidade: 'Campinas', uf: 'SP', telefone: '(19) 98888-7777',
        experienciaAnos: 4, descricao: 'Mecânica geral, troca de óleo, freios e suspensão.',
      },
    });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.prestador.categoria.status, 'PENDENTE');
  });

  test('não dá para trocar para uma categoria que ainda está pendente', async () => {
    const eva = await entrar('eva@teste.com', 'abcdef');
    const r = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', {
      token: eva,
      corpo: {
        nome: 'Eva Eletricista', categoriaId: idMecanico, cidade: 'Jundiaí', uf: 'SP', telefone: '(19) 98888-7777',
        experienciaAnos: 2, descricao: 'Instalações elétricas residenciais com segurança.',
      },
    });
    assert.equal(r.status, 400);
    assert.ok(r.corpo.erro.campos.categoriaId);
  });

  test('aprovar põe a categoria na lista pública e devolve os prestadores às buscas', async () => {
    const r = await chamar(ctx.app, 'POST', `/api/admin/categorias/${idMecanico}/aprovar`, { token: tokenAdmin });
    assert.equal(r.status, 200);
    assert.equal(r.corpo.categoria.status, 'APROVADA');

    const lista = await chamar(ctx.app, 'GET', '/api/categorias');
    assert.equal(lista.corpo.categorias.find((c) => c.nome === 'Mecânico').totalPrestadores, 2);
    const busca = await chamar(ctx.app, 'GET', '/api/prestadores?q=zeca');
    assert.equal(busca.corpo.prestadores.length, 1);

    const pendentes = await chamar(ctx.app, 'GET', '/api/admin/categorias/pendentes', { token: tokenAdmin });
    assert.equal(pendentes.corpo.categorias.length, 0);
  });

  test('decidir de novo (ou com id inválido) dá 404', async () => {
    assert.equal((await chamar(ctx.app, 'POST', `/api/admin/categorias/${idMecanico}/rejeitar`, { token: tokenAdmin })).status, 404);
    assert.equal((await chamar(ctx.app, 'POST', '/api/admin/categorias/abc/aprovar', { token: tokenAdmin })).status, 404);
  });

  test('rejeitar mantém o prestador fora das buscas e bloqueia a mesma profissão depois', async () => {
    const novo = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'pao@teste.com', nome: 'Pão Padeiro', categoriaId: 'OUTRA', novaCategoria: 'padeiro' }),
    });
    assert.equal(novo.status, 201);
    const pendentes = await chamar(ctx.app, 'GET', '/api/admin/categorias/pendentes', { token: tokenAdmin });
    const padeiro = pendentes.corpo.categorias.find((c) => c.nome === 'Padeiro');

    const rej = await chamar(ctx.app, 'POST', `/api/admin/categorias/${padeiro.id}/rejeitar`, { token: tokenAdmin });
    assert.equal(rej.corpo.categoria.status, 'REJEITADA');

    const lista = await chamar(ctx.app, 'GET', '/api/categorias');
    assert.equal(lista.corpo.categorias.some((c) => c.nome === 'Padeiro'), false);
    assert.equal((await chamar(ctx.app, 'GET', '/api/prestadores?q=padeiro')).corpo.prestadores.length, 0);

    const outra = await chamar(ctx.app, 'POST', '/api/auth/cadastro', {
      corpo: novoPrestador({ email: 'pao2@teste.com', categoriaId: 'OUTRA', novaCategoria: 'Padeiro' }),
    });
    assert.equal(outra.status, 400);
    assert.ok(outra.corpo.erro.campos.novaCategoria);

    // O prestador recusado escolhe uma categoria da lista e volta às buscas.
    const troca = await chamar(ctx.app, 'PUT', '/api/prestadores/eu', {
      token: novo.corpo.token,
      corpo: {
        nome: 'Pão Padeiro', categoriaId: pintura(), cidade: 'Campinas', uf: 'SP', telefone: '(19) 98888-7777',
        experienciaAnos: 1, descricao: 'Também faço pintura residencial com acabamento fino.',
      },
    });
    assert.equal(troca.status, 200);
    assert.equal(troca.corpo.prestador.categoria.status, 'APROVADA');
    assert.equal((await chamar(ctx.app, 'GET', '/api/prestadores?q=padeiro')).corpo.prestadores.length, 1);
  });
});

describe('redefinir senha do administrador', () => {
  test('troca a senha de um admin existente e não mexe em contas que não são admin', async () => {
    await ctx.seeder.administrador({ nome: 'Chefe', email: 'chefe@teste.com', senha: 'senhaantiga1' });
    assert.equal(await ctx.seeder.redefinirSenhaAdministrador({ email: 'CHEFE@teste.com', senha: 'senhanova22' }), true);

    const antiga = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'chefe@teste.com', senha: 'senhaantiga1' } });
    assert.equal(antiga.status, 401);
    const nova = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'chefe@teste.com', senha: 'senhanova22' } });
    assert.equal(nova.status, 200);
    assert.equal(nova.corpo.usuario.tipo, 'ADMIN');

    // camila@teste.com é cliente: a senha dela não pode ser trocada por esse caminho
    assert.equal(await ctx.seeder.redefinirSenhaAdministrador({ email: 'camila@teste.com', senha: 'invasao123' }), false);
    const cliente = await chamar(ctx.app, 'POST', '/api/auth/login', { corpo: { email: 'camila@teste.com', senha: '123456' } });
    assert.equal(cliente.status, 200);
  });
});
