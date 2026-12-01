import { describe, expect, it, vi } from "vitest";
import { aplicarPreferencias, movimentoReduzido, movimentoReduzidoAgora, PADRAO, SCRIPT_PREFERENCIAS, temaAplicado } from "./preferencias";
import { dividirEmFrases } from "./leitor";

describe("temaAplicado", () => {
  it("segue o sistema operacional quando a escolha é 'sistema'", () => {
    expect(temaAplicado(PADRAO, true)).toBe("escuro");
    expect(temaAplicado(PADRAO, false)).toBe("claro");
  });

  it("respeita a escolha manual de claro ou escuro", () => {
    expect(temaAplicado({ ...PADRAO, tema: "claro" }, true)).toBe("claro");
    expect(temaAplicado({ ...PADRAO, tema: "escuro" }, false)).toBe("escuro");
  });

  it("alto contraste vence qualquer tema", () => {
    expect(temaAplicado({ ...PADRAO, tema: "escuro", altoContraste: true }, false)).toBe("alto-contraste");
  });
});

describe("aplicarPreferencias", () => {
  it("grava o tema, a escala da fonte e a escolha de animações no <html>", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const html = document.createElement("html");
    aplicarPreferencias({ tema: "escuro", altoContraste: false, escalaFonte: 1.3, movimento: "ligado" }, html);
    expect(html.dataset.tema).toBe("escuro");
    expect(html.style.getPropertyValue("--escala-fonte")).toBe("1.3");
    expect(html.dataset.movimento).toBe("ligado");
    vi.unstubAllGlobals();
  });
});

describe("movimento", () => {
  it("\"do sistema\" segue o reduzir movimento; ligado e desligado valem por cima dele", () => {
    expect(movimentoReduzido("sistema", true)).toBe(true);
    expect(movimentoReduzido("sistema", false)).toBe(false);
    expect(movimentoReduzido("ligado", true)).toBe(false);
    expect(movimentoReduzido("desligado", false)).toBe(true);
    expect(movimentoReduzido(undefined, true)).toBe(true);
  });

  it("lê a escolha gravada no <html> junto com o sistema", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const html = document.createElement("html");
    expect(movimentoReduzidoAgora(html)).toBe(true);
    html.dataset.movimento = "ligado";
    expect(movimentoReduzidoAgora(html)).toBe(false);
    vi.unstubAllGlobals();
  });

  it("o script do <head> aplica a escolha salva antes da primeira pintura", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    localStorage.setItem("desapego-preferencias", JSON.stringify({ state: { ...PADRAO, movimento: "ligado" } }));
    new Function(SCRIPT_PREFERENCIAS)();
    expect(document.documentElement.dataset.movimento).toBe("ligado");
    localStorage.clear();
    delete document.documentElement.dataset.movimento;
    vi.unstubAllGlobals();
  });
});

describe("dividirEmFrases (leitor de voz)", () => {
  it("separa por frase e quebra frases longas demais", () => {
    expect(dividirEmFrases("Olá!   Tudo bem? Peça única.")).toEqual(["Olá!", "Tudo bem?", "Peça única."]);
    expect(dividirEmFrases("a".repeat(450), 200).map((p) => p.length)).toEqual([200, 200, 50]);
    expect(dividirEmFrases("   ")).toEqual([]);
  });
});
