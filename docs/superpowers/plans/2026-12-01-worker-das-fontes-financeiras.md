# Worker das fontes financeiras

Continuação de MP-13. Consumir a fila durável por meio do reconciliador existente, sem ativar a rota pública nem reconhecer primeira entrega ou financiamento ainda não qualificados.

1. [x] Implementar worker com lote máximo de quatro, execução exclusiva por instância, paralelismo entre fontes, deadline anterior ao vencimento da reserva e encerramento com cancelamento. O contexto vem de `expectedConsumerId` persistido, separado do corpo. Nenhum RPC dentro de SQL.
2. [x] Mapear resultados aceitos para conclusão com versão observada. Original, comprador, primeira entrega, conta temporariamente inativa e financiamento pendentes continuam na fila. Conflito imutável exige revisão; exceções não gravam mensagens privadas. Falha ao confirmar não desfaz transação financeira aceita.
3. [x] Provar lifecycle, limites, cancelamento de porta não cooperativa e retomada em fila SQL real. Acrescentar caminho fila → worker → reconciliador → ledger de Payments → unidade de Members com estorno e replay.
4. [x] Revisar, executar regressões/tipos pertinentes, registrar evidências e comitar localmente. Não marcar MP-13 completo ou abrir ingresso antes da primeira entrega, crédito e matriz final.
