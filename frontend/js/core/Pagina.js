/**
 * Classe base de todas as telas. Uma tela:
 *  1. recebe o "contexto" (serviços, sessão, aviso, navegar) e os parâmetros da rota;
 *  2. desenha o seu conteúdo em montar();
 *  3. é destruída ao sair (destruir()), soltando todos os eventos de uma vez.
 */
export class Pagina {
  constructor(contexto, parametros = {}) {
    this.contexto = contexto;
    this.parametros = parametros;
    this.ativa = true;
    this.controlador = new AbortController();
  }

  /** Título da aba do navegador. Cada tela sobrescreve. */
  get titulo() {
    return 'Bico do Dia';
  }

  /** Desenha a tela dentro de "container". Cada tela sobrescreve. */
  async montar() {
    throw new Error(`${this.constructor.name} precisa implementar montar().`);
  }

  /** Registra um evento que é removido automaticamente quando a tela é destruída. */
  ouvir(alvo, tipo, funcao) {
    alvo.addEventListener(tipo, funcao, { signal: this.controlador.signal });
  }

  destruir() {
    this.ativa = false;
    this.controlador.abort();
  }
}
