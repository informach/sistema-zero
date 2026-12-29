---
status: resolved
file: packages/admin/src/app/admin/autorizacoes/policy-inspection-dialog.tsx
severity: medium
author: codex
provider_ref: spec_identidade_instituicoes
---

# Issue 003: Aviso omite suspensão dos consentimentos positivos

## Review Comment

Substituir ou retirar a política invalida positivos para novas operações. A confirmação falava apenas da preservação do histórico e de impedir novos aceites.

## Resolution

Os avisos pré-confirmação agora explicam suspensão dos positivos, necessidade de novo aceite e preservação das negativas. Revisor independente conferiu a correção em leitura. O comportamento real do resolvedor permanece coberto pelos testes Core, sem mudar decisões já persistidas.
