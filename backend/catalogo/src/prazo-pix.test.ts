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
const ORIGEM = "http://localhost:3000";
const MINUTO = 60_000;
const ANA = "conta-ana";
const ENDERECO = { cep: "70000-000", logradouro: "Rua A", numero: "10", bairro: "Asa Sul", cidade: "Brasília", uf: "df" };
const COMPRADOR = { nome: "Ana Souza", email: "Ana@Exemplo.com" };

/** Módulo 05 de mentira: aceita tudo, porque aqui só interessa o prazo do Pix. */
const gestao: GestaoPedidos = {
  criar: async () => ({ id: "gestao-1" }),
  confirmarPagamento: async () => {},
  expirar: async () => {},
};

const loja = abrirLoja(null, SEMENTE);
let relogio: number;
let app: ReturnType<typeof criarAppCatalogo>;

beforeEach(async () => {
  await loja.restaurar();
  relogio = Date.now();
  app = criarAppCatalogo(
    loja,
    { origens: [ORIGEM], apiKeys: [CHAVE], trustProxy: "loopback", reservaMinutos: 15, freteCentavos: 1990, jwtSegredo: SEGREDO, gestao },
    () => relogio,
  );
});

/** Cabeçalho de login da Ana (o token que o serviço de contas emite). */
const loginDaAna = async () => ({
  Authorization: `Bearer ${await new SignJWT({ nome: ANA, perfil: "USUARIO" }).setProtectedHeader({ alg: "HS256" }).setSubject(ANA).setExpirationTime("15m").sign(SEGREDO)}`,
});

const reservar = async (pecaId: string) => request(app).post(`/pecas/${pecaId}/reservar`).set(await loginDaAna()).expect(200);
const fazerPedido = async (itens: string[]) =>
  (await request(app).post("/pedidos").set(await loginDaAna()).send({ comprador: COMPRADOR, endereco: ENDERECO, itens }).expect(201)).body;

describe("prazo do Pix (issue #011)", () => {
  it("o Pix vale o tempo cheio da reserva, contado do pedido, mesmo com a peça há 14 minutos na sacola", async () => {
    const [peca] = loja.listarPecas().filter((p) => p.status === "disponivel");
    await reservar(peca.id);

    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    expect(new Date(pedido.pixExpiraEm).getTime()).toBe(relogio + 15 * MINUTO);
    // a peça continua reservada enquanto o Pix vale
    expect(loja.peca(peca.id)?.reservadaAte).toBe(pedido.pixExpiraEm);
  });

  it("com duas peças colocadas na sacola em horas diferentes, as duas vencem junto com o Pix", async () => {
    const [primeira, segunda] = loja.listarPecas().filter((p) => p.status === "disponivel");
    await reservar(primeira.id);
    relogio += 10 * MINUTO;
    await reservar(segunda.id);

    relogio += 2 * MINUTO;
    const pedido = await fazerPedido([primeira.id, segunda.id]);

    expect(new Date(pedido.pixExpiraEm).getTime()).toBe(relogio + 15 * MINUTO);
    expect(loja.peca(primeira.id)?.reservadaAte).toBe(pedido.pixExpiraEm);
    expect(loja.peca(segunda.id)?.reservadaAte).toBe(pedido.pixExpiraEm);
  });

  it("dá para pagar até o fim do prazo e não depois dele", async () => {
    const [peca] = loja.listarPecas().filter((p) => p.status === "disponivel");
    await reservar(peca.id);
    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    relogio += 14 * MINUTO;
    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(200);
    expect(loja.peca(peca.id)?.status).toBe("vendida");
  });

  it("depois do prazo do Pix, o pagamento é recusado e a peça volta à vitrine", async () => {
    const [peca] = loja.listarPecas().filter((p) => p.status === "disponivel");
    await reservar(peca.id);
    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    relogio += 16 * MINUTO;
    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(409);
    expect(loja.peca(peca.id)?.status).toBe("disponivel");
  });
});
