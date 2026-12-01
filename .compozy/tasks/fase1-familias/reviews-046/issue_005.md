---
status: pending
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

