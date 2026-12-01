---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-conversation.repository.ts
line: 39
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Não qualificar histórico por correspondência do ID isolado

## Review Comment

A cerca de migração verificava somente se existia uma conversa canônica com o
mesmo ID da antiga. Uma cópia com sujeito ou vitrine incorretos podia, assim,
fazer o histórico parecer classificado e permitir abrir uma conversa nova para
o sujeito antigo, apesar de sua migração não estar correta.

O importador e o cutover ainda não estão ativos. O problema foi demonstrado
no componente preparado, com banco próprio e migrations oficiais: conversa
legada de uma criança, registro canônico com o mesmo ID e outro sujeito,
seguido de nova postagem da criança. A postagem indevidamente confirmava.

A correspondência precisa conservar também o UUID real do sujeito e a vitrine
histórica. Isso não decide `subjectKind` pelo valor de `audience`: a classificação
do namespace e da origem continua dependendo da prova histórica do importador.

## Triage

- Decision: `FIXED`
- Notes: o LEFT JOIN da cerca inclui ID, subjectId=userId legado e a mesma
  audience. Correspondência divergente mantém a revisão obrigatória, sem
  importar, corrigir ou expor a conversa. Reprodução real em
  conversation-classification-key-red.log:0pass/1fail por postagem indevida;
  correção em conversation-native-sql.log:145pass/0fail/684asserts. Inclui sujeito
  e vitrine divergentes. Confirmação independente: revisor leu a cerca corrigida,
  os dois cenários do teste e os logs RED/GREEN; conferiu também a retirada de
  request do SELECT das páginas, preservando os campos e cursores necessários.
  Nenhum teste executado ou fonte alterada pelo revisor. Sem achado adicional
  neste delta; importador, staff/jobs, DI e cutover continuam pendentes.
