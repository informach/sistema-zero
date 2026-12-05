# MP-13: primeira entrega recuperada

A recuperação do original agora pode concluir a primeira concessão pelo mesmo `ReceiveFinancialPurchaseService` usado pela entrega paga. O processador primeiro tenta reconciliar o contrato cumprido; quando ele ainda não existe, confere uma captura atual contra a oferta e o comprador originais. Somente então constrói o grant. O receiver confere Auth e consulta dinheiro novamente antes da unidade SQL que grava contrato, acesso, inbox, heads e outbox. Não consulta catálogo, não cria conta e não usa o relógio atual como data de pagamento.

A cobrança inicial continua sendo a identidade nativa comprovada. A seleção prefere essa captura se qualificada; quando ela não sustenta a entrega, pode escolher uma captura posterior paga por dinheiro próprio. Escolhe a data de pagamento mais antiga entre as qualificadas, com desempate por UUID. Isso escolhe uma base de entrega, sem relabelar a cobrança como inicial. Mantém exatamente seu período financeiro, inclusive futuro. A avaliação monetária é a mesma da entrega existente e verifica/hash uma única observação limitada; não há uma implementação paralela de grant ou uma verificação completa do snapshot por captura.

Uma entrega concorrente pode vencer usando outro ciclo pago. Nesse conflito, o processador relê o contrato realmente cumprido e o confere novamente, conservando seu `purchasedAt`. Não substitui o vencedor nem ignora conflito comercial ou de dono. Conta inativa continua recuperável; financiamento de crédito continua explicitamente indisponível até a etapa própria. Dinheiro estornado antes ou durante a preparação não cria matrícula.

## Verificação e revisão

- SQL final integrado: **137 passaram, nenhuma falha, 813 asserções em cinco arquivos**, `.cache/mp13-recovered-first-final-sql.log`. Exercita primeira entrega, worker, fila, inbox e recuperação HTTP/SQL do Funil.
- Core commerce e regressão completa de testes do Funil: **1.135 passaram, 32 SQL pulados, nenhuma falha, 228.357 asserções em 95 arquivos**, `.cache/mp13-recovered-first-core-funnel-regression.log`. Os testes SQL pertinentes rodaram acima.
- Members completo: **3.096 passaram, 894 SQL pulados, nenhuma falha, 27.412 asserções em 452 arquivos**, `.cache/mp13-recovered-first-members-full.log`. Essa rodada não executa os casos SQL pulados; não somar os conjuntos como casos distintos.
- Tipos atuais de Core, Members e grafo de testes Multiplayer passaram com código zero, `.cache/mp13-recovered-first-{core,members,test}-types.log`. Biome dos sete arquivos TypeScript e diff sem erros.
- A seleção de **4.096 capturas** foi conferida em menos de 100 ms no ensaio local do Core. Não é garantia de latência em produção; conserva o teto de entrada e o prazo financeiro originais.

Os casos novos cobrem compra única e assinatura, entrega pela fila, reentrega idempotente, duas conexões concorrentes, estorno anterior, estorno entre preparação e nova consulta, rollback depois da normalização e retomada durável. Um ciclo posterior real entrega após estorno do inicial; outro teste faz um webhook vencer com outro ciclo e prova que sua data original permanece. Nos testes SQL, Payments, ledger e Members são reais; a recuperação original e Auth usam as fronteiras controladas da fixture. O HTTP/SQL próprio de recuperação tem prova separada no mesmo ensaio. Ainda não é a matriz completa de todos os serviços.

A revisão ajustou duas expectativas de teste: a indisponibilidade precisa usar uma razão existente do contrato, e o recibo recorrente pertence à assinatura e conserva `grantedAt`, sem um campo `paymentId` inexistente. Depois da correção, os cenários completos passaram. Nenhuma regra de produção foi relaxada para acomodar essas fixtures.

## Continuidade

Fila, worker e primeira entrega recuperada estão implementados e revisados como componentes privados. Ainda faltam o financiamento original por crédito, a composição dos serviços/ingresso e a matriz final antes de retirar o 503 financeiro. MP-13 continua parcial. Nenhum push, merge, deploy, migration nova ou banco remoto neste checkpoint.
