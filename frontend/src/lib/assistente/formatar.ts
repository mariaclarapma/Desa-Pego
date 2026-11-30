/**
 * Transforma a resposta do modelo em partes seguras para o React renderizar como texto:
 * só texto comum, **negrito** e links. Nada vira HTML (sem dangerouslySetInnerHTML).
 *
 * Links aceitos: páginas do próprio site (caminhos que começam com "/", como /peca/abc123 e
 * /conta/carteira) e endereços https://. Qualquer outro esquema (javascript:, data:, http:…)
 * fica como texto comum.
 */

export type Parte = { tipo: "texto"; texto: string } | { tipo: "negrito"; texto: string } | { tipo: "link"; texto: string; href: string; externo: boolean };

/** Caminho interno seguro: "/" seguido de letras, números, -, _, /, # ou ?=& (sem "//", que seria outro site). */
const INTERNO = /^\/(?!\/)[\w\-/#?=&.%]*$/;
const EXTERNO = /^https:\/\/[^\s<>"']+$/;

/** O link é seguro? Devolve o href e se é externo, ou null. */
export function linkSeguro(href: string): { href: string; externo: boolean } | null {
  const limpo = href.trim();
  if (INTERNO.test(limpo)) return { href: limpo, externo: false };
  if (EXTERNO.test(limpo)) {
    try {
      const url = new URL(limpo);
      if (url.protocol === "https:") return { href: url.toString(), externo: true };
    } catch {
      return null;
    }
  }
  return null;
}

// [texto](link) · **negrito** · https://… · /peca/abc (caminho solto, depois de espaço ou início)
const TOKENS = /\[([^\]\n]{1,200})\]\(([^)\s]{1,500})\)|\*\*([^*\n]{1,300})\*\*|(https:\/\/[^\s<>"')\]]+)|(?<![\w/])(\/peca\/[\w-]+)/g;

/** Pontuação no fim de um link solto fica fora dele ("…/peca/abc." → link + "."). */
function separarPontuacao(link: string): [string, string] {
  const fim = link.match(/[.,;:!?]+$/);
  return fim ? [link.slice(0, -fim[0].length), fim[0]] : [link, ""];
}

/** Uma linha de texto em partes. */
export function formatarLinha(linha: string): Parte[] {
  const partes: Parte[] = [];
  const texto = (t: string) => {
    if (!t) return;
    const anterior = partes.at(-1);
    if (anterior?.tipo === "texto") anterior.texto += t;
    else partes.push({ tipo: "texto", texto: t });
  };
  let ultimo = 0;
  for (const m of linha.matchAll(TOKENS)) {
    texto(linha.slice(ultimo, m.index));
    ultimo = m.index! + m[0].length;
    const [, rotulo, destino, negrito, urlSolta, caminhoSolto] = m;
    if (rotulo !== undefined) {
      const seguro = linkSeguro(destino);
      if (seguro) partes.push({ tipo: "link", texto: rotulo.replace(/\*\*/g, ""), ...seguro });
      else texto(rotulo);
    } else if (negrito !== undefined) {
      partes.push({ tipo: "negrito", texto: negrito });
    } else {
      const [link, pontuacao] = separarPontuacao(urlSolta ?? caminhoSolto);
      const seguro = linkSeguro(link);
      if (seguro) partes.push({ tipo: "link", texto: link, ...seguro });
      else texto(link);
      texto(pontuacao);
    }
  }
  texto(linha.slice(ultimo));
  return partes;
}

/** O texto inteiro, linha por linha (linhas em branco seguidas viram uma só). */
export function formatarResposta(texto: string): Parte[][] {
  return texto
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .split("\n")
    .map(formatarLinha);
}
