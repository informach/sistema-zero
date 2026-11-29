---
status: resolved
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


## Verificação

O teste focado do cartão passou10/10. No CI46301850494 do SHA6d2df72f7, o job community-kids-e2e concluiu success, incluindo compilação, smoke e experiências ampliadas/responsivas. O CI geral daquela execução falhou por outra regressão da área institucional, corrigida no conjunto seguinte; não se declara o workflow inteiro verde por esse job.
