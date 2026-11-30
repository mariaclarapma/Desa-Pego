import { CONDICAO_LABEL, formatarPreco } from "@/lib/format";
import type { Peca } from "@/types/catalogo";

/**
 * Escolhe as peças da vitrine mais parecidas com o que a pessoa pediu no chat, para o modelo
 * indicar peças de verdade (com link) em vez de inventar. Sem banco vetorial: palavras-chave,
 * tamanho e preço máximo, do mesmo jeito que a busca da vitrine (sem acento e sem maiúsculas).
 */

export type PecaVitrine = Pick<Peca, "id" | "titulo" | "categoria" | "tamanho" | "condicao" | "precoCentavos" | "status" | "reservadaAte"> &
  Partial<Pick<Peca, "marca" | "descricao" | "vendedor">>;

export interface PedidoDePeca {
  palavras: string[];
  tamanho?: string;
  precoMaxCentavos?: number;
}

/** Minúsculas e sem acento, como a busca do catálogo. */
export const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Plural simples: "bolsas" e "bolsa" contam como a mesma palavra. */
const raiz = (palavra: string) => (palavra.length > 4 && palavra.endsWith("s") ? palavra.slice(0, -1) : palavra);

const PALAVRAS_VAZIAS = new Set(
  (
    "a o as os um uma uns umas de da do das dos em na no nas nos por para pra pro com sem que e ou se me te voce voces vcs " +
    "eu tu ela ele elas eles isso esse essa este esta tem ter tenho quero queria procuro procurando busco buscando gostaria " +
    "algum alguma alguns algumas qual quais como onde quanto quando mais menos muito pouco bem ate maximo minimo reais real " +
    "preco valor barato barata tamanho tam numero peca pecas desapego oi ola bom dia boa tarde noite obrigada obrigado favor " +
    "ver mostrar mostra achar acha comprar venda vende vender disponivel disponiveis tipo coisa"
  ).split(" "),
);

/**
 * Palavras gerais que puxam a categoria inteira (já sem acento e no singular). Tipos de peça
 * (vestido, tênis, cinto…) ficam de fora de propósito: eles contam pelo título e pela descrição,
 * senão "vestido" traria qualquer peça feminina.
 */
const CATEGORIAS: Record<string, string[]> = {
  feminino: ["feminino", "feminina", "mulher"],
  masculino: ["masculino", "masculina", "homem"],
  calcados: ["calcado", "sapato"],
  bolsas: ["bolsa"],
  acessorios: ["acessorio"],
};

const TAMANHO = /\b(?:tamanho|tam\.?|numero|num\.?|n[o°º]|calco)\s*(pp|p|m|g|gg|xg|unico|3[3-9]|4[0-4])\b|\b(pp|gg|xg)\b/;
const PRECO_MAX = /(?:ate|no maximo|maximo de|menos de|abaixo de|por menos de)\s*(?:r\$\s*)?(\d{1,5}(?:[.,]\d{1,2})?)/;

/** Lê o pedido da pessoa: palavras-chave, tamanho (PP a XG, único, 33 a 44) e preço máximo em centavos. */
export function lerPedido(mensagem: string): PedidoDePeca {
  let texto = normalizar(mensagem);
  const pedido: PedidoDePeca = { palavras: [] };

  const tamanho = texto.match(TAMANHO);
  if (tamanho) {
    const valor = tamanho[1] ?? tamanho[2];
    pedido.tamanho = valor === "unico" ? "único" : /^\d+$/.test(valor) ? valor : valor.toUpperCase();
    texto = texto.replace(tamanho[0], " ");
  }
  const preco = texto.match(PRECO_MAX);
  if (preco) {
    pedido.precoMaxCentavos = Math.round(Number(preco[1].replace(",", ".")) * 100);
    texto = texto.replace(preco[0], " ");
  }

  const vistas = new Set<string>();
  for (const bruta of texto.split(/[^a-z0-9]+/)) {
    if (bruta.length < 3 || /^\d+$/.test(bruta) || PALAVRAS_VAZIAS.has(bruta)) continue;
    const palavra = raiz(bruta);
    if (!vistas.has(palavra)) {
      vistas.add(palavra);
      pedido.palavras.push(palavra);
    }
  }
  return pedido;
}

