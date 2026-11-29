---
status: valid
file: packages/community-kids/src/components/kids/child-plan-card.tsx
line: 31
severity: medium
author: claude-code
provider_ref:
---

# Issue010: contrato parcial do cartão impede build e E2E do Kids

## Review Comment

O lote19 passou a testar `readsChildPlans` com claims institucionais completas, incluindo `i`, mas a função declara entrada apenas `{k:string;r:string}`. Os quatro literais do teste são recusados por excess property checking. Bun executa os testes sem checagem de tipos e eles passam; o build Next falha antes de iniciar os E2E.

Prova independente no CI do SHA `a6ac0178fea00254c57fc3c69c2173152eec8ee3`, run46298084911, job141458078191: TS2353 em child-plan-card.test.tsx176/182/191/198. O servidor de E2E não inicia. Log local `baseline-ci-kids-e2e.log`.

A entrada é uma lista de claims de sessão; usar `readonly InstitutionLinkClaim[]` doCore, em vez de repetir um tipo parcial sem identidade. A página usa o mesmo contrato canônico. Não remover a prova do teste nem silenciar TypeScript com cast.

## Triage

- Decision: `VALID`
- Notes: Revelado pela validação pesada da base mais recente, depois da reprodução dos nove achados comportamentais. A correção será verificada pelo teste focado e pelo build/E2E no CI, sem typecheck local.
