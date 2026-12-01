# Primeira concessão financeira atômica de Members

Detalhamento do bloco 5 do plano da primeira entrega. A validação de borda, preparação e correspondência com Auth estão implementadas e revisadas; a rota financeira permanece indisponível até a composição atômica estar testada. A revisão do mini checkout conservou também o UUID autenticado original, conforme seu recibo próprio.

1. [x] Compor a preparação de Auth/fonte e o grant preparado com a unidade financeira existente. Nenhum RPC dentro de SQL. A entrada preparada usa caixa, data e período atuais, sem reconsultar catálogo. Contrato, conta e fonte conferidos novamente no escopo real.
2. [x] Gravar contrato, matrículas da primeira entrega, inbox, cabeça financeira e normalização/outbox no mesmo commit. Lease original conferido após locks e trabalho local. Falha em qualquer escrita não pode deixar concessão ou confirmação parcial. Uma cabeça mais nova e a cerca de exclusão não podem ser rebaixadas.
3. [ ] Exercitar com SQL descartável e duas conexões: primeira compra, recorrência, replay, estorno entre preparação e aplicação, relógio vencido, fonte/conta divergente, exclusão e falhas injetadas. Não usar um catálogo ou consumidor financeiro fictício como prova.
4. [ ] Compor na rota HMAC e no bootstrap com credenciais existentes, mantendo indisponibilidade quando faltarem dependências. Não usar o dedupe genérico nem marcar antes do commit. Conferir o orçamento completo Auth + refresh + SQL com timeout finito no cliente e Gateway.
5. [ ] Revisar HTTP/HMAC, SQL e regressão de concessões manuais/legadas. Registrar evidências e atualizar o plano principal antes do próximo bloco. O consumidor público de eventos financeiros continua fechado até o bloco 6 concluir também a retirada/ajuste dos cursos.

## Limite deste checkpoint

A primeira concessão de uma fonte nova e paga deve usar a unidade financeira real. A reconciliação completa dos cursos após novos eventos, a autoridade legada/manual e o financiamento com crédito continuam obrigatórios nos blocos seguintes. Não publicar este lote parcial nem encerrar MP-13.
