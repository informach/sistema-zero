---
status: resolved
file: packages/admin/src/app/admin/responsabilidade-inicial/guardian-policy-editor.tsx
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Preservar prazos inteiros ao clonar a política

## Review Comment

O contrato aceita prazos de 61 ou 90 segundos. A clonagem os convertia em minutos
fracionários, mas o campo exigia inteiros e não oferecia segundos. Um documento
válido passava a ter formulário inválido, sem preservar seu prazo de origem.

## Triage

- Decision: `FIXED`
- Notes: A hidratação escolhe dias, horas ou minutos apenas quando a divisão é
  exata; nos demais casos usa segundos. A unidade segundos está disponível no
  formulário. Dois testes reproduziram o problema antes da correção (0/2); após
  o ajuste, UI12+BFF8 passaram, com92assertivas. Logs guardian-policy-clone-red.log
  e guardian-policy-clone-green.log no diretório de evidências. Revisão independente
  confirmou a correção. O navegador acrescenta a clonagem real de90segundos e a
  conferência de stepMismatch; execução remota e inspeção visual ainda pendentes.
