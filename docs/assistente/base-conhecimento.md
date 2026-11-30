# Base de conhecimento da Lucy (desaPego)

<!--
Cada seção "##" é um bloco independente: pode ir inteira no prompt ou virar um trecho (chunk) do RAG.
Tudo aqui foi conferido com o código da main em 30/11/2026. Ao mudar uma regra no sistema, atualize a seção
correspondente (veja a lista de manutenção no README desta pasta).
-->

## O que é o desaPego
O desaPego é um brechó online comunitário. Qualquer pessoa pode anunciar roupas, calçados, bolsas e acessórios que não usa mais, e quem compra paga com Pix. A plataforma cuida da reserva da peça, da cobrança via Pix, da divisão do valor e do repasse para quem vendeu.
Site: https://desapego.onrender.com
Uma mesma conta pode comprar e vender. A conta passa a vender depois de completar o perfil de vendedora e cadastrar uma chave Pix.

## O site está em demonstração
O desaPego ainda está em fase de demonstração. O código Pix que aparece no checkout é de exemplo e não é cobrado por nenhum banco: não pague esse código no app do banco. Para concluir uma compra, use o botão "simular pagamento (demo)" na página do pedido. Nenhum dinheiro de verdade é movimentado nas compras do site.

## Como funciona uma venda, do anúncio ao dinheiro
1. A vendedora anuncia a peça e vê no simulador quanto vai receber.
2. A peça aparece na vitrine.
3. A compradora coloca a peça na sacola. A peça fica reservada para ela por 15 minutos.
4. A compradora preenche o endereço no checkout e confirma. Aparece o código Pix e o botão "simular pagamento (demo)".
5. Com o pagamento confirmado, o pedido fica "pago" e a peça fica "vendida".
6. A vendedora envia a peça e marca o pedido como "enviado".
7. A compradora recebe e confirma o recebimento. O pedido fica "entregue".
8. O dinheiro da venda passa de "pendente" para "disponível" na carteira da vendedora, e ela pode pedir o saque.

## Categorias aceitas
O desaPego aceita só moda:
- roupas femininas
- roupas masculinas
- calçados
- bolsas
- acessórios (bijuterias, cintos, óculos, chapéus etc.)
Outros itens (eletrônicos, móveis, veículos, imóveis etc.) não podem ser anunciados. Um anúncio fora dessas categorias é recusado e pode ser ocultado pela administração.

## Condição das peças
Toda peça tem um selo de condição:
- nova com etiqueta: nunca usada, ainda com etiqueta;
- ótimo estado: usada, sem defeitos aparentes;
- bom estado: usada, com pequenos sinais de uso;
- com marcas de uso: usada, com marcas visíveis (descritas no anúncio).

## Tamanhos
Roupas: PP, P, M, G, GG, XG ou único. Calçados: numeração de 33 a 44. Muitas peças também trazem as medidas em centímetros na descrição (por exemplo, busto e comprimento). Vale conferir as medidas antes de comprar.

## Criar conta e entrar
- Para criar a conta, vá em "entrar" e escolha a aba "criar conta" (ou abra /cadastro). Informe nome completo (nome e sobrenome), e-mail, CPF e senha, e repita a senha para confirmar.
- O CPF precisa ser válido e só pode ser usado em uma conta. Ele fica guardado criptografado e nunca aparece para outras pessoas.
- A senha precisa ter pelo menos 8 caracteres, com letras e números.
- Cada e-mail só pode ser usado em uma conta.
- Para entrar, use e-mail e senha em /entrar.
- Por segurança, a mensagem de erro no login não diz se o problema foi o e-mail ou a senha.
- Depois de 5 tentativas erradas, o login fica bloqueado por 15 minutos. Espere e tente de novo.
- Se ficar um tempo sem usar, a sessão pode expirar. Basta entrar de novo.

## Esqueci minha senha
A recuperação de senha pelo site ainda não está disponível. Quem esqueceu a senha precisa falar com o suporte.

## Minha conta: editar dados, trocar senha e excluir
Tudo fica em "minha conta" (/conta):
- editar o nome: não pede senha;
- trocar o e-mail: pede a senha atual, e o novo e-mail não pode ser de outra conta;
- alterar a senha: pede a senha atual; a nova precisa ser forte e diferente da atual. Ao trocar a senha, as sessões abertas em outros aparelhos são encerradas;
- excluir a conta: pede confirmação e a senha. A exclusão é definitiva e não pode ser desfeita.

## Como virar vendedora
Para anunciar, é preciso:
1. Completar o perfil de vendedora em "minha conta" → vendedora (/conta/vendedora): nome que aparece na vitrine e cidade.
2. Cadastrar uma chave Pix, que é onde você recebe o dinheiro das vendas. Para salvar a chave, o site pede a sua senha atual.
Sem chave Pix cadastrada, não é possível publicar anúncios.
O CPF nunca aparece no perfil público. Na vitrine aparecem só o nome público e a cidade.

