import { escaparLike, normalizarTexto, sqlNormalizado } from '../utils/normalizarTexto.js';

/** Só aparece nas buscas quem tem conta e perfil ATIVOS e categoria APROVADA (a consulta precisa do JOIN com "c"). */
const VISIVEL = `p.status = 'ATIVO' AND u.status = 'ATIVO' AND c.status = 'APROVADA'`;

const BASE_SELECT = `
  SELECT p.id, p.usuario_id, p.nome_profissional, p.descricao, p.cidade, p.uf,
         p.experiencia_anos, p.status,
         c.id AS categoria_id, c.nome AS categoria_nome, c.status AS categoria_status,
         u.telefone
    FROM prestadores p
    JOIN usuarios u   ON u.id = p.usuario_id
    JOIN categorias c ON c.id = p.categoria_id`;

export class PrestadorRepository {
  constructor(db) {
    this.db = db;
  }

  async criar(dados, executor = this.db) {
    const [linha] = await executor.consultar(
      `INSERT INTO prestadores (usuario_id, categoria_id, nome_profissional, descricao, cidade, uf, experiencia_anos)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [dados.usuarioId, dados.categoriaId, dados.nome, dados.descricao, dados.cidade, dados.uf, dados.experienciaAnos ?? 0],
    );
    return linha;
  }

  /**
   * Busca pública. Cada palavra digitada precisa aparecer no nome, categoria, cidade,
   * descrição ou em algum serviço do prestador (sem diferenciar acentos).
   */
  async buscar({ texto, categoriaId, cidade }) {
    const parametros = [];
    const condicoes = [VISIVEL];

    if (categoriaId) {
      parametros.push(categoriaId);
      condicoes.push(`p.categoria_id = $${parametros.length}`);
    }
    if (cidade) {
      parametros.push(cidade);
      condicoes.push(`p.cidade = $${parametros.length}`);
    }

    const termos = normalizarTexto(texto).split(/\s+/).filter(Boolean).slice(0, 6);
    for (const termo of termos) {
      parametros.push(`%${escaparLike(termo)}%`);
      const n = `$${parametros.length}`;
      condicoes.push(`(
        ${sqlNormalizado(`p.nome_profissional || ' ' || c.nome || ' ' || p.cidade || ' ' || coalesce(p.descricao, '')`)} LIKE ${n}
        OR EXISTS (SELECT 1 FROM servicos s
                    WHERE s.prestador_id = p.id AND s.ativo
                      AND ${sqlNormalizado('s.titulo')} LIKE ${n})
      )`);
    }

    return this.db.consultar(
      `SELECT p.id, p.nome_profissional, p.descricao, p.cidade, p.uf, p.experiencia_anos,
              c.id AS categoria_id, c.nome AS categoria_nome,
              (SELECT MIN(s.valor_base) FROM servicos s WHERE s.prestador_id = p.id AND s.ativo) AS a_partir_de
         FROM prestadores p
         JOIN usuarios u   ON u.id = p.usuario_id
         JOIN categorias c ON c.id = p.categoria_id
        WHERE ${condicoes.join(' AND ')}
        ORDER BY p.nome_profissional
        LIMIT 60`,
      parametros,
    );
  }

  async listarCidades() {
    const linhas = await this.db.consultar(
      `SELECT DISTINCT p.cidade
         FROM prestadores p
         JOIN usuarios u   ON u.id = p.usuario_id
         JOIN categorias c ON c.id = p.categoria_id
        WHERE ${VISIVEL}
        ORDER BY p.cidade`,
    );
    return linhas.map((l) => l.cidade);
  }

  async buscarPublicoPorId(id) {
    const [linha] = await this.db.consultar(`${BASE_SELECT} WHERE p.id = $1 AND ${VISIVEL}`, [id]);
    return linha ?? null;
  }

  /** Perfil do próprio prestador (aparece mesmo se estiver inativo). */
  async buscarPorUsuarioId(usuarioId, executor = this.db) {
    const [linha] = await executor.consultar(`${BASE_SELECT} WHERE p.usuario_id = $1`, [usuarioId]);
    return linha ?? null;
  }

  async atualizar(id, dados, executor = this.db) {
    await executor.consultar(
      `UPDATE prestadores
          SET nome_profissional = $2, categoria_id = $3, cidade = $4, uf = $5,
              experiencia_anos = $6, descricao = $7, atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1`,
      [id, dados.nome, dados.categoriaId, dados.cidade, dados.uf, dados.experienciaAnos, dados.descricao],
    );
  }
}
