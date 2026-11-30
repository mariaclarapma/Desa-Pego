/** Uma mensagem do chat. "usuario" é a pessoa; "assistente" é a resposta do modelo. */
export interface Mensagem {
  papel: "usuario" | "assistente";
  texto: string;
  /** Só na tela: a assistente pediu para mostrar o botão do WhatsApp nesta resposta. Não vai para o servidor. */
  encaminhar?: boolean;
}

/** Respostas do modelo que voltam na conversa também têm limite, para ninguém mandar um texto enorme. */
const MAX_RESPOSTA = 4000;

export type ResultadoConversa = { ok: true; mensagens: Mensagem[] } | { ok: false; erro: string };

/**
 * Confere a conversa que o navegador mandou: lista de mensagens com papel e texto, até `maxMensagens`,
 * cada mensagem da pessoa com até `maxCaracteres`, e a última precisa ser da pessoa.
 */
export function validarConversa(corpo: unknown, maxMensagens: number, maxCaracteres: number): ResultadoConversa {
  const lista = (corpo as { mensagens?: unknown } | null)?.mensagens;
  if (!Array.isArray(lista) || lista.length === 0) return { ok: false, erro: "envie a conversa em `mensagens`." };
  if (lista.length > maxMensagens) return { ok: false, erro: `a conversa pode ter até ${maxMensagens} mensagens.` };

  const mensagens: Mensagem[] = [];
  for (const item of lista) {
    const { papel, texto } = (item ?? {}) as Partial<Mensagem>;
    if ((papel !== "usuario" && papel !== "assistente") || typeof texto !== "string") {
      return { ok: false, erro: "cada mensagem precisa de `papel` (usuario ou assistente) e `texto`." };
    }
    const limpo = texto.trim();
    if (!limpo) return { ok: false, erro: "mensagem vazia." };
    const max = papel === "usuario" ? maxCaracteres : MAX_RESPOSTA;
    if (limpo.length > max) return { ok: false, erro: `cada mensagem pode ter até ${max} caracteres.` };
    mensagens.push({ papel, texto: limpo });
  }
  if (mensagens.at(-1)!.papel !== "usuario") return { ok: false, erro: "a última mensagem precisa ser da pessoa." };
  return { ok: true, mensagens };
}
