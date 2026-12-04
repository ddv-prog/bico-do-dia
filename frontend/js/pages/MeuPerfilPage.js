import { Pagina } from '../core/Pagina.js';
import { Estados } from '../components/Estados.js';
import { Formulario } from '../components/Formulario.js';
import { ListaServicos } from '../components/ListaServicos.js';
import { Validador } from '../utils/Validador.js';
import { Formatar } from '../utils/formatar.js';
import { html, desenhar } from '../utils/dom.js';

const UNIDADES = ['por serviço', 'por visita', 'por hora', 'por diária', 'por m²'];

/**
 * Tela 4: "Meu perfil" (exige login).
 *  - Prestador: edita os dados do perfil público e a lista de serviços.
 *  - Cliente: edita nome e telefone.
 */
export class MeuPerfilPage extends Pagina {
  get titulo() {
    return this.contexto.sessao.tipo === 'PRESTADOR' ? 'Meu perfil profissional' : 'Minha conta';
  }

  async montar(container) {
    this.container = container;
    desenhar(container, html`<div class="conteudo-pagina">${Estados.carregando('Carregando seu perfil...')}</div>`);

    try {
      const { usuario, prestador } = await this.contexto.servicos.auth.carregarEu();
      if (!this.ativa) return;
      this.usuario = usuario;
      this.prestador = prestador;

      if (usuario.tipo === 'PRESTADOR') await this.#montarPrestador(container);
      else if (usuario.tipo === 'CLIENTE') this.#montarCliente(container);
      else this.contexto.navegar('#/admin'); // o administrador trabalha na tela de moderação
    } catch (erro) {
      if (!this.ativa) return;
      desenhar(container, Estados.erroDePagina(erro.message));
      this.ouvir(container, 'click', (evento) => {
        if (evento.target.closest('[data-tentar-novamente]')) this.montar(container);
      });
    }
  }

  // ---------- prestador ----------

  async #montarPrestador(container) {
    const p = this.prestador;
    const categorias = await this.contexto.servicos.categorias.listar();
    if (!this.ativa) return;

    // A categoria do prestador pode estar em análise (ou ter sido recusada) e então não vem na lista pública:
    // incluímos ela no seletor para salvar o perfil não trocar a categoria sem querer.
    const opcoesCategoria = categorias.map((c) => ({ valor: c.id, rotulo: c.nome }));
    if (!opcoesCategoria.some((o) => o.valor === p.categoria.id)) {
      const situacao = p.categoria.status === 'PENDENTE' ? 'em análise' : 'não aprovada';
      opcoesCategoria.unshift({ valor: p.categoria.id, rotulo: `${p.categoria.nome} (${situacao})` });
    }
    const aprovada = p.categoria.status === 'APROVADA';
    const avisoCategoria = {
      PENDENTE: html`<div class="alerta alerta-info" role="status">Sua profissão "${p.categoria.nome}" está em análise. Seu perfil aparece nas buscas assim que ela for aprovada.</div>`,
      REJEITADA: html`<div class="alerta" role="alert">A profissão "${p.categoria.nome}" não foi aprovada. Escolha uma categoria da lista abaixo para voltar às buscas.</div>`,
    }[p.categoria.status] ?? '';

