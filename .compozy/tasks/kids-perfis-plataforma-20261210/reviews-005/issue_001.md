---
status: resolved
file: packages/community-kids/src/lib/own-creation-index.ts
line: 10
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Consultar metadados do Pinta pelo protocolo causal atual

## Review Comment

A seleção de índice adicional só cobre legacy e NativeFree.list. Um perfil com Pinta requiresCausalRead=true é recusado pela listagem individual: CreationSqlStore.listPage chama assertIndividualPinta e retorna PINTA_CAUSAL_CONFLICT com motivo protocol-required. Isso vale também no armazenamento canônico. O helper retorna imediatamente a recusa legada antes de ler creationSource, e uma recusa equivalente da lista nativa também não tem desvio. O BFF plataforma/acervo repete o comportamento. Como resultado, Home e CreatorWorks não conseguem apresentar trabalhos legítimos desse perfil.

O contrato publicado já possui PintaCausalGalleryPageSchema e a leitura causal de metadados; loadGalleryChoices demonstra a seleção da fonte correta, o cursor por epoch e a troca de protocolo sem baixar arquivos. Conectar uma leitura causal autorizada a este índice e à sua paginação, preservando a fonte/geração e sem retornar ao legado na recusa. Adaptar as entradas ao DTO de metadados usado pela plataforma e tratar reinício de epoch sem misturar listas. Cobrir legado protegido e canônico protegido, com falha preservada e sem blobs.

Este é um gap confirmado no escopo adicional de integração de metadados nativos; não exige exportação de arquivos completos. Os achados de reviews-004 permanecem encerrados.

## Triage

- Decision: `VALID`
- Notes: VALID — Corrigido e rechecado. O índice reconhece a recusa causal, exige prova atual de fonte NativeFree e usa as portas publicadas de galeria nas fontes legada/canônica. SSR limita HMAC a 1500 ms + signal e não renova cookies. Paginação opaca separa source/epoch da query pública; apenas epoch/cursor chegam ao ArchiveQuery estrito. As rechecagens detectaram e corrigiram também o envio indevido de source e a ausência de restart na adoção causal entre páginas. ArchiveItems substitui a lista ao receber restarted. Teste final independente: 16 pass / 0 fail / 48 expectativas, incluindo as duas fontes, recusa de fonte offline, época divergente, reinício e transição comum para causal. Contratos publicados de porta/rotas: 30 pass / 0 fail / 184 expectativas. Biome7 aprovado; nenhuma fonte editada pelo revisor.
