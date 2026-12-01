---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/adult-removal-finalization.repository.ts
line: 56
severity: medium
author: codex
provider_ref: adult-removal-v2-integrated
---

# Operações bloqueadas não podem esconder as seguintes indefinidamente

listPending sempre seleciona as cinco operações confirmadas mais antigas sem
finalização; runCycle apenas registra as falhas. Cinco casos permanentemente
bloqueados impedem a sexta operação de chegar a qualquer peer.

Usar agendamento durável e estado de revisão/tentativa com seleção de operações
devidas, preservando a confirmação e recibos existentes. Provar mais de um lote,
casos permanentes antes dos elegíveis e reinício. Não repetir efeito financeiro
nem purga nova para contornar a seleção.

Root integrou porta/seleção durável no worker, com Auth0050 oficial somente
metadados 1:1; confirmações/recibos preservados. Claim por dueAt/ID com lease,
SKIP LOCKED, review e backoff; token/contador e janela original conferidos sob
lock e após SQL. Seis cenários reais6/32; P2janela RED2/2 corrigido; regressão
SQL completa292/1551 e revisão final limpa. Resolvida funcionalmente; novo
GitHub/rollout pendentes, gate false e demais046 permanecem. Runbook:
docs/implantacao/fase-1/agendamento-remocao-adulta.md.

