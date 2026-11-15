/** Erro devolvido pela API (ou falha de conexão, com status 0). */
export class ErroApi extends Error {
  constructor(status, mensagem, campos) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.campos = campos ?? null;
  }
}

/**
 * Único lugar do front-end que chama fetch().
 * Coloca o token no cabeçalho e transforma qualquer falha em ErroApi.
 */
export class ApiClient {
  constructor({ baseUrl = '/api', obterToken = () => null, aoSessaoExpirar = () => {} } = {}) {
    this.baseUrl = baseUrl;
    this.obterToken = obterToken;
    this.aoSessaoExpirar = aoSessaoExpirar;
  }

  async requisitar(metodo, caminho, { corpo, consulta } = {}) {
    const url = new URL(this.baseUrl + caminho, window.location.origin);
    for (const [chave, valor] of Object.entries(consulta ?? {})) {
      if (valor) url.searchParams.set(chave, valor);
    }

    const token = this.obterToken();
    const cabecalhos = { Accept: 'application/json' };
    if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
    if (token) cabecalhos.Authorization = `Bearer ${token}`;

    let resposta;
    try {
      resposta = await fetch(url, {
        method: metodo,
        headers: cabecalhos,
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
    } catch {
      throw new ErroApi(0, 'Não foi possível conectar ao servidor. Verifique a internet e tente de novo.');
    }

    if (resposta.status === 204) return null;

    let dados = null;
    try {
      dados = await resposta.json();
    } catch { /* resposta sem JSON */ }

    if (!resposta.ok) {
      // Token vencido ou conta bloqueada: encerra a sessão local.
      if (token && (resposta.status === 401 || resposta.status === 403)) this.aoSessaoExpirar();
      const erro = dados?.erro;
      throw new ErroApi(resposta.status, erro?.mensagem ?? 'Algo deu errado. Tente novamente.', erro?.campos);
    }
    return dados;
  }

  get(caminho, consulta) { return this.requisitar('GET', caminho, { consulta }); }
  post(caminho, corpo) { return this.requisitar('POST', caminho, { corpo }); }
  put(caminho, corpo) { return this.requisitar('PUT', caminho, { corpo }); }
  delete(caminho) { return this.requisitar('DELETE', caminho); }
}
