# Avisos de vencimento após renovação — revisão051/002

Execução inline pela coordenação. Especificação:
`.compozy/tasks/fase1-familias/reviews-051/issue_002.md`.

- [x] Provar em SQL real envio falhado, renovação e retomada: o vencimento
  antigo não pode sair; o aviso da renovação continua enviável.
- [x] A reivindicação carrega índice atual da concessão e índice histórico do
  aviso, sem alterar ledger/DDL. O ciclo descarta expiring superado e persiste
  skipped pela cerca de tentativa existente. Não consultar Auth nem enviar na TX.
- [x] Regressão de expiração/recusas/renovação, Biome e revisão. Publicar com
  controle atualizado; tipos/SQL remotos e aceite integrado continuam necessários.

RED SQL 0/1; GREEN SQL/probe27/363 e HTTP7/39. Sem DDL ou envio real.
Publicação/gates remotos não são presumidos por este checklist local.
