import { Body, Controller, Get, Inject, Param, Patch, Put, UseGuards, UseInterceptors } from "@nestjs/common";
import { z } from "zod";
import { cifrarChavePix } from "../../../comum/chave-pix.js";
import type { Banco, UsuarioRegistro } from "../banco.js";
import { estadoChavePix, nomeNaVitrine, perfilPublico, temChavePixUtilizavel } from "../pix.js";
import { esquemaChavePix, esquemaVendedora } from "../validacao.js";
import { BANCO, PIX_SEGREDO, Recusa, SemCacheInterceptor, UsuarioAtual, ValidacaoZod } from "./comum.js";
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { ChavePixDto, ChavePixSalvaDto, Erros, VendedoraDto, VendedoraRespostaDto, VitrineVendedoraRespostaDto } from "./dto.js";
import { AutenticadoGuard } from "./guards.js";
import { LimitesService, SessoesService } from "./servicos.js";

/**
 * Perfil de vendedora e chave Pix (Req. 002). Sempre a conta do token: nunca um id da URL.
 * GET e PATCH /auth/me/vendedora e PUT /auth/me/pix.
 */
@ApiTags("Vendedora e chave Pix")
@ApiBearerAuth("jwt")
@Erros(401, 403)
@Controller("auth/me")
@UseGuards(AutenticadoGuard)
@UseInterceptors(SemCacheInterceptor)
export class VendedoraController {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(PIX_SEGREDO) private readonly pixSegredo: Buffer,
    @Inject(LimitesService) private readonly limites: LimitesService,
    @Inject(SessoesService) private readonly sessoes: SessoesService,
  ) {}

  /** Dados privados da própria vendedora. A chave Pix sai só mascarada (ou indisponível, se não abrir). */
  private async perfil(usuario: UsuarioRegistro) {
    return {
      id: usuario.id,
      nomePublico: usuario.nome_publico || null,
      nomeNaVitrine: nomeNaVitrine(usuario),
      cidade: usuario.cidade ?? null,
      ...estadoChavePix(await this.banco.chavePix(usuario.id), this.pixSegredo),
    };
  }

  /** READ: perfil de vendedora (nome público, cidade e a chave Pix mascarada). */
  @Get("vendedora")
  @ApiOperation({ summary: "Meu perfil de vendedora", description: "Nome público, cidade e a chave Pix só mascarada. Resposta com Cache-Control: no-store." })
  @ApiOkResponse({ type: VendedoraRespostaDto })
  async ler(@UsuarioAtual() usuario: UsuarioRegistro) {
    return { vendedora: await this.perfil(usuario) };
  }

  /** UPDATE: nome público e cidade. */
  @Patch("vendedora")
  @ApiOperation({ summary: "Edita nome público e cidade", description: "O nome público não pode ter CPF nem sequência longa de números." })
  @ApiBody({ type: VendedoraDto })
  @ApiOkResponse({ type: VendedoraRespostaDto })
  @Erros(400)
  async atualizar(@UsuarioAtual() usuario: UsuarioRegistro, @Body(new ValidacaoZod(esquemaVendedora)) dados: z.infer<typeof esquemaVendedora>) {
    const { nomePublico, cidade } = dados;
    await this.banco.atualizarPerfilVendedora(usuario.id, nomePublico, cidade);
    return { vendedora: await this.perfil({ ...usuario, nome_publico: nomePublico, cidade }) };
  }

  /** UPDATE: cadastra ou troca a chave Pix. Pede a senha atual: trocar a chave muda para onde vai o dinheiro. */
  @Put("pix")
  @ApiOperation({
    summary: "Cadastra ou troca a chave Pix",
    description: "Pede a senha atual. A chave é validada conforme o tipo e fica cifrada (AES-256-GCM). Devolve um token novo com temChavePix: true, que libera publicar anúncios.",
  })
  @ApiBody({ type: ChavePixDto })
  @ApiOkResponse({ type: ChavePixSalvaDto })
  @Erros(400, 429)
  async salvarPix(@UsuarioAtual() usuario: UsuarioRegistro, @Body(new ValidacaoZod(esquemaChavePix)) dados: z.infer<typeof esquemaChavePix>) {
    await this.limites.reautenticar(usuario, dados.senhaAtual, "senhaAtual");
    const { tipo, chave } = dados;
    await this.banco.salvarChavePix(usuario.id, tipo, cifrarChavePix(chave, this.pixSegredo, usuario.id));
    // token novo com temChavePix: true, para a vendedora já poder anunciar sem entrar de novo
    const acesso = await this.sessoes.tokenAcesso(usuario);
    return { vendedora: await this.perfil(usuario), accessToken: acesso.token, expiraEm: acesso.expiraEm };
  }
}

/**
 * Perfil público da vendedora (vitrine): GET /auth/vendedoras/:id, sem login.
 * Sem e-mail, sem documento e sem chave Pix. Só existe para quem já é vendedora (tem chave Pix) e não está bloqueada.
 */
@ApiTags("Vendedora e chave Pix")
@Controller("auth/vendedoras")
export class VitrineVendedoraController {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(PIX_SEGREDO) private readonly pixSegredo: Buffer,
  ) {}

  @Get(":id")
  @ApiOperation({ summary: "Perfil público da vendedora (sem login)", description: "Só nome público e cidade: sem e-mail, documento ou chave Pix. Só existe para quem tem chave Pix e não está bloqueada." })
  @ApiParam({ name: "id", type: String, format: "uuid" })
  @ApiOkResponse({ type: VitrineVendedoraRespostaDto })
  @Erros(404)
  async ler(@Param("id") idBruto: string) {
    const id = z.string().uuid().safeParse(idBruto);
    const usuario = id.success ? await this.banco.usuarioPorId(id.data) : undefined;
    if (!usuario || usuario.bloqueada || !(await temChavePixUtilizavel(this.banco, this.pixSegredo, usuario.id))) {
      throw new Recusa(404, "vendedora não encontrada.");
    }
    return { vendedora: perfilPublico(usuario) };
  }
}