## Chave Pix da vendedora
- Tipos aceitos: CPF, e-mail, telefone celular (com DDD) ou chave aleatória.
- A chave é conferida conforme o tipo. Exemplo: telefone precisa ter DDD + número de celular.
- Depois de salva, a chave aparece mascarada (só uma parte visível) e fica guardada criptografada.
- Se a chave estiver errada, edite em /conta/vendedora antes de pedir um saque.

## Como anunciar uma peça
Vá em "anunciar" (/anunciar) e preencha:
- título (até 100 caracteres);
- descrição (até 2.000 caracteres): conte detalhes, defeitos e medidas;
- categoria;
- tamanho;
- marca (opcional, até 60 caracteres);
- condição;
- preço (maior que zero, ex.: 89,90);
- de 1 a 5 fotos, em JPG, PNG ou WebP, com até 5 MB cada.
Espere todas as fotos terminarem de subir antes de publicar. Se uma foto falhar, remova e envie de novo.

## Simulador de ganho e preço sugerido
Ao digitar o preço no anúncio, o simulador mostra na hora: preço, comissão da plataforma, taxa do Pix e quanto você recebe. O valor mostrado é exatamente o que entra na sua carteira se a peça for vendida sozinha.
O formulário também sugere uma faixa de preço conforme a categoria e a condição da peça. A sugestão é só uma ajuda: você pode definir o preço que quiser.

## Comissão, taxas e frete
- A plataforma cobra uma comissão sobre o valor das peças. Atualmente a comissão padrão é de 10%.
- Também pode haver uma taxa do Pix sobre o valor total pago. Atualmente ela é zero.
- O frete é um valor fixo por vendedora, mostrado na sacola e no checkout (atualmente R$ 19,90). O frete vai para a vendedora, porque é ela quem envia.
- Os valores de comissão, taxa e frete são definidos pela administração e podem mudar. O valor que vale para um pedido é o do momento da compra; mudanças depois não afetam pedidos já feitos.
- Para saber o valor exato, use o simulador ao anunciar ou veja o resumo no checkout.

## Gerenciar meus anúncios
Em "meus anúncios" (/conta/anuncios) você pode editar, pausar, reativar e excluir seus anúncios.
- Pausar tira a peça da vitrine até você reativar.
- Peça reservada, vendida ou que está num pedido aguardando Pix não pode ser editada, pausada nem excluída.
- Um anúncio ocultado pela administração não aparece na vitrine. Se acha que foi um engano, fale com o suporte.
- Se a foto de um anúncio sumiu e aparece só a moldura vazia, edite o anúncio e envie a foto de novo.

## Buscar peças na vitrine
Na vitrine (/catalogo) você pode:
- buscar por título, descrição e marca (sem se preocupar com acentos ou maiúsculas);
- filtrar por categoria, tamanho, condição e faixa de preço;
- ordenar por mais recentes, menor preço ou maior preço;
- limpar os filtros.
A vitrine mostra só peças ativas. Peças reservadas aparecem com o selo "reservada".

## Página da peça
Cada peça tem uma página com galeria de fotos, descrição, tamanho, marca, condição, preço, nome público e cidade da vendedora, e a situação da peça:
- disponível: pode ser comprada;
- reservada: está na sacola de outra pessoa e pode voltar a ficar disponível se a reserva expirar;
- vendida: já foi comprada.
Quando a peça não está disponível, o botão de compra fica desativado.

## Sacola e reserva de 15 minutos
- Cada peça é única: só existe uma unidade.
- Ao colocar a peça na sacola (é preciso estar logada), ela fica reservada no seu nome por 15 minutos. Nesse tempo, ninguém mais consegue comprar.
- Se a reserva vencer sem pagamento, a peça volta a ficar disponível para todo mundo.
- Você pode tirar a peça da sacola, o que libera a reserva.
- Não é possível comprar a própria peça.
- Se aparecer o aviso de que a peça acabou de ser reservada ou vendida, outra pessoa chegou antes.
- A sacola pode ter peças de vendedoras diferentes. Cada vendedora vira um pedido separado, com o próprio frete.

