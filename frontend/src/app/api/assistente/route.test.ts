// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { limparCaches } from "@/lib/assistente/servidor";
import { POST } from "./route";

const PECAS = [
  { id: "jaqueta-m", titulo: "Jaqueta jeans azul", categoria: "feminino", tamanho: "M", condicao: "otimo_estado", precoCentavos: 8990, status: "disponivel", reservadaAte: null },
  { id: "jaqueta-vendida", titulo: "Jaqueta jeans vintage", categoria: "feminino", tamanho: "M", condicao: "bom_estado", precoCentavos: 7000, status: "vendida", reservadaAte: null },
];

let ip = 0;
/** Cada teste usa um IP diferente, para o limite por IP de um teste não atrapalhar o outro. */
function pedir(corpo: unknown, mesmoIp?: string) {
  return POST(
    new Request("http://localhost/api/assistente", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": `1.1.1.1, ${mesmoIp ?? `10.0.0.${++ip}`}` },
      body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
    }),
  );
}
const conversa = (texto: string) => ({ mensagens: [{ papel: "usuario", texto }] });

type Chamada = { url: string; init?: RequestInit };
let chamadas: Chamada[];
let respostaGemini: () => Response;
let catalogoFora: boolean;

beforeEach(() => {
  limparCaches();
  chamadas = [];
  catalogoFora = false;
  respostaGemini = () => Response.json({ candidates: [{ content: { parts: [{ text: "Achei a [Jaqueta jeans azul](/peca/jaqueta-m)!" }] } }] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      chamadas.push({ url: String(url), init });
      if (String(url).includes("generativelanguage.googleapis.com")) return respostaGemini();
      if (catalogoFora) return new Response("fora", { status: 503 });
      return Response.json({ itens: PECAS, total: PECAS.length });
    }),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  process.env.GEMINI_API_KEY = "chave-de-teste";
  delete process.env.GEMINI_MODELO;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.GEMINI_API_KEY;
});

const chamadaGemini = () => chamadas.find((c) => c.url.includes("generativelanguage"))!;
const corpoGemini = () => JSON.parse(String(chamadaGemini().init!.body));

