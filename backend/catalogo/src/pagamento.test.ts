import { fileURLToPath } from "node:url";
import { SignJWT } from "jose";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { criarAppCatalogo } from "./app.js";
import type { GestaoPedidos } from "./gestao.js";
import { abrirLoja } from "./loja.js";
import { PixSimuladoProvider, type PagamentoProvider } from "./pagamento.js";
import { pixSimulado } from "./regras.js";

const SEMENTE = fileURLToPath(new URL("../../db.seed.json", import.meta.url));
const CHAVE = "chave-de-teste-da-integracao";
const SEGREDO = new TextEncoder().encode("segredo-de-teste-com-mais-de-32-caracteres");
const ORIGEM = "http://localhost:3000";
const ANA = "conta-ana";
const ENDERECO = { cep: "70000-000", logradouro: "Rua A", numero: "10", bairro: "Asa Sul", cidade: "Brasília", uf: "df" };
const COMPRADOR = { nome: "Ana Souza", email: "Ana@Exemplo.com" };

/** Módulo 05 de mentira: guarda os pedidos que o catálogo criou e os que mandou cancelar. */
class GestaoFalsa implements GestaoPedidos {
  criados: string[] = [];
  expirados: string[] = [];
  async criar() {
    const id = `gestao-${this.criados.length + 1}`;
    this.criados.push(id);
    return { id };
  }
  async confirmarPagamento() {}
  async expirar(id: string) {
    this.expirados.push(id);
  }
}

/** Provedor de pagamento de mentira: guarda o que a Fachada pediu e pode falhar de propósito. */
class PagamentoFalso implements PagamentoProvider {
  pedidos: { totalCentavos: number; pedidoId: string }[] = [];
  falhar = false;
  async criarCobranca(dados: { totalCentavos: number; pedidoId: string }) {
    this.pedidos.push(dados);
    if (this.falhar) throw new Error("provedor fora do ar");
    return { pixCopiaECola: `PIX-FALSO-${dados.pedidoId}` };
  }
}

const loja = abrirLoja(null, SEMENTE);
let gestao: GestaoFalsa;
let pagamento: PagamentoFalso;
let app: ReturnType<typeof criarAppCatalogo>;

beforeEach(async () => {
  await loja.restaurar();
  gestao = new GestaoFalsa();
  pagamento = new PagamentoFalso();
  app = criarAppCatalogo(loja, {
    origens: [ORIGEM],
    apiKeys: [CHAVE],
    trustProxy: "loopback",
    reservaMinutos: 15,
    freteCentavos: 1990,
    jwtSegredo: SEGREDO,
    gestao,
    pagamento,
  });
});

/** Cabeçalho de login da Ana (o token que o serviço de contas emite). */
const loginDaAna = async () => ({
  Authorization: `Bearer ${await new SignJWT({ nome: ANA, perfil: "USUARIO" }).setProtectedHeader({ alg: "HS256" }).setSubject(ANA).setExpirationTime("15m").sign(SEGREDO)}`,
});

async function reservarUmaPeca() {
  const peca = loja.listarPecas().find((p) => p.status === "disponivel")!;
  await request(app).post(`/pecas/${peca.id}/reservar`).set(await loginDaAna()).expect(200);
  return peca;
}

const fazerPedido = async (pecaId: string) =>
  request(app).post("/pedidos").set(await loginDaAna()).send({ comprador: COMPRADOR, endereco: ENDERECO, itens: [pecaId] });

describe("PixSimuladoProvider (issue #011: provedor de pagamento)", () => {
  it("gera o copia-e-cola de demonstração com o valor e o id do pedido", async () => {
    const cobranca = await new PixSimuladoProvider().criarCobranca({ totalCentavos: 12090, pedidoId: "abc123" });

    expect(cobranca.pixCopiaECola).toBe(pixSimulado(12090, "abc123"));
    expect(cobranca.pixCopiaECola).toContain("br.gov.bcb.pix");
    expect(cobranca.pixCopiaECola).toContain("120.90");
    expect(cobranca.pixCopiaECola).toContain("ABC123");
  });
});

describe("CompraFacade usa o provedor de pagamento (issue #011)", () => {
  it("o Pix do pedido vem do provedor, que recebe o total e o id do pedido", async () => {
    const peca = await reservarUmaPeca();
    const res = await fazerPedido(peca.id);

    expect(res.status).toBe(201);
    expect(res.body.pixCopiaECola).toBe(`PIX-FALSO-${res.body.id}`);
    expect(pagamento.pedidos).toEqual([{ totalCentavos: res.body.totalCentavos, pedidoId: res.body.id }]);
  });

  it("provedor fora do ar: 502, o Módulo 05 cancela o que já tinha entrado e a peça continua reservada", async () => {
    const peca = await reservarUmaPeca();
    const pedidosAntes = loja.listarPedidos().length;
    pagamento.falhar = true;

    const res = await fazerPedido(peca.id);

    expect(res.status).toBe(502);
    expect(gestao.criados).toHaveLength(1);
    expect(gestao.expirados).toEqual(gestao.criados);
    expect(loja.listarPedidos()).toHaveLength(pedidosAntes);
    expect(loja.peca(peca.id)).toMatchObject({ status: "reservada", reservadaPor: ANA });
  });
});
