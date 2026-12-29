---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-lesson-draft.reader.ts
line: 33
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Normalizar UUIDs antes de buscar rascunhos pelo itemId

## Review Comment

requested deduplica os blockIds sem normalizar a caixa. O SELECT de blocos usa
lesson_blocks.id, coluna UUID do PostgreSQL, e aceita o mesmo identificador em
maiúsculas. Depois, readCreationDraftStateRows recebe os identificadores originais
para comparar com creations.item_id, que é varchar e diferencia maiúsculas de
minúsculas. A validação do bloco passa, mas um rascunho confirmado e vivo pode
desaparecer da resposta.

Reprodução: criar bloco e criação lesson-studio/pinta/molda usando o UUID canônico
minúsculo; chamar read com blockId.toUpperCase(). A consulta de blocos encontra a
linha, porém a consulta da criação devolve []. Incluir o mesmo UUID em minúsculas
e maiúsculas também causa conflito por blocks.length !== requested.length, pois
o Set considera dois textos e a coluna UUID encontra uma única linha.

Normalizar os UUIDs antes da deduplicação e usar os IDs canônicos dos blocos
verificados na consulta das criações. Preservar a exigência de aula e tipo de
bloco corretos. Cobrir maiúsculas e duplicatas nas duas grafias para as três
ferramentas, conferindo retorno do fingerprint confirmado e sem gravações.

## Triage

- Decision: `FIXED`
- Notes: IdentityUuidSchema normaliza antes do Set; a busca textual usa somente
  os IDs canônicos retornados por activeLessonBlocks. Prova real
  lesson-draft-uppercase-red.log reproduziu0pass/1fail com retorno[] em vez do
  rascunho; lesson-draft-uppercase-green.log passou3/0/21 para Studio/Pinta/Molda,
  incluindo uppercase-only e duplicata upper/lower. Fontes, casos e logs lidos
  pelo revisor, sem executar testes. A correção não reescreve nem adota IDs
  textuais legados; o inventário qualificado continua separado. Porta sem DI,
  sem aceite do cutover ou conclusão da P1-02.
