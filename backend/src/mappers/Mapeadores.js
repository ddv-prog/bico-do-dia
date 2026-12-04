/**
 * Convertem linhas do banco (snake_case) em objetos da API (camelCase).
 * Concentrar isso aqui evita que nomes de colunas vazem para o front-end.
 */
export class UsuarioMapper {
  static publico(linha) {
    return {
      id: linha.id,
      nome: linha.nome,
      email: linha.email,
      telefone: linha.telefone,
      tipo: linha.tipo_usuario,
      status: linha.status,
    };
  }
}

export class ServicoMapper {
  static item(linha) {
    return {
      id: linha.id,
      titulo: linha.titulo,
      valorBase: Number(linha.valor_base),
      unidadeCobranca: linha.unidade_cobranca,
    };
  }
}

export class PrestadorMapper {
  /** Item da lista de resultados da busca. */
  static resumo(linha) {
    return {
      id: linha.id,
      nome: linha.nome_profissional,
      categoria: { id: linha.categoria_id, nome: linha.categoria_nome },
      cidade: linha.cidade,
      uf: linha.uf,
      experienciaAnos: linha.experiencia_anos,
      descricao: linha.descricao ?? '',
      aPartirDe: linha.a_partir_de == null ? null : Number(linha.a_partir_de),
    };
  }

  /** Perfil público (qualquer visitante pode ver, inclui o telefone para o WhatsApp). */
  static publico(linha, servicos) {
    return {
      id: linha.id,
      nome: linha.nome_profissional,
      categoria: { id: linha.categoria_id, nome: linha.categoria_nome },
      cidade: linha.cidade,
      uf: linha.uf,
      experienciaAnos: linha.experiencia_anos,
      descricao: linha.descricao ?? '',
      telefone: linha.telefone,
      servicos: servicos.map(ServicoMapper.item),
    };
  }

  /** Perfil visto pelo próprio prestador, na tela "Meu perfil". */
  static privado(linha, servicos) {
    const publico = PrestadorMapper.publico(linha, servicos);
    return {
      ...publico,
      status: linha.status,
      categoria: { ...publico.categoria, status: linha.categoria_status }, // PENDENTE, APROVADA ou REJEITADA
    };
  }
}
