/**
 * Dados iniciais. Usa SQL direto de propósito: roda uma vez, fora da API.
 *  - categorias(): obrigatório, o cadastro de prestador depende delas.
 *  - administrador(): cria o primeiro admin (não existe cadastro público de admin).
 *  - demonstracao(): contas e prestadores de exemplo, só para desenvolvimento.
 */
export const CATEGORIAS_INICIAIS = [
  ['Elétrica', 'Instalações e reparos elétricos'],
  ['Hidráulica', 'Vazamentos, desentupimento e instalações'],
  ['Pintura', 'Pintura residencial e comercial'],
  ['Limpeza', 'Diaristas e limpeza pós-obra'],
  ['Jardinagem', 'Corte de grama, poda e paisagismo'],
  ['Montagem de móveis', 'Montagem e instalação de móveis'],
  ['Informática', 'Suporte, formatação e redes'],
  ['Chaveiro', 'Abertura de portas e troca de fechaduras'],
];

const PRESTADORES_DEMO = [
  ['Marcos Almeida', 'marcos@exemplo.com', 'Elétrica', 'Campinas', 'SP', '19900000001', 12,
    'Instalação e reparo de tomadas, chuveiros, quadros de luz e iluminação. Atendo casas, apartamentos e pequenos comércios.',
    [['Troca de chuveiro elétrico', 90, 'por serviço'], ['Instalação de ponto de tomada', 60, 'por serviço'], ['Visita técnica com diagnóstico', 80, 'por visita']]],
  ['Renata Souza', 'renata@exemplo.com', 'Limpeza', 'São Paulo', 'SP', '11900000002', 8,
    'Limpeza residencial, pós-obra e preparação de mudança. Levo os próprios materiais quando combinado antes.',
    [['Limpeza residencial', 180, 'por diária'], ['Limpeza pós-obra', 320, 'por diária']]],
  ['Paulo Ferreira', 'paulo@exemplo.com', 'Hidráulica', 'Santos', 'SP', '13900000003', 15,
    'Vazamentos, desentupimento, troca de torneiras, sifões e caixa d’água. Atendimento rápido na Baixada Santista.',
    [['Desentupimento de pia ou ralo', 150, 'por serviço'], ['Troca de torneira', 70, 'por serviço'], ['Reparo de vazamento', 120, 'por visita']]],
  ['Juliana Prado', 'juliana@exemplo.com', 'Pintura', 'Guarulhos', 'SP', '11900000004', 6,
    'Pintura interna e externa, massa corrida, textura e grafiato. Cuido da proteção dos móveis e da limpeza no final.',
    [['Pintura de parede com massa corrida', 28, 'por m²'], ['Pintura de portão e grades', 200, 'por serviço']]],
  ['Carlos Nogueira', 'carlos@exemplo.com', 'Montagem de móveis', 'Campinas', 'SP', '19900000005', 5,
    'Montagem de guarda-roupas, cozinhas, camas e painéis de TV. Levo ferramentas próprias e faço a fixação na parede.',
    [['Montagem de guarda-roupa', 150, 'por serviço'], ['Painel de TV com fixação', 90, 'por serviço']]],
  ['Fernanda Lima', 'fernanda@exemplo.com', 'Informática', 'São Paulo', 'SP', '11900000006', 9,
    'Formatação, remoção de vírus, melhoria de Wi-Fi e configuração de impressoras. Atendo em casa ou em escritório.',
    [['Formatação com backup', 140, 'por serviço'], ['Configuração de rede Wi-Fi', 100, 'por visita'], ['Suporte técnico', 70, 'por hora']]],
  ['Edson Martins', 'edson@exemplo.com', 'Jardinagem', 'Sorocaba', 'SP', '15900000007', 20,
    'Corte de grama, poda de árvores e arbustos, plantio e manutenção mensal de jardins.',
    [['Corte de grama', 45, 'por hora'], ['Poda de árvore', 250, 'por serviço']]],
  ['Rodrigo Teixeira', 'rodrigo@exemplo.com', 'Chaveiro', 'Osasco', 'SP', '11900000008', 10,
    'Abertura de portas, troca de fechaduras e cópia de chaves. Atendimento também à noite e aos fins de semana.',
    [['Abertura de porta', 120, 'por serviço'], ['Troca de fechadura', 110, 'por serviço']]],
];

