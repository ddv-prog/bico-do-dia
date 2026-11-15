import { Pagina } from '../core/Pagina.js';
import { Estados } from '../components/Estados.js';
import { ListaServicos } from '../components/ListaServicos.js';
import { Formatar } from '../utils/formatar.js';
import { html, desenhar } from '../utils/dom.js';

/** Tela 2: perfil público de um prestador, com serviços, valores e botão de WhatsApp. */
export class PerfilPrestadorPage extends Pagina {
  nome = '';

  get titulo() {
    return this.nome || 'Perfil do profissional';
  }

  async montar(container) {
    desenhar(container, html`<div class="conteudo-pagina">${Estados.carregando('Carregando o perfil...')}</div>`);

    try {
      const prestador = await this.contexto.servicos.prestadores.obter(this.parametros.id);
      if (!this.ativa) return;
      this.nome = prestador.nome;
      document.title = `${prestador.nome} | Bico do Dia`;
      desenhar(container, this.#html(prestador));
      this.#ligarCopiar(container, prestador);
    } catch (erro) {
      if (!this.ativa) return;
      const voltar = html`<a class="botao botao-contorno" href="#/busca">Voltar à busca</a>`;
      desenhar(container, html`<div class="conteudo-pagina">${erro.status === 404
        ? Estados.vazio('Perfil não encontrado', 'Esse profissional não existe mais ou está indisponível.', voltar)
        : Estados.erro(erro.message)}</div>`);
      this.ouvir(container, 'click', (evento) => {
        if (evento.target.closest('[data-tentar-novamente]')) this.montar(container);
      });
    }
  }

  #html(p) {
    const experiencia = Formatar.anosDeExperiencia(p.experienciaAnos);
    return html`<div class="conteudo-pagina">
      <a class="voltar" href="#/busca">← Voltar aos resultados</a>
      <div class="perfil">
        <div>
          <div class="perfil-topo">
            <span class="avatar avatar-grande" aria-hidden="true">${Formatar.iniciais(p.nome)}</span>
            <div>
              <h1>${p.nome}</h1>
              <p class="meta"><span class="etiqueta">${p.categoria.nome}</span>
                &nbsp;${p.cidade}, ${p.uf}${experiencia ? ` · ${experiencia}` : ''}</p>
            </div>
          </div>
          <section class="bloco"><h2>Sobre</h2><p>${p.descricao || 'Sem descrição.'}</p></section>
          <section class="bloco">
            <h2>Serviços e valores</h2>
            ${p.servicos.length > 0
              ? ListaServicos.publica(p.servicos)
              : html`<p>Este profissional ainda não listou serviços. Combine os valores pelo WhatsApp.</p>`}
            <p class="dica">Valores de referência. O preço final é combinado com o profissional.</p>
          </section>
        </div>
        <aside class="contato" aria-label="Contato">
          <h2>Falar com ${p.nome.split(' ')[0]}</h2>
          <a class="botao botao-whatsapp" href="${Formatar.linkWhatsapp(p)}" target="_blank" rel="noopener noreferrer">Chamar no WhatsApp</a>
          <div class="telefone"><span id="telefone-texto">${Formatar.telefone(p.telefone)}</span>
            <button class="botao botao-discreto botao-pequeno" type="button" data-copiar>Copiar</button></div>
        </aside>
      </div>
    </div>`;
  }

  #ligarCopiar(container, prestador) {
    this.ouvir(container, 'click', async (evento) => {
      if (!evento.target.closest('[data-copiar]')) return;
      const texto = Formatar.telefone(prestador.telefone);
      try {
        await navigator.clipboard.writeText(texto);
        this.contexto.aviso('Telefone copiado.');
      } catch {
        // Sem permissão para copiar: seleciona o número para a pessoa copiar com Ctrl+C.
        const alvo = container.querySelector('#telefone-texto');
        const faixa = document.createRange();
        faixa.selectNodeContents(alvo);
        const selecao = window.getSelection();
        selecao.removeAllRanges();
        selecao.addRange(faixa);
        this.contexto.aviso('Telefone selecionado. Copie com Ctrl+C.');
      }
    });
  }
}