/** A peça está vendida (mesma regra do catálogo: reserva vencida volta a ser disponível). */
function situacao(peca: PecaVitrine, agora: number) {
  if (peca.status === "reservada" && peca.reservadaAte && new Date(peca.reservadaAte).getTime() <= agora) return "disponivel";
  return peca.status;
}

function pontuar(peca: PecaVitrine, palavras: string[]) {
  const titulo = normalizar(peca.titulo).split(/[^a-z0-9]+/).map(raiz);
  const marca = normalizar(peca.marca ?? "").split(/[^a-z0-9]+/).map(raiz);
  const descricao = normalizar(peca.descricao ?? "").split(/[^a-z0-9]+/).map(raiz);
  const categoria = CATEGORIAS[peca.categoria] ?? [];
  let pontos = 0;
  for (const palavra of palavras) {
    if (titulo.includes(palavra)) pontos += 3;
    if (marca.includes(palavra)) pontos += 2;
    if (categoria.includes(palavra)) pontos += 2;
    if (descricao.includes(palavra)) pontos += 1;
  }
  return pontos;
}

/**
 * As peças mais parecidas com o pedido, no máximo `limite`, nunca vendidas.
 * Com palavras-chave, só entram peças com alguma palavra em comum; sem palavras mas com tamanho ou
 * preço, entram as que passam nos filtros (das mais baratas). Sem nada disso, a pergunta não é
 * sobre peças e a lista fica vazia.
 */
export function escolherPecas(pecas: PecaVitrine[], pedido: PedidoDePeca, limite = 5, agora = Date.now()): PecaVitrine[] {
  if (!pedido.palavras.length && !pedido.tamanho && pedido.precoMaxCentavos === undefined) return [];
  return pecas
    .filter((p) => situacao(p, agora) !== "vendida")
    .filter((p) => !pedido.tamanho || normalizar(p.tamanho) === normalizar(pedido.tamanho))
    .filter((p) => pedido.precoMaxCentavos === undefined || p.precoCentavos <= pedido.precoMaxCentavos)
    .map((peca) => ({ peca, pontos: pontuar(peca, pedido.palavras) }))
    .filter(({ pontos }) => !pedido.palavras.length || pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || a.peca.precoCentavos - b.peca.precoCentavos || a.peca.id.localeCompare(b.peca.id))
    .slice(0, limite)
    .map(({ peca }) => peca);
}

/**
 * Texto que vem do anúncio entra no prompt como dado: uma linha só, sem caracteres de marcação
 * e curto. Assim um título não consegue "conversar" com o modelo nem quebrar a lista.
 */
const campo = (texto: string | undefined, max = 80) =>
  (texto ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[{}<>`*_[\]|#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Uma linha por peça, com link relativo, para o prompt. */
export function formatarPeca(peca: PecaVitrine, agora = Date.now()): string {
  const partes = [
    campo(peca.titulo),
    peca.marca ? campo(peca.marca, 40) : null,
    `tam. ${campo(peca.tamanho, 10)}`,
    CONDICAO_LABEL[peca.condicao] ?? null,
    formatarPreco(peca.precoCentavos),
    peca.vendedor?.cidade ? campo(peca.vendedor.cidade, 40) : null,
    situacao(peca, agora) === "reservada" ? "reservada agora (pode voltar a ficar disponível)" : null,
    `/peca/${encodeURIComponent(peca.id)}`,
  ];
  return `- ${partes.filter(Boolean).join(" · ")}`;
}

/** A lista que entra no lugar de {{pecas}} no prompt. */
export function listarParaPrompt(pecas: PecaVitrine[], agora = Date.now()): string {
  return pecas.length ? pecas.map((p) => formatarPeca(p, agora)).join("\n") : "(nenhuma peça da vitrine combina com esta mensagem)";
}