export class Seeder {
  constructor({ db, passwordHasher }) {
    this.db = db;
    this.passwordHasher = passwordHasher;
  }

  async categorias() {
    for (const [nome, descricao] of CATEGORIAS_INICIAIS) {
      await this.db.consultar(
        'INSERT INTO categorias (nome, descricao) VALUES ($1, $2) ON CONFLICT (nome) DO NOTHING',
        [nome, descricao],
      );
    }
    return CATEGORIAS_INICIAIS.length;
  }

  /** Cria o administrador se o e-mail ainda não existir. Devolve true quando criou. */
  async administrador({ nome, email, senha }) {
    const existente = await this.db.consultar('SELECT 1 FROM usuarios WHERE lower(email) = lower($1)', [email]);
    if (existente.length > 0) return false;
    const senhaHash = await this.passwordHasher.gerarHash(senha);
    await this.db.consultar(
      `INSERT INTO usuarios (nome, email, senha_hash, tipo_usuario) VALUES ($1, lower($2), $3, 'ADMIN')`,
      [nome, email, senhaHash],
    );
    return true;
  }

  /**
   * Troca a senha de um administrador que já existe (e garante que a conta esteja ATIVA).
   * Só mexe em contas do tipo ADMIN. Devolve false quando o e-mail não é de um administrador.
   */
  async redefinirSenhaAdministrador({ email, senha }) {
    const senhaHash = await this.passwordHasher.gerarHash(senha);
    const linhas = await this.db.consultar(
      `UPDATE usuarios
          SET senha_hash = $2, status = 'ATIVO', atualizado_em = CURRENT_TIMESTAMP
        WHERE lower(email) = lower($1) AND tipo_usuario = 'ADMIN'
        RETURNING id`,
      [email, senhaHash],
    );
    return linhas.length > 0;
  }

  /** Cliente e 8 prestadores de exemplo. Todos usam a senha "demo1234". */
  async demonstracao() {
    const senhaHash = await this.passwordHasher.gerarHash('demo1234');
    await this.db.consultar(
      `INSERT INTO usuarios (nome, email, senha_hash, tipo_usuario)
       VALUES ('Camila Duarte', 'cliente@exemplo.com', $1, 'CLIENTE')
       ON CONFLICT DO NOTHING`,
      [senhaHash],
    );

    let criados = 0;
    for (const [nome, email, categoria, cidade, uf, telefone, anos, descricao, servicos] of PRESTADORES_DEMO) {
      const [existente] = await this.db.consultar('SELECT 1 FROM usuarios WHERE lower(email) = $1', [email]);
      if (existente) continue;

      await this.db.transacao(async (tx) => {
        const [usuario] = await tx.consultar(
          `INSERT INTO usuarios (nome, email, senha_hash, telefone, tipo_usuario)
           VALUES ($1, $2, $3, $4, 'PRESTADOR') RETURNING id`,
          [nome, email, senhaHash, telefone],
        );
        const [prestador] = await tx.consultar(
          `INSERT INTO prestadores (usuario_id, categoria_id, nome_profissional, descricao, cidade, uf, experiencia_anos)
           VALUES ($1, (SELECT id FROM categorias WHERE nome = $2), $3, $4, $5, $6, $7) RETURNING id`,
          [usuario.id, categoria, nome, descricao, cidade, uf, anos],
        );
        for (const [titulo, valor, unidade] of servicos) {
          await tx.consultar(
            'INSERT INTO servicos (prestador_id, titulo, valor_base, unidade_cobranca) VALUES ($1, $2, $3, $4)',
            [prestador.id, titulo, valor, unidade],
          );
        }
      });
      criados += 1;
    }
    return criados;
  }
}
