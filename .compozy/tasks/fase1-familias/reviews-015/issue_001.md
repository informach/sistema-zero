---
status: resolved
file: packages/admin/src/app/admin/verificacao-de-idade/age-assessment-dialog.tsx
line: 426
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Retomar avaliação pendente mesmo após mudança da política

## Review Comment

Após uma resposta ambígua, a operação conservava sua chave, mas o botão de
conferência dependia de a política atual ainda permitir revisão manual. Retirar
essa política antes da retomada escondia o formulário e o botão, mantendo a
finalidade bloqueada. O operador não conseguia receber o conflito conclusivo.

## Triage

- Decision: `FIXED`
- Notes: A barra de retomada fica fora do formulário e do caso atual. O comando
  capturado pode ser conferido sem nova política/snapshot; novo registro continua
  exigindo caso e método válidos. Novas ações ficam ocultas enquanto há pendência.
  Prova UI real+HTTP sintético: POST ambíguo, GET sem política e reenvio da mesma
  chave/payload recebem409 sem falso sucesso. RED0/1 com botão ausente; GREEN27/160
  (15UI+12BFF), logs age-assessment-pending-red/green.log. Revisão independente
  confirmou o ajuste. Navegador ampliado ainda depende do CI e inspeção visual.
