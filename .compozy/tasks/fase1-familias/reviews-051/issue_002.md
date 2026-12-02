---
status: pending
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
ausência de envio do aviso antigo. Reprodução e correção ainda pendentes.
