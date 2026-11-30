---
status: resolved
file: packages/auth/src/interfaces/http/routes/parent-profile-details.routes.ts
line: 36
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Pedido inválido chegava ao handler e resultava em500

## Review Comment

O body TypeBox aceitava edição vazia, nome apenas com espaços e data impossível. O parser Core no serviço lançava ZodError, classificado como erro inesperado pelo handler HTTP. A mesma regra de runtime precisa validar a entrada na borda.

## Triage

- Decision: `FIXED`
- Notes: O body usa diretamente EditParentProfileDetailsCommandSchema como Standard Schema, sem duplicar a definição no TypeBox. RED comprovou500 em vez de400. GREEN cobre edição vazia, espaços, data impossível e campos de consentimento que não pertencem ao cadastro. Nenhuma versão, recibo ou auditoria é gravada nas recusas. Regressão completa169/752 aprovada.
