import { createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import { SignJWT } from "jose";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { criarAppCatalogo } from "./app.js";
import { FalhaGestao, type GestaoPedidos } from "./gestao.js";
import { abrirLoja } from "./loja.js";
import { PixSimuladoProvider } from "./pagamento.js";
import { pixSimulado } from "./regras.js";

const SEMENTE = fileURLToPath(new URL("../../db.seed.json", import.meta.url));
const CHAVE = "chave-de-teste-da-integracao";
const SEGREDO = new TextEncoder().encode("segredo-de-teste-com-mais-de-32-caracteres");
const SEGREDO_WEBHOOK = "segredo-do-webhook-de-teste";
const ORIGEM = "http://localhost:3000";
const ANA = "conta-ana";
const ENDERECO = { cep: "70000-000", logradouro: "Rua A", numero: "10", bairro: "Asa Sul", cidade: "Brasília", uf: "df" };
const COMPRADOR = { nome: "Ana Souza", email: "Ana@Exemplo.com" };

/** Módulo 05 de mentira que pode ficar fora do ar na confirmação. */
class GestaoFalsa implements GestaoPedidos {
  fora = false;
  confirmacoes = 0;
  async criar() {
    return { id: "gestao-1" };
  }
  async confirmarPagamento() {
    if (this.fora) throw new FalhaGestao(503, "fora do ar");
    this.confirmacoes++;
  }
  async expirar() {}
}

const loja = abrirLoja(null, SEMENTE);
let gestao: GestaoFalsa;
let app: ReturnType<typeof criarAppCatalogo>;

beforeEach(async () => {
  await loja.restaurar();
  gestao = new GestaoFalsa();
  // sem passar provedor: vale o PixSimuladoProvider padrão
  app = criarAppCatalogo(loja, {
    origens: [ORIGEM],
    apiKeys: [CHAVE],
    trustProxy: "loopback",
    reservaMinutos: 15,
    freteCentavos: 1990,
    jwtSegredo: SEGREDO,
    gestao,
    webhookSegredo: SEGREDO_WEBHOOK,
  });
});

const loginDaAna = async () => ({
  Authorization: `Bearer ${await new SignJWT({ nome: ANA, perfil: "USUARIO" }).setProtectedHeader({ alg: "HS256" }).setSubject(ANA).setExpirationTime("15m").sign(SEGREDO)}`,
});

async function comprar() {
  const peca = loja.listarPecas().find((p) => p.status === "disponivel")!;
  await request(app).post(`/pecas/${peca.id}/reservar`).set(await loginDaAna()).expect(200);
  const res = await request(app).post("/pedidos").set(await loginDaAna()).send({ comprador: COMPRADOR, endereco: ENDERECO, itens: [peca.id] }).expect(201);
  return { peca, pedido: res.body };
}

function evento(idEvento: string, pedidoId: string) {
  const corpo = JSON.stringify({ idEvento, pedidoId });
  return request(app)
    .post("/integracao/pix/webhook")
    .set("Content-Type", "application/json")
    .set("X-Assinatura", createHmac("sha256", SEGREDO_WEBHOOK).update(corpo).digest("hex"))
    .send(corpo);
}

describe("webhook do Pix: Módulo 05 fora do ar (issue #012)", () => {
  it("se o Módulo 05 falha, responde 502, o evento NÃO fica marcado e o provedor pode reenviar", async () => {
    const { peca, pedido } = await comprar();
    gestao.fora = true;

    await evento("evt-1", pedido.id).expect(502);
    expect(loja.pedido(pedido.id)?.status).toBe("aguardando_pagamento");
    expect(loja.pedido(pedido.id)?.eventosPagamento ?? []).not.toContain("evt-1");
    expect(loja.peca(peca.id)?.status).toBe("reservada");

    gestao.fora = false;
    await evento("evt-1", pedido.id).expect(200);
    expect(loja.pedido(pedido.id)?.status).toBe("pago");
    expect(gestao.confirmacoes).toBe(1);
  });
});

describe("checkout e Pix com o PixSimuladoProvider (issue #012)", () => {
  it("o Pix do pedido é o do provedor simulado, com o total (peças + frete) e o id do pedido", async () => {
    const { peca, pedido } = await comprar();
    const cobranca = await new PixSimuladoProvider().criarCobranca({ totalCentavos: pedido.totalCentavos, pedidoId: pedido.id });

    expect(pedido.totalCentavos).toBe(peca.precoCentavos + 1990);
    expect(pedido.pixCopiaECola).toBe(cobranca.pixCopiaECola);
    expect(pedido.pixCopiaECola).toBe(pixSimulado(pedido.totalCentavos, pedido.id));
  });

  it("confirmação, confirmação repetida e evento repetido: uma venda só", async () => {
    const { peca, pedido } = await comprar();

    await evento("evt-1", pedido.id).expect(200);
    await evento("evt-1", pedido.id).expect(200);
    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(200);

    expect(loja.peca(peca.id)?.status).toBe("vendida");
    expect(gestao.confirmacoes).toBe(1);
  });
});
