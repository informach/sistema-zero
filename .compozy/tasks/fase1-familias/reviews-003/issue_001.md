---
status: resolved
file: packages/core/src/activity-library/content.ts
severity: high
author: codex
provider_ref: spec_aprendizagem_bibliotecas
---

# Issue 001: Solução privada de outra variante como material infantil

## Review Comment

A validação comparava o baseline somente à solução da própria variante. Outra variante podia expor essa solução como baseline ou documento infantil.

## Resolution

A revisão compara todos os materiais infantis aos IDs e hashes de todas as soluções da publicação. Prova RED reproduziu a aceitação; GREEN cobre baseline, documento, ativo e projeto inicial. A projeção infantil continua uma lista explícita de campos. Revisão independente final sem novos achados. A validação estrutural não substitui a verificação dos materiais reais.
