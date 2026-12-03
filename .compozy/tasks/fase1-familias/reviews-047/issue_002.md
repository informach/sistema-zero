---
status: resolved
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

Corrigido pela root: Auth informa paused/enabled a partir do worker composto,
em DTO Core separado do snapshot de preflight e no acompanhamento. UI explica
o bloqueio imediato antes de confirmar e distingue pausa, habilitação e estado
ainda não conferido, sem prometer duração. BFF valida contrato/correlação de
conta/caso/operação e private,no-store; UUIDs usam normalização Core também
nas entradas. RED SQL reproduziu ausência do estado; RED uppercase reproduziu
ACK válido rejeitado. GREEN AuthSQL4/30 (inclui regressão de locks e replay),
HTTP143/592 e BFF5/31. Revisão independente final limpa. Não é prova de
implantação nem resolve a recuperação durável047001 e os bloqueios046.

