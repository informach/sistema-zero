---
status: resolved
file: packages/admin/src/app/admin/verificacao-de-idade/assurance-editor-dialog.tsx
line: 195
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: Separar rótulos dos seletores e suas opções

## Review Comment

O navegador46527317520 falhou ao localizar o campo Finalidade por seu rótulo
exato. A evidência HTML confirma label envolvendo Select e todas as opções;
o nome acessível incorporava esses textos. O mesmo padrão existia nos demais
seletores do editor, filtros e motivo de retirada.

## Triage

- Decision: `FIXED`
- Notes: Sete seletores usam label explícito separado, com id/htmlFor preservados.
  O novo teste verifica o texto exato dos rótulos, sem opções, antes de qualquer
  comando. Formulários9/47 passaram. Browser novo ainda necessário; falha original
  está no artefato15429483406 e no log assurance-admin-browser-eb57910.log.
