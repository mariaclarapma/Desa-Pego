import { applyDecorators } from "@nestjs/common";
import { ApiProperty, ApiPropertyOptional, ApiResponse } from "@nestjs/swagger";
import { TIPOS_CHAVE_PIX } from "../../../comum/chave-pix.js";

/**
 * DTOs do serviço de contas para a documentação Swagger (/auth/docs).
 *
 * Quem valida o corpo continua sendo o zod (validacao.ts, pelo pipe ValidacaoZod), com as mensagens em
 * português que o site mostra; estas classes descrevem os mesmos campos e regras. Como o esbuild não
 * emite os metadados de tipo, cada @ApiProperty diz o `type` explicitamente.
 */

const UUID = "3f2b8c1e-7a4d-4e9b-9c21-5d6f0a1b2c3d";
/** Exemplo do Swagger: um texto, e não um JWT de verdade (um token, mesmo inventado, dispara o gitleaks da CI). */
const JWT = "<accessToken: JWT devolvido pelo login>";
const SENHA = "a senha precisa ter de 8 a 128 caracteres, com pelo menos uma letra e um número.";

// ---------------------------------------------------------------- pedidos (corpo)

export class CadastroDto {
  @ApiProperty({ type: String, example: "Ana Souza", maxLength: 120, description: "Nome e sobrenome, só letras." })
  nome!: string;

  @ApiProperty({ type: String, format: "email", example: "ana@exemplo.com", maxLength: 254 })
  email!: string;

  @ApiProperty({ type: String, example: "529.982.247-25", description: "CPF válido, com ou sem pontuação. Fica cifrado no banco e nunca volta nas respostas." })
  cpf!: string;

  @ApiProperty({ type: String, format: "password", example: "garimpo123", minLength: 8, maxLength: 128, description: SENHA })
  senha!: string;
}

export class LoginDto {
  @ApiProperty({ type: String, format: "email", example: "ana@exemplo.com" })
  email!: string;

  @ApiProperty({ type: String, format: "password", example: "garimpo123", maxLength: 128 })
  senha!: string;
}

export class PerfilDto {
  @ApiProperty({ type: String, example: "Ana Souza", maxLength: 120 })
  nome!: string;

  @ApiProperty({ type: String, format: "email", example: "ana@exemplo.com" })
  email!: string;

  @ApiPropertyOptional({ type: String, format: "password", description: "Obrigatória só para trocar o e-mail." })
  senhaAtual?: string;
}

export class TrocaSenhaDto {
  @ApiProperty({ type: String, format: "password", example: "garimpo123" })
  senhaAtual!: string;

  @ApiProperty({ type: String, format: "password", example: "brecho2026", minLength: 8, maxLength: 128, description: `${SENHA} Diferente da atual.` })
  novaSenha!: string;
}

export class ExclusaoDto {
  @ApiProperty({ type: String, format: "password", example: "garimpo123", description: "Senha atual, para confirmar a exclusão." })
  senha!: string;
}

export class VendedoraDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: "Brechó da Ana", maxLength: 40, description: "Vazio ou null: a vitrine mostra o primeiro nome." })
  nomePublico?: string | null;

  @ApiProperty({ type: String, example: "Brasília/DF", minLength: 2, maxLength: 60 })
  cidade!: string;
}

export class ChavePixDto {
  @ApiProperty({ enum: TIPOS_CHAVE_PIX, example: "email" })
  tipo!: string;

  @ApiProperty({ type: String, example: "ana@exemplo.com", maxLength: 120, description: "Validada conforme o tipo. Fica cifrada no banco (AES-256-GCM)." })
  chave!: string;

  @ApiProperty({ type: String, format: "password", example: "garimpo123", description: "Trocar a chave muda para onde vai o dinheiro: pede a senha." })
  senhaAtual!: string;
}

// ---------------------------------------------------------------- respostas

export class UsuarioDto {
  @ApiProperty({ type: String, format: "uuid", example: UUID })
  id!: string;

  @ApiProperty({ type: String, example: "Ana Souza" })
  nome!: string;

  @ApiProperty({ type: String, example: "ana@exemplo.com" })
  email!: string;

  @ApiProperty({ enum: ["USUARIO", "ADMIN", "ADMIN_MASTER"], example: "USUARIO" })
  perfil!: string;
}

export class SessaoDto {
  @ApiProperty({ type: UsuarioDto })
  usuario!: UsuarioDto;

