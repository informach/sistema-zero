---
status: resolved
file: packages/auth/src/application/get-me/get-own-profile.service.ts
line: 37
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Não manter sessão genérica pelo proprietário antigo

## Review Comment

Depois da custódia explícita e da retirada da guarda, o proprietário financeiro histórico ainda conseguia consultar o perfil por /me, renovar uma sessão genérica e selecionar novamente a criança. Os três caminhos sem contexto Kids usavam belongsTo como autorização.

## Triage

- Decision: `VALID`
- Notes: canUseLegacySession centraliza a ponte: conta atual utilizável, perfil ativo/pronto, custódia NULL e ausência de qualquer histórico de guardião. Os três casos SQL reproduziram a falha (RED0/3) e passaram (GREEN3/15), preservando a criança e o estudo pelo outro responsável. Não altera propriedade, agregado ou diretório financeiro. Fake explicitamente limitado ao legado; cenários canônicos usam SQL real. Regressão HTTP73/306 e unit7/22; revisão independente sem regressão material. A autorização global dos consumidores e os outros leitores continuam abertos na fase.
