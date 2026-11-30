# MP-13: atualização por fonte com normalização transacional

Checkpoint local de 30/11/2026. A composição por fonte já funciona; descoberta limitada de fontes e ligação automática à execução continuam pendentes. Sem publicação, chamadas à Efí ou dados reais.

## Comportamento

`RefreshFinancialSourceService` liga reserva durável → consulta da autoridade fora dos locks → unidade financeira real → normalização dos registros efetivos → conclusão por token. Usa a conta, os dois contratos e a referência obtidos da reserva conferida. O RPC não fornece intervalos normalizados nem substitui a conta proprietária.

A unidade financeira confere novamente o frescor depois dos locks e antes do commit. Cabeça, recibo e normalização pertencem à mesma transação. Prova mais recente dos mesmos fatos estende somente sua validade original; não inventa revisão normalizada ou época de direitos. Referência paga antiga pode trazer estorno atual, que é normalizado como corte conhecido, sem restaurar o acesso antigo.

Falha na consulta ou na aplicação libera o trabalho com espera curta. Se a liberação também falhar, a reserva persistida vence; nenhuma dessas situações renova a observação financeira. Exclusão durante a chamada externa é terminal e não executa a normalização. Timeout de lock na própria reserva também retorna indisponibilidade, sem expor SQL ou consultar a autoridade sob o lock.

O serviço reconcilia fonte já cumprida. Não faz primeira concessão, não muda sozinho o acesso aos cursos e ainda não é chamado automaticamente pelos players. Esses passos fazem parte do restante de MP-13 e dos seus aceites integrados.

## Evidência

- Arquivo financeiro completo com PostgreSQL real: **44 passaram, zero falhas, 228 asserções**. Sete casos novos exercitam mesma fonte, estorno atual, consulta em espera sem lock, falha externa, rollback após normalização real, timeout de lock e exclusão durante a consulta.
- Multiplayer completo: **137 passaram, zero falhas, 643 asserções**, vinte arquivos, no rig descartável.
- Members completo: **2.887 passaram, 834 pulados, zero falhas, 26.515 asserções**, 428 arquivos. Os testes SQL desse comando permanecem explicitamente pulados; o ensaio SQL integrado acima foi executado.
- A negativa de timeout falhou antes da correção: expunha texto SQL em vez da indisponibilidade de domínio. O tratamento foi corrigido e a conferência passou sem chamar a autoridade financeira.
- Retirar a normalização deixou o estorno como indisponibilidade, em vez do corte conhecido, e a regressão falhou. O código foi restaurado antes das suítes amplas.
- Typechecks completos de Members e do projeto de testes Multiplayer passaram, com cache incremental nativo do TypeScript para os mesmos projetos completos e orçamento de 8 GiB do Node. Biome nos dois arquivos de código e diff limpos.

O teste de integração usa o journal real de Payments pela porta de autoridade, com relógio controlado e SQL de Members. Não representa homologação do transporte completo, do Auth ou da Efí. O teste de rollback envolve a unidade SQL real e injeta falha antes do commit, sem método especial em código produtivo.

Nenhum schema ou migration mudou neste checkpoint. A geração e o histórico aprovados na reserva anterior permanecem aplicáveis.

Recibos: `.cache/mp13-refresh-composition-reviewed-sql.log`, `.cache/mp13-refresh-composition-lock-red.log`, `.cache/mp13-refresh-composition-normalization-mutation-red.log`, `.cache/mp13-refresh-composition-multiplayer-all.log`, `.cache/mp13-refresh-composition-members-all.log`, `.cache/mp13-refresh-composition-members-types.log` e `.cache/mp13-refresh-composition-multiplayer-test-types.log`.
