---
status: resolved
file: packages/funnel/src/server/family-plan.ts
line: 672
severity: medium
author: codex
provider_ref:
---

# Issue 003: Extra encerrado fora da ordem impede reposição de capacidade

## Review Comment

Slots duráveis são calculados por active+1; fim do1 com2ativo oferece2ocupado. Claim também bloqueia por qualquer grant do mesmo produto e perde lookup do checkout rotacionado. Selecionar slot realmente disponível e liberar por fonte exata, preservando pendências/incerteza/renovações. Testar1/2, fim sódo1, reposição, disputa entreabas e slotunknown.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.
## Reprodução preparada

- Teste: `packages/funnel/tests/integration/family-plan-change.test.ts`, caso `review003`.
- Compra dos slots 1 e 2; primeiro cancelado e vencido, base e segundo renovados; options deve escolher slot 1 e a reposição deve gerar somente a terceira assinatura, sem cancelar a segunda.
- Comando isolado: `bun test packages/funnel/tests/integration/family-plan-change.test.ts -t review003`.
- Causa composta: active+1 não identifica slot livre; claim por productId confunde fontes distintas; checkout rotacionado não pode ser usado como identidade durável da fonte financeira.
- Não executado pelo agente: aguarda janela sequencial coordenada. Nenhuma implementação alterada. Casos de disputa e UNKNOWN serão acrescentados na correção, preservando a reprodução inicial.

## Solução implementada

- Vagas duráveis são resolvidas por fonte/lead, não por `ativos + 1` ou por existência do checkout rotacionado. A mesma oferta de outro slot não impede liberar fonte encerrada.
- `store.extraProfileClaims(accountId)` faz filtro no SQL pelas três chaves e eventual compra legada efetivamente da oferta extra e mesma conta. Histórico alheio não provoca consultas por item.
- Estado financeiro encerrado + entrega concluída + ausência de benefício ativo daquela fonte autorizam liberação; resposta ausente/desconhecida conserva reserva. Na transação, a identidade exata do claim é comparada à prova obtida antes; nenhuma chamada HTTP nova dentro dela.
- Slot pedido comprovadamente ocupado mantém 409 `EXTRA_PROFILE_SLOT_TAKEN`, mesmo se outra fonte estiver desconhecida. Política conservadora explícita: UNKNOWN em qualquer slot suspende **nova intenção** enquanto não conciliado; recuperação da intenção existente preserva sua chave/autoridade. Fontes legadas/manuais sem número continuam consumindo capacidade.
- Leads anteriores e suas assinaturas continuam disponíveis para renovação. DTO da tela não muda; `nextSlot` passa a representar disponibilidade real. Comentário Core e guia Funnel atualizados.

## Evidências coordenadas

- Sessão raiz comprovou red `review003` na base becc5f75 e depois arquivo completo `family-plan-change.test.ts`: 39 pass / 0 fail.
- `extra-profile-slots.test.ts`: 6 pass / 0 fail, incluindo UNKNOWN, fonte ativa sem grant e 1000 claims alheios sem leituras individuais.
- Sessão raiz criou/executou seu teste independente `tests/integration/extra-profile-slots-postgres.test.ts`: 1 pass / 0 fail / 4 asserts; verifica escopo por conta/buyer, slots, legado e checkout rotacionado em PostgreSQL real. Esse arquivo não foi editado pelo agente.
- Logs `.tmp/review-19-lotes/testes/green-002-003-*.log` no workspace principal. Status segue `valid` até gates finais; testes/build/typecheck não executados pelo agente.


## Fechamento da correção pela sessão principal

A reprodução, a regressão local e a revisão das integrações confirmam a correção deste achado. O conjunto financeiro final e seus resultados estão em `docs/familias-e-escolas/revisao-staging-fase1/evidencias.json`. A [conferência de tipos dos 14 pacotes afetados](https://github.com/informach/sistema-zero/actions/runs/46306415376), no SHA `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`, concluiu os quatro grupos com sucesso.

Estado `resolved` refere-se ao achado de código e às provas descritas. CI global e implantação permanecem gates separados; consultar o workflow canônico antes de liberar a base. As notas `valid` acima registram momentos anteriores da revisão.
