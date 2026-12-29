---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/learning-section-progress.repository.ts
line: 22
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Não inferir namespace histórico pelo público atual do curso

## Review Comment

assertLessonSubject distingue conta adulta e perfil infantil por audience/learner
atuais do curso. Esses campos são mutáveis em content-admin.repository.ts,
updateCourse. As chaves físicas de lesson_section_progress não contêm o tipo de
sujeito e assertProvenance compara somente accountId.

Reprodução: criança, criador histórico e conta adulta compartilham UUID A; a
criança grava progresso na aula L de um curso kids/child, gerando coordenadas
(userId=A, accountId=A, lessonId=L). Editar o curso para adult ou kids/parents e
ler L com contexto adult_account/A passa nas duas verificações e devolve o
progresso originado da criança. Não exige concorrência. A classificação atual
do conteúdo não comprova o namespace histórico dos dados.

Persistir binding durável de namespace/proveniência para as coordenadas físicas
da aprendizagem e recusar leitura/escrita por outro namespace. O primeiro binding
deve ser atômico com o efeito e não pode adotar fatos legados não classificados
por inferência do catálogo ou igualdade de UUIDs. A validação do público atual da
aula continua necessária, mas não substitui o binding histórico. Provar que a
troca posterior de audience/learner não transfere progresso entre adulto/criança.

## Triage

- Decision: `FIXED`
- Notes: A nova persistência usa binding imutável learning_lesson_subjects por
  coordenada física, com namespace e proveniência explícitos; verifica onze fontes
  de fatos legados antes de classificar. A migration0188_dry_solo cria somente a
  tabela nova, sem FK para lessons, preservando a classificação histórica. RED
  lesson-subject-catalog-red.log reproduziu a leitura indevida; o conjunto final
  lesson-subject-binding-sql-final.log passou22/0/83. Revisão independente leu a
  correção e esses logs, sem executar testes. Resolução restrita à persistência
  aditiva ainda sem DI; consumidor/action-check e issue001 permanecem abertos.
