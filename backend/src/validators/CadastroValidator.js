import { ErroValidacao } from '../errors/AppError.js';
import { Regras } from './Regras.js';

/** Valor enviado pelo front-end quando a pessoa escolhe "Outra" na lista de categorias. */
export const CATEGORIA_OUTRA = 'OUTRA';

export class CadastroValidator {
  /** Valida o corpo de POST /auth/cadastro e devolve os dados já limpos. */
  static validar(corpo) {
    const c = Regras.objeto(corpo);
    const erros = {};

    const tipo = Regras.texto(c.tipo).toUpperCase();
    if (!['CLIENTE', 'PRESTADOR'].includes(tipo)) {
      erros.tipo = 'Escolha se você é cliente ou prestador.';
    }

    const nome = Regras.texto(c.nome);
    if (nome.length < 2 || nome.length > 150) erros.nome = 'Informe o nome com 2 a 150 caracteres.';

    const email = Regras.texto(c.email).toLowerCase();
    if (!Regras.emailValido(email)) erros.email = 'Informe um e-mail válido, como nome@exemplo.com.';

    const senha = typeof c.senha === 'string' ? c.senha : '';
    if (senha.length < 6) erros.senha = 'A senha precisa ter pelo menos 6 caracteres.';
    else if (senha.length > 72) erros.senha = 'A senha pode ter no máximo 72 caracteres.';

    const dados = { tipo, nome, email, senha };

    if (tipo === 'PRESTADOR') {
      dados.categoriaId = c.categoriaId;
      if (dados.categoriaId === CATEGORIA_OUTRA) {
        // "Outra": a pessoa digita a profissão e ela vira uma categoria nova (ou reaproveita uma igual).
        dados.novaCategoria = Regras.nomeDeCategoria(c.novaCategoria);
        if (!dados.novaCategoria) {
          erros.novaCategoria = 'Informe sua profissão com 3 a 60 letras, como Mecânico.';
        }
      } else if (!Regras.uuidValido(dados.categoriaId)) {
        erros.categoriaId = 'Escolha uma categoria.';
      }

      dados.cidade = Regras.texto(c.cidade);
      if (dados.cidade.length < 2 || dados.cidade.length > 100) erros.cidade = 'Informe a cidade onde você atende.';

      dados.uf = Regras.texto(c.uf || 'SP').toUpperCase();
      if (!Regras.ufValida(dados.uf)) erros.uf = 'Use as 2 letras do estado, como SP.';

      dados.telefone = Regras.somenteDigitos(c.telefone);
      if (!Regras.telefoneValido(dados.telefone)) {
        erros.telefone = 'Informe o telefone com DDD, por exemplo (11) 90000-0000.';
      }

      dados.descricao = Regras.texto(c.descricao);
      if (dados.descricao.length < 20 || dados.descricao.length > 1000) {
        erros.descricao = 'Escreva de 20 a 1000 caracteres sobre o seu trabalho.';
      }
    }

    if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);
    return dados;
  }

  static validarLogin(corpo) {
    const c = Regras.objeto(corpo);
    const erros = {};
    const email = Regras.texto(c.email).toLowerCase();
    const senha = typeof c.senha === 'string' ? c.senha : '';
    if (!Regras.emailValido(email)) erros.email = 'Informe o seu e-mail.';
    if (!senha) erros.senha = 'Informe a sua senha.';
    if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);
    return { email, senha };
  }
}
