-- Bico do Dia: esquema do MVP (PostgreSQL / Neon)
-- Derivado do Dicionário de Dados do projeto, simplificado para 4 tabelas.
-- Pode ser executado mais de uma vez sem erro (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS usuarios (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  nome             VARCHAR(150) NOT NULL,
  email            VARCHAR(150) NOT NULL,
  senha_hash       VARCHAR(255) NOT NULL,
  telefone         VARCHAR(20),
  tipo_usuario     VARCHAR(30)  NOT NULL
                   CHECK (tipo_usuario IN ('CLIENTE', 'PRESTADOR', 'ADMIN')),
  status           VARCHAR(30)  NOT NULL DEFAULT 'ATIVO'
                   CHECK (status IN ('ATIVO', 'INATIVO', 'BLOQUEADO')),
  email_verificado BOOLEAN      NOT NULL DEFAULT FALSE,
  criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_login     TIMESTAMP
);

-- E-mail único sem diferenciar maiúsculas de minúsculas
CREATE UNIQUE INDEX IF NOT EXISTS ux_usuarios_email ON usuarios (lower(email));

CREATE TABLE IF NOT EXISTS categorias (
  id        UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  nome      VARCHAR(100) NOT NULL UNIQUE,
  descricao TEXT,
  ativo     BOOLEAN      NOT NULL DEFAULT TRUE,
  status    VARCHAR(20)  NOT NULL DEFAULT 'APROVADA'
            CHECK (status IN ('PENDENTE', 'APROVADA', 'REJEITADA')),
  criado_em TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Bancos criados antes da moderação ganham a coluna; as categorias que já existiam ficam APROVADAS.
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'APROVADA'
  CHECK (status IN ('PENDENTE', 'APROVADA', 'REJEITADA'));

CREATE TABLE IF NOT EXISTS prestadores (
  id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id        UUID         NOT NULL UNIQUE REFERENCES usuarios (id) ON DELETE CASCADE,
  categoria_id      UUID         NOT NULL REFERENCES categorias (id),
  nome_profissional VARCHAR(150) NOT NULL,
  descricao         TEXT,
  cidade            VARCHAR(100) NOT NULL,
  uf                CHAR(2)      NOT NULL,
  experiencia_anos  INTEGER      NOT NULL DEFAULT 0 CHECK (experiencia_anos >= 0),
  status            VARCHAR(30)  NOT NULL DEFAULT 'ATIVO'
                    CHECK (status IN ('ATIVO', 'INATIVO', 'BLOQUEADO')),
  criado_em         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_prestadores_categoria ON prestadores (categoria_id);
CREATE INDEX IF NOT EXISTS ix_prestadores_cidade    ON prestadores (cidade);

CREATE TABLE IF NOT EXISTS servicos (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  prestador_id     UUID          NOT NULL REFERENCES prestadores (id) ON DELETE CASCADE,
  titulo           VARCHAR(150)  NOT NULL,
  valor_base       NUMERIC(12,2) NOT NULL CHECK (valor_base >= 0),
  unidade_cobranca VARCHAR(30)   NOT NULL
                   CHECK (unidade_cobranca IN ('por serviço', 'por visita', 'por hora', 'por diária', 'por m²')),
  ativo            BOOLEAN       NOT NULL DEFAULT TRUE,
  criado_em        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_servicos_prestador ON servicos (prestador_id) WHERE ativo;
