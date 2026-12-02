---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/learning-history-classification.repository.ts
severity: medium
author: codex
---

# Recibo não sela o resultado nem reconstrói o comando

Trocar lessonId em assignments, effects.afterHash, duplicar effects ou mudar
actorVersion mantém identidade/contagens e passa na leitura/replay. Quatro REDs
SQL reproduziram. Revalidar comando/request_hash e resultado completo selado,
com correspondência exata das aulas. Nunca calcular selo retroativo sem prova.

Corrigido na fonte: reconstrução/request_hash, UUIDs/conjunto exato de efeitos,
beforeHash ligado à captura e result_hash versionado da projeção completa.
0205_soft_jocasta gerada, sem mexer0204/backfill. Quatro adulterações recusadas
no SQL e no replay; regressão290/1331 verde, revisão independente limpa.
Pending apenas qualificação remota/implantação; nenhuma decisão na staging.
