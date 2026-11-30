import { NextResponse } from "next/server";
import { ASSISTENTE, linkWhatsapp } from "@/lib/assistente/config";
import { validarConversa } from "@/lib/assistente/conversa";
import { escolherPecas, lerPedido, listarParaPrompt, type PecaVitrine } from "@/lib/assistente/pecas";
import { buscarPecasAtivas, chamarGemini, criarLimite, ipDaRequisicao, lerArquivosPrompt, MODELO_PADRAO, montarPrompt } from "@/lib/assistente/servidor";

/**
 * POST /api/assistente: uma resposta da assistente virtual.
 *
 * Esta rota é do próprio Next.js. Ela tem prioridade sobre o rewrite de /api/* do next.config.ts,
 * porque os rewrites que vêm numa lista simples só valem depois das rotas do app.
 *
 * Corpo: { mensagens: [{ papel: "usuario" | "assistente", texto }] }  →  { resposta, semModelo? }
 * Sem GEMINI_API_KEY, ou se o modelo falhar, responde 200 com uma mensagem que leva ao WhatsApp:
 * o chat nunca quebra o site.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limite = criarLimite({ max: 15, janelaMs: 60_000 });
const MAX_CORPO = 20_000; // bytes: 12 mensagens de até 600 caracteres cabem com folga

let avisouSemChave = false;

const respostaSemModelo = () =>
  NextResponse.json({
    resposta: `Não consigo responder agora. Fala com a nossa equipe pelo WhatsApp: [${ASSISTENTE.whatsapp.exibicao}](${linkWhatsapp()}). Atendimento de segunda a sexta, das 9h às 18h.`,
    semModelo: true,
  });

export async function POST(requisicao: Request) {
  const espera = limite.registrar(ipDaRequisicao(requisicao.headers));
  if (espera) {
    return NextResponse.json({ erro: ASSISTENTE.textos.limite }, { status: 429, headers: { "Retry-After": String(espera) } });
  }

  const bruto = await requisicao.text();
  if (bruto.length > MAX_CORPO) return NextResponse.json({ erro: "conversa grande demais." }, { status: 413 });
  let corpo: unknown;
  try {
    corpo = JSON.parse(bruto);
  } catch {
    return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
  }
  const conversa = validarConversa(corpo, ASSISTENTE.limites.mensagens, ASSISTENTE.limites.caracteres);
  if (!conversa.ok) return NextResponse.json({ erro: conversa.erro }, { status: 400 });

  const chave = process.env.GEMINI_API_KEY?.trim();
  if (!chave) {
    if (!avisouSemChave) console.warn("[assistente] GEMINI_API_KEY não definida: o chat responde só com o WhatsApp.");
    avisouSemChave = true;
    return respostaSemModelo();
  }

  try {
    const { prompt, base } = await lerArquivosPrompt();
    const pecas = await pecasParaConversa(conversa.mensagens.filter((m) => m.papel === "usuario").map((m) => m.texto));
    const sistema = montarPrompt(prompt, base, pecas, ASSISTENTE);
    const resposta = await chamarGemini({ chave, modelo: process.env.GEMINI_MODELO?.trim() || MODELO_PADRAO, sistema, mensagens: conversa.mensagens });
    return NextResponse.json({ resposta });
  } catch (erro) {
    // só o motivo vai para o log: nem a conversa nem a chave
    console.error("[assistente] sem resposta do modelo:", erro instanceof Error ? erro.message : erro);
    return respostaSemModelo();
  }
}

/**
 * Peças para o prompt, a partir da última mensagem da pessoa. Se ela não falar de peças ("e no
 * tamanho M?"), junta com a mensagem anterior. Se o catálogo não responder, o chat segue sem peças.
 */
async function pecasParaConversa(textosDaPessoa: string[]): Promise<string> {
  let pedido = lerPedido(textosDaPessoa.at(-1) ?? "");
  if (!pedido.palavras.length && textosDaPessoa.length > 1) pedido = lerPedido(textosDaPessoa.slice(-2).join(" "));
  let todas: PecaVitrine[];
  try {
    todas = await buscarPecasAtivas();
  } catch (erro) {
    console.error("[assistente] catálogo indisponível:", erro instanceof Error ? erro.message : erro);
    return "(a vitrine não respondeu agora: sugira procurar em /catalogo)";
  }
  return listarParaPrompt(escolherPecas(todas, pedido));
}
