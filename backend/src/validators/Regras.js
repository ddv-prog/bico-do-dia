/** Regras de validação reutilizadas pelos validadores de cada rota. */
export class Regras {
  static texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
  }

  static somenteDigitos(valor) {
    return String(valor ?? '').replace(/\D/g, '');
  }

  static emailValido(email) {
    return email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /** Telefone brasileiro com DDD: 10 ou 11 dígitos. */
  static telefoneValido(digitos) {
    return digitos.length === 10 || digitos.length === 11;
  }

  static ufValida(uf) {
    return /^[A-Za-z]{2}$/.test(uf);
  }

  static uuidValido(valor) {
    return typeof valor === 'string'
      && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);
  }

  /** Garante que o corpo da requisição é um objeto, mesmo quando vem vazio. */
  static objeto(corpo) {
    return corpo !== null && typeof corpo === 'object' && !Array.isArray(corpo) ? corpo : {};
  }
}
