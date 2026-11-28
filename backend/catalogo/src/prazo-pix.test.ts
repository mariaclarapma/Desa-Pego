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

const disponiveis = () => loja.listarPecas().filter((p) => p.status === "disponivel");
const reservar = async (pecaId: string) => request(app).post(`/pecas/${pecaId}/reservar`).set(await loginDaAna()).expect(200);
const fazerPedido = async (itens: string[]) =>
  (await request(app).post("/pedidos").set(await loginDaAna()).send({ comprador: COMPRADOR, endereco: ENDERECO, itens }).expect(201)).body;
const reservadaAte = (pecaId: string) => new Date(loja.peca(pecaId)!.reservadaAte!).getTime();

describe("prazo do Pix: 5 minutos, contados do pedido (issue #011)", () => {
  it("o Pix vale 5 minutos mesmo com a peça há 14 minutos na sacola, e a reserva cobre o Pix inteiro", async () => {
    const [peca] = disponiveis();
    await reservar(peca.id);

    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    expect(new Date(pedido.pixExpiraEm).getTime()).toBe(relogio + 5 * MINUTO);
    // a reserva só tinha 1 minuto: foi estendida até o fim do Pix
    expect(reservadaAte(peca.id)).toBe(relogio + 5 * MINUTO);
  });

  it("peça que acabou de entrar na sacola: o Pix vale 5 minutos e a reserva de 15 não é encurtada", async () => {
    const [peca] = disponiveis();
    await reservar(peca.id);
    const antes = reservadaAte(peca.id);

    const pedido = await fazerPedido([peca.id]);

    expect(new Date(pedido.pixExpiraEm).getTime()).toBe(relogio + 5 * MINUTO);
    expect(reservadaAte(peca.id)).toBe(antes);
  });

  it("duas peças da sacola em horas diferentes: a reserva de cada uma cobre o Pix inteiro", async () => {
    const [primeira, segunda] = disponiveis();
    await reservar(primeira.id);
    relogio += 10 * MINUTO;
    await reservar(segunda.id);

    relogio += 2 * MINUTO;
    const pedido = await fazerPedido([primeira.id, segunda.id]);
    const pixAte = new Date(pedido.pixExpiraEm).getTime();

    expect(pixAte).toBe(relogio + 5 * MINUTO);
    // a primeira só tinha 3 minutos de reserva e foi estendida; a segunda já tinha mais e ficou como estava
    expect(reservadaAte(primeira.id)).toBe(pixAte);
    expect(reservadaAte(segunda.id)).toBeGreaterThanOrEqual(pixAte);
  });

  it("dá para pagar até o fim dos 5 minutos", async () => {
    const [peca] = disponiveis();
    await reservar(peca.id);
    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    relogio += 4 * MINUTO;
    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(200);
    expect(loja.peca(peca.id)?.status).toBe("vendida");
  });

  it("depois dos 5 minutos o pagamento é recusado e a peça volta à vitrine", async () => {
    const [peca] = disponiveis();
    await reservar(peca.id);
    relogio += 14 * MINUTO;
    const pedido = await fazerPedido([peca.id]);

    relogio += 6 * MINUTO;
    await request(app).post(`/integracao/pagamentos/${pedido.id}/confirmar`).set("X-API-Key", CHAVE).expect(409);
    expect(loja.peca(peca.id)?.status).toBe("disponivel");
  });

  it("Pix vencido libera a peça mesmo que a reserva da sacola ainda fosse durar", async () => {
    const [peca] = disponiveis();
    await reservar(peca.id);
    const pedido = await fazerPedido([peca.id]);

    relogio += 6 * MINUTO;
    expect(await app.compras.expirarVencidos()).toBe(1);

    expect(loja.pedido(pedido.id)?.status).toBe("cancelado");
    expect(loja.peca(peca.id)).toMatchObject({ status: "disponivel", reservadaPor: null });
  });
});