    desenhar(container, html`<div class="conteudo-pagina">
      <div class="cabecalho-pagina com-acao">
        <div><h1>Meu perfil profissional</h1><p>É assim que os clientes encontram você nas buscas.</p></div>
        <a class="botao botao-contorno" href="#/prestador/${p.id}">Ver como o cliente vê</a>
      </div>

      <form class="painel pilha" id="form-perfil" novalidate>
        <div class="painel-topo"><h2>Dados do perfil</h2>${aprovada
    ? html`<span class="situacao">Visível nas buscas</span>`
    : html`<span class="situacao situacao-pendente">Fora das buscas por enquanto</span>`}</div>
        ${avisoCategoria}
        <div class="duas-colunas">
          ${Formulario.campo({ prefixo: 'perfil', nome: 'nome', rotulo: 'Nome profissional', valor: p.nome, atributos: { maxlength: 150 } })}
          ${Formulario.selecao({
            prefixo: 'perfil', nome: 'categoriaId', rotulo: 'Categoria', valor: p.categoria.id,
            opcoes: opcoesCategoria,
          })}
        </div>
        <div class="duas-colunas">
          ${Formulario.campo({ prefixo: 'perfil', nome: 'cidade', rotulo: 'Cidade', valor: p.cidade, atributos: { maxlength: 100 } })}
          ${Formulario.campo({ prefixo: 'perfil', nome: 'uf', rotulo: 'UF', valor: p.uf, atributos: { maxlength: 2 } })}
        </div>
        <div class="duas-colunas">
          ${Formulario.campo({ prefixo: 'perfil', nome: 'telefone', rotulo: 'Telefone com DDD (WhatsApp)', tipo: 'tel', valor: Formatar.telefone(p.telefone), atributos: { inputmode: 'tel' } })}
          ${Formulario.campo({ prefixo: 'perfil', nome: 'experienciaAnos', rotulo: 'Anos de experiência', tipo: 'number', valor: p.experienciaAnos || '', atributos: { min: 0, max: 60 } })}
        </div>
        ${Formulario.areaTexto({ prefixo: 'perfil', nome: 'descricao', rotulo: 'Sobre você e seu trabalho', valor: p.descricao, atributos: { maxlength: 1000 } })}
        <div class="alerta" data-alerta role="alert" hidden></div>
        <div><button class="botao botao-principal" type="submit">Salvar perfil</button></div>
      </form>

      <section class="painel" aria-labelledby="titulo-servicos">
        <h2 id="titulo-servicos">Serviços que você oferece</h2>
        <p class="dica">Aparecem no seu perfil público. Os valores são de referência.</p>
        <div id="lista-servicos"></div>
        <form class="novo-servico" id="form-servico" novalidate>
          ${Formulario.campo({ prefixo: 'servico', nome: 'titulo', rotulo: 'Serviço', atributos: { placeholder: 'Ex.: Troca de tomada', maxlength: 150 } })}
          ${Formulario.campo({ prefixo: 'servico', nome: 'valorBase', rotulo: 'Valor (R$)', tipo: 'text', atributos: { inputmode: 'decimal', placeholder: '80' } })}
          ${Formulario.selecao({ prefixo: 'servico', nome: 'unidadeCobranca', rotulo: 'Cobrança', opcoes: UNIDADES.map((u) => ({ valor: u, rotulo: u })) })}
          <button class="botao botao-contorno" type="submit">Adicionar</button>
        </form>
        <div class="alerta" data-alerta-servico role="alert" hidden></div>
      </section>
    </div>`);

