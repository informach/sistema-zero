---
status: resolved
file: packages/community-kids/src/lib/home-data-read.ts
line: 137
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Discriminar prévia antes das leituras pessoais do Início

## Review Comment

O carregador começa cursos, trilhas, ferramentas, tentativas e preferências em paralelo e depois sempre consulta os três acervos e os quadros Pensa. Só HomePage confere collection.viewMode=content_preview após aguardar todas essas leituras; a própria página ainda inicia contexto pessoal e liveToday em paralelo. A prévia de conteúdo da equipe perdeu a seleção antecipada que a implementação anterior fazia antes de abrir fontes de aluno. Além disso, uma coleção200null ou sem viewMode deixa de ser recusada e cai na composição do Início pessoal com courses=null.

A reprodução independente com readHomeLearningData real confirma nove chamadas para uma coleção content_preview: a coleção e oito leituras pessoais adicionais. O mesmo acontece com200null, sem erro. São consultas e espera desnecessárias na prévia e aceitação de um modo não discriminado como apresentação de aluno. Não há nesta prova exposição de dados a terceiros ou mutação; o problema é a fronteira de leitura e composição. O contrato compartilhado course-view explicita que prévia não participa de retomada, progresso ou conquistas.

Resolver e validar a coleção antes de acionar os leitores pessoais. content_preview deve retornar a prévia sem abrir esses leitores; apenas study confirmado deve construir HomeSources. Modo ausente/inválido deve produzir uma recusa/indisponibilidade explícita, sem presumir estudo. HomePage também precisa postergar suas leituras de aluno até essa seleção. Preservar a tolerância a falhas parciais das fontes depois que o modo de estudo estiver confirmado. Atualizar a fixture SSR para atender a rota real de coleção no gateway, e cobrir o leitor puro para que o teste não dependa do antigo mock de shell.members.listMyCourses.

O chrome/layout já possui consultas próprias fora desta página; esta correção não constitui promessa de zero consultas pessoais no aplicativo inteiro.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: readHomeCourseCollection valida o discriminante e a coleção antes do fanout; a resposta é cacheada por requisição e reutilizada no carregador de estudo. Home retorna content_preview antes de iniciar contexto/agenda/fontes pessoais; coleção indisponível recebe apresentação neutra e200sem modo válido é recusado. Fontes de estudo continuam paralelas após confirmação. Revisor releu leitor, wrapper, página e fixture corrigida; executou HomeData/HomeModel/HomeEntry/SSR23/23,80expectativas, incluindo preview com apenas uma chamada e cinco formatos inválidos recusados sem leituras pessoais. Biome5arquivos e gitdiffcheck passaram. A reprodução anterior permanece em TEMP/sz-kids-home-preview-boundary.ts; nenhuma fonte de produto editada pelo revisor.
