import bcrypt from 'bcryptjs';

/** Gera e confere hashes de senha. A senha original nunca é guardada. */
export class PasswordHasher {
  constructor(custo = 10) {
    this.custo = custo;
  }

  gerarHash(senha) {
    return bcrypt.hash(senha, this.custo);
  }

  comparar(senha, hash) {
    return bcrypt.compare(senha, hash);
  }
}
