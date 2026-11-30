import { type CanActivate, type ExecutionContext, Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";
import type { Banco, UsuarioRegistro } from "../banco.js";
import type { Config } from "../config.js";
import { lerTokenAcesso } from "../tokens.js";
import { BANCO, CONFIG, ERRO_BLOQUEADA, Recusa } from "./comum.js";
import { LimitesService } from "./servicos.js";

type RequisicaoComUsuario = Request & { usuario?: UsuarioRegistro };

/**
 * Rotas privadas: exigem o token de acesso (Authorization: Bearer …) de uma conta que ainda existe.
 * A conta é relida do banco: uma conta excluída ou bloqueada perde o acesso na hora, mesmo com token válido.
 */
@Injectable()
export class AutenticadoGuard implements CanActivate {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<RequisicaoComUsuario>();
    const [tipo, token] = (req.get("authorization") ?? "").split(" ");
    const dados = tipo === "Bearer" && token ? await lerTokenAcesso(token, this.config.jwtSegredo) : null;
    const usuario = dados ? await this.banco.usuarioPorId(dados.sub) : undefined;
    if (!usuario) throw new Recusa(401, "não autenticado.");
    if (usuario.bloqueada) throw new Recusa(403, ERRO_BLOQUEADA);
    req.usuario = usuario;
    return true;
  }
}

/** Painel do admin: só a administradora master (o perfil vem do banco, não só do token). Use depois do AutenticadoGuard. */
@Injectable()
export class AdminMasterGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    if (ctx.switchToHttp().getRequest<RequisicaoComUsuario>().usuario?.perfil !== "ADMIN_MASTER") {
      throw new Recusa(403, "acesso restrito à administração.");
    }
    return true;
  }
}

/** Limite de cadastros por IP. É guard para rodar antes da validação do corpo, como antes da migração. */
@Injectable()
export class LimiteCadastroGuard implements CanActivate {
  constructor(@Inject(LimitesService) private readonly limites: LimitesService) {}

  canActivate(ctx: ExecutionContext) {
    const ip = ctx.switchToHttp().getRequest<Request>().ip ?? "desconhecido";
    const ate = this.limites.cadastros.bloqueadoAte(`ip:${ip}`);
    if (ate) throw this.limites.bloqueado(ate);
    return true;
  }
}
