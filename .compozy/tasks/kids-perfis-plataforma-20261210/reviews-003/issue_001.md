---
status: resolved
file: packages/community-kids/src/app/(app)/page.tsx
line: 51
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Desvincular aviso de continuidade da sugestão comunitária

## Review Comment

O aviso dos 25 anos no Início foi colocado dentro de CommunitySuggestion, após os gates de mural, licença do clube/Estúdio e resposta válida de desafio. Assim um perfil elegível sem esses produtos ou com falha no Hub não recebe o aviso no Início, embora a idade e a preferência sejam válidas. A especificação prevê o aviso no Início e no Meu espaço; este último já possuía um slot independente.

Renderizar OwnContinuationNotice em um Suspense próprio do conteúdo principal do Início. Sua elegibilidade deve depender somente da leitura do próprio perfil autenticado e da dispensa persistida, sem depender de produto comunitário ou desafio.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido pelo implementador: removido de CommunitySuggestion e montado em Suspense próprio após FocusRefresh no KidsBand principal, antes da composição por faixa. Inspeção independente e assert da posição passaram; 24 testes dirigidos Kids e 6 testes Messaging passaram após a correção. Nascimento continua somente no servidor; identidade e limite de idade permanecem verificados.
