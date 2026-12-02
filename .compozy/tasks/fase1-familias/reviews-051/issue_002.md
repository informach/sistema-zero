---
status: resolved
file: packages/members/src/application/scholarships/scholarship-cycle.service.ts
line: 94
severity: medium
author: codex
provider_ref: p109-obsolete-expiring-notification
---

# Não enviar vencimento superado pela renovação

claimNotifications combina o período histórico do aviso com estado active atual.
Depois de uma falha de envio e da renovação para o período seguinte, expiring
anterior continua enviável e anuncia o fim antigo. Comparar a identidade/índice
do período e descartar o aviso superado, preservando o renewed válido.

Provar falha de envio → renovação → retomada, inclusive estado persistido e
ausência de envio do aviso antigo.

RED SQL 0/1: envia renewed e expiring antigo. Corrigido no snapshot da
reivindicação: compara periodIndex histórico ao currentPeriodIndex atual e
persiste skipped pela cerca de tentativa existente, sem alterar o aviso novo.
GREEN SQL/probe 27/363 e contratos HTTP 7/39, sem falhas/skips. Sem DDL, e-mail
real ou aceite integrado. A validade é o snapshot local na reivindicação;
envio externo não é transação distribuída com uma renovação concorrente.
Revisão independente estática sem novos achados nesse cenário e com o mesmo
limite de concorrência explicitamente conferido.
