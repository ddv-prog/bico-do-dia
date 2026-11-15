import { ErroValidacao } from '../errors/AppError.js';
import { Regras } from './Regras.js';

export const UNIDADES_COBRANCA = ['por serviço', 'por visita', 'por hora', 'por diária', 'por m²'];

export class PrestadorValidator {
  /** Filtros da busca pública (GET /prestadores). Valores inválidos são simplesmente ignorados. */
  static validarFiltros(query) {
    const q = Regras.objeto(query);
    const texto = Regras.texto(q.q).slice(0, 100);
    const cidade = Regras.texto(q.cidade).slice(0, 100);
    const categoriaId = Regras.uuidValido(q.categoriaId) ? q.categoriaId : null;
    return { texto, cidade, categoriaId };
  }

  /** Corpo de PUT /prestadores/me. */
  static validarPerfil(corpo) {
    const c = Regras.objeto(corpo);
    const erros = {};

    const nome = Regras.texto(c.nome);
    if (nome.length < 2 || nome.length > 150) erros.nome = 'Informe o nome profissional com 2 a 150 caracteres.';

    if (!Regras.uuidValido(c.categoriaId)) erros.categoriaId = 'Escolha uma categoria.';

    const cidade = Regras.texto(c.cidade);
    if (cidade.length < 2 || cidade.length > 100) erros.cidade = 'Informe a cidade.';

    const uf = Regras.texto(c.uf).toUpperCase();
    if (!Regras.ufValida(uf)) erros.uf = 'Use 2 letras.';

    const telefone = Regras.somenteDigitos(c.telefone);
    if (!Regras.telefoneValido(telefone)) erros.telefone = 'Informe o telefone com DDD.';

    const anos = c.experienciaAnos === '' || c.experienciaAnos == null ? 0 : Number(c.experienciaAnos);
    if (!Number.isInteger(anos) || anos < 0 || anos > 60) erros.experienciaAnos = 'Informe de 0 a 60 anos.';

    const descricao = Regras.texto(c.descricao);
    if (descricao.length < 20 || descricao.length > 1000) {
      erros.descricao = 'Escreva de 20 a 1000 caracteres sobre o seu trabalho.';
    }

    if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);
    return { nome, categoriaId: c.categoriaId, cidade, uf, telefone, experienciaAnos: anos, descricao };
  }

  /** Corpo de POST /prestadores/me/servicos. */
  static validarServico(corpo) {
    const c = Regras.objeto(corpo);
    const erros = {};

    const titulo = Regras.texto(c.titulo);
    if (titulo.length < 3 || titulo.length > 150) erros.titulo = 'Informe o nome do serviço com 3 a 150 caracteres.';

    const valor = typeof c.valorBase === 'string' ? Number(c.valorBase.replace(',', '.')) : c.valorBase;
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 9_999_999) {
      erros.valorBase = 'Informe um valor igual ou maior que zero.';
    }

    if (!UNIDADES_COBRANCA.includes(c.unidadeCobranca)) erros.unidadeCobranca = 'Escolha a forma de cobrança.';

    if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);
    return { titulo, valorBase: Math.round(valor * 100) / 100, unidadeCobranca: c.unidadeCobranca };
  }

  /** Corpo de PUT /usuarios/me (dados básicos da conta). */
  static validarDadosConta(corpo) {
    const c = Regras.objeto(corpo);
    const erros = {};
    const nome = Regras.texto(c.nome);
    if (nome.length < 2 || nome.length > 150) erros.nome = 'Informe o nome com 2 a 150 caracteres.';

    const telefone = Regras.somenteDigitos(c.telefone);
    if (telefone && !Regras.telefoneValido(telefone)) erros.telefone = 'Informe o telefone com DDD ou deixe em branco.';

    if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);
    return { nome, telefone: telefone || null };
  }
}
