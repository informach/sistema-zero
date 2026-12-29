---
status: resolved
file: packages/community-kids/src/components/kids/creator-works.tsx
line: 208
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Direcionar a galeria de planos ao planejador legado

## Review Comment

A seção Planos do Pensa usa GaleriaCard com id=pensa e linkLabel=Abrir meus planos, mas o componente fixa o destino em TOOL_SIGNATURE.pensa.href (/pensa). Após a integração, esse endereço abre as ideias do quadro manual; PensaPage só seleciona o planejador por modo=planos ou um plano específico. Assim o rodapé destinado a consultar os planos, inclusive os que não estão entre os quatro primeiros exibidos, leva a uma área diferente.

Permitir um destino próprio em GaleriaCard e usar /pensa?modo=planos no cartão do planejador. Conservar /pensa no cartão de ideias e os links diretos ?plano=id. Cobrir o destino dos dois cartões na integração.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido pelo implementador: CreatorGalleryCard (extraído como componente puro) recebe href opcional e mantém o padrão oficina.href; o cartão de planos passa /pensa?modo=planos. Inspeção e assert estrutural independentes conferiram o destino com initialPlanner da página. Rechecagem após a extração: bun test tests/creator-gallery-card.test.tsx tests/home-data-read.test.ts, 5 pass / 0 fail / 17 expectativas; inclui destinos planos/ideias e acervo sem permissão. Biome dos três arquivos finais aprovado.
