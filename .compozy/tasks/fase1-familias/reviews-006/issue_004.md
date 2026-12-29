---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/study-access.repository.ts
line: 999
severity: medium
author: claude-code
provider_ref:
---

# Issue 004: Impedir estudo durante recuperação de custódia

## Review Comment

O leitor de escopo já recusava recovery_pending para o aprendiz e a regra do Auth preservava somente regularização parental. A delegação herdada, porém, ainda aceitava esse estado e emitia código de estudo com guarda atual. Ter prova parental não resolve a pendência de custódia da criança.

## Triage

- Decision: `VALID`
- Notes: activeProfile, profileDelegationScope e readDeviceScope aceitam estudo canônico somente em family_account. Recuperação conserva a guarda parental de regularização, mas recusa código, grant, reconhecimento, entrada e sessão. Removida a coluna/branch custodyProfileId que existia apenas para esse uso indevido. RED0/1 comprovou emissão de código; revisão independente conferiu a correção em schema/portas/SQL/snapshot e o caso de sessão viva que entra em recuperação. Prova final registrada na suíte SQL completa da etapa.
