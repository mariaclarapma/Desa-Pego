/**
 * Configuração da assistente virtual. Tudo o que muda de uma plataforma para outra fica aqui:
 * para reaproveitar o chat em outro site, copie src/lib/assistente e src/components/assistente
 * e troque só este arquivo (e o prompt em docs/assistente).
 */

export interface ConfigAssistente {
  /** Nome da assistente, mostrado no cabeçalho e nos textos. */
  nome: string;
  /** Uma linha abaixo do nome, no cabeçalho do chat. */
  descricao: string;
  /** Imagem do avatar redondo (em frontend/public). Decorativa: o nome aparece ao lado. */
  avatar: string;
  /** Rota do servidor que conversa com o modelo. */
  rotaApi: string;
  /** O chat não aparece em caminhos que começam com estes prefixos. */
  esconderEm: string[];
  /** Chave do localStorage que lembra que o balão já foi fechado. */
  chaveBalao: string;
  whatsapp: {
    /** Como o número aparece na tela e no prompt. */
    exibicao: string;
    /** Só dígitos, com DDI e DDD (para o link wa.me). */
    digitos: string;
    /** Mensagem que já vem escrita quando a pessoa abre o WhatsApp. */
    mensagem: string;
  };
  textos: {
    balao: string;
    abrir: string;
    fechar: string;
    fecharBalao: string;
    boasVindas: string;
    rotuloCampo: string;
    placeholder: string;
    enviar: string;
    digitando: string;
    falarComPessoa: string;
    sugestoesTitulo: string;
    erro: string;
    limite: string;
  };
  /** Perguntas clicáveis mostradas antes da primeira mensagem (até 3). */
  sugestoes: string[];
  limites: {
    /** Mensagens da conversa enviadas ao servidor (as mais recentes). */
    mensagens: number;
    /** Caracteres de cada mensagem da pessoa. */
    caracteres: number;
  };
}

// O número abaixo é FICTÍCIO: troque pelo WhatsApp real do suporte antes de publicar.
export const ASSISTENTE: ConfigAssistente = {
  nome: "Lucy",
  descricao: "assistente do desaPego",
  // ilustração da Lucy, desenhada para o desaPego (SVG: nítida em qualquer tamanho)
  avatar: "/assistente/lucy.svg",
  rotaApi: "/api/assistente",
  esconderEm: ["/admin"],
  chaveBalao: "desapego:assistente:balao-fechado",
  whatsapp: {
    exibicao: "(61) 99999-0000",
    digitos: "5561999990000",
    mensagem: "Oi! Vim do site do desaPego e preciso de ajuda.",
  },
  textos: {
    balao: "Qualquer dúvida, fala comigo!",
    abrir: "abrir o chat com a assistente",
    fechar: "fechar o chat",
    fecharBalao: "fechar o aviso do chat",
    boasVindas:
      "Oi! Eu sou a Lucy, assistente do desaPego. Posso te ajudar com cadastro, anúncios, sacola, pedidos e carteira, e também a achar peças na vitrine. Não envie senha, CPF nem dados de cartão aqui.",
    rotuloCampo: "sua mensagem",
    placeholder: "escreva sua dúvida…",
    enviar: "enviar",
    digitando: "digitando…",
    // só aparece quando a assistente não sabe responder (marcador [[FALAR_COM_PESSOA]] na resposta)
    falarComPessoa: "falar com uma pessoa no WhatsApp",
    sugestoesTitulo: "sugestões",
    erro: "não consegui responder agora. tente de novo daqui a pouco ou fale com a equipe pelo WhatsApp.",
    limite: "muitas mensagens seguidas. espere um minuto e tente de novo, ou fale com a equipe pelo WhatsApp.",
  },
  sugestoes: ["Como eu anuncio uma peça?", "Tem jaqueta jeans tamanho M até R$ 100?", "Como funciona a reserva na sacola?"],
  limites: { mensagens: 12, caracteres: 600 },
};

/** Link do WhatsApp com a mensagem já preenchida. */
export function linkWhatsapp(config: Pick<ConfigAssistente, "whatsapp"> = ASSISTENTE) {
  return `https://wa.me/${config.whatsapp.digitos}?text=${encodeURIComponent(config.whatsapp.mensagem)}`;
}