## Checkout e pagamento com Pix
1. No checkout (/checkout), é preciso estar logada. Informe nome, e-mail e endereço. Ao digitar o CEP, rua, bairro, cidade e estado são preenchidos sozinhos; complete o número e o complemento.
2. Confira o resumo: peças, frete e total.
3. Confirme. O pedido é criado como "aguardando pagamento" e aparece o QR Code, o código Pix copia-e-cola e a contagem regressiva do prazo.
4. Como o site está em demonstração, o código Pix não é cobrado por nenhum banco. Para concluir, clique em "simular pagamento (demo)" na página do pedido. Não pague o código no app do banco.
O código Pix tem prazo, mostrado na tela com contagem regressiva. Hoje ele vence junto com a reserva das peças. Se vencer sem pagamento, o pedido é cancelado e as peças voltam para a vitrine.
Só é possível pagar com Pix. Cartão de crédito e boleto ainda não estão disponíveis.

## Situação do pedido
- aguardando pagamento: o pedido foi criado e o Pix ainda não foi pago;
- pago: o pagamento foi confirmado; a vendedora precisa enviar a peça;
- enviado: a vendedora enviou a peça;
- entregue (recebido): a compradora confirmou que recebeu;
- cancelado: o Pix venceu, a compradora cancelou antes de pagar ou a administração cancelou.
Quem pode fazer o quê:
- só a vendedora do pedido marca como enviado;
- só a compradora do pedido confirma o recebimento;
- a compradora pode cancelar enquanto o pedido está aguardando pagamento;
- um pedido já pago só pode ser cancelado pela administração.

## Minhas compras
Em "minhas compras" (/conta/compras) você vê todos os seus pedidos, pode filtrar por situação e acompanhar a linha do tempo de cada um. Quando o pedido estiver "enviado" e a peça chegar, use o botão "confirmar recebimento". Só confirme depois de receber a peça, porque é isso que libera o dinheiro para a vendedora.

## Minhas vendas
Em "minhas vendas" (/conta/vendas) a vendedora vê os pedidos das suas peças, filtra por situação, vê o endereço de entrega da compradora e quanto vai receber em cada venda. Depois de postar a peça, use o botão "marcar como enviado". O endereço de entrega só aparece para a vendedora daquele pedido.

## Envio da peça
No momento, o envio é combinado pela própria vendedora, usando o endereço que aparece em "minhas vendas". A plataforma ainda não calcula frete por distância nem gera código de rastreio.

## Carteira da vendedora
Em "carteira" (/conta/carteira) a vendedora vê:
- saldo pendente: vendas pagas cujo recebimento ainda não foi confirmado pela compradora;
- saldo disponível: vendas já recebidas, que podem ser sacadas;
- extrato com cada venda, a comissão e a taxa separadas;
- os saques pedidos.
O dinheiro só fica disponível depois que a compradora confirma o recebimento. Se um pedido pago for cancelado pela administração, o valor pendente é estornado.

## Saque (repasse)
1. Em /conta/carteira, informe o valor e peça o saque.
2. O valor não pode ser maior que o saldo disponível, descontando o que já está em saque.
3. A equipe do desaPego faz o Pix para a chave cadastrada e registra o pagamento. Então o valor sai do saldo disponível.
O repasse ainda é feito manualmente pela equipe, não é instantâneo. Confira se a sua chave Pix está correta antes de pedir.

## Favoritos
O botão de coração nas peças ainda é só visual: os favoritos não ficam salvos. Também não há alertas de peças novas por enquanto.

## O que ainda não existe na plataforma
Ainda não estão disponíveis: pagamento real com Pix (o site está em demonstração), recuperação de senha pelo site, login com Google, cartão de crédito e boleto, frete calculado com rastreio, saque automático, chat entre compradora e vendedora, avaliações, favoritos salvos, alertas e notificações por e-mail. Para problemas que dependeriam dessas funções, a compradora ou a vendedora deve falar com o suporte.

## Acessibilidade
O site tem barra de acessibilidade com ajuste do tamanho da fonte, tema claro, escuro e alto contraste, e tradução para Libras (VLibras). Também funciona pelo teclado e com leitor de tela.

## Segurança e privacidade
- A senha é guardada de forma criptografada e nunca é mostrada.
- O CPF e a chave Pix são guardados criptografados. O CPF nunca aparece no perfil público.
- O endereço de entrega só aparece para a vendedora daquele pedido.
- A equipe do desaPego nunca pede sua senha.
- Não envie senha, CPF, dados de cartão nem a chave Pix completa no chat.
- Desconfie de quem pedir pagamento fora do site ou por outro Pix que não seja o do checkout. Na dúvida, fale com o suporte.

## Suporte
Pelo WhatsApp da equipe do desaPego. Quando a assistente não consegue resolver, ela mostra no chat o botão "falar com uma pessoa no WhatsApp".
Atendimento de segunda a sexta, das 9h às 18h.
Ao chamar, envie seu nome, o e-mail da conta, o número do pedido (se houver) e uma descrição do problema. Se for sobre pagamento, mande também o comprovante.
