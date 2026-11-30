import { Body, Controller, Delete, Get, HttpCode, Inject, Patch, Put, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import type { z } from "zod";
import { emailDuplicado, type Banco, type UsuarioRegistro } from "../banco.js";
import { gerarHashSenha } from "../senhas.js";
import { esquemaExclusao, esquemaPerfil, esquemaSenha } from "../validacao.js";
import { BANCO, Recusa, UsuarioAtual, ValidacaoZod } from "./comum.js";
import { ApiBearerAuth, ApiBody, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Erros, ExclusaoDto, PerfilAtualizadoDto, PerfilDto, SessaoDto, TrocaSenhaDto, UsuarioRespostaDto } from "./dto.js";
import { AutenticadoGuard } from "./guards.js";
import { LimitesService, publico, SessoesService } from "./servicos.js";

const ERRO_EMAIL_EM_USO = "já existe uma conta com esse e-mail.";

/** CRUD da própria conta (Req. 001): GET, PATCH e DELETE /auth/me e PUT /auth/me/senha. */
@ApiTags("Minha conta")
@ApiBearerAuth("jwt")
@Erros(401)
@Controller("auth/me")
@UseGuards(AutenticadoGuard)
export class ContaController {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(LimitesService) private readonly limites: LimitesService,
    @Inject(SessoesService) private readonly sessoes: SessoesService,
  ) {}

  /** READ: dados do usuário logado. */
  @Get()
  @ApiOperation({ summary: "Dados da conta logada", description: "Sem senha, CPF nem hashes: só id, nome, e-mail e perfil." })
  @ApiOkResponse({ type: UsuarioRespostaDto })
  @Erros(403)
  ler(@UsuarioAtual() usuario: UsuarioRegistro) {
    return { usuario: publico(usuario) };
  }

  /** UPDATE: nome e e-mail. Trocar o e-mail pede a senha atual. */
  @Patch()
  @ApiOperation({ summary: "Edita nome e e-mail", description: "Trocar o e-mail pede a senha atual. Devolve um token novo, porque o nome vai dentro do JWT." })
  @ApiBody({ type: PerfilDto })
  @ApiOkResponse({ type: PerfilAtualizadoDto })
  @Erros(400, 403, 409, 429)
  async atualizar(@UsuarioAtual() usuario: UsuarioRegistro, @Body(new ValidacaoZod(esquemaPerfil)) dados: z.infer<typeof esquemaPerfil>) {
    const { nome, email, senhaAtual } = dados;
    if (email !== usuario.email) {
      await this.limites.reautenticar(usuario, senhaAtual, "senhaAtual");
      const dono = await this.banco.usuarioPorEmail(email);
      if (dono && dono.id !== usuario.id) throw new Recusa(409, ERRO_EMAIL_EM_USO);
    }
    try {
      await this.banco.atualizarPerfil(usuario.id, nome, email);
    } catch (erro) {
      if (emailDuplicado(erro)) throw new Recusa(409, ERRO_EMAIL_EM_USO);
      throw erro;
    }
    // o nome vai dentro do JWT: devolve um token de acesso novo (a sessão do cookie continua a mesma)
    const acesso = await this.sessoes.tokenAcesso({ ...usuario, nome });
    return { usuario: publico({ ...usuario, nome, email }), accessToken: acesso.token, expiraEm: acesso.expiraEm };
  }

  /** UPDATE: troca de senha com a senha atual. Derruba as outras sessões e abre uma nova neste aparelho. */
  @Put("senha")
  @ApiOperation({ summary: "Troca a senha", description: "Confere a senha atual, derruba as sessões de todos os aparelhos e abre uma nova neste." })
  @ApiBody({ type: TrocaSenhaDto })
  @ApiOkResponse({ type: SessaoDto })
  @Erros(400, 403, 429)
  async trocarSenha(
    @UsuarioAtual() usuario: UsuarioRegistro,
    @Body(new ValidacaoZod(esquemaSenha)) dados: z.infer<typeof esquemaSenha>,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.limites.reautenticar(usuario, dados.senhaAtual, "senhaAtual");
    await this.banco.atualizarSenha(usuario.id, await gerarHashSenha(dados.novaSenha));
    await this.banco.revogarSessoesDoUsuario(usuario.id);
    return this.sessoes.abrir(res, usuario);
  }

  /** DELETE: exclusão definitiva com a senha. Encerra todas as sessões e apaga o cookie. */
  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: "Exclui a conta", description: "Definitivo. Pede a senha, encerra todas as sessões e apaga o cookie. A conta master não pode ser excluída." })
  @ApiBody({ type: ExclusaoDto })
  @ApiNoContentResponse({ description: "Conta excluída." })
  @Erros(400, 403, 429)
  async excluir(
    @UsuarioAtual() usuario: UsuarioRegistro,
    @Body() corpo: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    // antes de validar o corpo: a conta master nunca é excluída, nem com a senha certa
    if (usuario.perfil === "ADMIN_MASTER") throw new Recusa(403, "a conta da administradora master não pode ser excluída.");
    const dados = new ValidacaoZod(esquemaExclusao, {}).transform(corpo);
    await this.limites.reautenticar(usuario, dados.senha, "senha");
    await this.banco.revogarSessoesDoUsuario(usuario.id);
    await this.banco.excluirUsuario(usuario.id);
    this.sessoes.limparCookie(res);
  }
}