    this.#desenharServicos();
    this.#ligarPerfil(container.querySelector('#form-perfil'));
    this.#ligarServicos(container);
  }

  #desenharServicos() {
    desenhar(this.container.querySelector('#lista-servicos'), ListaServicos.editavel(this.prestador.servicos));
  }

  #ligarPerfil(form) {
    this.ouvir(form, 'submit', async (evento) => {
      evento.preventDefault();
      Formulario.alerta(form);
      const dados = Formulario.valores(form);
      const erros = Validador.perfil(dados);
      Formulario.mostrarErros(form, erros);
      if (Object.keys(erros).length > 0) return;

      Formulario.ocupado(form, true, 'Salvando...');
      try {
        const statusAntes = this.prestador.categoria.status;
        this.prestador = await this.contexto.servicos.prestadores.atualizarPerfil({
          ...dados,
          experienciaAnos: dados.experienciaAnos === '' ? 0 : Number(dados.experienciaAnos),
        });
        this.contexto.sessao.atualizarUsuario({
          ...this.contexto.sessao.usuario,
          nome: this.prestador.nome,
          telefone: this.prestador.telefone,
        });
        const aprovadaAgora = this.prestador.categoria.status === 'APROVADA';
        this.contexto.aviso(aprovadaAgora
          ? 'Perfil salvo. As alterações já aparecem nas buscas.'
          : 'Perfil salvo. Ele aparece nas buscas assim que sua categoria for aprovada.');
        // Trocou de uma categoria não aprovada para uma aprovada: redesenha para sumir o aviso.
        if (statusAntes !== this.prestador.categoria.status) await this.#montarPrestador(this.container);
      } catch (erro) {
        if (!this.ativa) return;
        if (erro.campos) Formulario.mostrarErros(form, erro.campos);
        Formulario.alerta(form, erro.message);
      } finally {
        Formulario.ocupado(form, false);
      }
    });
  }

  #ligarServicos(container) {
    const form = container.querySelector('#form-servico');
    const alerta = container.querySelector('[data-alerta-servico]');
    const mostrarAlerta = (texto = '') => {
      alerta.textContent = texto;
      alerta.hidden = !texto;
    };

    this.ouvir(form, 'submit', async (evento) => {
      evento.preventDefault();
      mostrarAlerta();
      const dados = Formulario.valores(form);
      const erros = Validador.servico(dados);
      Formulario.mostrarErros(form, erros);
      if (Object.keys(erros).length > 0) return;

      Formulario.ocupado(form, true, 'Adicionando...');
      try {
        const servico = await this.contexto.servicos.prestadores.adicionarServico(dados);
        this.prestador.servicos.push(servico);
        this.#desenharServicos();
        form.reset();
        form.querySelector('#servico-titulo').focus();
        this.contexto.aviso('Serviço adicionado.');
      } catch (erro) {
        if (!this.ativa) return;
        if (erro.campos) Formulario.mostrarErros(form, erro.campos);
        mostrarAlerta(erro.message);
      } finally {
        Formulario.ocupado(form, false);
      }
    });

    this.ouvir(container.querySelector('#lista-servicos'), 'click', async (evento) => {
      const botao = evento.target.closest('[data-remover]');
      if (!botao) return;
      botao.disabled = true;
      try {
        await this.contexto.servicos.prestadores.removerServico(botao.dataset.remover);
        this.prestador.servicos = this.prestador.servicos.filter((s) => s.id !== botao.dataset.remover);
        this.#desenharServicos();
        this.contexto.aviso('Serviço removido.');
      } catch (erro) {
        if (!this.ativa) return;
        botao.disabled = false;
        mostrarAlerta(erro.message);
      }
    });
  }

  // ---------- cliente ----------

  #montarCliente(container) {
    const u = this.usuario;
    desenhar(container, html`<div class="conteudo-pagina">
      <div class="cabecalho-pagina">
        <h1>Minha conta</h1>
        <p>Você não precisa de conta para buscar profissionais. Nas próximas versões, esta área vai mostrar suas solicitações.</p>
      </div>
      <form class="painel pilha" id="form-conta" novalidate>
        <h2>Meus dados</h2>
        ${Formulario.campo({ prefixo: 'conta', nome: 'nome', rotulo: 'Nome', valor: u.nome, atributos: { maxlength: 150 } })}
        <div class="campo"><label for="conta-email">E-mail</label><input id="conta-email" value="${u.email}" disabled></div>
        ${Formulario.campo({ prefixo: 'conta', nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', valor: Formatar.telefone(u.telefone), atributos: { inputmode: 'tel', placeholder: '(11) 90000-0000' } })}
        <div class="alerta" data-alerta role="alert" hidden></div>
        <div><button class="botao botao-principal" type="submit">Salvar dados</button></div>
      </form>
    </div>`);

    const form = container.querySelector('#form-conta');
    this.ouvir(form, 'submit', async (evento) => {
      evento.preventDefault();
      Formulario.alerta(form);
      const dados = Formulario.valores(form);
      const erros = Validador.conta(dados);
      Formulario.mostrarErros(form, erros);
      if (Object.keys(erros).length > 0) return;

      Formulario.ocupado(form, true, 'Salvando...');
      try {
        await this.contexto.servicos.usuarios.atualizarDados(dados);
        this.contexto.aviso('Dados salvos.');
      } catch (erro) {
        if (!this.ativa) return;
        if (erro.campos) Formulario.mostrarErros(form, erro.campos);
        Formulario.alerta(form, erro.message);
      } finally {
        Formulario.ocupado(form, false);
      }
    });
  }
}
