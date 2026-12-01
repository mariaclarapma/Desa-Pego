/** Regras puras das preferências de acessibilidade (sem estado; pode ser usado no servidor). */
export type EscolhaTema = "sistema" | "claro" | "escuro";
export type TemaAplicado = "claro" | "escuro" | "alto-contraste";
/** "sistema" segue o "reduzir movimento" do computador; "ligado" e "desligado" valem por cima dele. */
export type EscolhaMovimento = "sistema" | "ligado" | "desligado";

export interface Preferencias {
  tema: EscolhaTema;
  altoContraste: boolean;
  /** Multiplicador do tamanho da fonte (1 = 100%). */
  escalaFonte: number;
  /** Animações (faixas, arara, trocas de ícone). */
  movimento: EscolhaMovimento;
}

export const CHAVE_PREFERENCIAS = "desapego-preferencias";
export const PADRAO: Preferencias = { tema: "sistema", altoContraste: false, escalaFonte: 1, movimento: "sistema" };
export const ESCALAS = [0.9, 1, 1.15, 1.3, 1.5] as const;

/** Decide o tema final: alto contraste vence; "sistema" segue o sistema operacional. */
export function temaAplicado(p: Preferencias, sistemaEscuro: boolean): TemaAplicado {
  if (p.altoContraste) return "alto-contraste";
  if (p.tema === "sistema") return sistemaEscuro ? "escuro" : "claro";
  return p.tema;
}

/**
 * Decide se as animações param. Computadores de laboratório costumam vir com as animações do
 * sistema desligadas (e o navegador repassa isso como "reduzir movimento"); "ligado" deixa a
 * pessoa ligá-las mesmo assim, e "desligado" as para em qualquer computador.
 */
export function movimentoReduzido(movimento: EscolhaMovimento | undefined, sistemaReduz: boolean): boolean {
  if (movimento === "ligado") return false;
  if (movimento === "desligado") return true;
  return sistemaReduz;
}

/** Para código que anima por JavaScript: lê a escolha gravada no <html> e o "reduzir movimento" do sistema. */
export function movimentoReduzidoAgora(html: HTMLElement = document.documentElement): boolean {
  // sem matchMedia (ambientes antigos ou de teste), o sistema conta como "reduzir"
  const sistemaReduz = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : true;
  return movimentoReduzido(html.dataset.movimento as EscolhaMovimento | undefined, sistemaReduz);
}

export function sistemaPrefereEscuro(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function aplicarPreferencias(p: Preferencias, html: HTMLElement = document.documentElement) {
  html.dataset.tema = temaAplicado(p, sistemaPrefereEscuro());
  html.style.setProperty("--escala-fonte", String(p.escalaFonte));
  html.dataset.movimento = p.movimento ?? "sistema";
}

/**
 * Script que roda no <head>, antes da primeira pintura, para a página não "piscar" no tema errado.
 * Lê o mesmo JSON que o Zustand salva (chave CHAVE_PREFERENCIAS, campo state).
 */
export const SCRIPT_PREFERENCIAS = `(function(){try{var p=(JSON.parse(localStorage.getItem("${CHAVE_PREFERENCIAS}")||"{}").state)||{};var e=window.matchMedia("(prefers-color-scheme: dark)").matches;var t=p.altoContraste?"alto-contraste":p.tema==="escuro"||((!p.tema||p.tema==="sistema")&&e)?"escuro":"claro";var h=document.documentElement;h.dataset.tema=t;if(p.escalaFonte)h.style.setProperty("--escala-fonte",String(p.escalaFonte));h.dataset.movimento=p.movimento||"sistema";}catch(_){document.documentElement.dataset.tema="claro";}})();`;
