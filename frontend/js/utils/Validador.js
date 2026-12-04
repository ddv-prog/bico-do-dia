/**
 * Validação no navegador, para avisar o usuário na hora.
 * A API repete as mesmas regras: a validação "de verdade" é a do servidor.
 * Cada método devolve um objeto { campo: 'mensagem' } (vazio quando está tudo certo).
 */
export class Validador {
  static digitos(valor) {
    return String(valor ?? '').replace(/\D/g, '');
  }

  static #emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  static #telefoneValido(valor) {
    const d = Validador.digitos(valor);
    return d.length === 10 || d.length === 11;
  }

  static login({ email, senha }) {
    const erros = {};
    if (!Validador.#emailValido(String(email ?? '').trim())) erros.email = 'Informe o seu e-mail.';
    if (!senha) erros.senha = 'Informe a sua senha.';
    return erros;
  }

  static cadastro(dados) {
    const erros = {};
    const nome = String(dados.nome ?? '').trim();
    if (nome.length < 2) erros.nome = 'Informe o seu nome.';
    if (!Validador.#emailValido(String(dados.email ?? '').trim())) {
      erros.email = 'Informe um e-mail válido, como nome@exemplo.com.';
    }
    if (String(dados.senha ?? '').length < 6) erros.senha = 'A senha precisa ter pelo menos 6 caracteres.';

    if (dados.tipo === 'PRESTADOR') {
      if (!dados.categoriaId) erros.categoriaId = 'Escolha uma categoria.';
      if (dados.categoriaId === 'OUTRA' && String(dados.novaCategoria ?? '').trim().length < 3) {
        erros.novaCategoria = 'Informe sua profissão, como Mecânico.';
      }
      if (String(dados.cidade ?? '').trim().length < 2) erros.cidade = 'Informe a cidade onde você atende.';
      if (!Validador.#telefoneValido(dados.telefone)) {
        erros.telefone = 'Informe o telefone com DDD, por exemplo (11) 90000-0000.';
      }
      if (String(dados.descricao ?? '').trim().length < 20) {
        erros.descricao = 'Escreva pelo menos 20 caracteres sobre o seu trabalho.';
      }
    }
    return erros;
  }

  static perfil(dados) {
    const erros = {};
    if (String(dados.nome ?? '').trim().length < 2) erros.nome = 'Informe o nome profissional.';
    if (!dados.categoriaId) erros.categoriaId = 'Escolha uma categoria.';
    if (String(dados.cidade ?? '').trim().length < 2) erros.cidade = 'Informe a cidade.';
    if (!/^[A-Za-z]{2}$/.test(String(dados.uf ?? '').trim())) erros.uf = 'Use 2 letras.';
    if (!Validador.#telefoneValido(dados.telefone)) erros.telefone = 'Informe o telefone com DDD.';
    const anos = dados.experienciaAnos === '' ? 0 : Number(dados.experienciaAnos);
    if (!Number.isInteger(anos) || anos < 0 || anos > 60) erros.experienciaAnos = 'Informe de 0 a 60 anos.';
    if (String(dados.descricao ?? '').trim().length < 20) erros.descricao = 'Escreva pelo menos 20 caracteres.';
    return erros;
  }

  static servico(dados) {
    const erros = {};
    if (String(dados.titulo ?? '').trim().length < 3) erros.titulo = 'Informe o nome do serviço.';
    const valor = Number(String(dados.valorBase ?? '').replace(',', '.'));
    if (dados.valorBase === '' || !Number.isFinite(valor) || valor < 0) erros.valorBase = 'Informe um valor.';
    return erros;
  }

  static conta(dados) {
    const erros = {};
    if (String(dados.nome ?? '').trim().length < 2) erros.nome = 'Informe o seu nome.';
    const tel = Validador.digitos(dados.telefone);
    if (tel && !Validador.#telefoneValido(tel)) erros.telefone = 'Informe o telefone com DDD ou deixe em branco.';
    return erros;
  }
}
