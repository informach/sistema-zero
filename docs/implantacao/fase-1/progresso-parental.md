# Acompanhamento parental por guarda — fontes e transporte

## Dashboard local composto

`GET /members/parents/children/:profileId/dashboard` compõe
GetGuardianDashboardService e o reader local. Auth atesta read_progress a cada
consulta, com a janela original até a projeção final. ParentDashboardSchema
transporta só os fatos mínimos: jornada, contadores, semana, habilidades e
tópicos. O agregado ausente vira not_recorded, sem XP fictício. Origem, conta,
ator, SID e prova ficam fora. CreatorJourneyViewSchema valida a projeção
curricular completa, reutiliza a rubrica e preserva o título do catálogo.

Gateway, BFF Kids e leitor SSR readonly estão ligados. O BFF exige o documento;
o SSR envia os cookies da request pelo Gateway readonly, e Members/Auth
revalidam a identidade/permissão real. Nenhum ator vem do chamador. Alvo,
estado e resposta são conferidos, sem cache global ou reserva financeira.
Curso e dashboard compartilham transporte/classificação das falhas. O fato
local não concede licença de conteúdo, ferramenta ou acesso à comunidade.

Limites2000/500 são explícitos em limits.skills/limits.topics. O lookahead
consulta uma linha a mais, entrega o recorte anterior e conserva passedBefore
sobre as verificações já fatiadas. Tópicos têm desempate estável por IDs.
O teste real2000→2001 confirmou flags distintas sem remover registros.

SQL conjunto17/57 (inclui projeção pública real de B sem compra e revogação);
BFF/SSR/curso12/89; servidor composto7/61; Gateway65/844; Core23/104;
regressão SQL legada2/22. Revisões independentes dos fatos, limites e transporte
sem residual. Esses números são testes/asserções, não aceite da unidade inteira.

O CI global25cf8aff2 detectou conflito Next entre [id] e [profileId] na mesma
rota. Corrigidos os dois shims novos para [id] existente; factories e contextos
acompanham o nome, sem mudar a URL ou os parâmetros HTTP do Members. Preflight
rápido percorre as rotas reais: RED1fail com o conflito, GREEN1/1 após a correção.
Tipos46799775141/quatro grupos e SQL46799775027/sete serviços do25cf passaram;
o novo SHA exige novamente CI/E2E. Não confundir essa conferência estática com
build ou inicialização Next aprovada.

Páginas e menu agora consomem o diretório/relatório novos, com percurso por
permissões separado do legado; guia diretorio-parental.md. Seletores e aceite
integrado ainda pendentes:048003 continua aberta. Ferramentas/cobertura, ranking e jogos dependem de suas fontes
qualificadas; ausência desse módulo no DTO local não é ausência de atividade.

## Leitura dos fatos locais

GuardianDashboardReader e DrizzleGuardianDashboardReader compõem jornada,
gamificação, contadores de cursos/entregas, semana, tópicos e habilidades no
mesmo withGuardianLearningRead. O getter de gamificação, a leitura de snapshot
da Jornada e as consultas de habilidades/tópicos foram extraídos para uso no tx;
os wrappers legados conservam seus contratos. KidsJourneyProfileState reside
na porta de domínio e continua reexportado pela aplicação, sem domínio importar
aplicação. A projeção da Jornada é a mesma, sem reconciliar ou inicializar.

learning-report-subjects separa os fatos por binding histórico. Namespace adulto
conhecido fica fora mesmo após o curso mudar para Kids; fato sem classificação
recusa o relatório. Proveniência divergente não é escondida por um filtro prévio
de conta. As aulas qualificadas filtram tópicos/habilidades antes dos limites.
Entrega infantil continua contada se a audiência atual do curso mudar. Agregado
infantil de gamificação ausente permanece null, sem cópia do adulto ou XP zero
fabricado. Não há HTTP dentro do snapshot nem dependência do login do criador.

O registro bruto de gamificação contém proveniência interna e não sai pelo
transporte. O serviço aplica a projeção mínima descrita acima. A apresentação
deve usar as flags de recorte, sem apresentar uma leitura limitada como total
integral do período. O source reader permanece independente dos módulos
externos de ferramentas/cobertura, ranking e jogos.

A revisão independente encontrou assimetria nos contadores: conclusão de aula
ou módulo arquivado entrava no numerador, mas não no denominador. Agora ambos
usam publishedLessonPredicate, com join do módulo. Corrigidos também os dois
contadores publicados legados do ProgressRepository, sem apagar marcos ou
reclassificar fatos. RED real dos dois casos no reader novo e, separadamente,
nos contadores legados; GREEN conjunto15/40. Desses,8 casos são do dashboard
e7 de relatório de curso. SQL dos leitores legados2/22; projeção/consumidores
anteriores10/45. Revisão final sem residual no delta. Na regressão local um
import gte/lte retirado indevidamente foi detectado e restaurado antes do push.

Fonte incoerente do relatório de curso passa a503, sem culpar a validação da
família. Tipos GitHub do dbac7f9e8 detectaram dois parâmetros de fixture estreitos
demais (UUID template e headers); corrigidos com tipos explícitos, sem cast.
Novos tipos/SQL/interfaces/CI do SHA seguinte continuam obrigatórios. Nenhum
aceite de unidade2,048003,A7,A8 ou P1-02 foi declarado.

## Canal de relatório de curso composto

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

**Ainda não é o percurso parental completo nem fecha048003.** A ficha, início
e menu estão preparados; seleção e qualificação integrada continuam pendentes.
As fontes locais já compartilham o snapshot;
as externas conservam sua autoridade própria:

| Parte | Reuso e limite |
|---|---|
| Jornada | readKidsJourneySnapshot aceita tx e reutiliza projectKidsJourney/getManyStates, sem reconcile/freeze/seed. |
| Maestrias e concessões | readMasteryJourneyFacts/listCreatorCourseGrants aceitam tx e conferem a proveniência contra creatorAccountSnapshotId. |
| Gamificação | Audiência persistida kids e conferência da origem histórica. Registro ausente permanece explícito. |
| Habilidades | Consultas compartilhadas no tx e projeção existente, com binding antes do limite e flags de recorte. |
| Entregas | Agregação usa binding/proveniência por aula; o contador antigo baseado em audiência atual não é usado como fonte histórica. |
| Ferramentas | GuardianCoverageService, conservando not_authorized/not_covered/unavailable. Falha não vira owned=false. |
| Jogos publicados | O HubGateway antigo só recebe UUID/data, sem namespace do sujeito; não assumir essa qualificação no novo retrato nem fazer HTTP dentro do snapshot SQL. |

O relatório do Arquipélago também tem fronteira própria: BFF perfisProntos
ainda lê a grade legada e ServicoDaFamilia usa perfisDaConta do login atual.
Isso não qualifica histórico de P para B. A consulta de cobertura indisponível
antes virava família sem jogo, tanto por null como por estado individual
unavailable descartado. Agora a coleta falha integralmente e semana/limite
respondem424DIREITO_INDISPONIVEL; Set vazio continua ausência confirmada. RED3,
GREEN37/133 em quatro suítes, com dois HTTPreais424 e revisão final limpa.
Não altera acesso, namespace, histórico ou licença; não é o corte do módulo
parental do jogo nem conclusão da P1-03/P1-02.

Os escritores/leitores de aprendizagem A1+A2 continuam exigindo corte conjunto.
Este canal não ativa a coorte, não executa a remoção A→B nem altera o gate V2.
