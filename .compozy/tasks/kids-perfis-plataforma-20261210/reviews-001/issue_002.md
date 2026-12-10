---
status: resolved
file: packages/community-kids/src/server/platform-context.ts
line: 12
severity: high
author: claude-code
provider_ref:
---

# Issue 002: Limitar o prazo do contexto aguardado pelo Início

## Review Comment

A nova chamada `gatewayFetchReadonly('/members/kids/platform-context')` não passa `timeoutMs` nem sinal próprio. O transporte em member-shell/server/gateway.ts usa o padrão `GATEWAY_TIMEOUT_MS = 60_000`. O layout (`loadChrome`, `TabbarChrome`) e a página Início agora aguardam essa leitura em `Promise.all`. Se esse endpoint específico não responder, a apresentação básica de recuperação só é liberada após até 60 segundos, mesmo se as outras fontes responderam. O contexto de apresentação não executa trabalho longo que justifique herdar o prazo usado por operações pesadas.

Passe um prazo curto explícito, por exemplo `timeoutMs: 1500` alinhado à leitura dos murais do menu, conservando o retorno `{presentationBand:null,state:'unavailable'}` no timeout. Acrescente teste do loader/BFF que confira a propagação do prazo e o fallback de resposta indisponível. Diagnóstico confirmado pelo encadeamento de chamadas e pelo prazo do transporte; não foi feita medição de 60 segundos nem build completo.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador e rechecado pelo revisor: lib/platform-context-read.ts aplica timeoutMs de 1500, o server conserva cache por requisição, e 6 testes dirigidos de contexto e fronteira passaram (0 falhas, exit 0).
