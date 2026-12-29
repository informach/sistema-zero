---
status: resolved
file: packages/community-kids/src/components/kids/app-sidebar.tsx
line: 1
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Restaurar a diretiva de Client Component na navegação

## Review Comment

Durante a revisão, app-sidebar.tsx e mobile-nav.tsx começavam com imports seguidos de `;('use client')`. Essa expressão não é uma diretiva do Next. Ambos usam hooks e entram pelo layout Server Component, portanto a fronteira RSC fica incorreta e o build deve rejeitar esses imports. TSC e testes happy-dom não verificam essa fronteira.

A correção é colocar o literal `'use client'` como primeira instrução dos dois arquivos e manter uma prova de regressão. O implementador aplicou a correção durante a revisão. Releitura confirma a primeira instrução nos dois arquivos e `bun test tests/component-boundaries.test.ts`, executado no pacote Kids pelo revisor, passou com 4 testes e 0 falhas. Build completo não foi executado pelo revisor.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador e rechecado pelo revisor. Não exige alterações adicionais desta rodada.
