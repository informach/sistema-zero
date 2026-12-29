---
status: resolved
file: packages/community-kids/src/lib/home-model.ts
line: 96
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Distinguir tentativas encerradas de histórico ausente

## Review Comment

A evidência das tentativas só distingue abertas e completed; abandoned, blocked_by_policy e closed_pending_validation são convertidas em empty. O repositório listAttempts retorna todos esses estados, sem filtrá-los. Executei o modelo real com uma tentativa de cada estado e fontes restantes vazias: todos retornaram homeState:start e primary:Pinta. Portanto um histórico conhecido é tratado como ausência confirmada, podendo apresentar texto de primeira experiência.

Representar o histórico não retomável separadamente de vazio (por exemplo entrada neutra de continuidade ou revisão, sem afirmar conclusão) e manter caminho para consulta/recuperação. Acrescentar casos dos três estados. Não se trata de perda de dados nem se deve liberar edição de tentativa bloqueada.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido pelo implementador: evidência history resulta em estado return e convite neutro, com consulta do registro em alternativa. Rechecagem independente: home-model.test.ts, 13 pass / 0 fail, incluindo abandoned, blocked_by_policy e closed_pending_validation sem falsear estreia ou conclusão.
