---
status: resolved
file: packages/core/src/activity-library/content.ts
severity: medium
author: codex
provider_ref: spec_aprendizagem_bibliotecas
---

# Issue 002: Escolha do ponto de partida permanecia mutável

## Review Comment

O objeto de etapa estava congelado, mas a união interna start permitia alterar a referência do material depois da validação.

## Resolution

A união interna também é readonly. O teste confirma que a alteração não muda o documento validado. Prova RED/GREEN e revisão independente concluídas. Imutabilidade no Core não substitui o hash e a revisão imutável na persistência.
