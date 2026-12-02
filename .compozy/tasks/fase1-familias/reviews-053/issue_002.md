---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-history-classification.repository.ts
severity: medium
author: codex
---

# Escrita concorrente vira baseline do resultado

Barreira SQL antes de INSERT learning_lesson_subjects permite escritor real de
vídeo alterar posição de uma linha existente; contagens/NULLs iguais e novo
afterHash são aceitos. RED SQL reproduz commit em vez de conflito. Comparar com
hash do pós-estado esperado calculado antes do efeito, no mesmo statement do
rawHash revisado, transformando somente NULL→proveniência autorizada.

Corrigido na fonte: rawHash+expectedAfterHash no mesmo statement antes de
INSERT, normalização só das duas fontes permitidas. Ambas as leituras
pós-efeito exigem o esperado original. Barreira SQL/escritor real provoca
conflito e rollback, inclusive fills0; alteração do escritor é preservada.
SQL16/111 e regressão290/1331 verdes; revisão independente limpa. ceba6c387
passou tipos/SQL/interfaces e CI/deploy46924502736. Operação real:72 vínculos
conferidos,8 preenchimentos de origem previstos, sem recusa ou divergência.
Evidência2026-12-02-classificacao-aprendizagem.json. Isso não remove o limite
de escrita posterior ao commit: retirar writers antigos pertence à etapa 2.
