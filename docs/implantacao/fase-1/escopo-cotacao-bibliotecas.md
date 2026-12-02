# Bibliotecas: escopo da cotação e prova de cobertura

O catálogo é aberto. O teto de vinte bibliotecas limita apenas a seleção de uma
cotação; não limita a quantidade criada pela equipe ou já adquirida pela família.
A leitura anterior enumerava todas as bibliotecas com concessão e recusava quando
havia mais de vinte. O teste SQL com vinte e duas bibliotecas próprias reproduziu
esse bloqueio antes da correção.

O checkout autorizado consulta o escopo mínimo da cotação persistida no Catalog:
`POST /catalog/internal/family-prices/quotes/:id/scope`, com checkoutContextId.
Só o consumidor HMAC do Funnel pode chamar. O retorno traz os dois IDs e os slugs
únicos selecionados, sem preço, claim ou aceite. É leitura: não vence um mandato
já aceito quando a retomada ocorre depois do prazo original. A reserva continua
aplicando sua validade, condição de venda e recibo idempotente anteriores.

O Funnel pede ao Members cobertura exatamente desses slugs. O Members resolve
os IDs no mesmo snapshot das concessões e alocações e filtra as bibliotecas na
consulta SQL. Jornada, plano, jogo e ferramentas mantêm a medição anterior. Cada
biblioteca selecionada precisa aparecer com sua quantidade medida, inclusive zero;
slug desconhecido, prova faltante, biblioteca extra ou correlação divergente não
viram ausência de cobertura. O Catalog também exige a prova explícita antes de
cotar ou reservar biblioteca. Depois do claim, o Funnel reconfere os IDs e a lista
persistida antes de gravar pedido ou criar cobrança.

O comando de compra, hash idempotente, preços, termos, dinheiro e mandato não
mudaram. Pedidos já gravados retomam antes das novas consultas. O mesmo contrato
privado é publicado em Core, Catalog, Gateway, Members e Funnel nesta unidade;
o deploy precisa manter esses consumidores/produtores compatíveis. Vendas seguem
desligadas. Não houve operação sobre dinheiro ou dados de clientes.

Provas: RED SQL para o limite indevido e RED de cobrança com prova ausente; depois
Members SQL5/10, Catalog SQL33/160, Funnel SQL64/477, testes dirigidos HTTP/unidade
90/315 e integração com Auth/Members/Payments/Funnel reais e Gateway5/79. A fonte do
Catalog está testada com seu banco real; nessa integração do pedido, cotação e
provedor financeiro permanecem doubles declarados. Bancos GUID removidos.
Revisão independente dos 27 arquivos não encontrou bloqueadores no delta. CI do
SHA publicado e aceite operacional continuam obrigatórios; P1-05 não está concluída.
