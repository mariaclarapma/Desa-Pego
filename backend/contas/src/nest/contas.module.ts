import { randomBytes } from "node:crypto";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Banco } from "../banco.js";
import type { Config } from "../config.js";
import { AdminController } from "./admin.controller.js";
import { AuthController } from "./auth.controller.js";
import { BANCO, CONFIG, PIX_SEGREDO, RELOGIO } from "./comum.js";
import { ContaController } from "./conta.controller.js";
import { AdminMasterGuard, AutenticadoGuard, LimiteCadastroGuard } from "./guards.js";
import { LimitesService, SessoesService } from "./servicos.js";
import { VendedoraController, VitrineVendedoraController } from "./vendedora.controller.js";

/**
 * Módulo de contas (Módulo 01, Req. 001 e 002). Rotas em /auth:
 * - sessão: POST /cadastro, /login, /refresh e /logout;
 * - CRUD da própria conta: GET, PATCH e DELETE /me e PUT /me/senha;
 * - vendedora e chave Pix: GET e PATCH /me/vendedora, PUT /me/pix e o perfil público GET /vendedoras/:id;
 * - painel do admin: GET /admin/usuarios e POST /admin/usuarios/:id/(des)bloquear.
 *
 * O banco, a configuração e o relógio entram por `forRoot`, para os testes passarem os seus.
 */
@Module({})
export class ContasModule {
  static forRoot(banco: Banco, config: Config, agora: () => number): DynamicModule {
    return {
      module: ContasModule,
      controllers: [AuthController, ContaController, VendedoraController, VitrineVendedoraController, AdminController],
      providers: [
        { provide: BANCO, useValue: banco },
        { provide: CONFIG, useValue: config },
        { provide: RELOGIO, useValue: agora },
        // Req. 002: chave que cifra as chaves Pix. lerConfig exige a de verdade quando o banco é persistente.
        { provide: PIX_SEGREDO, useValue: config.pixCriptoChave ?? randomBytes(32) },
        LimitesService,
        SessoesService,
        AutenticadoGuard,
        AdminMasterGuard,
        LimiteCadastroGuard,
      ],
    };
  }
}
