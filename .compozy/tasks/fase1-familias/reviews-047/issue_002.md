---
status: pending
file: packages/admin/src/app/admin/usuarios/adult-removal-dialog.tsx
line: 204
severity: medium
author: codex
provider_ref: adult-removal-admin-integrated
---

# Apresentar estado operacional real antes e depois da confirmação

Com ADULT_REMOVAL_V2_ENABLED=false a confirmação ainda bloqueia a conta,
mas a tela anuncia que serviços estão apagando e promete alguns minutos.
Expor estado operacional real e distinguir confirmação/bloqueio de execução
pausada ou habilitada. Explicar a consequência antes de confirmar. Não usar
credenciais/configuração do BFF como prova do worker no Auth nem tratar
receipt peer_purged como finalização integral. 046 continua bloqueando aceite.

