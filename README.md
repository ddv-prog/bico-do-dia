# Bico do Dia: MVP (4 telas)

Plataforma que conecta clientes a prestadores de serviço. O cliente busca, abre o perfil e chama no WhatsApp. O prestador cria uma conta, monta o perfil e lista seus serviços.

**Stack:** JavaScript puro com classes no front-end · Node.js + Fastify no back-end · PostgreSQL no Neon · JWT + bcrypt na autenticação.

## As 4 telas

| Rota | Tela | Quem acessa |
|---|---|---|
| `#/busca` | Busca de profissionais (página inicial) | Todos |
| `#/prestador/:id` | Perfil público do prestador | Todos |
| `#/entrar` e `#/cadastro` | Entrar e criar conta (abas da mesma tela) | Visitantes |
| `#/meu-perfil` | Perfil do prestador, ou dados da conta do cliente | Logados |

## Estrutura de pastas

```
bico-do-dia/
├── backend/
│   ├── sql/schema.sql            tabelas (usuarios, categorias, prestadores, servicos)
│   ├── scripts/                  migrar.js (cria tabelas) e seed.js (dados iniciais)
│   ├── src/
│   │   ├── server.js             liga tudo e abre a porta
│   │   ├── app.js                monta o Fastify (JWT, limite de tentativas, erros, CSP, front-end)
│   │   ├── container.js          cria os objetos e injeta as dependências
│   │   ├── config/Configuracao.js
│   │   ├── database/             Database (pg/Neon) e Seeder
│   │   ├── routes/rotas.js       mapa de todos os endereços da API
│   │   ├── controllers/          HTTP <-> services
│   │   ├── services/             regras de negócio
│   │   ├── repositories/         SQL
│   │   ├── validators/           validação de entrada
│   │   ├── mappers/              linha do banco -> JSON da API
│   │   ├── hooks/Autenticador.js proteção de rotas por login e papel
│   │   ├── errors/AppError.js    erros que o cliente pode ver
│   │   └── utils/
│   └── tests/                    31 testes com PostgreSQL real em memória (PGlite)
└── frontend/
    ├── index.html
    ├── css/                      tokens, base, layout, componentes, paginas
    └── js/
        ├── main.js
        ├── core/                 Aplicacao, Router, Pagina (classe base), rotas
        ├── pages/                BuscaPage, PerfilPrestadorPage, AuthPage, MeuPerfilPage
        ├── components/           Header, Toast, Estados, Formulario, CartaoPrestador, ListaServicos
        ├── services/             ApiClient, SessaoService, AuthService, PrestadorService, ...
        └── utils/                dom (html seguro), formatar, Validador
```

## Como uma requisição percorre o sistema

```
Tela (pages/) -> Service do front (services/) -> ApiClient -> fetch
   -> rota (routes/) -> hook de login (hooks/) -> Controller -> Service -> Repository -> Neon
   <- resposta JSON volta pelo mesmo caminho e a tela se redesenha
```

Cada camada tem uma única responsabilidade. Regra de negócio fica no service, SQL fica no repository, e o controller só traduz HTTP.

## Como rodar

**1. Banco no Neon**
1. Crie uma conta em neon.tech e um projeto novo.
2. No painel, clique em **Connect** e copie a *connection string*.

**2. Configurar o back-end**
```bash
cd backend
npm install
cp .env.example .env        # no Windows: copy .env.example .env
```
Abra o `.env` e preencha `DATABASE_URL` (string do Neon) e `JWT_SECRET`. Para gerar o segredo:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**3. Criar tabelas e dados iniciais**
```bash
npm run db:migrar           # cria as 4 tabelas
npm run db:seed             # categorias + administrador (usa ADMIN_EMAIL e ADMIN_SENHA do .env)
npm run db:seed:demo        # opcional: 8 prestadores e 1 cliente de exemplo
```

**4. Subir**
```bash
npm run dev
```
Abra http://localhost:3000. O mesmo servidor entrega a API (`/api`) e o front-end.

**Contas de exemplo** (só depois de `db:seed:demo`, senha `demo1234`): `marcos@exemplo.com` (prestador), `cliente@exemplo.com` (cliente).

**Testes**
```bash
npm test
```

## API

| Método | Rota | Acesso | O que faz |
|---|---|---|---|
| POST | `/api/auth/cadastro` | público | Cria cliente ou prestador e devolve o token |
| POST | `/api/auth/login` | público | Entra e devolve o token |
| GET | `/api/auth/eu` | logado | Dados da conta e do perfil |
| GET | `/api/categorias` | público | Categorias com a contagem de profissionais |
| GET | `/api/prestadores?q=&categoriaId=&cidade=` | público | Busca (sem diferenciar acentos) |
| GET | `/api/prestadores/cidades` | público | Cidades com profissionais |
| GET | `/api/prestadores/:id` | público | Perfil público com serviços |
| PUT | `/api/prestadores/eu` | prestador | Edita o próprio perfil |
| POST | `/api/prestadores/eu/servicos` | prestador | Adiciona serviço |
| DELETE | `/api/prestadores/eu/servicos/:id` | prestador | Remove (inativa) serviço |
| PUT | `/api/usuarios/eu` | logado | Edita nome e telefone |

O token vai no cabeçalho `Authorization: Bearer <token>`. Erros seguem o formato `{ "erro": { "mensagem", "codigo", "campos" } }`.

## Decisões de projeto

- **Tipos de usuário:** `CLIENTE`, `PRESTADOR` e `ADMIN`, com `CHECK` no banco. Não existe cadastro público de administrador. O primeiro admin nasce do `db:seed`.
- **Status:** `ATIVO`, `INATIVO` e `BLOQUEADO`, em `usuarios` e `prestadores`. Só quem está `ATIVO` entra e aparece nas buscas. Uma conta bloqueada perde o acesso na hora, mesmo com token ainda válido, porque o hook recarrega o usuário do banco a cada requisição.
- **Senha:** só o hash bcrypt é gravado. Login com e-mail inexistente e com senha errada devolve a mesma resposta.
- **Segurança:** consultas parametrizadas (sem SQL injection), HTML escapado no front (sem XSS), CSP restritivo, limite de tentativas em login e cadastro, erros internos nunca vazam detalhes.
- **Simplificações em relação ao Dicionário de Dados:** 4 tabelas em vez de 17. `telefone` fica em `usuarios`. `cidade`, `uf` e `categoria_id` ficam em `prestadores`, no lugar de `enderecos` e `especialidades`. Não existem `clientes`, avaliações, solicitações e propostas. Esses itens entram nas versões 2 e 3.
- **Telefone:** gravado só com dígitos e formatado na tela.

## Fora do MVP (próximas versões)

Solicitação de serviço, propostas e contratação (v2) · avaliações e favoritos (v3) · recuperação de senha por e-mail, desativar a própria conta, painel administrativo, paginação da busca.

## Antes de publicar

- Hospede o back-end em Render ou Railway e configure `DATABASE_URL`, `JWT_SECRET` e `NODE_ENV=production` como variáveis de ambiente. Nunca suba o `.env` para o Git.
- O token fica no `localStorage`. Para uma versão futura mais rígida, considere cookie `HttpOnly`.
