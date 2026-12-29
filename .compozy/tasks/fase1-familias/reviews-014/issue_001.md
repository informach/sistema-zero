---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/age-assessment.repository.ts
line: 502
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Contar autorização administrativa na janela do snapshot

## Review Comment

O leitor de caso etário abria o snapshot repeatable read consultando a conta
administrativa e capturava seu instante inicial apenas depois dessa consulta.
Uma espera de dois segundos nela não entrava na janela, permitindo retornar nome
e avaliação com base em snapshot anterior ao limite declarado.

## Triage

- Decision: `FIXED`
- Notes: startedAt é capturado antes da primeira consulta da transação e passado
  explicitamente ao leitor de fatos. A verificação final conserva esse instante;
  o qualificador privado começa diretamente no leitor e mantém seu relógio.
  SQL observacional real avançando o relógio na query administrativa reproduziu
  RED0/1 (DTO retornado) e GREEN48/220 com regressão (32SQL/185asserts +16unit/35).
  Logs assurance-review-window-red.log e assurance-review-window-green.log.
  Revisão independente confirmou a correção sem novos achados nesse recorte.