describe("POST /api/assistente", () => {
  it("monta o prompt com a base e as peças (sem as vendidas) e devolve a resposta do Gemini", async () => {
    const res = await pedir(conversa("tem jaqueta jeans tamanho M?"));
    expect(res.status).toBe(200);
    // resposta respondida: sem botão do WhatsApp
    expect(await res.json()).toEqual({ resposta: "Achei a [Jaqueta jeans azul](/peca/jaqueta-m)!", encaminhar: false });

    const { url, init } = chamadaGemini();
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    // a chave vai no cabeçalho, e não na URL
    expect((init!.headers as Record<string, string>)["x-goog-api-key"]).toBe("chave-de-teste");
    expect(url).not.toContain("chave-de-teste");

    const { systemInstruction, contents } = corpoGemini();
    const sistema: string = systemInstruction.parts[0].text;
    expect(sistema).toContain("/peca/jaqueta-m");
    expect(sistema).not.toContain("jaqueta-vendida");
    expect(sistema).toContain("O site está em demonstração"); // a base de conhecimento entrou
    // o modelo não recebe o número do suporte (não tem como inventar um): ele pede o botão pelo marcador
    expect(sistema).not.toMatch(/99999|wa\.me/);
    expect(sistema).toContain("[[FALAR_COM_PESSOA]]");
    expect(sistema).toContain("Você é a Lucy");
    expect(sistema).not.toMatch(/\{\{\s*\w+\s*\}\}/); // nenhum marcador ficou para trás
    expect(contents).toEqual([{ role: "user", parts: [{ text: "tem jaqueta jeans tamanho M?" }] }]);
  });

  it("usa o modelo de GEMINI_MODELO", async () => {
    process.env.GEMINI_MODELO = "gemini-3.8-flash";
    await pedir(conversa("oi"));
    expect(chamadaGemini().url).toContain("/models/gemini-3.8-flash:generateContent");
  });

  it("modelo sobrecarregado (503) ou indisponível (404): tenta o próximo da lista", async () => {
    process.env.GEMINI_MODELO = "modelo-a, modelo-b, modelo-c";
    const respostas = [new Response("cheio", { status: 503 }), new Response("sumiu", { status: 404 })];
    respostaGemini = () => respostas.shift() ?? Response.json({ candidates: [{ content: { parts: [{ text: "oi do c" }] } }] });
    const res = await pedir(conversa("oi"));
    expect(await res.json()).toEqual({ resposta: "oi do c", encaminhar: false });
    const modelos = chamadas.filter((c) => c.url.includes("generativelanguage")).map((c) => c.url.match(/models\/([^:]+):/)![1]);
    expect(modelos).toEqual(["modelo-a", "modelo-b", "modelo-c"]);
  });

  it("erro que outro modelo não resolve (400) não tenta os próximos", async () => {
    process.env.GEMINI_MODELO = "modelo-a,modelo-b";
    respostaGemini = () => new Response("pedido inválido", { status: 400 });
    const res = await pedir(conversa("oi"));
    expect((await res.json()).semModelo).toBe(true);
    expect(chamadas.filter((c) => c.url.includes("generativelanguage"))).toHaveLength(1);
  });

  it("o marcador [[FALAR_COM_PESSOA]] vira encaminhar: true e sai do texto", async () => {
    respostaGemini = () =>
      Response.json({ candidates: [{ content: { parts: [{ text: "Essa eu não sei responder. A equipe pode te ajudar.\n\n[[FALAR_COM_PESSOA]]" }] } }] });
    const res = await pedir(conversa("vocês entregam no exterior?"));
    expect(await res.json()).toEqual({ resposta: "Essa eu não sei responder. A equipe pode te ajudar.", encaminhar: true });
  });

  it("sem GEMINI_API_KEY responde 200 pedindo o botão do WhatsApp, sem chamar ninguém", async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await pedir(conversa("oi"));
    expect(res.status).toBe(200);
    const corpo = await res.json();
    expect(corpo).toMatchObject({ semModelo: true, encaminhar: true });
    expect(corpo.resposta).not.toMatch(/wa\.me|99999/); // o número fica só no botão
    expect(chamadas).toEqual([]);
  });

  it("se o Gemini falhar, responde 200 pedindo o botão do WhatsApp (o site não quebra)", async () => {
    respostaGemini = () => new Response("erro", { status: 500 });
    const res = await pedir(conversa("oi"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ semModelo: true, encaminhar: true });
  });

  it("se o catálogo estiver fora, a conversa segue sem peças", async () => {
    catalogoFora = true;
    const res = await pedir(conversa("tem bolsa?"));
    expect(res.status).toBe(200);
    expect(corpoGemini().systemInstruction.parts[0].text).toContain("a vitrine não respondeu agora");
  });

  it("valida a conversa: JSON inválido, mensagem grande e mais de 12 mensagens dão 400", async () => {
    expect((await pedir("{quebrado")).status).toBe(400);
    expect((await pedir(conversa("x".repeat(601)))).status).toBe(400);
    const longa = { mensagens: Array.from({ length: 13 }, (_, i) => ({ papel: i % 2 ? "assistente" : "usuario", texto: "oi" })) };
    expect((await pedir(longa)).status).toBe(400);
    expect(chamadas).toEqual([]);
  });

  it("limita a 15 mensagens por minuto por IP (o IP é o último do X-Forwarded-For)", async () => {
    delete process.env.GEMINI_API_KEY; // mais rápido: sem modelo
    for (let i = 0; i < 15; i++) expect((await pedir(conversa("oi"), "200.0.0.1")).status).toBe(200);
    const bloqueada = await pedir(conversa("oi"), "200.0.0.1");
    expect(bloqueada.status).toBe(429);
    expect(Number(bloqueada.headers.get("Retry-After"))).toBeGreaterThan(0);
    // outro IP segue normal
    expect((await pedir(conversa("oi"), "200.0.0.2")).status).toBe(200);
  });
});
