import { randomUUID } from "node:crypto";
import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { emailDuplicado, type Banco, type UsuarioRegistro } from "../banco.js";
import type { Config } from "../config.js";
import { cifrarCpf, hashCpf } from "../cpf-cripto.js";
import { conferirSenha, gerarHashSenha } from "../senhas.js";
import { hashToken } from "../tokens.js";
import { esquemaCadastro, esquemaLogin } from "../validacao.js";
import type { z } from "zod";
import { BANCO, CONFIG, ERRO_BLOQUEADA, Recusa, RELOGIO, ValidacaoZod } from "./comum.js";
import { ApiBody, ApiCookieAuth, ApiOkResponse, ApiCreatedResponse, ApiNoContentResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CadastroDto, Erros, LoginDto, SaudeDto, SessaoDto } from "./dto.js";
import { LimiteCadastroGuard } from "./guards.js";
import { LimitesService, SessoesService } from "./servicos.js";

const ERRO_CREDENCIAIS = "e-mail ou senha incorretos.";
const ERRO_EMAIL_EM_USO = "já existe uma conta com esse e-mail.";
/** Não repete o CPF nem diz de quem é a conta. */
const ERRO_CPF_EM_USO = "este CPF já está vinculado a uma conta. se a conta é sua, entre com seu e-mail.";
const SESSAO_EXPIRADA = "sessão expirada. entre de novo.";

