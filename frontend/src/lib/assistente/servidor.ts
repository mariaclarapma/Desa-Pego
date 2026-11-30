import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Mensagem } from "./conversa";
import type { PecaVitrine } from "./pecas";

/**
 * Peças do servidor da assistente (só para a rota /api/assistente: nunca importe no navegador).
 * A chave do Gemini é lida aqui, do ambiente do servidor, e não vai para o navegador.
 */

// ---------------------------------------------------------------- limite por IP

/** Limite por IP numa janela fixa, em memória (como o resto do projeto, que roda numa instância só). */
export function criarLimite({ max, janelaMs }: { max: number; janelaMs: number }) {
  const contagens = new Map<string, { inicio: number; total: number }>();
  return {
    /** Conta a requisição. Devolve em quantos segundos libera, ou 0 se pode seguir. */
    registrar(ip: string, agora = Date.now()): number {
      // limpeza de tempos em tempos, para o mapa não crescer sem fim
      if (contagens.size > 5000) for (const [k, v] of contagens) if (agora - v.inicio >= janelaMs) contagens.delete(k);
      const atual = contagens.get(ip);
      if (!atual || agora - atual.inicio >= janelaMs) {
        contagens.set(ip, { inicio: agora, total: 1 });
        return 0;
      }
      atual.total += 1;
      return atual.total > max ? Math.ceil((atual.inicio + janelaMs - agora) / 1000) : 0;
    },
  };
}

/**
 * IP de quem chamou. Atrás do proxy (Render), o último item do X-Forwarded-For é o que o proxy
 * viu; os anteriores vêm do próprio navegador e podem ser inventados.
 */
export function ipDaRequisicao(cabecalhos: Headers): string {
  const encaminhado = cabecalhos.get("x-forwarded-for");
  const ultimo = encaminhado?.split(",").map((s) => s.trim()).filter(Boolean).at(-1);
  return ultimo || cabecalhos.get("x-real-ip") || "local";
}

// ---------------------------------------------------------------- prompt

export interface ArquivosPrompt {
  /** Pasta com o prompt e a base. Padrão: docs/assistente, na raiz do repositório. */
  pasta: string;
  prompt: string;
  base: string;
}

export const ARQUIVOS_PROMPT: ArquivosPrompt = {
  pasta: process.env.ASSISTENTE_PASTA ?? resolve(process.cwd(), "..", "docs", "assistente"),
  prompt: "prompt-sistema.md",
  base: "base-conhecimento.md",
};

/** O prompt fica no primeiro bloco ```text do arquivo; sem bloco, vale o arquivo inteiro. */
export function extrairPrompt(markdown: string): string {
  const bloco = markdown.match(/```text\r?\n([\s\S]*?)\r?\n```/);
  return (bloco ? bloco[1] : markdown).trim();
}

/** A base vai sem os comentários HTML (anotações para quem mantém o arquivo). */
export const limparBase = (markdown: string) => markdown.replace(/<!--[\s\S]*?-->/g, "").trim();

let cache: { chave: string; prompt: string; base: string } | null = null;

/** Lê o prompt e a base uma vez (os arquivos só mudam com um novo deploy). */
export async function lerArquivosPrompt(arquivos: ArquivosPrompt = ARQUIVOS_PROMPT) {
  const chave = `${arquivos.pasta}|${arquivos.prompt}|${arquivos.base}`;
  if (cache?.chave !== chave) {
    const [prompt, base] = await Promise.all([
      readFile(resolve(arquivos.pasta, arquivos.prompt), "utf8"),
      readFile(resolve(arquivos.pasta, arquivos.base), "utf8"),
    ]);
    cache = { chave, prompt: extrairPrompt(prompt), base: limparBase(base) };
  }
  return cache;
}

/**
 * Monta o prompt de sistema: a base entra em {{contexto}} e as peças em {{pecas}}. O nome da pessoa
 * não é enviado ao modelo (privacidade), e o histórico vai como conversa, não no prompt.
 * O WhatsApp do suporte também não entra: o modelo pede o encaminhamento com MARCADOR_PESSOA e o chat
 * mostra o botão. Assim ele não tem como escrever um número errado.
 */
export function montarPrompt(modelo: string, base: string, pecas: string): string {
  const valores: Record<string, string> = {
    contexto: base,
    pecas,
    historico: "(a conversa vem logo depois destas instruções)",
    nome_usuario: "",
  };
  return modelo.replace(/\{\{\s*(\w+)\s*\}\}/g, (marcador, nome: string) => valores[nome] ?? marcador);
}

/** Marcador que o modelo escreve quando não sabe responder ou o caso precisa da equipe (prompt-sistema.md). */
export const MARCADOR_PESSOA = "[[FALAR_COM_PESSOA]]";

/**
 * Tira o marcador do texto e diz se a pessoa deve ver o botão do WhatsApp. Aceita pequenas variações
 * ([[ falar_com_pessoa ]]). Se sobrar só o marcador, vale um texto padrão.
 */
