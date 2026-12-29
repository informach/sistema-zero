---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-lesson-context.ts
line: 117
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Revalidar os demais blocos usados no snapshot da aula

## Review Comment

O gate de publicação conferia curso, modalidade, revisão da estrutura e estado
da aula, mas não o conjunto de blocos usado para calcular os critérios. Alterar
o conteúdo de outro bloco pode mudar contentRevision sem mudar a revisão da
estrutura. Assim, o serviço podia calcular desbloqueios sobre uma aula antiga,
esperar creation-quota e confirmar uma gravação depois dessa alteração.

Reprodução: iniciar save de um bloco interactive com contexto atual, segurar
creation-quota, mudar apenas contentRevision de um bloco video da mesma aula
e liberar a trava. Antes da correção, o save confirmava o efeito. Esse caso é
distinto de025: o curso continua publicado e a estrutura mantém sua revisão;
o fato que mudou é o conteúdo de outro bloco do snapshot.

Capturar no snapshot os IDs, revisões opacas, tipos e ordens dos blocos ativos.
Conferir esses metadados contra a aula entregue pelo servidor na leitura de
fatos e comparar o conjunto completo sob a trava de estrutura antes de qualquer
novo efeito. Não tratar o snapshot de catálogo como licença ou prova de guarda.

## Triage

- Decision: `FIXED`
- Notes: LearningLessonPublicationSchema exige os metadados dos blocos e recusa
  IDs duplicados após normalização. FactsReader confere também sortOrder e
  retorna os metadados atuais; assertLearningLessonPublication compara tamanho,
  ID, revisão, tipo e ordem sob a cerca compartilhada de publicação. O caso SQL
  other-block em native-publication-other-block-red.log reproduziu0pass/1fail
  com sucesso indevido; native-publication-other-block-green.log passou1/0/3.
  Código, teste e logs lidos pelo revisor, sem execução de testes ou edição de
  fontes. O conjunto SQL final fica sob responsabilidade do mantenedor. Este
  parecer não aprova DI/cutover nem encerra reviews-021/issue_001.
