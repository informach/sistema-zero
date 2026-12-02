---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/adult-removal-peer.repository.ts
line: 351
severity: high
author: codex
provider_ref: adult-removal-v2-integrated
---

# Purga precisa cercar escritores locais antes do recibo terminal

Os peers travam apenas adult-removal-peer:operationId. Não compartilham as
cercas/locks members-account e creation-quota nem a barreira de escrita do Hub.
Uma request autorizada anteriormente pode gravar depois do DELETE/recibo;
o replay devolve o recibo antigo e deixa dados ressuscitados.

Instalar cerca terminal específica do adulto na mesma transação da purga e
usar ordem global compatível com todos os escritores daquele namespace.
Não bloquear learner_profile B por criador A nem perfil de UUID igual A.
Provar concorrência com escritor real, chamada atrasada, replay e continuidade
da criança. Também cobrir escritores legados, não apenas storage novo.

## Avanço de02/12 — issue permanece pending

Núcleo Members: purga agora compartilha members-account → creation-quota com
o armazenamento nativo, e o recibo durável cerca somente adult_account no
learning-storage-context. RED3 reproduzido; GREEN8/51 prova writer anterior e
posterior, mesmaUUID/origemA/autorizadorB, replay e propósito expirado após
espera. Regressão nativa274/1220; revisão independente sem achados no delta.
Sem migration, ativaçãoV2 ou operação remota. Legados, jobs/R2, Hub e composição
A1+A2 continuam pendentes; não confundir este recorte com fechamento da issue.
Inventário: docs/implantacao/fase-1/corte-escritores-remocao.md.

