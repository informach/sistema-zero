---
status: resolved
file: packages/community-kids/src/server/home-data.ts
line: 104
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Aplicar prazo curto também às dependências do Início

## Review Comment

O primeiro Promise.all chama `safe(bandTracksReadonly)` e `safe(getCreativeTools)`. Diferentemente dos fetches diretos que recebem timeoutMs:1500, esses helpers ainda chegam a chamadas sem prazo próprio: bandTracksReadonlyCached, gamificationReadonlyCached, creativeToolsAccessReadonlyCached e studioUnlocksReadonlyCached em member-shell/server/clients.ts. O transporte herda 60 segundos; CreativeTools ainda pode encadear a consulta de unlocks após o primeiro conjunto de fontes. Como as criações só são consultadas depois desse bloco, uma fonte pendurada impede que dados já disponíveis e a recuperação parcial apareçam no prazo curto prometido pela especificação.

Limitar também esses leitores no transporte, preservando deduplicação por requisição e contexto, e testar a configuração de prazo do agregador. Não basta proteger somente os fetches diretos de cursos/tentativas/preferências.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido pelo implementador: as quatro leituras cached auxiliares Kids recebem timeoutMs:1500 no transporte, mantendo cache por requisição e o comportamento adulto. Rechecagem independente: native-course-client.test.ts, 4 pass / 0 fail, incluindo prazo de todas as quatro consultas; leitor do Início, 2 pass / 0 fail. A extração inicial de cloudRead tinha assinatura divergente, detectada pelos dois testes e corrigida antes deste fechamento.
