# Lucy: assistente virtual do desaPego

Material da assistente que responde dúvidas sobre o uso do site, com busca na base de conhecimento (RAG).
O chat **ainda não existe no código**: esta pasta guarda só o conteúdo dela.

| Arquivo | O que tem |
| --- | --- |
| [prompt-sistema.md](prompt-sistema.md) | prompt de sistema, mensagem de boas-vindas e perguntas para testar |
| [base-conhecimento.md](base-conhecimento.md) | o que a Lucy sabe, em seções independentes (cada `##` vira um trecho do RAG) |

A regra principal da Lucy é **não inventar**. Então a base precisa dizer exatamente o que o sistema faz: cada
informação dela foi conferida com o código da `main` e com os valores no ar (`/api/config` e `/api/gestao/config`)
em 30/11/2026.

## O que foi corrigido em relação à primeira versão

- **Pagamento:** a primeira versão mandava pagar o Pix no app do banco. O código Pix do site é de demonstração
  (`DESAPEGODEMO`, em `backend/catalogo/src/regras.ts`) e o pedido é pago pelo botão "simular pagamento (demo)".
  A base ganhou a seção "O site está em demonstração", e o prompt proíbe mandar pagar no banco.
- **WhatsApp do suporte:** o número `(61) 99999-0000` era um exemplo escrito no prompt. Agora o número não entra no
  prompt nem na base: quando a Lucy não sabe responder, ela escreve o marcador `[[FALAR_COM_PESSOA]]` e o chat mostra
  o botão do WhatsApp com o número da configuração do site.
- **Cadastro:** o cadastro também pede **CPF** (e a confirmação da senha).
- **Nome:** "Desa Pego" virou **desaPego**, como no site.
- **Pequenos acréscimos:** salvar a chave Pix pede a senha; o checkout exige login; a taxa do Pix hoje é zero;
  o que fazer quando a foto de um anúncio some; a Lucy pede para não enviar CPF no chat.

## Manutenção: quando mudar o sistema, mude a base

| Quando | O que atualizar |
| --- | --- |
| O PR #011 da Marina entrar (Pix com prazo próprio) | Em "Checkout e pagamento com Pix": o Pix passa a valer **5 minutos contados do pedido**, e não mais "junto com a reserva" |
| O Pix real (Mercado Pago) entrar | Tirar a seção "O site está em demonstração", voltar o passo "pague no app do banco" e tirar a regra de pagamento do prompt |
| A administração mudar comissão, taxa do Pix ou frete | "Comissão, taxas e frete" (confira em `/api/gestao/config` e `/api/config`) |
| Recuperação de senha, cartão, rastreio, favoritos etc. ficarem prontos | "O que ainda não existe na plataforma" e a seção da função |
| O número do suporte mudar | Só a configuração do backend (as variáveis), não o texto |

Antes de publicar a Lucy: definir o número real do suporte e rodar as perguntas da tabela de testes do prompt.
