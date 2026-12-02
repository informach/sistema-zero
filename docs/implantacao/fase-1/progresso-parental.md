# Progresso de curso por guarda — canal preparado

`GET /members/parents/children/:profileId/courses/:courseId/progress` compõe o
GetGuardianCourseProgressService e o DrizzleGuardianCourseProgressReader já
preparados. A sessão própria do responsável e o SID atual são obrigatórios;
o Auth autoriza `read_progress` a cada consulta. Compra, origem do cadastro,
papel de equipe e sessão Study da criança não substituem essa permissão.

A composição real usa o mesmo gateway de guarda dos controles parentais, sem
relaxar sua finalidade. Dependência ausente/indisponível recusa a leitura. O
helper de identidade parental foi extraído literalmente dos controles; esses
endpoints continuam reautorizando suas ações próprias.

O reader abre um snapshot RR somente leitura com a janela original de até2s.
Verifica a cerca do ator atual, resolve a identidade infantil persistida no
Members e lê o curso por `readQualifiedLearningCourseProgress`. O cadastrador
histórico só fornece proveniência: seu login não é requisito e sua cerca não
apaga o perfil, inclusive se adulto e criança têm UUID igual. Fatos por aula
exigem binding/proveniência válidos; ausência de materialização/classificação
é pendência, sem criar identidade ou preencher estatísticas artificialmente.

O DTO estrito Core `/family-identity/parent-progress` contém perfil/curso,
título, aulas publicadas e conclusões/acesso. Não contém blocos, URLs de vídeo,
anexos, projeto, pagador, guardião, prova ou SID. Contagens/IDs são conferidos
contra a lista. Isso é relatório do catálogo atual, não execução de conteúdo
nem certificado histórico. Mudança do curso para audiência adulta é recusada,
sem reclassificar seus fatos históricos como pertencentes ao adulto.

Gateway e BFF Kids estão ligados. A rota privada
`/api/parents/children/:profileId/courses/:courseId/progress` exige a sessão
do documento, recusa query adicional e confere ambos os alvos da resposta.
404 conhecido continua ausência; classificação pendente é409;404 desconhecido,
resposta divergente ou dependência indisponível é503. Cancelamento descarta
resposta tardia. Não há retorno ao endpoint financeiro antigo.

Provas locais: SQL real6 testes/20 asserções, incluindo timeout/bloqueio/expiração,
A cercado, UUID igual, alteração de audiência e ausência de materialização;
servidor composto + regressão dos controles17/85; BFF6/46; Gateway64/840. O teste
da query adicional falhou inicialmente200 e passou400 após validar a URL original
antes do caso de uso, pois a normalização HTTP removia o campo desconhecido.
Revisão independente somente leitura sem achados. Tipos e SQL completos do
novo SHA permanecem obrigatórios no GitHub.

**Ainda não é o dashboard parental completo nem fecha048003.** A ficha, início,
menu e contadores antigos continuam pendentes. O retrato novo deve compor os
leitores abaixo na mesma transação autorizada, sem chamar repositório global
ou conceder a B a identidade de A:

| Parte | Reuso e limite |
|---|---|
| Jornada | Extrair o corpo de readSnapshot de kids-journey.repository para função que aceite tx; compartilhar projectKidsJourney/getManyStates, sem reconcile/freeze/seed. |
| Maestrias e concessões | readMasteryJourneyFacts/listCreatorCourseGrants aceitam tx e conferem a proveniência contra creatorAccountSnapshotId. |
| Gamificação | Usar audiência persistida kids; conferir accountId dos agregados contra origem histórica. Registro ausente não vira XP/nível fictícios. |
| Habilidades | Extrair skillFacts/skillFactsFrom/weeklyTopics para leitores no tx; qualificar as aulas antes de contar e compartilhar a projeção pura. |
| Entregas | Qualificar binding/proveniência por aula antes da agregação; o contador antigo classifica pela audiência atual do curso e não serve de fonte histórica. |
| Ferramentas | GuardianCoverageService, conservando not_authorized/not_covered/unavailable. Falha não vira owned=false. |
| Jogos publicados | O HubGateway antigo só recebe UUID/data, sem namespace do sujeito; não assumir essa qualificação no novo retrato nem fazer HTTP dentro do snapshot SQL. |

Os escritores/leitores de aprendizagem A1+A2 continuam exigindo corte conjunto.
Este canal não ativa a coorte, não executa a remoção A→B nem altera o gate V2.
