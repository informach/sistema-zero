# Orçamento do E2E Chromium do Estúdio — 12/12/2026

A execução completa 48950853543, do commit
8893cd8bc8b7802a795ed5f876665e8119bc996e, terminou cancelada. Não é
aprovação do CI. O job `studio-e2e-chromium-2` (150557772270) começou às
08:12:08 UTC e foi encerrado às 08:52:24 UTC, no limite de 40 minutos.
Seu log registra 201 testes com um worker; chegou ao teste 191 antes do
cancelamento. Os shards 1 e 3 terminaram com sucesso, em aproximadamente
26 e 32 minutos. O job `ci-estudio` também passou nessa execução.
O check do GitHub registra explicitamente: `The job has exceeded the maximum
execution time of 40m0s`.

O ajuste distribui a mesma suíte Chromium entre quatro executores isolados.
O número total da divisão fica na matriz e é usado no comando do Playwright.
Cada executor conserva um worker; os testes, as asserções, as tentativas e
os limites de tempo permanecem. A lista fechada de verificações da promoção
também passa a exigir o quarto resultado. Isso evita uma aprovação parcial
depois da redistribuição.

Os testes de contrato conferem a cobertura completa dos índices e a exigência
de cada resultado na promoção. A equivalência operacional e o novo orçamento
dependem de uma execução completa do SHA final. Esta nota não declara o deploy
ou a revisão integral concluídos e não mede o desempenho do aplicativo.
