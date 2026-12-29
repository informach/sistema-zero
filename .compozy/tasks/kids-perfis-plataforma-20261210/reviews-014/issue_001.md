---
status: resolved
file: packages/ui/src/styles/tool-chrome.css
line: 31
severity: low
author: claude-code
provider_ref:
---

# Issue 001: Preservar o contrato estrutural da camada compartilhada

## Review Comment

A integração dos apoios acrescentou um bloco @layer components no topo de tool-chrome.css, antes das constantes, dos temas e da media query any-pointer:coarse. O arquivo passou a ter dois blocos components. Isso é CSS válido e não demonstra uma regressão visual, mas viola dois contratos existentes em packages/ui/tests/tool-chrome.test.ts: uma única camada components declarada após os tokens de toque. As duas expectativas reprovam o gate de UI do CI10; não é necessário flexibilizar o teste nem alterar seletores ou valores.

Mova somente as receitas sz-tool-supports para o início do bloco components existente, depois dos tokens/temas. Assim as receitas de apoio continuam anteriores às demais receitas, e a ordem exigida pelo repositório é restaurada.

## Triage

- Decision: `ACCEPTED`
- Notes: Corrigido pelo implementador e revalidado independentemente. O teste dirigido original passou29/0/593asserts. Um probe leu o HEAD8820d78a4f e confirmou as duas violações anteriores; comparou o resultado final com a transformação exclusiva de mover o corpo do primeiro bloco para o início do segundo, ignorando apenas whitespace. Corpo SHA2567495af6a2e3f2cb2283507275abe84eee8e8ebae423abde4a38ca9cd902b52fb. O arquivo de teste não foi alterado. Nenhuma alegação de CSS inválido, defeito visual ou equivalência de layout em navegador.
