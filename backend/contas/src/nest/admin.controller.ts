import { Controller, Get, HttpCode, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { z } from "zod";
import type { Banco } from "../banco.js";
import { BANCO, Recusa } from "./comum.js";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from "@nestjs/swagger";
import { BloqueioDto, Erros, ListaUsuariosDto } from "./dto.js";
import { AdminMasterGuard, AutenticadoGuard } from "./guards.js";
import { publico } from "./servicos.js";

const idConta = z.string().uuid("id inválido.");

/** Painel do admin (Módulo 05): usuárias. Só a administradora master. */
@ApiTags("Administração")
@ApiBearerAuth("jwt")
@Erros(401, 403)
@Controller("auth/admin/usuarios")
@UseGuards(AutenticadoGuard, AdminMasterGuard)
export class AdminController {
  constructor(@Inject(BANCO) private readonly banco: Banco) {}

  @Get()
  @ApiOperation({ summary: "Lista as contas (só a administradora master)", description: "Busca por nome ou e-mail. Sem CPF nem hashes." })
  @ApiQuery({ name: "busca", required: false, type: String, description: "Trecho do nome ou do e-mail (até 120 caracteres)." })
  @ApiOkResponse({ type: ListaUsuariosDto })
  @Erros(400)
  async listar(@Query("busca") busca: unknown) {
    return { usuarios: await this.banco.listarUsuarios(z.string().max(120).optional().parse(busca) ?? "") };
  }

  @Post(":id/bloquear")
  @HttpCode(200)
  @ApiOperation({ summary: "Bloqueia uma conta", description: "A conta não entra mais e todas as sessões dela caem. A administradora master não pode ser bloqueada." })
  @ApiParam({ name: "id", type: String, format: "uuid" })
  @ApiOkResponse({ type: BloqueioDto })
  @Erros(400, 404)
  bloquear(@Param("id") id: string) {
    return this.mudarBloqueio(id, true);
  }

  @Post(":id/desbloquear")
  @HttpCode(200)
  @ApiOperation({ summary: "Desbloqueia uma conta" })
  @ApiParam({ name: "id", type: String, format: "uuid" })
  @ApiOkResponse({ type: BloqueioDto })
  @Erros(400, 404)
  desbloquear(@Param("id") id: string) {
    return this.mudarBloqueio(id, false);
  }

  private async mudarBloqueio(idBruto: string, bloquear: boolean) {
    const id = idConta.safeParse(idBruto);
    if (!id.success) throw new Recusa(400, "id inválido.");
    const alvo = await this.banco.usuarioPorId(id.data);
    if (!alvo) throw new Recusa(404, "conta não encontrada.");
    if (alvo.perfil === "ADMIN_MASTER") throw new Recusa(403, "a administradora master não pode ser bloqueada.");
    await this.banco.definirBloqueio(alvo.id, bloquear);
    // bloquear derruba as sessões: a pessoa não renova o acesso nem em outros aparelhos
    if (bloquear) await this.banco.revogarSessoesDoUsuario(alvo.id);
    return { usuario: { ...publico(alvo), bloqueada: bloquear } };
  }
}
