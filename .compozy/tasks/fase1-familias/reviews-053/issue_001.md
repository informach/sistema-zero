---
status: resolved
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
Qualificação: ceba6c387 passou tipos/SQL/interfaces e CI/deploy46924502736.
0205 aplicada pelo preDeploy, hash/carimbo/restrições conferidos. Operação Admin
real persistiu20 decisões com selo obrigatório; zero selos inválidos. PostgreSQL
confirma72 vínculos esperados/únicos/encontrados e7 canônicas coerentes. Evidência
docs/implantacao/fase-1/evidencias/2026-12-02-classificacao-aprendizagem.json.
