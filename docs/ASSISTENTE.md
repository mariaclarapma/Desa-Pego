# Assistente virtual (Lucy)

Botão flutuante no canto inferior direito de todas as páginas (menos `/admin`), com o rosto da Lucy, que abre um
chat com a assistente virtual. Ela tira dúvidas sobre o site e indica peças da vitrine, com link. O avatar é uma
ilustração em SVG feita para o desaPego (`frontend/public/assistente/lucy.svg`).

**Falar com uma pessoa só quando ela não sabe:** o chat não tem link fixo do WhatsApp. Quando a Lucy não encontra a
resposta na base (ou o caso precisa da equipe: dinheiro de verdade, pedido com problema, senha esquecida, denúncia,
pedido para falar com alguém), ela termina a resposta com o marcador `[[FALAR_COM_PESSOA]]`. A rota tira o marcador e
responde `encaminhar: true`, e o chat mostra o botão **"falar com uma pessoa no WhatsApp"** abaixo daquela resposta.
O número não entra no prompt, então o modelo não tem como escrever um número errado.

## Como funciona

```
navegador ── POST /api/assistente ──> rota do Next.js ──> GET /pecas (catálogo)
   (Assistente.tsx)                        │
                                           ├─ monta o prompt: docs/assistente/prompt-sistema.md
                                           │    + base-conhecimento.md + peças encontradas
                                           └─ Gemini (generateContent), com GEMINI_API_KEY
```

1. O navegador manda as últimas mensagens da conversa (até 12; cada mensagem da pessoa com até 600 caracteres).
2. A rota limita a **15 mensagens por minuto por IP** (em memória, como o resto do projeto).
3. Ela busca as peças ativas do catálogo (fica 60 s em memória) e escolhe até 5 parecidas com o pedido:
   palavras-chave, tamanho e preço máximo, nunca peça vendida (`src/lib/assistente/pecas.ts`).
4. Monta o prompt de sistema trocando os marcadores do arquivo: `{{contexto}}` pela base inteira, `{{pecas}}`
   pelas peças (uma por linha, com link `/peca/{id}`). O nome e o e-mail da pessoa **não** vão para o modelo, nem o
   número do WhatsApp.
5. Chama o Gemini com temperatura 0,2 (respostas presas à base). Se a resposta tiver `[[FALAR_COM_PESSOA]]`, devolve
   `encaminhar: true`. **Sem chave, ou se o modelo falhar, também responde com `encaminhar: true`**: o chat nunca
   quebra o site.
6. O navegador mostra a resposta só como texto, **negrito** e links (páginas do site e `https://`), sem
   `dangerouslySetInnerHTML` (`src/lib/assistente/formatar.ts`).

A rota `/api/assistente` é do próprio Next.js e tem prioridade sobre o rewrite de `/api/*` para o catálogo
(`next.config.ts`). A CSP não muda, porque o Gemini é chamado só pelo servidor.

## Configurar a chave

1. Crie uma chave em <https://aistudio.google.com/apikey>.
2. Local: no `.env` da raiz, preencha `GEMINI_API_KEY=`.
3. Render: em **Environment**, crie `GEMINI_API_KEY` (já está no `render.yaml` com `sync: false`) e faça um deploy.

A chave fica **só no servidor**: nunca no Git, no navegador ou em variável `NEXT_PUBLIC_`.

### Modelo

`GEMINI_MODELO` aceita um modelo ou uma lista separada por vírgula. A rota tenta em ordem e passa para o
próximo quando um responde 503 (sobrecarregado), 429 (sem cota) ou 404 (indisponível para a conta). Vazio, vale
`gemini-3.5-flash-lite, gemini-3.8-flash, gemini-flash-latest` (`MODELOS_PADRAO` em `servidor.ts`).

O Google aposenta modelos para contas novas: em 30/11/2026, o `gemini-2.5-flash` já respondia 404 para uma
chave criada naquele dia. Para ver os modelos da sua chave:
`curl -H "x-goog-api-key: $GEMINI_API_KEY" "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200"`.

A rota não envia `thinkingConfig`: os modelos novos recusam o `thinkingBudget` com erro 400.

**Privacidade:** as mensagens do chat vão para o Google. No plano gratuito do Gemini, o Google pode usar as
conversas para melhorar os modelos. Por isso a boas-vindas pede para não enviar senha, CPF nem dados de cartão.

## Onde mudar cada coisa

| O quê | Onde |
| --- | --- |
| Nome, avatar, WhatsApp, textos, sugestões, limites | `frontend/src/lib/assistente/config.ts` |
| O que a assistente sabe e como responde | `docs/assistente/prompt-sistema.md` e `base-conhecimento.md` ([README](assistente/README.md)) |
| Nomes dos arquivos do prompt | `ARQUIVOS_PROMPT` em `frontend/src/lib/assistente/servidor.ts` (ou `ASSISTENTE_PASTA` no ambiente) |
| Limite por IP | `frontend/src/app/api/assistente/route.ts` |

O WhatsApp `(61) 99999-0000` é **fictício**: troque pelo número real em `config.ts` antes de publicar.

**Para reaproveitar em outro site:** copie `src/lib/assistente/`, `src/components/assistente/` e
`src/app/api/assistente/`, troque o `config.ts` e os arquivos do prompt, e ajuste `buscarPecasAtivas` (ou
remova a parte das peças) para o catálogo da outra plataforma.

## Testes

- `src/lib/assistente/*.test.ts`: escolha das peças, formatação do texto e validação da conversa.
- `src/app/api/assistente/route.test.ts`: a rota com o catálogo e o Gemini simulados (prompt montado, sem chave,
  modelo fora, catálogo fora, validação e limite por IP).
- `src/components/assistente/Assistente.test.tsx`: abre, envia, mostra erro, Esc fecha, não aparece em `/admin`.
