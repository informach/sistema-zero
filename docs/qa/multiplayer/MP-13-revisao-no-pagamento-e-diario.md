# MP-13: revisão no Payment e diário existentes

30/11/2026. Checkpoint 2 de `2026-11-30-revisao-financeira-na-fonte.md`. Código privado, sem push/deploy ou escrita em clientes. Não promover isoladamente.

`metadata.providerFinancialReview` é reservada nas entradas de compra/assinatura e omitida de `toPaymentView`. Restore confere o registro estrito e seu dono, método, principal e identidade nativa. Getter, metadata e snapshot devolvem cópias defensivas desse campo; o JSON recebido no restore também não fica vinculado por referência.

O agregado conserva ocorrências e seus instantes de observação. Repetição da mesma advertência aberta não altera a auditoria. `markPaid`, inclusive idempotente, e a confirmação especial de ciclo recusam revisão aberta antes de alterar estado. Apenas marcação manual pode ser resolvida por prova paga específica, com data efetiva, versão atual e GET iniciado depois da advertência, dentro dos quinze segundos originais. Contestação/devolução não desaparece com uma resposta paga comum. REFUNDED conserva precedência. O chamador confiável ainda precisa obter e revalidar essa prova; o DTO não a autentica sozinho.

O diário existente agora inclui a revisão somente nas capturas que a possuem. Os fatos anteriores permanecem com JSON/hash originais. Revisão avança head e ponteiro financeiro pelo mesmo save/CAS/transação. Datas futuras de observação/resolução participam da maturação da prova, sem reescrever snapshot anterior; a normalização ainda precisa tratar esses instantes conservadoramente.

Uma regressão SQL demonstrou que, antes dessa ligação, salvar a revisão mantinha a cabeça na versão 1. Após a correção, a versão vai a 2, o snapshot pago original continua idêntico e nenhum `payment.paid` adicional é emitido. Outra prova injeta falha no ponteiro: pagamento, revisão, snapshot e cabeça revertem juntos. Dois repositórios confirmam que o writer positivo que leu antes da revisão perde o CAS e não apaga o registro.

Verificação:

- Payments completo: **679 passaram, 319 pulados, zero falhas**, 2.427 asserções em 72 arquivos. Os pulados não contam como SQL qualificado.
- SQL completo em PostgreSQL descartável: **272 passaram, cinco pulados, zero falhas**, 1.362 asserções em 21 arquivos. Os cinco comerciais exigem outro opt-in.
- Doze testes diretos do agregado cobrem privacidade, idempotência, cópias, restore malformado/estrangeiro, ausência de prova/data, cronologia/versão, confirmação especial de ciclo e precedência do estorno. Entradas públicas de compra e assinatura recusam a chave nova antes de qualquer efeito.
- TypeScript completo de Payments e formatação passaram. O primeiro TSC encontrou uma comparação nullable em uma asserção SQL; corrigida por verificação explícita do registro esperado.

Recibos: `.cache/mp13-capture-review-{aggregate-red,aggregate-payments,aggregate-types,journal-red,journal-green,aggregate-all-db}.log`.

Fronteira ainda aberta: os handlers ainda não persistem automaticamente o sinal; o guard SQL contra writer anterior que ignora o campo e a normalização/execução ainda não estão ligados. Um writer antigo que relê a versão atual, preserva a metadata e publica snapshot omitindo a revisão requer a proteção do checkpoint 3. A metadata reservada nova também exige auditoria readonly de colisões históricas antes de eventual implantação; nenhuma ausência foi presumida e nenhum dado antigo foi apagado.