/** Cadastro, login e sessão (Req. 001): POST /auth/cadastro, /login, /refresh e /logout. */
@ApiTags("Sessão")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(RELOGIO) private readonly agora: () => number,
    @Inject(LimitesService) private readonly limites: LimitesService,
    @Inject(SessoesService) private readonly sessoes: SessoesService,
  ) {}

  @Get("saude")
  @ApiOperation({ summary: "Saúde do serviço", description: "Usada pelo health check do Render." })
  @ApiOkResponse({ type: SaudeDto })
  saude() {
    return { ok: true };
  }

  @Post("cadastro")
  @HttpCode(201)
  @UseGuards(LimiteCadastroGuard)
  @ApiOperation({
    summary: "Cria a conta e já abre a sessão",
    description: "Senha com Argon2id e CPF cifrado. Devolve o token de acesso e manda o refresh token no cookie httpOnly. Limite: 10 cadastros por hora por IP.",
  })
  @ApiBody({ type: CadastroDto })
  @ApiCreatedResponse({ type: SessaoDto, description: "Conta criada. O cookie desapego_refresh vem no Set-Cookie." })
  @Erros(400, 409, 413, 429)
  async cadastrar(
    @Body(new ValidacaoZod(esquemaCadastro)) dados: z.infer<typeof esquemaCadastro>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.limites.cadastros.registrarFalha(`ip:${req.ip ?? "desconhecido"}`); // conta cada cadastro feito pelo IP

    const { nome, email, cpf, senha } = dados;
    const cpfHash = hashCpf(cpf, this.config.cpf);
    const emailEmUso = new Recusa(409, ERRO_EMAIL_EM_USO, { email: ERRO_EMAIL_EM_USO });
    const cpfEmUso = new Recusa(409, ERRO_CPF_EM_USO, { cpf: ERRO_CPF_EM_USO });
    if (await this.banco.usuarioPorEmail(email)) throw emailEmUso;
    if (await this.banco.cpfEmUso(cpfHash)) throw cpfEmUso;

    const id = randomUUID();
    const usuario: UsuarioRegistro = {
      id,
      nome,
      email,
      senha_hash: await gerarHashSenha(senha),
      perfil: "USUARIO",
      bloqueada: false,
      criado_em: new Date(this.agora()).toISOString(),
      cpf_hash: cpfHash,
      cpf_cifrado: cifrarCpf(cpf, id, this.config.cpf),
    };
    try {
      await this.banco.criarUsuario(usuario);
    } catch (erro) {
      // corrida entre dois cadastros com o mesmo e-mail ou CPF: a restrição UNIQUE do banco decide.
      // O erro do banco não vai para o log nem para a resposta.
      if (emailDuplicado(erro)) throw (await this.banco.cpfEmUso(cpfHash)) ? cpfEmUso : emailEmUso;
      throw erro;
    }
    return this.sessoes.abrir(res, usuario);
  }

  @Post("login")
  @HttpCode(200)
  @ApiOperation({
    summary: "Entra com e-mail e senha",
    description: "A mesma mensagem para e-mail inexistente e senha errada. 5 erros em 15 minutos bloqueiam por 15 minutos (por e-mail e por IP).",
  })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ type: SessaoDto, description: "Sessão aberta. O cookie desapego_refresh vem no Set-Cookie." })
  @Erros(400, 401, 403, 429)
  async entrar(
    @Body(new ValidacaoZod(esquemaLogin)) dados: z.infer<typeof esquemaLogin>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { email, senha } = dados;
    const { falhasLogin } = this.limites;
    const chaves = [`email:${email}`, `ip:${req.ip ?? "desconhecido"}`];
    const ate = Math.max(...chaves.map((c) => falhasLogin.bloqueadoAte(c) ?? 0));
    if (ate > this.agora()) throw this.limites.bloqueado(ate);

    const usuario = await this.banco.usuarioPorEmail(email);
    // sem usuário, conferirSenha gasta o mesmo tempo com um hash fictício: a resposta não revela se o e-mail existe
    if (!(await conferirSenha(senha, usuario?.senha_hash)) || !usuario) {
      chaves.forEach((c) => falhasLogin.registrarFalha(c));
      throw new Recusa(401, ERRO_CREDENCIAIS);
    }
    falhasLogin.limpar(chaves[0]);
    // só depois da senha certa: assim o bloqueio não revela quais e-mails existem
    if (usuario.bloqueada) throw new Recusa(403, ERRO_BLOQUEADA);
    return this.sessoes.abrir(res, usuario);
  }

  @Post("refresh")
  @HttpCode(200)
  @ApiCookieAuth("refresh")
  @ApiOperation({
    summary: "Renova o token de acesso",
    description: "Usa o refresh token do cookie e troca por um novo (rotação). Um refresh token já usado derruba todas as sessões da conta.",
  })
  @ApiOkResponse({ type: SessaoDto })
  @Erros(401)
  async renovar(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: string | undefined = req.cookies?.[this.config.cookieNome];
    const sessao = token ? await this.banco.sessaoPorHash(hashToken(token)) : undefined;
    const expirada = () => {
      this.sessoes.limparCookie(res);
      return new Recusa(401, SESSAO_EXPIRADA);
    };
    if (!sessao) throw expirada();
    if (sessao.revogada_em) {
      // um refresh token já usado voltou: pode ter sido roubado. Derruba todas as sessões da conta.
      await this.banco.revogarSessoesDoUsuario(sessao.usuario_id);
      throw expirada();
    }
    const usuario = await this.banco.usuarioPorId(sessao.usuario_id);
    if (!usuario || usuario.bloqueada || new Date(sessao.expira_em).getTime() <= this.agora()) {
      await this.banco.revogarSessao(sessao.id);
      throw expirada();
    }
    // rotação: cada refresh token vale uma vez só
    await this.banco.revogarSessao(sessao.id);
    return this.sessoes.abrir(res, usuario);
  }

  @Post("logout")
  @HttpCode(204)
  @ApiCookieAuth("refresh")
  @ApiOperation({ summary: "Sai da conta", description: "Revoga a sessão deste aparelho e apaga o cookie." })
  @ApiNoContentResponse({ description: "Sessão encerrada." })
  async sair(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: string | undefined = req.cookies?.[this.config.cookieNome];
    const sessao = token ? await this.banco.sessaoPorHash(hashToken(token)) : undefined;
    if (sessao) await this.banco.revogarSessao(sessao.id);
    this.sessoes.limparCookie(res);
  }
}
