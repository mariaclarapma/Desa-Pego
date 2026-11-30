import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

/** Onde a documentação fica: no serviço, /auth/docs; pelo site (proxy do Next.js), /api/auth/docs. */
export const CAMINHO_DOCS = "auth/docs";

/**
 * Documentação Swagger (OpenAPI 3) do serviço de contas, gerada dos decorators dos controllers e dos DTOs.
 * Tela: /api/auth/docs no site · JSON: /api/auth/docs/json.
 */
export function configurarSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("desaPego · API de contas")
    .setDescription(
      [
        "Cadastro, login e sessão (Req. 001), perfil de vendedora e chave Pix (Req. 002) e o painel de usuárias da administração.",
        "",
        "**Como testar uma rota protegida:** faça o cadastro ou o login, copie o `accessToken` da resposta, clique em **Authorize** e cole o token.",
        "O token vale 15 minutos. Para um novo, use `POST /auth/refresh` (o refresh token vai sozinho no cookie httpOnly).",
        "",
        "Erros sempre no formato `{ erro, campos? }`.",
      ].join("\n"),
    )
    .setVersion("1.0")
    .addServer("/api", "Pelo site (mesma origem; é o que o navegador usa)")
    .addServer("/", "Direto no serviço (só local, porta 3002)")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT", description: "accessToken do login ou do cadastro." }, "jwt")
    .addCookieAuth("desapego_refresh", { type: "apiKey", in: "cookie", description: "Refresh token, enviado pelo navegador." }, "refresh")
    .build();

  const documento = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(CAMINHO_DOCS, app, documento, {
    jsonDocumentUrl: `${CAMINHO_DOCS}/json`,
    customSiteTitle: "desaPego · API de contas",
    swaggerOptions: { persistAuthorization: false, tagsSorter: "alpha", docExpansion: "list" },
  });
}
