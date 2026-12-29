---
status: resolved
file: packages/community-kids/src/server/home-data.ts
line: 124
severity: high
author: claude-code
provider_ref:
---

# Issue 003: Consultar o acervo próprio sem depender da licença de criar

## Review Comment

As leituras CLOUD são filtradas por availableIds, derivado de tools.state === available. Entretanto creations.routes.ts documenta e aplica que listar/baixar o acervo próprio não depende de assinatura ativa; o gate de produto é exigido para reserva de escrita. Se um aluno possui uma criação antiga numa ferramenta agora not-included ou band-locked, esse índice não é consultado nem marcado indisponível. O Início pode declarar início sem histórico e omitir seu trabalho.

Separar disponibilidade de novas criações da existência de acervo: consultar índices próprios autorizados independentemente dos novos CTAs; usar destino de consulta/galeria apropriado quando a edição estiver indisponível e conservar as restrições de escrita. Uma licença ausente não comprova uma coleção vazia. A integração futura do Pensa manual está fora deste achado.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido pelo implementador: os três índices CLOUD são consultados independentemente da disponibilidade para criar; sem edição, a ação leva a /criar#acervo, que exibe os nomes sem links de editor. Rechecagem independente do leitor injetado: histórico Pinta not-included resulta em resume, preserva metadados e lê três índices sem blob/reserva/abertura; teste aprovado. Exportação/download e paginação de galeria permanecem no lote 4, conforme escopo.
