---
status: resolved
file: packages/admin/src/app/admin/autorizacoes/consent-policies-client.tsx
severity: medium
author: codex
provider_ref: spec_identidade_instituicoes
---

# Issue 002: Reenvio confirma estado desatualizado do documento

## Review Comment

Após perder a resposta de criação, outro admin pode publicar ou retirar o texto antes do reenvio. O Auth retorna o documento atual. A interface anunciava sempre rascunho salvo.

## Resolution

A mensagem passa a usar o estado efetivo draft/published/withdrawn e oferece inspeção para conciliação, mantendo o nonce. A prova de navegador inclui os dois estados concorrentes no reenvio. Revisor independente conferiu a correção em leitura. Execução do navegador pendente no GitHub neste checkpoint.
