const CHAVE_TOKEN = 'bico-do-dia:token';

/**
 * Guarda quem está logado. O token fica no localStorage para sobreviver ao F5.
 * Quem quiser reagir a login/logout (como o cabeçalho) se inscreve com aoMudar().
 */
export class SessaoService {
  #token = null;
  #usuario = null;
  #ouvintes = new Set();

  constructor() {
    try {
      this.#token = localStorage.getItem(CHAVE_TOKEN);
    } catch { /* armazenamento bloqueado: a sessão dura só até fechar a aba */ }
  }

  get token() { return this.#token; }
  get usuario() { return this.#usuario; }
  get logado() { return Boolean(this.#token && this.#usuario); }
  get tipo() { return this.#usuario?.tipo ?? null; }

  iniciar({ token, usuario }) {
    this.#token = token;
    this.#usuario = usuario;
    try {
      localStorage.setItem(CHAVE_TOKEN, token);
    } catch { /* ignora */ }
    this.#avisar();
  }

  atualizarUsuario(usuario) {
    this.#usuario = usuario;
    this.#avisar();
  }

  encerrar() {
    this.#token = null;
    this.#usuario = null;
    try {
      localStorage.removeItem(CHAVE_TOKEN);
    } catch { /* ignora */ }
    this.#avisar();
  }

  aoMudar(ouvinte) {
    this.#ouvintes.add(ouvinte);
    return () => this.#ouvintes.delete(ouvinte);
  }

  #avisar() {
    this.#ouvintes.forEach((ouvinte) => ouvinte(this));
  }
}
