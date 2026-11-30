---
status: resolved
file: packages/admin/tests/assurance-policies-browser.mjs
line: 165
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Prova visual precisa carregar fontes reais do Console

## Review Comment

Compilar globals.css não fornece as fontes e variáveis que o RootLayout injeta
por next/font e Geist. Sem elas, a prova mede largura e captura uma interface com
tipografia diferente. Não é evidência suficiente da identidade visual pedida.

## Triage

- Decision: `FIXED`
- Notes: Novo helper carrega Atkinson Hyperlegible Next e Bricolage Grotesque,
  fornece Geist Mono do pacote instalado, serve arquivos no mesmo host, registra
  hashes e define as três variáveis do layout. O navegador deve confirmar faces
  efetivamente carregadas e fonte calculada antes das capturas. Probe leve de
  obtenção passou (15 arquivos/973476bytes); sintaxe passou. Navegador46528255234
  no2f2669b passou, incluindo carregamento efetivo, cinco larguras, CAS e retomada
  dos três comandos. Artefatos baixados em browser-2f2669b; rascunho768, revisão320
  e lista1440 inspecionados. Fontes e disposição preservam o Console. Essa prova
  usa componentes reais com HTTP sintético; não comprova rollout do Auth.
