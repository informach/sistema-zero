---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/otp-code.repository.ts
line: 30
severity: medium
author: codex
provider_ref: independent-auth-detachment-review
---

# Emissores recriavam desafios depois do recibo de encerramento

A emissão preparada a partir de uma leitura anterior de A ativo podia inserir
OTP/reset/handoff após confirmação e encerramento dos vínculos. O replay do
encerramento devolve um ACK imutável e não deve executar uma segunda limpeza.

## Resolução

`lockActiveAccounts` adquire as travas de conta em ordem determinística e confere
usuários atuais, cercas e recibos legados antes das travas dos desafios e INSERTs.
Handoff exige ator e alvo atuais; OTP/reset silenciosos retornam false. Os métodos
diretos recusam com USER_NOT_ACTIVE. Outro adulto mantém emissão normal.

SQL real RED: 0 pass/1 fail, OTP emitido após encerramento e status artificialmente
restaurado. GREEN: 1 pass/10 asserts. Concorrência real: 1 pass/6 asserts, com
desafios preexistentes, espera observada em pg_locks e emissões pendentes negadas.
Regressão do arquivo: 265 pass/0 fail/1388 asserts. Revisão independente do delta
confirmou a correção sem novos achados.

Retificação: OTP/reset/handoff não possuem FK para users no schema atual; não se
atribui a esses emissores um deadlock por essa FK. O achado é a recriação após
o recibo. A ordem de desktop foi corrigida separadamente e tem prova SQL real.
