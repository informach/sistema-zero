---
status: pending
file: packages/admin/src/app/admin/usuarios/adult-removal-dialog.tsx
line: 70
severity: medium
author: codex
provider_ref: adult-removal-admin-integrated
---

# Referências de caso e operação precisam sobreviver à recarga

caseId/operationId ficam somente em useState por abertura. Fechar desmonta o
diálogo. Confirmação com ACK perdido, fechar e reabrir gera novos IDs; a captura
nova é recusada porque já existe operação para o adulto, e a UI não consegue
acompanhar a anterior. Preservar referências/comando por operador e alvo e
recuperar caso/operação existentes. Não registrar motivo/PII em armazenamento
do navegador. Provar perda de ACK→reabrir→mesma operação, sem efeito duplicado.

