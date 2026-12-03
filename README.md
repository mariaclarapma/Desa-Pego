<div align="center">

# Desa Pego

**Brechó online comunitário: qualquer pessoa anuncia as peças paradas no armário, vê quanto vai receber pela venda e o comprador paga com Pix.**

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-F2A900)
[![CI](https://github.com/mariaclarapma/Desa-Pego/actions/workflows/ci.yml/badge.svg)](https://github.com/mariaclarapma/Desa-Pego/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-contas-E0234E?logo=nestjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?logo=postgresql&logoColor=white)
![Pix](https://img.shields.io/badge/pagamento-Pix-32BCAD)

[Site no ar](https://desapego.onrender.com) · [Requisitos](REQUISITOS.md) · [Arquitetura](docs/ARQUITETURA.md) · [Diagramas UML](docs/uml/README.md) · [Entregáveis da APS](docs/aps/README.md) · [Issues](https://github.com/mariaclarapma/Desa-Pego/issues) · [Quadro do projeto](https://github.com/users/mariaclarapma/projects/2) · [Como contribuir](CONTRIBUTING.md)

</div>

---

> **Projeto em andamento.** Acompanhe o progresso pelas [issues](https://github.com/mariaclarapma/Desa-Pego/issues) e pelo [quadro do projeto](https://github.com/users/mariaclarapma/projects/2).

## Sumário

[Sobre](#sobre-o-projeto) · [Status](#status-do-projeto) · [Funcionalidades](#funcionalidades-do-mvp) · [Tecnologias](#tecnologias) · [Arquitetura](#arquitetura) · [Como rodar](#como-rodar-localmente) · [Variáveis de ambiente](#variáveis-de-ambiente) · [Testes](#testes) · [Módulos](#detalhes-por-módulo) · [Segurança](#segurança) · [Hospedagem](#hospedagem-render--supabase-plano-grátis) · [Autoras](#autoras)

## Sobre o projeto

O Desa Pego conecta quem quer desapegar de roupas e calçados com quem procura moda acessível e circular. A plataforma cuida da parte chata de uma venda entre pessoas: reserva da peça, cobrança via Pix, divisão do valor e repasse à vendedora.

- **Para quem vende:** cadastra a chave Pix, anuncia a peça com fotos, usa o simulador para ver o valor líquido que vai receber e acompanha o saldo na carteira.
- **Para quem compra:** busca e filtra a vitrine, reserva a peça na sacola e paga com Pix no checkout.
- **Para quem administra:** define comissão, taxa do Pix, frete e tabela de preço sugerido, registra os repasses, bloqueia contas e oculta anúncios.

Uma mesma conta pode comprar e vender. Ela passa a vender ao cadastrar uma chave Pix.

Está sendo desenvolvido como projeto acadêmico do curso de Ciência da Computação do **CEUB**, por um grupo de cinco pessoas, com um fluxo de trabalho parecido com o de uma equipe de produto: requisitos com critérios de aceitação, issues, branches por requisito, Pull Requests com revisão obrigatória e CI.

## Status do projeto

| Etapa | Situação |
| --- | --- |
| Levantamento dos 15 requisitos do MVP com critérios de aceitação | Concluído |
| Documento de arquitetura com 8 decisões registradas (ADRs) | Concluído |
| Organização do repositório: issues, labels, quadro, templates e revisão em rodízio | Concluído |
| CI com lint, typecheck, testes, build, teste de fumaça, E2E e detecção de segredos | Concluído |
| Segurança (CORS, API key, CSP, limite por IP), testes E2E com Cypress e auditoria de acessibilidade | Concluído |
| Deploy (Render + Supabase): [desapego.onrender.com](https://desapego.onrender.com) | Concluído |
| Desenvolvimento dos 5 módulos (backend e frontend) | Em andamento |
| Testes de integração entre os módulos e homologação | A fazer |

## Como funciona uma venda

```mermaid
flowchart LR
    A[Vendedora cadastra a chave Pix] --> B[Anuncia a peça e vê o valor líquido no simulador]
    B --> C[Peça aparece na vitrine]
    C --> D[Compradora coloca na sacola]
    D --> E[Peça fica reservada, 15 min por padrão]
    E --> F[Checkout gera a cobrança Pix]
    F --> G[Webhook confirma o pagamento]
    G --> H[Vendedora envia a peça]
    H --> I[Compradora confirma o recebimento]
    I --> J[Saldo liberado na carteira]
```

## Funcionalidades do MVP

O MVP tem **15 requisitos** divididos em **5 módulos**, um para cada integrante. O cálculo de dinheiro compartilhado entre frontend e backend fica no pacote `core/` (`@desapego/core`).

| Módulo | Requisitos | Responsável |
| --- | --- | --- |
| **01** · Contas e Perfil da Vendedora | [#1](../../issues/1) Cadastro e Login · [#2](../../issues/2) Perfil com Chave Pix · [#3](../../issues/3) Testes | Clarice Nunes |
| **02** · Anúncios e Simulador de Ganho | [#4](../../issues/4) Criar e Gerenciar Anúncio · [#5](../../issues/5) Simulador e Preço Sugerido · [#6](../../issues/6) Testes | Lívia Morais |
| **03** · Catálogo e Detalhes da Peça | [#7](../../issues/7) Vitrine com Busca e Filtros · [#8](../../issues/8) Detalhes da Peça · [#9](../../issues/9) Testes | Helena Furtado |
| **04** · Carrinho, Checkout e Pix | [#10](../../issues/10) Carrinho com Reserva · [#11](../../issues/11) Checkout com Pix · [#12](../../issues/12) Testes | Marina Almeida |
| **05** · Pedidos, Carteira e Administração | [#13](../../issues/13) Status do Pedido · [#14](../../issues/14) Carteira e Painel do Admin · [#15](../../issues/15) Testes | Maria Clara Pedrosa |

Além dos requisitos, o site tem uma **assistente virtual (Lucy)**: um chat com IA (Gemini) que tira dúvidas e indica peças da vitrine ([docs/ASSISTENTE.md](docs/ASSISTENTE.md)).

Alguns pontos que tornam o projeto interessante do ponto de vista técnico:

- **Peça única, sem venda duplicada:** toda alteração do catálogo passa por uma fila no serviço, uma de cada vez, então duas pessoas não reservam a mesma peça. A reserva vence sozinha e a peça volta para a vitrine.
- **Webhook idempotente:** a confirmação do Pix tem assinatura HMAC validada e só muda o pedido uma vez, mesmo se o evento chegar repetido.
- **Carteira como livro-razão:** cada venda gera lançamentos imutáveis em centavos, e o saldo é a soma deles. Nada de saldo "editado à mão".
- **Mesmo cálculo no front e no back:** o simulador de ganho e o serviço de pedidos usam a mesma função de `core/src/pricing.ts`, então o valor que a vendedora vê é o valor que ela recebe.
- **Máquina de estados do pedido:** transições inválidas (ex.: marcar como entregue antes de pago) são rejeitadas no backend.

Os critérios de aceitação de cada requisito estão no [REQUISITOS.md](REQUISITOS.md).

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 e Zustand |
| Backend | Node.js 22 com TypeScript: serviço de contas em **NestJS** (com Swagger); catálogo e pedidos em **Express 5**. Validação com Zod, cabeçalhos com Helmet, JWT com `jose`, senhas com Argon2id |
| Banco de dados | PostgreSQL (Supabase), com o driver `pg`; cada serviço cria as próprias tabelas no seu schema. Em desenvolvimento, sem `DATABASE_URL`, contas e pedidos ficam em memória e o catálogo em `backend/db.json` |
| Fotos das peças | Supabase Storage em produção; pasta local `backend/fotos/` em desenvolvimento |
| Pagamento | Pix pela interface `PagamentoProvider`; hoje com o `PixSimuladoProvider` (Pix de demonstração) |
| Assistente virtual | API do Gemini (Google AI Studio), chamada por uma rota do Next.js |
| Testes | Vitest, Supertest, Testing Library, Cypress, cypress-axe e nyc (cobertura) |
| CI | GitHub Actions + gitleaks |
| Hospedagem | Render (site e serviços) + Supabase (banco e fotos) |

Infraestrutura prevista no [documento de arquitetura](docs/ARQUITETURA.md), ainda não usada pelo código: Redis + BullMQ, Amazon S3, provedor Pix real (Mercado Pago), Docker, AWS ECS Fargate, Terraform e Cloudflare.

## Arquitetura

O [documento de arquitetura](docs/ARQUITETURA.md) descreve o alvo: um monolito modular com cinco módulos de fronteiras claras. A implementação atual é um monorepo com npm workspaces e três serviços Node, que em produção rodam juntos num único serviço do Render:

```mermaid
flowchart TB
    U[Usuária] --> FE[Site Next.js :3000]
    FE -- /api/auth --> CONTAS[Contas - NestJS :3002<br/>Módulo 01]
    FE -- /api/gestao --> PEDIDOS[Pedidos - Express :3003<br/>Módulo 05]
    FE -- /api --> CATALOGO[Catálogo - Express :3001<br/>Módulos 02, 03 e 04]
    FE -- /api/assistente --> GEM[Gemini]
    CATALOGO -- rotas internas, API key --> PEDIDOS
    CONTAS & CATALOGO & PEDIDOS --> PG[(PostgreSQL - Supabase)]
    CATALOGO --> ST[(Supabase Storage - fotos)]
    PSP[Provedor Pix] -- webhook assinado --> CATALOGO
    CORE[core/ - cálculo de preço] -.-> FE & CATALOGO & PEDIDOS
```

O navegador só fala com o site: o Next.js repassa `/api/auth/*` para contas, `/api/gestao/*` para pedidos e o resto de `/api/*` para o catálogo ([`frontend/next.config.ts`](frontend/next.config.ts)). Assim o cookie do refresh token é da mesma origem e o navegador não precisa de CORS.

As principais decisões, com o motivo de cada uma, estão registradas como ADRs no [Documento de Arquitetura](docs/ARQUITETURA.md#10-decisões-arquiteturais), por exemplo: monolito modular em vez de microsserviços, somente Pix no MVP, carteira como livro-razão e ECS Fargate em vez de Kubernetes.

### Modelo de dados

Tabelas criadas pelos serviços (cada serviço no seu schema do PostgreSQL):

| Schema | Tabelas |
| --- | --- |
| `contas` | `usuarios`, `sessoes`, `chaves_pix` |
| `catalogo` | `pecas`, `fotos`, `pedidos`, `configuracao` |
| `pedidos` | `pedidos`, `lancamentos`, `repasses`, `precos_sugeridos`, `configuracao` |

O modelo conceitual completo está no [documento de arquitetura](docs/ARQUITETURA.md) e nos [diagramas UML](docs/uml/README.md).

### Perfis de acesso

| Ação | Quem pode |
| --- | --- |
| Buscar peças, reservar, pagar com Pix e acompanhar as próprias compras | qualquer conta com login |
| Anunciar peças | conta com chave Pix cadastrada |
| Ver carteira, extrato e vendas; marcar o próprio pedido como enviado | a vendedora do pedido |
| Confirmar o recebimento | a compradora do pedido |
| Definir comissão, taxa do Pix, frete e tabela de preço sugerido; registrar repasses; bloquear contas; ocultar anúncios | só a administradora master (`ADMIN_MASTER`) |

As permissões são validadas no backend, por perfil e por posse do recurso. O frontend apenas esconde opções.

## Como rodar localmente

Monorepo com npm workspaces, sem Docker:

| Pasta | O que tem |
| --- | --- |
| `frontend/` | Next.js 15 (App Router), React 19, TypeScript e **Tailwind CSS v4**, com layout pensado primeiro para celular. Testes unitários com Vitest e E2E com **Cypress** (`frontend/cypress/`). [Detalhes](frontend/README.md). |
| `backend/contas/` | Módulo 01. Serviço de contas em NestJS + PostgreSQL: cadastro com CPF, login, JWT, CRUD da conta, perfil de vendedora com chave Pix e contas da administração. Porta 3002. Documentação interativa (Swagger) em `/api/auth/docs`. |
| `backend/catalogo/` | Módulos 02 a 04. API em Express: peças, anúncios e fotos, reservas, checkout, webhook do Pix e rotas de integração. Porta 3001. |
| `backend/pedidos/` | Módulo 05. Pedidos (máquina de estados), carteira (livro-razão), repasses e painel da administração, em Express + PostgreSQL. Porta 3003. |
| `backend/comum/` | Código compartilhado pelos serviços: CORS por lista, limite por IP, API key, leitura do JWT, conexão com o Postgres, CPF, chave Pix, divisão em centavos e categorias permitidas. |
| `core/` | Pacote `@desapego/core`: cálculo de preço e divisão do valor, usado pelo site e pelo backend. |
| `scripts/` | `gerar-env`, `e2e`, `cobertura` e `iniciar` (o `npm start`). |
| `docs/` | Arquitetura, UML, entregáveis da APS, OpenAPI e guias (CPF, chave Pix, fotos, assistente, testes). |

Detalhes das APIs em [`backend/README.md`](backend/README.md).

### Instalar e rodar

Requer **Node.js 22.13 ou mais novo**.

```bash
npm install        # instala todos os workspaces
npm run gerar-env  # cria o .env com JWT_SECRET, API_KEYS, CPF_CRIPTO_CHAVE, CPF_HASH_CHAVE e PIX_CRIPTO_CHAVE aleatórios (só na primeira vez)
npm run dev        # site em http://localhost:3000 · catálogo :3001 · contas :3002 · pedidos :3003
```

| Comando (na raiz) | O que faz |
| --- | --- |
| `npm test` | testes unitários e de API (Vitest + Supertest) de `core`, frontend e backend |
| `npm run e2e` | testes E2E com Cypress: faz o build, sobe os serviços nas portas 3000 a 3003 e roda tudo. **Pare o `npm run dev` antes**: os dois usam as mesmas portas |
| `npm run e2e:abrir` | abre o Cypress interativo (rode `npm run build` antes) |
| `npm run cobertura` | cobertura combinada (Vitest + Cypress) com relatório em `coverage/index.html`; falha abaixo de 80% |
| `npm run lint` / `npm run typecheck` / `npm run build` | lint, checagem de tipos e build de produção |
| `npm run reset-db` | volta o catálogo local (`backend/db.json`) ao estado inicial; não mexe no PostgreSQL |
| `npm start` | modo produção (depois do `npm run build`, que também empacota os serviços em `backend/*/dist/`): contas, catálogo e pedidos num processo `node` e o site noutro, como na hospedagem |

> No Windows, rodando de dentro do VS Code: o script de E2E remove a variável `ELECTRON_RUN_AS_NODE`, que o VS Code
> define e que impede o Cypress de abrir.

### Variáveis de ambiente

Frontend e backend leem o mesmo arquivo: o **`.env` na raiz**, criado pelo `npm run gerar-env` a partir do
[`.env.example`](.env.example). O `.env` **nunca vai para o Git**. Na hospedagem, as variáveis ficam no painel do
Render.

| Variável | Para que serve | Padrão em desenvolvimento | Em produção |
| --- | --- | --- | --- |
| `JWT_SECRET` | assina os tokens de acesso (32+ caracteres) | gerado a cada início | **obrigatório** |
| `API_KEYS` | chaves aceitas no `X-API-Key` das rotas de integração (separadas por vírgula) | sem chave, a integração e o "simular pagamento" ficam desligados | gerada pelo Render |
| `CPF_CRIPTO_CHAVE`, `CPF_HASH_CHAVE` | cifram o CPF (AES-256-GCM) e geram o HMAC que impede CPF repetido. **Nunca troque nem perca** ([docs/CPF.md](docs/CPF.md)) | **obrigatórias** com `DATABASE_URL` | **obrigatórias**, no painel do Render |
| `PIX_CRIPTO_CHAVE` | cifra as chaves Pix das vendedoras (32 bytes em base64). **Nunca troque nem perca**: guarde no cofre de senhas ([docs/CHAVE-PIX.md](docs/CHAVE-PIX.md)) | temporária se o banco for em memória; **obrigatória** com `DATABASE_URL` | **obrigatório**, no painel do Render |
| `CORS_ORIGENS` | origens do frontend liberadas no CORS (separadas por vírgula) | `http://localhost:3000` | **obrigatório** |
| `DATABASE_URL` | PostgreSQL das contas, do catálogo e dos pedidos (Supabase; schemas `contas`, `catalogo` e `pedidos`) | vazio = contas e pedidos em memória, catálogo no `db.json` | **obrigatório** |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | fotos dos anúncios no Supabase Storage ([docs/FOTOS.md](docs/FOTOS.md)); a chave é secreta e fica só no servidor | vazias = pasta local | no painel do Render |
| `PASTA_FOTOS` | pasta local das fotos (só desenvolvimento) | `backend/fotos/` | não usar |
| `PIX_WEBHOOK_SEGREDO` | segredo do HMAC que assina os avisos do provedor Pix (cabeçalho `X-Assinatura`) | vazio = `/integracao/pix/webhook` responde 503 | no painel do Render |
| `RESERVA_MINUTOS` | minutos que a peça fica reservada na sacola (1 a 1440) | `15` | opcional |
| `GEMINI_API_KEY`, `GEMINI_MODELO` | chave e modelo(s) da assistente virtual ([docs/ASSISTENTE.md](docs/ASSISTENTE.md)); a chave é secreta | sem chave, o chat só oferece o WhatsApp do suporte | no painel do Render |
| `ADMIN_MASTER_EMAIL`, `ADMIN_MASTER_PASSWORD` | conta da administradora master, criada ou promovida ao iniciar | sem elas, não há master | no painel do Render |
| `LIMITE_CADASTROS_POR_HORA` | cadastros por hora por IP | `10` | `10` |
| `TRUST_PROXY` | proxies confiáveis para ler o IP real | `loopback` | `loopback, uniquelocal` |
| `PORTA_CONTAS`, `PORTA_CATALOGO`, `PORTA_PEDIDOS`, `CONTAS_API_URL`, `CATALOGO_API_URL`, `PEDIDOS_API_URL`, `COOKIE_PATH` | portas e endereços internos | já preenchidos | iguais |

## Testes

| Tipo | Ferramenta | Onde | O que cobre |
| --- | --- | --- | --- |
| Unitários e de API | Vitest + Supertest + Testing Library | `*.test.ts(x)` ao lado do código | regras de negócio, validação, segurança (CORS, API key, limite), APIs de cada serviço e telas |
| E2E | Cypress | `frontend/cypress/e2e/` | login, cadastro e logout; navegação (celular e desktop); CRUD da conta; perfil de vendedora e chave Pix; compra (sacola, checkout, pedido, Pix); compras e vendas; carteira; painel da administração; cabeçalhos de segurança |
| Acessibilidade | cypress-axe (axe-core) | dentro dos E2E | WCAG 2.1 A e AA em todas as páginas, nos temas claro, escuro e alto contraste |

Os E2E falham se o navegador registrar qualquer violação da CSP, então eles também validam a política de segurança.

**Cobertura:** a meta é **80% combinada**, com unitários (Vitest) e E2E (Cypress) num relatório só. O
`npm run cobertura`:
1. roda o Vitest do frontend e do backend com Istanbul;
2. faz um build separado do site com o código instrumentado (`babel-plugin-istanbul` depois do SWC; o mapa de
   origem leva a cobertura de volta para os `.tsx`);
3. roda o Cypress com o `@cypress/code-coverage`, que lê a cobertura do navegador e do servidor do Next;
4. junta tudo com o `nyc` em `coverage/index.html` e falha se linhas ou instruções ficarem abaixo de 80%
   (configuração em [`scripts/nyc-relatorio.json`](scripts/nyc-relatorio.json)).

Roteiros de teste por módulo: [docs/TESTES-CONTAS.md](docs/TESTES-CONTAS.md) e [docs/TESTES-CARRINHO-PIX.md](docs/TESTES-CARRINHO-PIX.md).

## Acessibilidade (WCAG 2.1 AA)

- **HTML semântico**: `header`, `nav` com `aria-label`, `main`, `footer`, títulos em ordem, `dialog` nativo no menu do
  celular e link "pular para o conteúdo".
- **Formulários**: todo campo tem `<label>` visível (o placeholder não serve de rótulo) e `autocomplete`. Erros aparecem
  ao lado do campo (`aria-invalid` e `aria-describedby`) e em `role="alert"`, e o foco vai para o primeiro campo errado.
- **Teclado**: foco visível em tudo; menu e painéis fecham com Esc e devolvem o foco; abas de entrar e cadastrar
  funcionam com as setas.
- **Leitor de tela**: botões só com ícone têm nome acessível; a sacola anuncia quantas peças tem; avisos dinâmicos
  usam `aria-live`.
- **Contraste e temas**: claro, escuro e alto contraste, conferidos pelo axe. Os textos decorativos (marcas d'água)
  ficam fora da regra de contraste, como o WCAG 1.4.3 permite.
- **Imagens**: `alt` descritivo nas fotos das peças e `alt=""` nas decorativas.
- **Extras**: barra de acessibilidade (VLibras, leitor de voz, tema, tamanho da fonte e animações ligadas, desligadas
  ou conforme o sistema) e layout testado em 375 px.

## Detalhes por módulo

### Módulo 01: contas, CPF e perfil da vendedora ([#1](../../issues/1), [#2](../../issues/2), [#3](../../issues/3))

| Operação | Tela | Rota da API | Regras |
| --- | --- | --- | --- |
| **Create** | `/cadastro` | `POST /auth/cadastro` | nome e sobrenome, e-mail válido e único, CPF válido e único, senha com 8+ caracteres, letra e número; hash Argon2id |
| **Login / logout** | `/entrar`, botão **sair da conta** | `POST /auth/login`, `POST /auth/logout` | JWT de 15 min na memória + refresh token rotativo em cookie httpOnly; mensagem de erro genérica; 5 erros bloqueiam por 15 min |
| **Read** | `/conta` (rota privada) | `GET /auth/me` | só a conta dona do token; nunca devolve senha nem hash; sem sessão, volta para `/entrar` |
| **Update** | `/conta` → **editar dados** | `PATCH /auth/me` | o nome muda sem senha; trocar o e-mail pede a senha atual e não pode usar o e-mail de outra conta |
| **Update** | `/conta` → **alterar senha** | `PUT /auth/me/senha` | confere a senha atual; a nova precisa ser forte e diferente; encerra as sessões dos outros aparelhos |
| **Delete** | `/conta` → **excluir conta** | `DELETE /auth/me` | confirmação + senha; exclusão definitiva, todas as sessões encerradas e cookie apagado |
| **Perfil de vendedora** | `/conta/vendedora` | `GET`/`PATCH /auth/me/vendedora`, `PUT /auth/me/pix` | cadastra a chave Pix, que libera anunciar; a chave fica cifrada e aparece mascarada |

CPF: [docs/CPF.md](docs/CPF.md) · chave Pix: [docs/CHAVE-PIX.md](docs/CHAVE-PIX.md) · documentação interativa da API: `/api/auth/docs`.

Testes: `backend/contas/src/*.test.ts` (cadastro, login, sessão, CRUD, CPF, vendedora e administração),
`frontend/src/app/conta/crud.test.tsx` e, de ponta a ponta, `conta-crud.cy.ts`, `autenticacao.cy.ts` e
`vendedora-pix.cy.ts` em `frontend/cypress/e2e/`.

### Módulos 02 a 04: anúncios, catálogo, sacola e checkout

| Rota | Quem usa | O que faz |
| --- | --- | --- |
| `GET /pecas`, `GET /pecas/:id` | site | vitrine e página da peça |
| `/anuncios/*` | site (`/anunciar`, `/conta/anuncios`), **com login e chave Pix** para criar ou editar | CRUD dos anúncios da vendedora e envio de fotos ([detalhes](backend/README.md#anúncios-módulo-02-issues-004-a-006)) |
| `POST /pecas/:id/reservar` | site (sacola), **com login** | reserva pelo tempo de `RESERVA_MINUTOS` no nome de quem reservou; o servidor decide numa fila, então duas pessoas não reservam a mesma peça |
| `POST /pecas/:id/liberar` | site (sacola), **com login** | desfaz a reserva (só quem reservou) |
| `POST /pedidos`, `GET /pedidos/:id` | site (checkout), **com login** | cria e consulta o pedido; preço, frete e total são calculados no servidor. A compra entra no Módulo 05 (um pedido por vendedora) |
| `POST /integracao/pix/webhook` | **provedor do Pix**, com assinatura HMAC (`X-Assinatura`) | confirma o pagamento; idempotente pelo ID do evento |
| `POST /integracao/pagamentos/:id/confirmar` | **parceiro, com `X-API-Key`** | confirma a venda no Módulo 05 e marca as peças como vendidas (idempotente); é o que o botão "simular pagamento" usa |
| `GET /integracao/pedidos?status=` | **parceiro, com `X-API-Key`** | exporta os pedidos, por exemplo para um sistema de gestão |

Pelo site, tudo fica sob `/api` (por exemplo, `https://desapego.onrender.com/api/integracao/pedidos`). O botão
"simular pagamento" chama a integração por uma server action do Next.js, então a API key nunca chega ao navegador.

```bash
curl -H "X-API-Key: <sua chave do .env>" "http://localhost:3000/api/integracao/pedidos?status=pago"
```

### Módulo 05: pedidos, carteira e administração ([#13](../../issues/13), [#14](../../issues/14), [#15](../../issues/15))

Os endpoints estão documentados em [`docs/openapi.yaml`](docs/openapi.yaml).

**Perfis.**
- Qualquer conta compra e vende.
- A **administradora master** (perfil `ADMIN_MASTER`) é criada na inicialização do serviço de contas a partir de
  `ADMIN_MASTER_EMAIL` e `ADMIN_MASTER_PASSWORD`. Só existe uma (há um índice único no banco), e ela não pode ser
  excluída nem bloqueada. Só ela acessa o painel.

**Pedido.** Os status seguem uma máquina de estados:

| De | Para | Quem pode |
| --- | --- | --- |
| aguardando pagamento | pago | sistema (webhook do Pix ou integração com API key) |
| aguardando pagamento | cancelado | compradora, administração ou sistema (Pix expirado) |
| pago | enviado | só a vendedora do pedido |
| pago | cancelado | só a administração (estorna o saldo pendente) |
| enviado | entregue (recebido) | só a compradora do pedido |

- Uma transição fora da tabela responde **409**.
- Quem não participa do pedido, ou tenta a ação da outra parte, recebe **403**.
- O endereço de entrega só aparece para a vendedora.
- **Telas `/conta/compras` e `/conta/vendas`:** lista com filtro por status, linha do tempo do pedido e o botão de cada
  parte (marcar como enviado ou confirmar recebimento), que só aparece quando a ação é permitida e pede confirmação.
  As vendas mostram o endereço e quanto a vendedora recebe.

**Dinheiro.**
- Os valores ficam em centavos inteiros, e a comissão e a taxa do Pix em pontos-base (1000 = 10,00%), também inteiras.
- A comissão (sobre as peças) e a taxa do Pix (sobre o total pago) são arredondadas só com inteiros
  (`backend/comum/dinheiro.ts`), e a vendedora fica com o resto. Então **vendedora + comissão + taxa = total**, sem
  diferença de centavo. O frete vai para a vendedora, que é quem envia.
- O percentual de comissão e o da taxa são **congelados no pedido**: mudar no painel vale só para os pedidos novos.
  O frete fixo também: cada pedido guarda o frete do momento da compra.

**Carteira (livro-razão).** Cada fato gera lançamentos que nunca são alterados nem apagados. No Postgres, um trigger
recusa `UPDATE` e `DELETE` na tabela `lancamentos`. Cada lançamento é de uma conta (`vendedora`, `comissao` ou
`taxa_pix`), e o saldo da vendedora é a soma só dos lançamentos da conta dela:

| Fato | Lançamentos |
| --- | --- |
| pedido pago | três: o valor da vendedora como **pendente**, a comissão e a taxa do Pix (somam o total pago) |
| pedido recebido | o valor da vendedora passa de pendente para **disponível** |
| pedido pago e depois cancelado | estorno das três contas |
| repasse pago | debita o disponível |

- A vendedora vê saldo pendente, disponível e o extrato completo (com comissão e taxa separadas) em `/conta/carteira`.
- A vendedora solicita o saque. O pedido é recusado (**422**) se passar do disponível menos o que já está em saque.
- A administração faz o Pix manualmente e registra o pagamento, que debita o disponível.

**Categorias.**
- A lista é fixa: roupas femininas e masculinas, calçados, bolsas e acessórios (`backend/comum/categorias.ts`).
- O painel marca como irregular o anúncio fora dela. A administração pode ocultá-lo, e ele não pode voltar à vitrine.
- O Módulo 02 (anúncios) usa a mesma validação ao criar o anúncio.

**Painel (`/admin`).** Tem as seções visão geral, usuárias (busca, bloquear e desbloquear), anúncios (ocultar e
reexibir), pedidos (filtro por status), comissão, taxa do Pix, frete fixo, tabela de preço sugerido e repasses. A tela
só esconde as opções: o backend responde 403 a quem não é a administradora master.
- **Painel de vendas:** vendas e comissão por dia, semana ou mês, ticket médio, ganho por peça, vendas por estado e
  cidade de entrega, por categoria e as vendedoras que mais vendem (`GET /api/gestao/admin/dashboard`). Enquanto não há
  vendas reais, mostra uma **demonstração com dados fictícios**, gerados na hora e nunca gravados, sempre com o aviso
  "dados fictícios" na tela.
- Frete: fica no catálogo, que cobra o frete no checkout (`PUT /api/admin/frete`). A sacola e o checkout leem o valor
  atual em `GET /api/config`.
- Taxa do Pix e tabela de preço sugerido: ficam no serviço de pedidos. O simulador e a sugestão de preço do anúncio
  (Módulo 02) leem comissão, taxa e tabela em `GET /api/gestao/config`, sem login.

**Testes do Req. 015.**

| Arquivo | O que cobre |
| --- | --- |
| `backend/pedidos/src/pedidos.test.ts` | transições válidas e inválidas, 403 para quem não é dona do pedido, divisão com R$ 10,01 e R$ 33,33, três lançamentos por venda somando o total, estorno das três contas, trigger que recusa alterar lançamento (Postgres), liberação do saldo só depois do recebimento, repasse maior que o saldo, comissão e taxa novas sem afetar pedidos antigos, tabela de preço sugerido, 403 no painel |
| `backend/comum/dinheiro.test.ts` | divisão exata para todos os valores de R$ 0,00 a R$ 100,00 em 8 comissões, e as categorias permitidas |
| `backend/catalogo/src/app.test.ts` | admin oculta anúncio; anúncio em categoria não permitida (ex.: eletrônicos) é recusado; frete fixo alterado pelo admin vale só para pedidos novos |
| `backend/contas/src/admin.test.ts` | seed da master, master protegida, bloqueio de contas, 403 no painel |
| `frontend/src/app/admin/page.test.tsx` e `frontend/cypress/e2e/admin.cy.ts` | tela do painel (inclusive taxa, frete e tabela de preço), acesso restrito e auditoria de acessibilidade |
| `frontend/src/components/carteira/PaginaCarteira.test.tsx` e `frontend/cypress/e2e/carteira.cy.ts` | tela da carteira: saldo, extrato, saque dentro do limite e recusa do backend (422) |
| `frontend/src/components/pedidos/ListaDePedidos.test.tsx` e `frontend/cypress/e2e/compras-vendas.cy.ts` | telas de compras e vendas (Req. 013): da compra paga ao recebimento, endereço só para a vendedora, 403 para quem não participa |

```bash
npm test -w backend   # testes do backend, incluindo o Req. 015
npm run e2e           # E2E, inclusive o painel
```

## Segurança

### Segurança e LGPD

- Senhas com hash **Argon2id**, JWT de curta duração e refresh token em cookie httpOnly.
- CPF e chave Pix **criptografados por campo**; a chave Pix é exibida mascarada e o CPF nunca aparece no perfil.
- Duplicidade de CPF verificada por HMAC, sem precisar descriptografar.
- Endereço da compradora visível apenas para a vendedora daquele pedido.
- Webhook do Pix com assinatura validada e idempotência pelo ID do evento.
- Limite de requisições por IP em cadastro, login, leitura e escrita.
- Nenhum segredo no repositório: `.env` fora do Git (veja o [`.env.example`](.env.example)) e **gitleaks** rodando em toda a história do repositório na CI.

### O que está implementado

| Camada | Como | Onde |
| --- | --- | --- |
| **Autenticação por token** | JWT HS256 de 15 min, guardado só na memória do navegador. Refresh token de 30 dias em cookie `httpOnly`, `Secure`, `SameSite=Strict`, com rotação; se um token já usado reaparece, todas as sessões da conta caem. | `backend/contas/src/tokens.ts`, `backend/contas/src/nest/guards.ts` |
| **Senhas** | Argon2id; mensagens genéricas no login; reautenticação para trocar e-mail ou senha e para excluir a conta | `backend/contas/src/senhas.ts` |
| **API key** | `X-API-Key` nas rotas `/integracao/*`; chaves só em variáveis de ambiente (`API_KEYS`), comparadas em tempo constante; sem chave configurada, as rotas ficam desligadas | `backend/comum/seguranca.ts` |
| **Webhook do Pix** | HMAC-SHA256 do corpo exato no cabeçalho `X-Assinatura`; sem `PIX_WEBHOOK_SEGREDO`, a rota fica desligada | `backend/catalogo/src/pagamento.ts`, `app.ts` |
| **CORS** | só as origens de `CORS_ORIGENS`, nunca `*`. Origem de fora recebe 403, o que também barra formulários de outros sites (CSRF) | `backend/comum/seguranca.ts` |
| **CSP e cabeçalhos** | Páginas: CSP (scripts só do próprio site e do VLibras; `frame-ancestors 'none'`; `object-src 'none'`), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP e HSTS em produção, sem `x-powered-by`. APIs: Helmet. | `frontend/next.config.ts`, `app.ts` dos serviços |
| **Limite de requisições (camada 7)** | por IP: login (5 erros bloqueiam 15 min), cadastro (10/h), escrita no catálogo (30/min), leitura (300/min) e assistente (15 mensagens/min), com `Retry-After` | `backend/comum/seguranca.ts`, `backend/contas/src/limite.ts` |
| **Validação e sanitização** | Zod em todas as entradas (tamanho, formato, campos permitidos); ids só com `[a-zA-Z0-9_-]`; corpo limitado a 10 KB; o React escapa todo texto exibido (sem `dangerouslySetInnerHTML` com dado de usuário) | `validacao.ts`, `catalogo/src/app.ts` |
| **Regras no servidor** | preço, frete, total, reserva e pagamento são decididos pelo backend | `backend/catalogo/src/app.ts` |
| **Segredos** | `.env` fora do Git; gitleaks na CI em todo o histórico | `.github/workflows/ci.yml` |

**Por que algumas coisas não foram feitas:**
- **Nonce na CSP:** a CSP usa `'unsafe-inline'` em scripts e estilos, porque o Next.js injeta trechos inline. Um
  nonce exigiria renderizar todas as páginas dinamicamente.
- **Redis:** o limite de requisições e a fila de reservas ficam em memória, o que basta para uma instância só. Com
  mais instâncias, eles iriam para o Redis, como prevê a arquitetura.

### WAF e firewall de camada 7 em produção

A aplicação já se defende sozinha: valida as entradas, limita requisições por IP e usa a CSP. Um **WAF**
(Web Application Firewall) fica **na frente** dela e barra ataques antes de chegarem ao servidor. Ainda não há WAF
configurado; o caminho recomendado (e grátis) é este:

1. **Domínio próprio na Cloudflare** (por exemplo, `desapego.com.br`) com o proxy ligado (nuvem laranja), apontando
   para o serviço do Render. Depois, adicione o domínio em `CORS_ORIGENS`.
2. **Regras gerenciadas** (Security → WAF → Managed rules): bloqueiam injeção de SQL, XSS, path traversal e outros
   ataques do OWASP Top 10. No plano grátis, vem o "Cloudflare Free Managed Ruleset".
3. **Limite por IP na borda** (Security → WAF → Rate limiting rules), por exemplo: `POST /api/auth/login` com mais de
   10 por minuto bloqueia o IP por 10 minutos. Essa regra soma com o limite que já existe na aplicação.
4. **Bots e DDoS**: Bot Fight Mode e a proteção DDoS de camada 7, que é automática.
5. **Regras próprias**: bloquear países ou ASNs de onde vêm ataques, desafiar (*challenge*) o acesso a
   `/api/integracao/*` fora da lista de IPs dos parceiros, e só aceitar HTTPS (SSL "Full (strict)").
6. **Origem fechada**: aceitar só tráfego vindo da Cloudflare (no Render, pelo cabeçalho `CF-Connecting-IP`), e então
   usar `TRUST_PROXY` com os IPs da Cloudflare para ler o IP real.

Na AWS, o equivalente é o **AWS WAF** com as *managed rule groups* (Core rule set, Known bad inputs, SQL database),
uma *rate-based rule* por IP, e o WAF associado ao CloudFront ou ao Application Load Balancer na frente do ECS
(previsto na arquitetura).

## Hospedagem (Render + Supabase, plano grátis)

| Peça | Onde | O que faz |
| --- | --- | --- |
| Site e serviços de contas, catálogo e pedidos | **Render** (Web Service) | um único serviço roda tudo com o `npm start` ([`render.yaml`](render.yaml)) |
| Banco | **Supabase** (PostgreSQL) | contas, sessões, catálogo, pedidos e carteira, nos schemas `contas`, `catalogo` e `pedidos`, fora da API pública |
| Fotos dos anúncios | **Supabase Storage** | bucket público de fotos ([docs/FOTOS.md](docs/FOTOS.md)) |

**1. Banco no Supabase**

1. Em [supabase.com](https://supabase.com), crie um projeto na região **East US (Ohio)**, a mesma do
   Render. Guarde a senha do banco.
2. Clique em **Connect** e copie a URL do **Session pooler** (porta 5432). O Render só fala IPv4, e a conexão
   direta do plano grátis é só IPv6. Troque `[YOUR-PASSWORD]` pela senha do banco.
3. Não precisa criar tabelas: cada serviço cria o seu schema e as suas tabelas no primeiro início.
4. Para as fotos, siga o [docs/FOTOS.md](docs/FOTOS.md).

**2. Site no Render**

1. Em [render.com](https://render.com), entre com o GitHub e escolha **New → Blueprint**. Selecione este repositório:
   o `render.yaml` já traz o build, o start, a região, o Node 22, o `JWT_SECRET` e a `API_KEYS` gerados automaticamente.
2. Preencha no painel as variáveis que o Render pedir: `DATABASE_URL` (a URL do Supabase), as chaves do CPF e do Pix,
   as do Supabase Storage, a do Gemini e as da administradora master. Elas ficam só no painel, nunca no Git.
3. Espere o deploy e abra a URL `https://desapego-xxxx.onrender.com`. Cada push no `main` publica de novo.

**Limites do plano grátis**

- O Render "dorme" depois de 15 minutos sem acesso. O primeiro acesso depois disso demora uns 50 segundos, então
  abra o site um pouco antes de apresentar.
- O Supabase pausa o projeto depois de 7 dias sem uso. Reative no painel; os dados continuam lá.
- Em produção, tudo fica no Supabase: um deploy ou reinício do Render não apaga contas, peças nem pedidos.

## O que aprendemos

- Transformar uma ideia em requisitos com critérios de aceitação testáveis e dividir o trabalho de forma justa entre cinco pessoas.
- Registrar decisões de arquitetura (ADRs) explicando o porquê de cada escolha, e não só o quê.
- Tratar concorrência em um caso real: duas pessoas tentando comprar a mesma peça ao mesmo tempo.
- Modelar dinheiro com segurança: valores em centavos, livro-razão imutável e webhooks idempotentes.
- Montar uma esteira de CI com testes, E2E, auditoria de acessibilidade e detecção automática de segredos.
- Organizar um repositório de equipe com issues, quadro, templates, CODEOWNERS e revisão obrigatória de PRs.

## Próximos passos

Depois da primeira entrega, a arquitetura já prevê o encaixe de (lista completa em [REQUISITOS.md](REQUISITOS.md#fora-do-mvp)):

- provedor Pix real, cartão de crédito e boleto (novas implementações de `PagamentoProvider`);
- repasse automático e frete calculado com rastreio;
- login com Google e 2FA no painel do admin;
- recuperação de senha, avaliações, disputas, favoritos e notificações por e-mail;
- Redis para limites e reservas com várias instâncias;
- contador de impacto ambiental, passaporte da peça e outras ideias de economia circular.

## Autoras

| | |
| --- | --- |
| **Clarice Nunes** | [@claricenunes](https://github.com/claricenunes) |
| **Lívia Morais** | [@livmoorais](https://github.com/livmoorais) |
| **Helena Furtado** | [@helenafurtadoo](https://github.com/helenafurtadoo) |
| **Marina Almeida** | [@Marinasz05](https://github.com/Marinasz05) |
| **Maria Clara Pedrosa** | [@mariaclarapma](https://github.com/mariaclarapma) |

Projeto acadêmico desenvolvido no curso de Ciência da Computação do **CEUB – Centro Universitário de Brasília**.
