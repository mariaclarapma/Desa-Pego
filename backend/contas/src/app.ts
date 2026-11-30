import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import helmet from "helmet";
import { cors } from "../../comum/seguranca.js";
import type { Banco } from "./banco.js";
import type { Config } from "./config.js";
import { FiltroErros } from "./nest/comum.js";
import { ContasModule } from "./nest/contas.module.js";
import { configurarSwagger } from "./nest/swagger.js";

/**
 * Serviço de contas (Módulo 01) em NestJS. As rotas ficam nos controllers de `nest/`
 * (veja `ContasModule`); aqui só a aplicação: segurança HTTP, corpo JSON, cookies e o filtro de erros.
 */
export async function criarAppNest(banco: Banco, config: Config, agora: () => number = Date.now) {
  const app = await NestFactory.create<NestExpressApplication>(ContasModule.forRoot(banco, config, agora), {
    // o corpo é lido pelo express.json abaixo, com limite de 10 kB
    bodyParser: false,
    logger: ["error", "warn"],
  });
  app.disable("x-powered-by");
  // o frontend (Next.js, na mesma máquina) repassa as chamadas: o IP real vem do X-Forwarded-For.
  // Na hospedagem (Render) há mais um proxy na frente; veja TRUST_PROXY em config.ts
  app.set("trust proxy", config.trustProxy);
  app.use(helmet());
  // CORS com lista de origens (nunca "*"); origem de fora recebe 403 (comum/seguranca.ts)
  app.use(cors(config.origens));
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.useGlobalFilters(new FiltroErros());
  // documentação Swagger em /auth/docs (no site: /api/auth/docs)
  configurarSwagger(app);
  await app.init();
  return app;
}

/** A aplicação Express já montada pelo Nest (usada pelos testes com o supertest). */
export async function criarApp(banco: Banco, config: Config, agora: () => number = Date.now): Promise<Express> {
  const app = await criarAppNest(banco, config, agora);
  return app.getHttpAdapter().getInstance();
}
