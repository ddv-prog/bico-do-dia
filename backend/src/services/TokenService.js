/** Emite o JWT que o front-end envia no cabeçalho Authorization: Bearer <token>. */
export class TokenService {
  constructor(jwt) {
    this.jwt = jwt;
  }

  emitir(usuario) {
    return this.jwt.sign({ sub: usuario.id, tipo: usuario.tipo_usuario });
  }
}
