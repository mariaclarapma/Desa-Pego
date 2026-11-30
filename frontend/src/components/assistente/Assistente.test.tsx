import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ASSISTENTE } from "@/lib/assistente/config";
import { Assistente } from "./Assistente";

let caminho = "/";
vi.mock("next/navigation", () => ({ usePathname: () => caminho }));

let fetchMock: ReturnType<typeof vi.fn>;
const responder = (corpo: unknown, status = 200) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(corpo), { status }));

beforeEach(() => {
  caminho = "/";
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const botao = () => screen.getByRole("button", { name: ASSISTENTE.textos.abrir });
const campo = () => screen.getByLabelText(ASSISTENTE.textos.rotuloCampo);

async function abrir() {
  const usuario = userEvent.setup();
  render(<Assistente />);
  await usuario.click(botao());
  return usuario;
}

describe("Assistente", () => {
  it("mostra o balão com o rosto da Lucy toda vez que a pessoa entra no site; fechar vale só para a visita", async () => {
    const usuario = userEvent.setup();
    const { container, unmount } = render(<Assistente />);
    expect(screen.getByText(ASSISTENTE.textos.balao)).toBeInTheDocument();
    expect(container.querySelectorAll(`img[src="${ASSISTENTE.avatar}"]`)).toHaveLength(2); // no balão e no botão
    await usuario.click(screen.getByRole("button", { name: ASSISTENTE.textos.fecharBalao }));
    expect(screen.queryByText(ASSISTENTE.textos.balao)).not.toBeInTheDocument();
    unmount();

    // nova entrada no site: o balão volta
    render(<Assistente />);
    await act(async () => {});
    expect(screen.getByText(ASSISTENTE.textos.balao)).toBeInTheDocument();
  });

  it("clicar no texto do balão abre o chat", async () => {
    const usuario = userEvent.setup();
    render(<Assistente />);
    await usuario.click(screen.getByRole("button", { name: ASSISTENTE.textos.balao }));
    expect(screen.getByRole("dialog", { name: "Lucy" })).toBeInTheDocument();
    expect(screen.queryByText(ASSISTENTE.textos.balao)).not.toBeInTheDocument();
  });

  it("abre o chat da Lucy: aria-expanded, foco no campo, avatar, boas-vindas e 3 sugestões; o balão some", async () => {
    await abrir();
    expect(screen.getByRole("button", { name: ASSISTENTE.textos.fechar, expanded: true })).toBeInTheDocument();
    const painel = screen.getByRole("dialog", { name: "Lucy" });
    expect(campo()).toHaveFocus();
    expect(painel.querySelector(`img[src="${ASSISTENTE.avatar}"]`)).toHaveAttribute("alt", ""); // decorativa: o nome está ao lado
    // o WhatsApp não fica fixo no topo: só aparece quando a Lucy não sabe responder
    expect(within(painel).queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(within(painel).getByText(ASSISTENTE.textos.boasVindas)).toBeInTheDocument();
    expect(within(painel).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByText(ASSISTENTE.textos.balao)).not.toBeInTheDocument();
  });

  it("envia com Enter, mostra 'digitando…' e a resposta com link para a peça", async () => {
    let terminar!: (r: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (terminar = r)));
    const usuario = await abrir();

    await usuario.type(campo(), "tem jaqueta?{Enter}");
    expect(fetchMock).toHaveBeenCalledWith(ASSISTENTE.rotaApi, expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ mensagens: [{ papel: "usuario", texto: "tem jaqueta?" }] });
    expect(screen.getByText(/digitando/)).toBeInTheDocument();
    expect(campo()).toHaveValue("");

    await act(async () => terminar(new Response(JSON.stringify({ resposta: "Achei a **Jaqueta**: [ver](/peca/abc123)" }))));
    expect(await screen.findByRole("link", { name: "ver" })).toHaveAttribute("href", "/peca/abc123");
    expect(screen.getByText("Jaqueta").tagName).toBe("STRONG");
    expect(screen.queryByText(/digitando/)).not.toBeInTheDocument();
    // as sugestões somem depois da primeira mensagem
    expect(screen.queryByText(ASSISTENTE.sugestoes[0])).not.toBeInTheDocument();
    // respondeu: nada de botão do WhatsApp
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it("quando a Lucy não sabe responder, mostra o botão do WhatsApp só naquela resposta", async () => {
    responder({ resposta: "Essa eu não sei responder.", encaminhar: true });
    responder({ resposta: "A reserva dura 15 minutos.", encaminhar: false });
    const usuario = await abrir();

    await usuario.type(campo(), "entregam no exterior?{Enter}");
    const botaoWhats = await screen.findByRole("link", { name: /falar com uma pessoa no WhatsApp/ });
    expect(botaoWhats).toHaveAttribute("href", `https://wa.me/5561999990000?text=${encodeURIComponent(ASSISTENTE.whatsapp.mensagem)}`);
    expect(botaoWhats).toHaveAttribute("target", "_blank");

    await usuario.type(campo(), "e a reserva?{Enter}");
    expect(await screen.findByText("A reserva dura 15 minutos.")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /WhatsApp/ })).toHaveLength(1);
    // o "encaminhar" é só da tela: não volta para o servidor
    const enviado = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(enviado.mensagens[1]).toEqual({ papel: "assistente", texto: "Essa eu não sei responder." });
  });

  it("Shift+Enter quebra a linha sem enviar; clicar numa sugestão envia", async () => {
    responder({ resposta: "ok" });
    const usuario = await abrir();
    await usuario.type(campo(), "linha 1{Shift>}{Enter}{/Shift}linha 2");
    expect(campo()).toHaveValue("linha 1\nlinha 2");
    expect(fetchMock).not.toHaveBeenCalled();

    await usuario.clear(campo());
    await usuario.click(screen.getByRole("button", { name: ASSISTENTE.sugestoes[0] }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).mensagens[0].texto).toBe(ASSISTENTE.sugestoes[0]);
    expect(await screen.findByText("ok")).toBeInTheDocument();
  });

  it("mostra erro com o WhatsApp quando a rota falha, e a mensagem de limite no 429", async () => {
    fetchMock.mockRejectedValueOnce(new Error("rede"));
    responder({ erro: "limite" }, 429);
    const usuario = await abrir();

    await usuario.type(campo(), "oi{Enter}");
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(ASSISTENTE.textos.erro);
    expect(within(alerta).getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", expect.stringContaining("https://wa.me/5561999990000"));

    await usuario.type(campo(), "de novo{Enter}");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(ASSISTENTE.textos.limite));
  });

  it("a resposta do modelo nunca vira HTML", async () => {
    responder({ resposta: '<img src=x onerror="alert(1)"><script>alert(1)</script> [x](javascript:alert(1))' });
    const usuario = await abrir();
    await usuario.type(campo(), "oi{Enter}");
    expect(await screen.findByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    const painel = screen.getByRole("dialog");
    // na conversa não entra nenhum elemento vindo da resposta (o avatar da Lucy fica no cabeçalho)
    expect(within(painel).getByRole("log").querySelector("script, img")).toBeNull();
    expect(within(painel).queryByRole("link", { name: "x" })).not.toBeInTheDocument();
  });

  it("Esc fecha o chat e devolve o foco ao botão", async () => {
    const usuario = await abrir();
    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(botao()).toHaveFocus();
    expect(botao()).toHaveAttribute("aria-expanded", "false");
  });

  it("não aparece no painel da administração", async () => {
    for (const rota of ["/admin", "/admin/usuarios"]) {
      caminho = rota;
      const { container, unmount } = render(<Assistente />);
      await act(async () => {});
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
    caminho = "/administracao-de-pecas"; // só o prefixo /admin/ conta, não qualquer caminho que comece com "admin"
    render(<Assistente />);
    expect(botao()).toBeInTheDocument();
  });
});
