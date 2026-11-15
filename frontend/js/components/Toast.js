/** Aviso rápido no rodapé da tela ("Perfil salvo."). */
export class Toast {
  constructor(elemento, duracao = 2800) {
    this.elemento = elemento;
    this.duracao = duracao;
    this.temporizador = null;
  }

  mostrar(texto) {
    this.elemento.textContent = texto;
    this.elemento.classList.add('visivel');
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.elemento.classList.remove('visivel'), this.duracao);
  }
}
