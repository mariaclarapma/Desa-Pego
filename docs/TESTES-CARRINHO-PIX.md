# Testes de Carrinho e Pix (Issue 012, Módulo 04)

Este documento liga cada critério da Issue 012 aos testes que o cobrem. Os testes rodam na CI a cada push
(`.github/workflows/ci.yml`: "Lint e testes" e "E2E (Cypress) e acessibilidade").

## Como rodar

```bash
npm test                 # backend e frontend (Vitest), com banco em memória
npm run e2e              # navegador (Cypress); não rode com o `npm run dev` ligado
```

## Critério 1: peça reservada por outro comprador, reservas simultâneas e expiração da reserva

| Caso | Testes |
| --- | --- |
| Bloqueio de peça reservada por outra pessoa | `backend/catalogo/src/app.test.ts` ("reserva por 15 minutos, recusa uma segunda reserva e não mostra quem reservou"); `frontend/cypress/e2e/compra.cy.ts` ("uma peça reservada por outra pessoa não pode ser reservada de novo") |
| Duas reservas simultâneas da mesma peça | `app.test.ts` ("duas reservas ao mesmo tempo: só uma passa") |
| Expiração da reserva | `app.test.ts` ("uma reserva vencida volta a aparecer como disponível", "a reserva vencida de outra pessoa não impede uma nova reserva"); `backend/catalogo/src/regras.test.ts` e `reserva-vencida.test.ts`, quando a #010 estiver na `main` |
| Peça num pedido esperando o Pix não é liberada | `app.test.ts` ("peça num pedido esperando o Pix não pode ser liberada…") |

## Critério 2: geração do Pix e total do pedido (peças + frete)

| Caso | Testes |
| --- | --- |
| Total calculado no servidor | `app.test.ts` ("calcula preço, frete e total no servidor (ignora valores do navegador)"; "cria um pedido por vendedora no Módulo 05, cada um com o seu frete; o Pix cobra o total") |
| Pix com o valor e o id do pedido | `backend/catalogo/src/pagamento.test.ts` ("gera o copia-e-cola de demonstração com o valor e o id do pedido"); `webhook-falha.test.ts` ("o Pix do pedido é o do provedor simulado, com o total (peças + frete) e o id do pedido") |
| O checkout usa o provedor de pagamento | `pagamento.test.ts` ("o Pix do pedido vem do provedor…"; "provedor fora do ar: 502…") |
| Frete mudado pela administração | `app.test.ts` ("o admin muda o frete: vale para pedidos novos, os antigos guardam o deles") |

## Critério 3: confirmação, confirmação repetida, assinatura inválida e expiração do Pix (PixSimuladoProvider)

| Caso | Testes |
| --- | --- |
| Confirmação | `app.test.ts` ("o Pix pago confirma todos os pedidos no Módulo 05, uma vez só"); `webhook-pix.test.ts` ("evento com assinatura válida confirma o pagamento…"); `compra.cy.ts` ("checkout cria o pedido, mostra o Pix, confirma o pagamento…") |
| Confirmação repetida | `app.test.ts` ("confirma o pagamento (peças vendidas) de forma idempotente"); `webhook-pix.test.ts` ("o mesmo evento repetido…", "um evento com outro id para um pedido já pago…"); `webhook-falha.test.ts` ("confirmação, confirmação repetida e evento repetido: uma venda só") |
| Assinatura inválida | `webhook-pix.test.ts` ("assinatura inválida: 401, e nada muda", "sem assinatura, ou assinada com outro segredo", "corpo alterado depois de assinado") |
| Expiração do Pix | `prazo-pix.test.ts` (Pix de 5 minutos, pagar até o fim, pagamento recusado depois); `app.test.ts` ("Pix vencido: cancela aqui e no Módulo 05…", "pagamento que chega depois do prazo, antes da varredura…") |
| Módulo 05 fora do ar | `webhook-falha.test.ts` ("se o Módulo 05 falha, responde 502, o evento NÃO fica marcado e o provedor pode reenviar"); `app.test.ts` ("se o Módulo 05 não confirmar, o pedido continua aguardando (502)…") |

## Pendências

- O formato da assinatura do webhook é do projeto, porque o Pix é simulado: um provedor real exigiria adaptar a verificação.
- O evento do webhook não traz o valor pago, então não há conferência de valor.
- A atualização atômica da reserva no PostgreSQL continua sendo a fila de instância única (decisão do grupo pendente).