export function separarEncaminhamento(texto: string): { texto: string; encaminhar: boolean } {
  const marcador = /\[\[\s*falar_com_pessoa\s*\]\]/gi;
  const encaminhar = marcador.test(texto);
  const limpo = texto.replace(marcador, "").replace(/\n{3,}/g, "\n\n").trim();
  return { texto: limpo || "Essa eu não sei responder com certeza. A nossa equipe pode te ajudar.", encaminhar };
}

// ---------------------------------------------------------------- catálogo

const POR_PAGINA = 48;
const PAGINAS = 4;
let vitrine: { em: number; pecas: PecaVitrine[] } | null = null;

/**
 * Peças ativas do catálogo (GET /pecas, que já não devolve as vendidas, pausadas nem ocultas).
 * Fica 60 s em memória, para várias mensagens seguidas não repetirem a consulta.
 */
export async function buscarPecasAtivas(agora = Date.now(), base = process.env.CATALOGO_API_URL ?? "http://localhost:3001"): Promise<PecaVitrine[]> {
  if (vitrine && agora - vitrine.em < 60_000) return vitrine.pecas;
  const pecas: PecaVitrine[] = [];
  for (let pagina = 1; pagina <= PAGINAS; pagina++) {
    const resposta = await fetch(`${base}/pecas?porPagina=${POR_PAGINA}&pagina=${pagina}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!resposta.ok) throw new Error(`catálogo respondeu ${resposta.status}`);
    const { itens, total } = (await resposta.json()) as { itens: PecaVitrine[]; total: number };
    pecas.push(...itens);
    if (pecas.length >= total || itens.length < POR_PAGINA) break;
  }
  vitrine = { em: agora, pecas };
  return pecas;
}

/** Só para os testes: esquece as peças e os arquivos guardados. */
export function limparCaches() {
  vitrine = null;
  cache = null;
}

// ---------------------------------------------------------------- Gemini

/**
 * Modelos tentados em ordem: se um estiver sobrecarregado (503), sem cota (429) ou indisponível para a
 * conta (404), vai para o próximo. O Google aposenta modelos para contas novas (o gemini-2.5-flash, por
 * exemplo), então vale conferir de tempos em tempos (docs/ASSISTENTE.md).
 */
export const MODELOS_PADRAO = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"];

/** GEMINI_MODELO aceita um modelo ou uma lista separada por vírgula. Vazio = MODELOS_PADRAO. */
export function lerModelos(valor: string | undefined): string[] {
  const modelos = (valor ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  if (modelos.some((m) => !/^[\w.-]+$/.test(m))) throw new Error("GEMINI_MODELO inválido.");
  return modelos.length ? modelos : MODELOS_PADRAO;
}

/** Erro do Gemini com o status HTTP, para decidir se vale tentar outro modelo. */
export class ErroGemini extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Status em que outro modelo pode dar certo: indisponível para a conta, sem cota ou sobrecarregado. */
const TENTAR_OUTRO = new Set([404, 429, 500, 503]);

/**
 * Chama o Gemini (API REST generateContent) com o prompt de sistema e a conversa, tentando os modelos
 * em ordem. Devolve o texto da resposta, ou lança o último erro.
 */
export async function chamarGemini({
  chave,
  modelos = MODELOS_PADRAO,
  sistema,
  mensagens,
}: {
  chave: string;
  modelos?: string[];
  sistema: string;
  mensagens: Mensagem[];
}): Promise<string> {
  let ultimoErro: unknown = new Error("nenhum modelo configurado.");
  for (const modelo of modelos) {
    try {
      return await chamarModelo(chave, modelo, sistema, mensagens);
    } catch (erro) {
      ultimoErro = erro;
      if (!(erro instanceof ErroGemini && TENTAR_OUTRO.has(erro.status))) throw erro;
      console.warn(`[assistente] ${modelo} respondeu ${erro.status}: tentando o próximo modelo.`);
    }
  }
  throw ultimoErro;
}

async function chamarModelo(chave: string, modelo: string, sistema: string, mensagens: Mensagem[]): Promise<string> {
  const resposta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: "POST",
    // a chave vai no cabeçalho, e não na URL, para não aparecer em logs de endereço
    headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistema }] },
      contents: mensagens.map((m) => ({ role: m.papel === "usuario" ? "user" : "model", parts: [{ text: m.texto }] })),
      // sem thinkingConfig: os modelos novos recusam o thinkingBudget (erro 400). O limite é folgado porque,
      // nos modelos que "pensam", o raciocínio também conta nos tokens de saída.
      // temperatura baixa: respostas de atendimento presas ao contexto, com menos "criatividade" (alucinação)
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!resposta.ok) throw new ErroGemini(resposta.status, `Gemini (${modelo}) respondeu ${resposta.status}`);
  const dados = (await resposta.json()) as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] };
  const texto = dados.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!texto) throw new Error(`Gemini (${modelo}) sem texto (${dados.candidates?.[0]?.finishReason ?? "sem candidato"})`);
  return texto;
}
