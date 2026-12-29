---
status: resolved
file: packages/member-shell/src/routes/learner-profile.ts
line: 75
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Falha transitória de introspecção escapava como500

## Review Comment

O getSession real lança SessionUnavailableError quando o Auth não confirma a sessão. A factory nova deixava a exceção escapar em GET/PATCH, perdendo o erro503 sanitizado e retomável.

## Triage

- Decision: `FIXED`
- Notes: actor captura especificamente a classe real e retorna unavailable; erros inesperados continuam sendo relançados. RED0/1 comprovou a exceção. GREEN41/237 em BFF novo, consentimentos e política inclui os dois métodos sem transporte ou refresh. Rechecagem independente confirmou a correção e não encontrou outros achados no recorte. UI preparada passou19/73 incluindo o formulário atual; nenhuma nova montagem foi publicada por este bloco.
