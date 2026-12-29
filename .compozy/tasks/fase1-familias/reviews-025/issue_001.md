---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-lesson-context.ts
line: 107
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Revalidar publicação do curso após a espera SQL

## Review Comment

O snapshot e a revalidação da publicação cobriam o curso, modalidade, estrutura
e publicação da aula, mas não o status do curso. Uma aula pode continuar marcada
isPublished=true quando o curso volta para draft. Assim, o pipeline podia passar
pelo gate com o curso acessível, esperar o lock do sujeito e gravar depois da
despublicação do curso.

Reprodução: iniciar save com contexto e aula válidos, bloquear creation-quota,
alterar somente courses.status para draft, liberar o lock e observar confirmação
do progresso. Esse é um gate de publicação do conteúdo, distinto da licença e
dos demais direitos comerciais cuja integração ainda está pendente.

Selecionar o status na leitura/trava do curso e qualificar isCourseAccessible
no leitor de fatos e na revalidação sob os locks antes da escrita. Preservar a
semântica existente de cursos archived, sem tratar todo archived como draft.
A aplicação continua responsável por comprovar acesso legítimo e a licença.

## Triage

- Decision: `FIXED`
- Notes: readLessonCourse e lockLessonCourse carregam status; FactsReader e
  assertLearningLessonPublication recusam !isCourseAccessible. O caso SQL
  course-draft em native-course-publication-red.log reproduziu0pass/1fail com
  sucesso indevido; native-course-publication-green.log passou1/0/3, sem progresso
  ou binding novos. Fontes, caso e logs lidos pelo revisor; nenhum teste executado
  pelo revisor. Sem DI ou cutover aprovado. O conjunto final adicional permanece
  sob responsabilidade do mantenedor; reviews-021/issue_001 segue pendente.
