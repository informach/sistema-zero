---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/learning-history-classification.repository.ts
severity: medium
author: codex
---

# Escrita concorrente vira baseline do resultado

Barreira SQL antes de INSERT learning_lesson_subjects permite escritor real de
vídeo alterar posição de uma linha existente; contagens/NULLs iguais e novo
afterHash são aceitos. REDSQL reproduz commit em vez de conflito. Comparar com
hash do pós-estado esperado calculado antes do efeito, no mesmo statement do
rawHash revisado, transformando somente NULL→proveniência autorizada.

Corrigido na fonte: rawHash+expectedAfterHash no mesmo statement antes de
INSERT, normalização só das duas fontes permitidas. Ambas as leituras
pós-efeito exigem o esperado original. Barreira SQL/escritor real provoca
conflito e rollback, inclusive fills0; alteração do escritor é preservada.
SQL16/111 e regressão290/1331 verdes; revisão independente limpa. Pending
somente qualificação remota/implantação. Writers da etapa2 seguem fora do corte.
