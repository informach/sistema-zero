---
status: pending
file: packages/members/src/interfaces/http/routes/access-rights-admin.routes.ts
severity: high
author: codex
provider_ref: independent-p103-integration-review
---

# Direitos administrativos exigem sessão atual e finalidade própria

Headers refletem papel/status do JWT; não atestam no Auth a sessão regular própria
e o papel atual até resposta/commit. Gateway/UI já expõem as operações.

JWT regular ainda não publica sua família de refresh. É necessário emitir e
rotacionar esse ID real, propagá-lo sem spoof e conferir estado/papel no Auth,
com finalidade específica para direitos. Não reutilizar autoridade de conversa,
SID infantil/financeira ou SID fabricada. Sem identificação, exigir novo login.
Recusar suporte/infantil/desktop/revogação/papel insuficiente e prazo expirado.

Aberta: não fechar P1-03 apenas com headers, nem dispensar por depender da P1-02.
