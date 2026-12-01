---
status: pending
file: packages/auth/src/infrastructure/persistence/drizzle/adult-removal-finalization.repository.ts
line: 87
severity: medium
author: codex
provider_ref: adult-removal-v2-integrated
---

# Finalização e desvinculação precisam da mesma ordem de locks

Finalizer trava adult-removal-operation antes de users FOR UPDATE. Detachment
trava profile:account → users FOR UPDATE → adult-removal-operation. Duas réplicas
podem repetir detach enquanto a outra finaliza, fechando ciclo de deadlock.

Aplicar a ordem global de conta/perfil, row e operação também ao finalizer,
preservando replay depois que users já foi apagado. Provar disputa real entre
os dois serviços/repositórios e recibo idempotente, sem elevar timeout para
esconder o ciclo.

