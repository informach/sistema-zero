---
status: resolved
file: packages/admin/src/app/admin/verificacao-de-idade/assurance-inspection-dialog.tsx
line: 350
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Explicar regularização antes de substituir ou retirar regra

## Review Comment

A substituição exige revisão e CAS, mas a confirmação não informava o efeito
sobre avaliações vinculadas à política anterior. A retirada mostrava a necessidade
de regularização apenas depois do sucesso. O qualificador exige a política atual:
publicar uma substituta ou retirar a vigente impede reutilizar essas avaliações
para novas ações. O operador deve conhecer esse efeito antes da confirmação.

## Triage

- Decision: `FIXED`
- Notes: Avisos contextuais antes das ações explicam regularização, atendimento e
  preservação do histórico. Testes do Inspector reproduziram a falta dos avisos
  (6pass/2fail); após a correção, 8pass/43asserts. Os avisos são parte da interface
  real, não simulação do teste. Logs `assurance-admin-impact-red.log` e
  `assurance-admin-impact-green.log` no diretório local de evidências. Revisão
  independente identificou o problema; qualificação visual remota ainda pendente.
