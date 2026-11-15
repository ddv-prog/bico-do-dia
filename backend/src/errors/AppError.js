/**
 * Erros que o cliente da API deve ver. Qualquer outro erro vira "500" genérico,
 * para nunca vazar detalhes internos (SQL, caminhos de arquivo etc.).
 */
export class AppError extends Error {
  constructor(status, mensagem, { codigo = 'ERRO', campos } = {}) {
    super(mensagem);
    this.name = this.constructor.name;
    this.status = status;
    this.codigo = codigo;
    this.campos = campos;
  }
}

export class ErroValidacao extends AppError {
  constructor(campos, mensagem = 'Confira os campos destacados.') {
    super(400, mensagem, { codigo: 'VALIDACAO', campos });
  }
}

export class NaoAutorizado extends AppError {
  constructor(mensagem = 'Entre na sua conta para continuar.') {
    super(401, mensagem, { codigo: 'NAO_AUTORIZADO' });
  }
}

export class Proibido extends AppError {
  constructor(mensagem = 'Você não tem permissão para fazer isso.') {
    super(403, mensagem, { codigo: 'PROIBIDO' });
  }
}

export class NaoEncontrado extends AppError {
  constructor(mensagem = 'Não encontramos o que você procura.') {
    super(404, mensagem, { codigo: 'NAO_ENCONTRADO' });
  }
}

export class Conflito extends AppError {
  constructor(mensagem, campos) {
    super(409, mensagem, { codigo: 'CONFLITO', campos });
  }
}
