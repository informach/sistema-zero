# MP-13: período inicial e recuperação durável

Data: 30/11/2026. Etapa implementada, revisada e verificada localmente. MP-13 permanece aberto: este lote não substitui o versionamento financeiro e a inbox/projeção de direitos. Não houve deploy ou chamada financeira real.

## Comportamento

A primeira captura de uma assinatura com o contrato novo fica `PAID` quando o dinheiro é confirmado. Se ainda não há prova do período, fica explicitamente em revisão. O consumidor não inventa um mês a partir da data em que recebeu a notícia.

Uma nova observação consulta a cobrança e o histórico da assinatura no provedor, confere identidade, valor, contrato do pai e do filho, data original e intervalo comprado. Observação vencida, fonte indisponível ou divergência conservam a pendência. A prova válida produz somente `payment.subscription_period_confirmed`, com auditoria permanente de autoridade `provider-observation`. Não cria recibo duplicado, cobrança ou administrador fictício. O `paidAt` financeiro original permanece inalterado.

A conferência de período acontece independentemente da deduplicação da notícia do dinheiro. Assim, um webhook já processado não impede completar a prova em uma observação posterior. O ledger persistente do pai continua idempotente; a recuperação não reativa assinatura cancelada ou expirada.

## Fila e operação

`payments.paid_period_recovery` é uma tabela nova, com FK local e exclusão em cascata. A entrada é gravada na mesma transação de pagamento e outbox. Confirmar o período ou estornar a captura remove a pendência na mesma gravação. Não há varredura financeira histórica nem reescrita de compras nesta migration.

O claim usa `FOR UPDATE SKIP LOCKED`, lote limitado e próxima tentativa persistida antes dos RPCs. A fila atende também pais cancelados e expirados; não depende da varredura antiga de assinaturas ativas. Falha de processo conserva a pendência. A conclusão relê a situação financeira sob lock e usa o parser compartilhado: JSON inválido ou futuro não é tratado como prova.

O worker começa no boot, reutiliza `RECONCILE_INTERVAL_MS` e limita o lote a 20. O intervalo de nova tentativa é no mínimo 120 segundos e cobre dois budgets de leitura do provedor mais 30 segundos. Não há variável nova. Encerrar o worker drena a observação atual e não inicia outro item do lote. Os logs novos contêm identificadores e tipos/códigos de erro, sem contato do comprador ou resposta bruta do provedor.

A migration `0031_paid_period_recovery` foi gerada pelo Drizzle, sem edição manual. Cria e indexa somente a tabela nova; não cria índice grande na tabela de pagamentos. A composição registra início e drenagem do worker junto dos serviços existentes. Ainda não foi aplicada a staging ou produção.

## Evidência

- Regressão Funil e Payments: **1.452 passaram, 25 pulados, zero falhas**, 228.991 asserções, 123 arquivos.
- PostgreSQL real de Payments: **18 passaram, zero falhas**, 89 asserções. Inclui fila junto do pagamento/outbox, rollback, claims concorrentes, cooldown persistido, negativa de conclusão sem prova, JSON futuro e remoção após confirmação ou estorno controlado.
- Testes direcionados do período: **nove passaram, zero falhas**, 24 asserções. Cobrem fonte indisponível e recuperação, observação vencida, contrato divergente, dedupe anterior, período pago tardiamente, pais cancelados/expirados e drenagem no desligamento.
- Primeira cobrança promocional: suíte com **nove passaram, zero falhas**, 61 asserções. O caso novo confirma preço inicial, referência, período original, preparação/ativação únicas e uma única captura paga.
- Typecheck completo de Payments passou. Biome: 13 arquivos próprios verificados sem erros ou avisos após formatação. Drizzle gerou sem diferenças e conservou hashes de migrations; journals e snapshots válidos em Multiplayer, Members, Hub, Funil e Payments.

Recibos em `.cache/mp13-period-*.log`, `.cache/mp13-initial-period-reviewed.log` e `.cache/mp13-first-price-period.log`. A fonte de testes é controlada, sem Efí real e sem dados de clientes.

## Revisão e próximo contrato

A revisão separou esta fila da varredura antiga de assinaturas ativas, evitando duas rotinas com o mesmo trabalho e permitindo recuperar um período pago mesmo depois do cancelamento. A conclusão passou a usar o parser completo, em vez de testar apenas `kind` no JSON. O teste SQL comprova que uma versão futura permanece na fila.

O próximo lote precisa criar a versão monotônica e o snapshot completo por fonte financeira. Um pagamento filho PAID, sua conferência de período e a confirmação no ledger do pai podem ocorrer em transações distintas. Outbox financeira, inbox, concessão e projeção de direitos precisam respeitar essas versões. Uma notícia antiga de pagamento, recebida depois de estorno ou revogação, não pode restaurar acesso. O vínculo imutável do comprador não substitui essa proteção. A matriz mantém MP-13 aberto até esse aceite.
