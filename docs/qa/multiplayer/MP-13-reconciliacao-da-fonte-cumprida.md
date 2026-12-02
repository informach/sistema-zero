# MP-13: reconciliação de uma fonte já cumprida

## Comportamento

`ReconcileFulfilledFinancialSourceService` recebe somente a referência e o contexto financeiro privado. Recupera conta e oferta original pelo protocolo privado, confere o contrato cumprido de Members, consulta a situação atual da conta e observa Payments novamente, fora dos locks. Confere definição comercial, fonte, intervalo e cobrança inicial. O contrato é relido sob a mesma unidade financeira que grava inbox, cabeça, cursos/ferramentas, hospedagem e outbox.

Atualização não reexecuta grant, não consulta catálogo nem altera o recibo original. Estorno, cancelamento e revisão chegam às janelas efetivas pela normalização existente. Uma fonte financeira em revisão não apaga a permissão manual independente comprovada. Uma observação paga anterior ao estorno não reabre o acesso; exclusão local entre a preparação e o commit retorna `account-deleted`, sem recriar contrato, matrículas ou execução.

Originais pendentes retornam `recovery-required`; contrato ausente/não cumprido em Members retorna `first-delivery-required`. Esses resultados não fazem concessão nem confirmam um evento público. Crédito sem qualificação própria continua indisponível neste caminho. Ele precisa ser integrado com o financiamento completo antes da ativação, junto da fila de recuperação e da primeira entrega.

## Prova e revisão

A suíte existente de primeira concessão passou a usar o serviço novo nas atualizações que antes chamavam diretamente a unidade financeira. Assim, o mesmo cenário atravessa contratos/ledger/Journal reais de Payments e a transação de Members, inclusive cancelamento, novos ciclos, estorno, Admin, visitante e revisão do provedor. A porta de recuperação de Funil conserva o original produzido antes da cobrança; seu HTTP/HMAC/SQL próprio foi qualificado no recibo anterior. Auth e a resposta do provedor permanecem fronteiras controladas da fixture; isso não é homologação da Efí.

- Revisão final da suíte com ledger e SQL reais: **35 passaram, nenhuma falha, 187 asserções**, `.cache/mp13-fulfilled-source-terminal-reviewed.log`.
- Revisão integrada com inbox financeiro, provas de hospedagem, concessões independentes e recuperação HTTP/SQL do Funil: **134 passaram, nenhuma falha, 793 asserções em cinco arquivos**, `.cache/mp13-fulfilled-source-integrated-review.log`. Esse ensaio precedeu somente a última adição do caso de exclusão durante a preparação, coberto nos 35 acima; os conjuntos se sobrepõem e não devem ser somados.
- Regressão completa de Members: **3.096 passaram, 883 SQL pulados, nenhuma falha, 27.412 asserções**, `.cache/mp13-fulfilled-source-members-full.log`. Os testes SQL foram executados separadamente pelo harness protegido.
- Tipos completos atuais de Members e do grafo de testes Multiplayer passaram; logs `.cache/mp13-fulfilled-source-{members,test}-types.log`. Biome e diff sem erros.
- O arquivo de primeira concessão/reconciliação foi acrescentado explicitamente ao runner de fundação do CI para que os cenários de banco não fiquem apenas pulados na regressão comum.

Foram acrescentadas provas de pendência sem escrita/consulta de comprador, primeira entrega ainda necessária, estorno sem alterar recibo, contrato comercial trocado, conta inativa, crédito não qualificado, cancelamento, replay pago após estorno, rollback após normalização e exclusão concorrente. As consultas nas portas usam o mesmo pool SQL de uma conexão para detectar rede executada indevidamente sob lock.

A conferência corrigiu duas expectativas de fixtures: o reader oferece `readMany`, e `Journal.observe` devolve um ponteiro enquanto `resolveCurrent` devolve a observação completa versionada. No caso de exclusão, a expectativa de apagar a cabeça técnica foi substituída pelas provas pertinentes: fence terminal presente, matrículas/contrato removidos e nenhuma projeção de execução permitida. O histórico técnico retido não é autorização.

## Continuidade

Não houve push, merge, deploy, migration, variável nova ou acesso a banco remoto. A rota pública de eventos financeiros continua fechada. MP-13 permanece aberto: faltam o consumidor completo, a retomada durável das pendências, a primeira entrega por evento, o financiamento com crédito e o aceite integrado final. As qualificações históricas sem manifesto original não foram inventadas por cópia.
