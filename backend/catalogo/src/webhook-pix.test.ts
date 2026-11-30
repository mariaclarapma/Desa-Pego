import { createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";
import { SignJWT } from "jose";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { criarAppCatalogo } from "./app.js";
import type { GestaoPedidos } from "./gestao.js";
import { abrirLoja } from "./loja.js";

const SEMENTE = fileURLToPath(new URL("../../db.seed.json", import.meta.url));
const CHAVE = "chave-de-teste-da-integracao";
const SEGREDO = new TextEncoder().encode("segredo-de-teste-com-mais-de-32-caracteres");
const SEGREDO_WEBHOOK = "segredo-do-webhook-de-teste";
const ORIGEM = "http://localhost:3000";
const ANA = "conta-ana";
const ENDERECO = { cep: "70000-000", logradouro: "Rua A", numero: "10", bairro: "Asa Sul", cidade: "Brasília", uf: "df" };
const COMPRADOR = { nome: "Ana Souza", email: "Ana@Exemplo.com" };

/** Módulo 05 de mentira: conta quantas vezes o catálogo avisou que o pagamento chegou. */
class GestaoFalsa implements GestaoPedidos {
  confirmacoes = 0;
  async criar() {
    return { id: "gestao-1" };
  }
  async confirmarPagamento() {
    this.confirmacoes++;
  }
  async expirar() {}
}

const loja = abrirLoja(null, SEMENTE);
let gestao: GestaoFalsa;
let app: ReturnType<typeof criarAppCatalogo>;

function montarApp(webhookSegredo?: string) {
  return criarAppCatalogo(loja, {
    origens: [ORIGEM],
    apiKeys: [CHAVE],
    trustProxy: "loopback",
    reservaMinutos: 15,
    freteCentavos: 1990,
    jwtSegredo: SEGREDO,
    gestao,
    ...(webhookSegredo ? { webhookSegredo } : {}),
  });
}

beforeEach(async () => {
  await loja.restaurar();
  gestao = new GestaoFalsa();
  app = montarApp(SEGREDO_WEBHOOK);
});

const loginDaAna = async () => ({
  Authorization: `Bearer ${await new SignJWT({ nome: ANA, perfil: "USUARIO" }).setProtectedHeader({ alg: "HS256" }).setSubject(ANA).setExpirationTime("15m").sign(SEGREDO)}`,
});

async function pedidoAguardandoPagamento() {
  const peca = loja.listarPecas().find((p) => p.status === "disponivel")!;
  await request(app).post(`/pecas/${peca.id}/reservar`).set(await loginDaAna()).expect(200);
  const res = await request(app).post("/pedidos").set(await loginDaAna()).send({ comprador: COMPRADOR, endereco: ENDERECO, itens: [peca.id] }).expect(201);
  return { peca, pedido: res.body };
}

/** A assinatura do provedor: HMAC-SHA256, em hexadecimal, do corpo exato da requisição. */
const assinar = (corpo: string, segredo = SEGREDO_WEBHOOK) => createHmac("sha256", segredo).update(corpo).digest("hex");

/** Manda um evento de pagamento confirmado, assinado (ou não) como o provedor faria. */
function enviarEvento(idEvento: string, pedidoId: string, assinatura?: string) {
  const corpo = JSON.stringify({ idEvento, pedidoId });
  return request(app)
    .post("/integracao/pix/webhook")
    .set("Content-Type", "application/json")
    .set("X-Assinatura", assinatura ?? assinar(corpo))
    .send(corpo);
}

describe("webhook do Pix: assinatura e idempotência por ID de evento (issue #011)", () => {
  it("evento com assinatura válida confirma o pagamento: pedido pago, peça vendida, Módulo 05 avisado", async () => {
    const { peca, pedido } = await pedidoAguardandoPagamento();

    const res = await enviarEvento("evt-1", pedido.id);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("pago");
    expect(loja.peca(peca.id)?.status).toBe("vendida");
    expect(gestao.confirmacoes).toBe(1);
  });

  it("assinatura inválida: 401, e nada muda", async () => {
    const { peca, pedido } = await pedidoAguardandoPagamento();

    const res = await enviarEvento("evt-1", pedido.id, "0".repeat(64));

    expect(res.status).toBe(401);
    expect(loja.pedido(pedido.id)?.status).toBe("aguardando_pagamento");
    expect(loja.peca(peca.id)?.status).toBe("reservada");
    expect(gestao.confirmacoes).toBe(0);
  });

  it("sem assinatura, ou assinada com outro segredo: 401", async () => {
    const { pedido } = await pedidoAguardandoPagamento();
    const corpo = JSON.stringify({ idEvento: "evt-1", pedidoId: pedido.id });

    await request(app).post("/integracao/pix/webhook").set("Content-Type", "application/json").send(corpo).expect(401);
    await enviarEvento("evt-1", pedido.id, assinar(corpo, "outro-segredo")).expect(401);
    expect(loja.pedido(pedido.id)?.status).toBe("aguardando_pagamento");
  });

  it("corpo alterado depois de assinado: 401", async () => {
    const { pedido } = await pedidoAguardandoPagamento();
    const assinaturaDoOriginal = assinar(JSON.stringify({ idEvento: "evt-1", pedidoId: pedido.id }));

    await enviarEvento("evt-1-alterado", pedido.id, assinaturaDoOriginal).expect(401);
    expect(loja.pedido(pedido.id)?.status).toBe("aguardando_pagamento");
  });

  it("o mesmo evento repetido: 200 e nada se repete (um só aviso ao Módulo 05, uma só venda)", async () => {
    const { pedido } = await pedidoAguardandoPagamento();

    const primeiro = await enviarEvento("evt-1", pedido.id);
    const repetido = await enviarEvento("evt-1", pedido.id);

    expect(primeiro.status).toBe(200);
    expect(repetido.status).toBe(200);
    expect(repetido.body.status).toBe("pago");
    expect(gestao.confirmacoes).toBe(1);
  });

  it("um evento com outro id para um pedido já pago também não repete nada", async () => {
    const { pedido } = await pedidoAguardandoPagamento();

    await enviarEvento("evt-1", pedido.id).expect(200);
    await enviarEvento("evt-2", pedido.id).expect(200);

    expect(gestao.confirmacoes).toBe(1);
    expect(loja.pedido(pedido.id)?.status).toBe("pago");
  });

  it("os ids dos eventos já processados ficam guardados no pedido", async () => {
    const { pedido } = await pedidoAguardandoPagamento();

    await enviarEvento("evt-1", pedido.id).expect(200);

    expect(loja.pedido(pedido.id)?.eventosPagamento).toContain("evt-1");
  });

  it("corpo inválido (sem idEvento ou sem pedidoId): 400, mesmo assinado", async () => {
    const corpo = JSON.stringify({ pedidoId: "qualquer" });
    await request(app).post("/integracao/pix/webhook").set("Content-Type", "application/json").set("X-Assinatura", assinar(corpo)).send(corpo).expect(400);
  });

  it("pedido que não existe: 404, com a assinatura certa", async () => {
    await enviarEvento("evt-1", "pedido-que-nao-existe").expect(404);
  });

  it("sem o segredo do webhook configurado, a rota fica desligada (503)", async () => {
    const semSegredo = montarApp();
    const { pedido } = await pedidoAguardandoPagamento();
    const corpo = JSON.stringify({ idEvento: "evt-1", pedidoId: pedido.id });

    await request(semSegredo).post("/integracao/pix/webhook").set("Content-Type", "application/json").set("X-Assinatura", assinar(corpo)).send(corpo).expect(503);
  });

  it("a rota de demonstração (botão simular pagamento) continua funcionando com a API key, sem assinatura", async () => {
    const { peca, pedido } = await pedidoAguardandoPagamento();

    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(200);

    expect(loja.peca(peca.id)?.status).toBe("vendida");
  });
});
