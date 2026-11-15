const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export class Formatar {
  static moeda(valor) {
    return formatadorMoeda.format(valor);
  }

  /** "Marcos Almeida" -> "MA" */
  static iniciais(nome) {
    return String(nome).trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }

  /** "19900000001" -> "(19) 90000-0001" */
  static telefone(digitos) {
    const d = String(digitos ?? '').replace(/\D/g, '');
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }

  static anosDeExperiencia(anos) {
    if (!anos) return '';
    return anos === 1 ? '1 ano de experiência' : `${anos} anos de experiência`;
  }

  /** Link para abrir uma conversa no WhatsApp já com uma mensagem inicial. */
  static linkWhatsapp(prestador) {
    const digitos = String(prestador.telefone).replace(/\D/g, '');
    const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
    const primeiroNome = prestador.nome.split(' ')[0];
    const texto = `Olá, ${primeiroNome}! Encontrei seu perfil no Bico do Dia e preciso de um serviço de ${prestador.categoria.nome.toLowerCase()}.`;
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }
}
