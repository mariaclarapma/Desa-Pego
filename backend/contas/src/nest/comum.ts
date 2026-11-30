import {
  type ArgumentsHost,
  Catch,
  type CallHandler,
  createParamDecorator,
  type ExceptionFilter,
  type ExecutionContext,
  HttpException,
  Injectable,
  type NestInterceptor,
  NotFoundException,
  type PipeTransform,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import type { UsuarioRegistro } from "../banco.js";
import { errosPorCampo } from "../validacao.js";

/**
 * Peças do Nest compartilhadas pelos controllers do serviço de contas.
 *
 * As respostas de erro seguem o formato que o site já usa: `{ erro, campos? }`. Por isso o serviço
 * lança `Recusa` (uma HttpException com esse corpo) e o `FiltroErros` monta a resposta.
 */

/** Tokens de injeção. O esbuild (tsx, vitest e o build) não emite os metadados de tipo, então toda injeção é por token. */
export const BANCO = Symbol("BANCO");
export const CONFIG = Symbol("CONFIG");
export const RELOGIO = Symbol("RELOGIO");
export const PIX_SEGREDO = Symbol("PIX_SEGREDO");

export const MINUTO = 60_000;
export const ERRO_BLOQUEADA = "esta conta está bloqueada. fale com a administração do desaPego.";

/** Erro esperado da regra de negócio: status HTTP, corpo `{ erro, campos? }` e cabeçalhos opcionais (ex.: Retry-After). */
export class Recusa extends HttpException {
  constructor(
    status: number,
    erro: string,
    campos?: Record<string, string>,
    readonly cabecalhos: Record<string, string> = {},
  ) {
    super(campos ? { erro, campos } : { erro }, status);
  }
}

/** Valida o corpo com um esquema zod. Inválido: 400 com a mensagem de cada campo, como antes. */
export class ValidacaoZod<T extends z.ZodType> implements PipeTransform {
  constructor(
    private readonly esquema: T,
    private readonly vazio: unknown = undefined,
  ) {}

  transform(valor: unknown): z.infer<T> {
    const dados = this.esquema.safeParse(valor ?? this.vazio);
    if (!dados.success) throw new Recusa(400, "confira os dados do formulário.", errosPorCampo(dados.error));
    return dados.data;
  }
}

/** A conta autenticada pelo `AutenticadoGuard` (relida do banco a cada requisição). */
export const UsuarioAtual = createParamDecorator(
  (_dados: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request & { usuario: UsuarioRegistro }>().usuario,
);

/** Respostas com dados da vendedora não ficam em cache (navegador ou proxy). */
@Injectable()
export class SemCacheInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    ctx.switchToHttp().getResponse<Response>().set("Cache-Control", "no-store");
    return next.handle();
  }
}

/**
 * Filtro global: transforma qualquer erro na resposta JSON do serviço.
 * - `Recusa`: o status e o corpo dela.
 * - rota inexistente: 404 "rota não encontrada.".
 * - JSON malformado ou grande demais (erros do express.json, convertidos pelo Nest): 400 e 413.
 * - o resto: 500 genérico, sem expor detalhes; o erro vai só para o log.
 */
@Catch()
export class FiltroErros implements ExceptionFilter {
  catch(erro: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (erro instanceof Recusa) {
      res.set(erro.cabecalhos);
      return res.status(erro.getStatus()).json(erro.getResponse());
    }
    if (erro instanceof NotFoundException) return res.status(404).json({ erro: "rota não encontrada." });
    // o Nest converte os erros do express.json em HttpException: 400 (JSON malformado) e 413 (corpo grande demais)
    const status = erro instanceof HttpException ? erro.getStatus() : 500;
    if (status === 400) return res.status(400).json({ erro: "JSON inválido." });
    if (status === 413) return res.status(413).json({ erro: "requisição grande demais." });
    if (erro instanceof z.ZodError) return res.status(400).json({ erro: "confira os dados enviados." });
    console.error("[contas]", erro);
    res.status(500).json({ erro: "erro interno. tente de novo." });
  }
}
