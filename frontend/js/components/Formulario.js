import { html, bruto, escapar } from '../utils/dom.js';

/**
 * Ajudantes de formulário: gera campos com rótulo e área de erro, lê os valores
 * e mostra mensagens de erro por campo (vindas do Validador ou da API).
 */
export class Formulario {
  static #atributos(extras = {}) {
    return bruto(Object.entries(extras)
      .map(([nome, valor]) => (valor === true ? nome : `${nome}="${escapar(valor)}"`))
      .join(' '));
  }

  static campo({ prefixo, nome, rotulo, tipo = 'text', valor = '', dica = '', atributos = {} }) {
    const id = `${prefixo}-${nome}`;
    return html`<div class="campo">
      <label for="${id}">${rotulo}</label>
      <input id="${id}" name="${nome}" type="${tipo}" value="${valor}" aria-describedby="${id}-erro" ${Formulario.#atributos(atributos)}>
      ${dica ? html`<span class="dica">${dica}</span>` : ''}
      <div class="erro-campo" id="${id}-erro" data-erro="${nome}" role="alert"></div>
    </div>`;
  }

  static areaTexto({ prefixo, nome, rotulo, valor = '', dica = '', atributos = {} }) {
    const id = `${prefixo}-${nome}`;
    return html`<div class="campo">
      <label for="${id}">${rotulo}</label>
      <textarea id="${id}" name="${nome}" aria-describedby="${id}-erro" ${Formulario.#atributos(atributos)}>${valor}</textarea>
      ${dica ? html`<span class="dica">${dica}</span>` : ''}
      <div class="erro-campo" id="${id}-erro" data-erro="${nome}" role="alert"></div>
    </div>`;
  }

  /** opcoes: [{ valor, rotulo }] */
  static selecao({ prefixo, nome, rotulo, opcoes, valor = '' }) {
    const id = `${prefixo}-${nome}`;
    return html`<div class="campo">
      <label for="${id}">${rotulo}</label>
      <select id="${id}" name="${nome}" aria-describedby="${id}-erro">
        ${opcoes.map((o) => html`<option value="${o.valor}" ${o.valor === valor ? html`selected` : ''}>${o.rotulo}</option>`)}
      </select>
      <div class="erro-campo" id="${id}-erro" data-erro="${nome}" role="alert"></div>
    </div>`;
  }

  static valores(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  /** Mostra uma mensagem em cada campo com erro e leva o foco ao primeiro. */
  static mostrarErros(form, erros = {}) {
    form.querySelectorAll('[data-erro]').forEach((el) => {
      el.textContent = erros[el.dataset.erro] ?? '';
    });
    form.querySelectorAll('[name]').forEach((campo) => {
      if (erros[campo.name]) campo.setAttribute('aria-invalid', 'true');
      else campo.removeAttribute('aria-invalid');
    });
    form.querySelector('[aria-invalid="true"]')?.focus();
  }

  /** Mensagem geral do formulário (erro de login, servidor fora do ar...). */
  static alerta(form, mensagem = '') {
    const el = form.querySelector('[data-alerta]');
    if (!el) return;
    el.textContent = mensagem;
    el.hidden = !mensagem;
  }

  static ocupado(form, ocupado, rotuloOcupado = 'Enviando...') {
    const botao = form.querySelector('button[type="submit"]');
    if (!botao) return;
    if (ocupado) {
      botao.dataset.rotulo = botao.textContent;
      botao.textContent = rotuloOcupado;
    } else if (botao.dataset.rotulo) {
      botao.textContent = botao.dataset.rotulo;
    }
    botao.disabled = ocupado;
  }
}
