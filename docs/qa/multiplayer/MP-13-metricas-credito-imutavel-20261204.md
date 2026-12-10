# Métricas e destino imutável do crédito

O CI geral `47319314357`, no código anterior ao lote MP-40, passou pelos tipos globais e navegadores, mas falhou no teste SQL de métricas de Payments. O teste tentava mudar a conta do destino depois de registrar a origem do crédito. A migration local `0044_mp_familia_financial_credit_destination_binding` recusa essa adulteração por `credit_destination_binding` (`23514`).

Foi ajustado somente o teste: ele exige a recusa do PostgreSQL e confere que a conversão comprovada continua atribuída uma vez. As verificações anteriores de outro pedido, outro consumidor e outra conta continuam presentes. Não se alterou o reader, a proteção SQL, o catálogo ou dinheiro.

A primeira rodada do teste ajustado encontrou outro detalhe: o query builder Drizzle é um thenable, mas o matcher de rejeição do Bun exige Promise nativa. O teste chama `.execute()` antes de verificar a rejeição e seu `cause`, sem capturar nem normalizar o erro de produção.

Verificação congelada: `7a007b75622327022ebb034af59f9f685669a3b8`, [run 47332840971](https://github.com/informach/sistema-zero/actions/runs/47332840971), aprovado. A mesma pasta canônica `packages/payments/tests/db` rodou em PostgreSQL 17 descartável do CI: 248 testes aprovados, 149 pulados pelos opt-ins próprios, zero falhas e 1.078 asserções em 32 arquivos. Os casos pulados não contam como prova SQL. Este resultado corrige o erro identificado, não torna o CI geral anterior verde nem substitui uma rodada geral da árvore atual.

A qualificação não utilizou banco compartilhado. A alteração é de teste, sem deploy.
