# Identidade durável da captura inicial

Continuação do bloco 3 da primeira entrega, em MP-13. Falha reproduzida: aviso de ciclo posterior, com preço cheio igual ao primeiro, responde 200 e ocupa `accepted_purchase_contracts.payment_id` quando o primeiro ainda não foi ligado. Recibo vermelho `.cache/mp13-initial-capture-order-red.log`. Não publicar o lote parcial.

## Autoridade

A identidade inicial vem da cobrança indicada pela resposta autenticada de criação no provedor. A documentação [Efí, assinatura](https://dev.efipay.com.br/docs/api-cobrancas/assinatura/) apresenta a cobrança na resposta de criação. Não promover `parcel`, índice do array, contador, menor data, último ciclo ou primeiro aviso a esse papel. Criação perdida antes de chegar ao serviço permanece sem prova desse papel; não repetir a cobrança nem inventar uma ligação.

Persistir a identidade nativa inicial junto com a resposta do pai, antes de materializar o filho. Depois, ligar uma referência explícita ao pagamento local inicial na assinatura de Payments, criando/encontrando a cobrança PENDING com aquele ID nativo exato e conferindo sua posse. Assim, uma queda entre a gravação do pai e a do filho não apaga o papel inicial nem exige repetir POST. Essas referências não provam dinheiro nem período. O pagamento, o ledger e as capturas financeiras continuam sendo suas próprias autoridades. Nenhuma nova rede durante SQL.

## Sequência

1. [x] Domínio e armazenamento das referências nullable `initialProviderPaymentId` e `initialPaymentId`. Binding explícito e imutável; pai/dono/provedor/ID nativo/meio/moeda/valor conferidos na unidade de fonte financeira. DDL 0042 gerado pelo script Drizzle e guard customizado 0043 separado; nenhum backfill heurístico. Replay, troca/remoção, filho/consumidor incorretos, concorrência e SQL direto revisados. PostgreSQL completo: 326 passaram; regressão Payments: 756 passaram; tipos e Biome passaram. Recibo `MP-13-identidade-inicial-armazenada.md`.
2. [x] Os dois criadores conservam a identidade nativa no pai antes do filho; o helper liga o filho próprio antes de conferir liquidação. Reenvio/worker usam esse ID persistido sem outro POST e sem transformar o aviso em papel inicial. Queda após o pai, reenvio, aviso posterior e materialização por dois executores revisados. 55 testes dos serviços, 45 SQL, regressão Payments de 759 testes, tipos e Biome passaram. Recibo `MP-13-produtores-da-identidade-inicial.md`.
3. [ ] Expor o ID local inicial como fato opcional da fonte recorrente, derivado da referência persistida e de pagamento próprio, com conferência do contrato e capacidades existentes. Ausência preserva hashes históricos, não vira autoridade zero ou inicial presumida. Guard SQL exige correspondência real. Qualificador comercial recusa inicial desconhecida/divergente. Testar sem captura paga, fonte indisponível, períodos, hashes antigos e orçamentos. Revisar.
4. [ ] Recuperação do Funil consulta a fonte por contexto autenticado antes de preencher uma inicial desconhecida. Liga a inicial comprovada, registra o ciclo avisado separadamente se diferente e deixa a entrega financeira conferir o dinheiro atual. Sem prova, 503, sem comprador/concessão/recibo/cupom. Conservar cupom só inicial, preço cheio nos demais ciclos e fonte/conta imutáveis. Testar ambos os avisos fora de ordem, preços iguais e com desconto, resposta perdida, falhas/replay e contrato incorreto. Revisar.
5. [ ] Regressão completa de Core/Payments/Funil, SQL real, tipos e Biome, com recibo atualizado e revisão do bloco 3. Confirmar separadamente os caminhos legados sem referência no evento, que continuam no bloco 6. Sem encerrar MP-13 ou habilitar o consumidor público antes dos demais aceites.

## Implantação futura

DDL aditivo nullable e sem backfill heurístico. Readers compatíveis antes de produtores; referência nova só pode ser escrita pelos dois caminhos de criação qualificados. FK/guards preservam a identidade financeira e o diário/outbox atômicos. Auditar colisão da sequência de migrations com a outra frente antes de qualquer publicação. Nenhuma mudança em staging/produção ou efeito bancário real neste trabalho.
