---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-section-progress.repository.ts
line: 36
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: Alinhar locks do progresso com a edição da aula

## Review Comment

A primeira implementação de assertLessonSubject obtinha FOR SHARE no JOIN de
lessons/courses antes de writeSectionProgress adquirir lockLessonStructure.
content-admin.repository.updateLesson usa advisory da estrutura antes do UPDATE
da linha lessons. Assim, o aluno podia segurar a linha SHARE e esperar o advisory
enquanto o editor segurava o advisory e esperava atualizar a linha: ciclo de locks
com deadlock ou timeout, mesmo em uma edição legítima da aula.

Uniformizar a ordem real do catálogo/publicação: curso primeiro, advisory da
estrutura depois, linha da aula por último. Revalidar lesson.courseId após obter
a linha. A primitiva SQL compartilhada não deve esconder uma aquisição tardia de
advisory que inverta a ordem do caller. Tratar40P01 ou ampliar timeout não corrige
a inversão.

## Triage

- Decision: `FIXED`
- Notes: lockLessonCourse lê a referência, trava o curso SHARE, adquire o advisory,
  trava a aula SHARE e revalida courseId. writeSectionProgress deixou de adquirir
  advisory; os dois callers o adquirem explicitamente, preservando a ordem legada
  e a ordem nova. section-progress-lock-order-red.log reproduziu0pass/1fail com
  55P03 no UPDATE do editor; section-progress-lock-order-green.log passou1/0/3.
  Conjunto final SQL22/0/83 em lesson-subject-binding-sql-final.log. Revisão
  independente confirmou fontes e logs sem executar testes. Nenhuma integração
  pública ou conclusão de P1-02 é aprovada por esta resolução; issue001 aberta.
