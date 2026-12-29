---
status: resolved
file: packages/funnel/src/server/family-plan.ts
line: 902
severity: high
author: codex
provider_ref:
---

# Issue 002: Cancelamento sem confirmação permite nova recorrência

## Review Comment

Pedido scheduled passa de oldCancel pending/requested para failed após48h; matrícula antiga pode sair de facts.current enquanto assinatura ainda ACTIVE. Guard permite pagar por changeId. Consultar fromSubscriptionId explicitamente e liberar somente cancelamento/término comprovado, falhando fechado em incerteza. Teste: oldCancel failed+acessos vazios+assinatura ACTIVE/UNKNOWN não cria cobrança; CANCELED permite.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.
## Reprodução preparada

- Teste: `packages/funnel/tests/integration/family-plan-change.test.ts`, bloco `review002`.
- Fluxo real do handler: guardar troca com cancelamento 503; ciclo após 48 h muda para failed; matrículas vencem; assinatura de origem ACTIVE/UNKNOWN deve impedir pagamento. CANCELED deve permitir após consulta explícita da origem.
- Comando isolado: `bun test packages/funnel/tests/integration/family-plan-change.test.ts -t review002`.
- Não executado pelo agente: aguarda janela sequencial coordenada pela sessão principal. Nenhuma implementação alterada.

## Solução implementada

- A guarda de compra guardada não interpreta `failed` como cancelamento. Consulta explicitamente `fromSubscriptionId`, exige identidade idêntica e estado `CANCELED`/`EXPIRED`; erro, corpo inválido e fonte ativa bloqueiam.
- A confirmação é persistida com conta/status/estado anterior condicionais. Uma fonte recém-confirmada prevalece sobre a leitura anterior dessa mesma assinatura; outra assinatura renovando continua bloqueando.
- Nenhuma chamada HTTP foi adicionada dentro da trava/transação de cobrança. Nenhuma regra de preço foi alterada.

## Evidências coordenadas

- Base do red: `origin/staging becc5f75f6099e5795555d1204afce04ca7bf6c6`; sessão raiz executou em série e confirmou 3 falhas `review002`.
- Sessão raiz confirmou após implementação: arquivo completo `family-plan-change.test.ts` com 39 pass / 0 fail; regressões `review002`/`review003` incluídas. Logs em `.tmp/review-19-lotes/testes/green-002-003-*.log` no workspace principal.
- O agente não executou testes/typecheck/build localmente, conforme coordenação de memória. Status permanece `valid` até revisão final e gates coordenados; não há commit/push.


## Fechamento da correção pela sessão principal

A reprodução, a regressão local e a revisão das integrações confirmam a correção deste achado. O conjunto financeiro final e seus resultados estão em `docs/familias-e-escolas/revisao-staging-fase1/evidencias.json`. A [conferência de tipos dos 14 pacotes afetados](https://github.com/informach/sistema-zero/actions/runs/46306415376), no SHA `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`, concluiu os quatro grupos com sucesso.

Estado `resolved` refere-se ao achado de código e às provas descritas. CI global e implantação permanecem gates separados; consultar o workflow canônico antes de liberar a base. As notas `valid` acima registram momentos anteriores da revisão.