  @ApiProperty({ type: String, example: JWT, description: "Token de acesso (JWT HS256, 15 minutos). Vai no cabeçalho Authorization: Bearer." })
  accessToken!: string;

  @ApiProperty({ type: String, format: "date-time" })
  expiraEm!: string;
}

export class UsuarioRespostaDto {
  @ApiProperty({ type: UsuarioDto })
  usuario!: UsuarioDto;
}

export class PerfilAtualizadoDto extends SessaoDto {}

export class ChavePixMascaradaDto {
  @ApiProperty({ enum: TIPOS_CHAVE_PIX, example: "email" })
  tipo!: string;

  @ApiProperty({ type: String, example: "a***@exemplo.com", description: "Nunca a chave completa." })
  mascarada!: string;

  @ApiProperty({ type: String, format: "date-time" })
  atualizadaEm!: string;
}

export class PerfilVendedoraDto {
  @ApiProperty({ type: String, format: "uuid", example: UUID })
  id!: string;

  @ApiProperty({ type: String, nullable: true, example: "Brechó da Ana" })
  nomePublico!: string | null;

  @ApiProperty({ type: String, example: "Brechó da Ana" })
  nomeNaVitrine!: string;

  @ApiProperty({ type: String, nullable: true, example: "Brasília/DF" })
  cidade!: string | null;

  @ApiProperty({ type: ChavePixMascaradaDto, nullable: true })
  pix!: ChavePixMascaradaDto | null;

  @ApiProperty({ type: Boolean, description: "true se a chave salva não abre mais e precisa ser cadastrada de novo." })
  pixIndisponivel!: boolean;
}

export class VendedoraRespostaDto {
  @ApiProperty({ type: PerfilVendedoraDto })
  vendedora!: PerfilVendedoraDto;
}

export class ChavePixSalvaDto extends VendedoraRespostaDto {
  @ApiProperty({ type: String, example: JWT, description: "Token novo, já com temChavePix: true." })
  accessToken!: string;

  @ApiProperty({ type: String, format: "date-time" })
  expiraEm!: string;
}

export class VendedoraPublicaDto {
  @ApiProperty({ type: String, format: "uuid", example: UUID })
  id!: string;

  @ApiProperty({ type: String, example: "Brechó da Ana" })
  nomePublico!: string;

  @ApiProperty({ type: String, nullable: true, example: "Brasília/DF" })
  cidade!: string | null;
}

export class VitrineVendedoraRespostaDto {
  @ApiProperty({ type: VendedoraPublicaDto })
  vendedora!: VendedoraPublicaDto;
}

export class UsuarioAdminDto extends UsuarioDto {
  @ApiProperty({ type: Boolean })
  bloqueada!: boolean;

  @ApiProperty({ type: String, format: "date-time" })
  criado_em!: string;
}

export class ListaUsuariosDto {
  @ApiProperty({ type: [UsuarioAdminDto], description: "Até 50 contas, das mais novas para as mais antigas." })
  usuarios!: UsuarioAdminDto[];
}

export class BloqueioDto {
  @ApiProperty({ type: UsuarioDto, description: "Os dados da conta e o campo bloqueada." })
  usuario!: UsuarioDto & { bloqueada: boolean };
}

export class SaudeDto {
  @ApiProperty({ type: Boolean, example: true })
  ok!: boolean;
}

/** Corpo de todo erro do serviço. */
export class ErroDto {
  @ApiProperty({ type: String, example: "confira os dados do formulário." })
  erro!: string;

  @ApiPropertyOptional({
    type: "object",
    additionalProperties: { type: "string" },
    example: { email: "confira o e-mail: ele precisa ter o formato nome@exemplo.com." },
    description: "Mensagem de cada campo inválido, para o formulário.",
  })
  campos?: Record<string, string>;
}

const ERROS: Record<number, string> = {
  400: "Dados inválidos (veja `campos`) ou JSON malformado.",
  401: "Sem token, token inválido ou vencido, ou credenciais erradas.",
  403: "Sem permissão: conta bloqueada, senha atual incorreta ou rota só da administração.",
  404: "Não encontrado.",
  409: "Conflito: e-mail ou CPF já usado por outra conta.",
  413: "Corpo acima de 10 kB.",
  429: "Muitas tentativas seguidas. O cabeçalho Retry-After diz quantos segundos esperar.",
};

/** Documenta as respostas de erro de uma rota, todas no formato ErroDto. */
export const Erros = (...codigos: number[]) =>
  applyDecorators(...codigos.map((status) => ApiResponse({ status, description: ERROS[status], type: ErroDto })));
