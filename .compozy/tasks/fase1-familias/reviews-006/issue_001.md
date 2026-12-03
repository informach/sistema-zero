---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/schema.ts
line: 455
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Preservar o SQL dos escritores durante a expansão

## Review Comment

O rascunho inédito0038 removia o índice único que ON CONFLICT(device_id,profile_id) do escritor implantado exige. O preDeploy ocorre enquanto a versão anterior ainda atende, produzindo42P10. Uma versão posterior do rascunho também mudava a FK do cadastrador para SET NULL; na ordem antiga de DELETEusers isso podia violar o novo check do aparelho legado.

## Triage

- Decision: `VALID`
- Notes: Modelo final conserva o índice produtivo e usa tabela nova para arquivo terminal. Cadastrador é snapshot sem FK; novas exclusões removem seus aparelhos legados explicitamente. Testes SQL reais exercitam o ON CONFLICT anterior depois de substituir/arquivar um grant e a ordem anterior de exclusão, sem credencial órfã utilizável. Auth novo/retirada dos antigos precisa ser provado antes da ativação, backfill e integração das rotas públicas. Runbook dispositivos-estudo.md; nenhuma migração remota executada manualmente. Revisão independente confirmou estrutura e correção, condicionando ativação à prova operacional.
