import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Response } from "express";
import type { Banco, UsuarioRegistro } from "../banco.js";
import type { Config } from "../config.js";
import { LimiteTentativas } from "../limite.js";
import { temChavePixUtilizavel } from "../pix.js";
import { conferirSenha } from "../senhas.js";
import { gerarTokenAcesso, gerarTokenRefresh, hashToken } from "../tokens.js";
import { BANCO, CONFIG, MINUTO, PIX_SEGREDO, Recusa, RELOGIO } from "./comum.js";

/**
 * Dados públicos do usuário. Lista fechada de campos: a senha, o CPF e os hashes nunca saem do serviço.
 * O perfil serve para o site mostrar o painel.
 */
export const publico = (u: UsuarioRegistro) => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil });

/** Limites de tentativas (login, cadastro e reautenticação). Em memória: o serviço roda numa instância só. */
@Injectable()
export class LimitesService {
  /** 5 erros em 15 min bloqueiam por 15 min (por e-mail, por IP e por conta). */
  readonly falhasLogin: LimiteTentativas;
  /** Cadastros por IP: 10 por hora (ou LIMITE_CADASTROS_POR_HORA). */
  readonly cadastros: LimiteTentativas;

  constructor(
    @Inject(CONFIG) config: Config,
    @Inject(RELOGIO) private readonly agora: () => number,
  ) {
    this.falhasLogin = new LimiteTentativas(5, 15 * MINUTO, 15 * MINUTO, agora);
    this.cadastros = new LimiteTentativas(config.cadastrosPorHora ?? 10, 60 * MINUTO, 60 * MINUTO, agora);
  }

  /** 429 com Retry-After (em segundos) até o fim do bloqueio. */
  bloqueado(ate: number) {
    return new Recusa(429, "muitas tentativas seguidas. espere alguns minutos e tente de novo.", undefined, {
      "Retry-After": String(Math.ceil((ate - this.agora()) / 1000)),
    });
  }

  /**
   * Reautenticação para operações sensíveis (trocar e-mail ou senha, cadastrar a chave Pix, excluir a conta).
   * Erros contam no mesmo limite do login: 5 senhas erradas bloqueiam por 15 minutos.
   */
  async reautenticar(usuario: UsuarioRegistro, senha: string | undefined, campo: string) {
    const chave = `conta:${usuario.id}`;
    const ate = this.falhasLogin.bloqueadoAte(chave);
    if (ate) throw this.bloqueado(ate);
    if (!senha || !(await conferirSenha(senha, usuario.senha_hash))) {
      this.falhasLogin.registrarFalha(chave);
      throw new Recusa(403, "senha atual incorreta.", { [campo]: "senha atual incorreta." });
    }
    this.falhasLogin.limpar(chave);
  }
}

/** Sessões: token de acesso (JWT curto) e refresh token no cookie httpOnly, com rotação. */
@Injectable()
export class SessoesService {
  constructor(
    @Inject(BANCO) private readonly banco: Banco,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(RELOGIO) private readonly agora: () => number,
    @Inject(PIX_SEGREDO) private readonly pixSegredo: Buffer,
  ) {}

  /** Token de acesso com o que os outros serviços precisam (inclui se a conta já tem chave Pix). */
  async tokenAcesso(usuario: Pick<UsuarioRegistro, "id" | "nome" | "perfil">) {
    const temChavePix = await temChavePixUtilizavel(this.banco, this.pixSegredo, usuario.id);
    return gerarTokenAcesso(
      { sub: usuario.id, nome: usuario.nome, perfil: usuario.perfil, temChavePix },
      this.config.jwtSegredo,
      this.config.acessoMinutos,
    );
  }

  /** Abre uma sessão: grava o hash do refresh token, manda o cookie e devolve o token de acesso. */
  async abrir(res: Response, usuario: UsuarioRegistro) {
    const refresh = gerarTokenRefresh();
    const expira = new Date(this.agora() + this.config.refreshDias * 24 * 60 * MINUTO);
    await this.banco.criarSessao({ id: randomUUID(), usuario_id: usuario.id, token_hash: hashToken(refresh), expira_em: expira.toISOString() });
    res.cookie(this.config.cookieNome, refresh, {
      httpOnly: true,
      secure: this.config.cookieSeguro,
      sameSite: "strict",
      path: this.config.cookiePath,
      expires: expira,
    });
    const acesso = await this.tokenAcesso(usuario);
    return { usuario: publico(usuario), accessToken: acesso.token, expiraEm: acesso.expiraEm };
  }

  limparCookie(res: Response) {
    const { cookieNome, cookieSeguro, cookiePath } = this.config;
    res.clearCookie(cookieNome, { httpOnly: true, secure: cookieSeguro, sameSite: "strict", path: cookiePath });
  }
}
