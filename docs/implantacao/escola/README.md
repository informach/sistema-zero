# Jornada única + Sistema Zero Escola (implantação)

> **Continuidade, 05/12 — transferência de frente:** o lote técnico de origem/armazenamento,
> publicação durável e fronteiras nativas foi integrado à staging **local**, com 31/31 jobs
> aprovados, e encerrado para outra frente continuar, por pedido de Helena. [Estado, CI, merge e retomada](../../plans/2026-12-05-escola-continuity-handoff.md).
> Os relatos dos lotes abaixo são histórico.
>
> **Estado em 06/12, depois do C5 (aceite conjunto):** os cinco itens da passagem (C1 a C5) estão
> implementados na staging **local**, com o aceite encadeado nas provas por pacote (seção C5). O
> tablet e o mural da escola **não estão no ar**: falta o CI desta junção, a implantação na ordem
> da seção C4 e a conferência na staging pelas contas de teste. Nenhuma criança usa o tablet ou o
> mural antes disso. O que segue só preparado (ferramentas livres do perfil assumido, galeria,
> Python no mural) está na seção C5, "O que fica". A revisão final (código e segurança) está na
> seção "Revisão final", no fim: a implantação pede o Members antes do Auth e a 0038 do Hub num
> deploy depois da 0035 a 0037.

Frente aberta em 04/12/2026 pela direção (Helena). Duas fontes:

- **Jornada compartilhada.** Diretriz e aceites em
  [`../admin-melhoria/jornada-compartilhada.md`](../admin-melhoria/jornada-compartilhada.md),
  repassada a esta sessão pela coordenação (`3b747c3fc`, ajuste de licença `d981911ff`).
  Inclui a dependência obrigatória da
  [transição da comunidade adulta](../admin-melhoria/transicao-comunidade-adulta.md)
  (`107d810c0`).
- **Sistema Zero Escola.** Proposta no canvas "Sistema Zero Escola"
  (https://claude.ai/artifact/XBJuNzNPRc2usSeJWUCRsw), com 36 telas: Escola gestão G1–G12, Escola
  professor P1–P9, Kids com escola K1–K7 e Família com escola F1–F7.

Ordem pedida pela direção: Jornada única primeiro, Escola em cima dela. A execução é em lotes
seguidos, com revisão entre lotes e revisão completa no fim. Cada lote sobe para a staging e é
registrado aqui e na coordenação. A coordenação revisa e faz a integração final da Jornada; o
aceite da Jornada é dela.

- **Base:** `origin/staging` `107d810c0`.
- **Worktree:** `D:/sz-escola-20261204`.
- **Fora desta frente:** produção, `deploy-production`, PR para a main, cobrança ou mensagem
  real, consulta a dado de cliente.

## Regras de negócio da direção (04/12/2026)

- A escola tem um plano só, que já inclui os alunos. Varia a quantidade: vagas de alunos e até 4
  professores por unidade. Usar a parte dos alunos é escolha da escola (pode começar só com os
  professores, na formação), como a família escolhe incluir os filhos.
- Preço por faixa de vagas, cada faixa com o seu preço:

  | Vagas | Preço por vaga |
  |---|---|
  | 1ª a 20ª | R$ 149 |
  | 21ª a 50ª | R$ 129 |
  | 51ª a 100ª | R$ 109 |
  | 101ª a 200ª | R$ 89 |
  | 201ª em diante | R$ 69 |

- Mínimo de 20 vagas. Implantação de R$ 1.490 por unidade. Pix mensal com nota fiscal.
- Não existem instituição parceira nem clínica. O serviço `packages/institutions` vira o serviço
  das escolas; o nome técnico continua `institutions`.

## Etapas

| Etapa | O que entrega |
|---|---|
| Lote 0 | Preparação, reserva na coordenação, este documento |
| J1–J8 | Jornada única: inventário e equivalências; chaves por sujeito; uma fonte curricular; distribuição e autorização (V1 + sombra preservadas); conversão do histórico das cópias e da comunidade adulta; Admin com um editor; Kids e Família nos mesmos leitores; entrega à coordenação |
| E1–E6 | Serviço das escolas: retirada de clínica/parceira/código; unidade, turma e contrato; matrícula e importação; tarefas, recados e aula em sala; Auth (perfil provisório, bilhete, tablet, crachá); vagas, licenças, Zappy por ano, BNCC |
| G | Admin: escolas, contrato, convite da gestão, cobranças |
| A1–A4 | App Escola (`packages/escola`, porta 3018): gestão G1–G12, professor P1–P9 e a aula da professora (Jornada do professor e formação) |
| K | Kids com escola: tablet e crachá, menu reduzido, atividade, recados, mural, saída segura, Para fazer |
| F | Família com escola: bilhete, perfil que segue, aba Escola, De onde vem o acesso, família só com a escola |
| Final | Revisão completa (código e segurança), CI verde, entrega |

## Ordinais reservados

Tirados do journal remoto em 04/12/2026, a partir da `107d810c0`, e conferidos de novo antes de
cada `db:generate`. Só o gerador oficial; nenhuma migration publicada é editada. Se outra frente
publicar antes no mesmo número, esta frente gera o seguinte.

| Serviço | Último publicado | Esta frente a partir de |
|---|---|---|
| Members | 0238 | 0239 |
| Auth | 0053 | 0054 |
| Institutions | 0013 | 0014 |
| Hub | 0032 | 0033 (se precisar) |
| Catalog | 0019 | 0020 (se precisar) |

Uso até agora no Members: 0239 e 0245 (J1), 0241–0244 (J2), 0246–0247 (J3) e 0249–0251 (J4a).
A 0240 (`learning_saved_courses`) e a 0248 (`uneven_revanche`, criança extra na base) são da frente
Família. Elas foram publicadas enquanto o J2 e a J4a estavam abertos, e as migrations desta frente
foram geradas de novo depois delas, com `when` posterior.

Uso no Institutions: 0014 a 0016 (E1), 0017 e 0018 (E2), 0019 e 0020 (E3), 0021 a 0023 (E4) e 0024
(K).

Uso no Hub: 0035 e 0036 (renumeradas na junção e de novo na publicação, as CHECKs NOT VALID desde a revisão final), 0037
(C4) e 0038 (revisão final, a validação das CHECKs).

Uso no Auth: 0054 (J4b), 0055 (E5) e 0056 (revisão do E5). Uso no Members pelo E5: 0260; pelo E6:
0261.

### Renumeração na junção com a staging remota (06/12/2026)

Na junção da `staging` local com a `origin/staging` (`c00ce7c39`), o número publicado venceu: as
migrations desta frente foram para depois das remotas (Members 0254–0263 e Hub 0033 da frente
Família e outras). O SQL de cada uma ficou byte a byte igual; mudaram só o nome, o journal
(`idx`, `tag` e `when` novos, todos acima do maior `when` remoto, 1796526688910 em diante no
Members e 1796526691734 no Hub) e a cadeia dos snapshots (o primeiro local aponta para o último
remoto; o último descreve o schema juntado, e o `db:generate` não gera nada). Os números citados
nos relatos abaixo são os antigos; a ordem de deploy da J2b continua a mesma, com os números novos.

| Serviço | Antes | Agora |
|---|---|---|
| Members | `0254_lesson_fact_subject_contract_timeouts` | `0264_lesson_fact_subject_contract_timeouts` |
| Members | `0255_lesson_fact_subject_contract` | `0265_lesson_fact_subject_contract` |
| Members | `0256_subject_keys_rewards_threads_timeouts` | `0266_subject_keys_rewards_threads_timeouts` |
| Members | `0257_rewards_threads_audience_keys` | `0267_rewards_threads_audience_keys` |
| Members | `0258_journey_history_conversion` | `0268_journey_history_conversion` |
| Members | `0259_journey_history_curriculum_switch` | `0269_journey_history_curriculum_switch` |
| Members | `0260_e5_tentativa_da_escola` | `0270_e5_tentativa_da_escola` |
| Members | `0261_e6_bncc_e_feita_antes` | `0271_e6_bncc_e_feita_antes` |
| Members | `0262_e6_revisao_ultima_conclusao` | `0272_e6_revisao_ultima_conclusao` |
| Members | `0263_school_profile_provenance` | `0273_school_profile_provenance` |
| Members | `0264_school_storage_origin` | `0274_school_storage_origin` |
| Members | `0265_school_storage_origin` | `0275_school_storage_origin` |
| Members | `0266_school_storage_origin` | `0276_school_storage_origin` |
| Members | `0267_school_storage_origin` | `0277_school_storage_origin` |
| Members | `0268_school_storage_origin` | `0278_school_storage_origin` |
| Members | `0269_school_storage_origin` | `0279_school_storage_origin` |
| Members | `0270_school_storage_origin` | `0280_school_storage_origin` |
| Members | `0271_school_storage_origin` | `0281_school_storage_origin` |
| Members | `0272_school_storage_origin` | `0282_school_storage_origin` |
| Members | `0273_school_storage_origin` | `0283_school_storage_origin` |
| Members | `0274_school_storage_origin` | `0284_school_storage_origin` |
| Members | `0275_school_legacy_creation_fence` | `0285_school_legacy_creation_fence` |
| Hub | `0033_school_hub_origin` | `0034_school_hub_origin` |
| Hub | `0034_school_hub_origin` | `0035_school_hub_origin` |

Na publicação de 06/12 (a `origin/staging` publicou a Hub `0034_general_subjects_studio_backfill`),
as do Hub da Escola andaram de novo, com o `when` acima do maior remoto (o SQL não mudou):

| Pacote | Depois da junção | Na publicação |
|---|---|---|
| Hub | `0034_school_hub_origin` | `0035_school_hub_origin` |
| Hub | `0035_school_hub_origin` | `0036_school_hub_origin` |
| Hub | `0036_school_wall_posts` | `0037_school_wall_posts` |
| Hub | `0037_school_hub_origin_validate` | `0038_school_hub_origin_validate` |

## Integração e deploy (a partir de 04/12/2026)

Esta frente integra na `staging` local, sem push. Os deploys ficam com a frente que coordena essa
parte. O recebimento da coordenação está em
[recebimento-coordenacao-2026-12-04.md](recebimento-coordenacao-2026-12-04.md).

Ordem obrigatória de deploy, na staging e na produção. Cada passo é um deploy próprio, porque as
migrations rodam no preDeploy enquanto a versão anterior ainda serve:

1. J2b-1 (Members 0252 e 0253) rodando.
2. J2b-2a (0254 e 0255): sai a chave antiga dos fatos de aula. Sobre uma versão anterior à J2b-1,
   as gravações de aula dessa versão falham até o container novo subir.
3. J2b-2b (0256 e 0257) e o que vem depois. A J2b-2b também é compatível com a J2b-1 rodando.

Os commits da J2b-2a em diante só entram na `staging` local depois de a J2b-1 estar confirmada
no ar. Outras sessões dão push da `staging` local a qualquer hora, e o push levaria o contrato
junto.

O app Escola está no ar na staging (07/12/2026): serviço Railway `escola`
(0c0ccb7c-53d7-4ab2-804f-66c904eac954), em https://escola-staging.up.railway.app. O deploy da
staging de d9f44a688a (lotes V0 e V2 da virada) aplicou as members 0291 a 0293 e implantou todos os
serviços.

Desde o V3, cada lote passa primeiro pelo CI focado da branch `qa/**`
(`.github/workflows/ci-focado.yml`, minutos). A bateria completa roda uma vez, no push da staging.
Os lotes que mexem nos apps e no navegador (V5 e V6) rodam também a completa antes do push.

## Lotes

### Lote 0. Preparação

- Worktree `D:/sz-escola-20261204` destacada da `origin/staging` `107d810c0`.
- Reserva e inventário dos arquivos comuns registrados em
  [`../fase-1/coordenacao-frentes.md`](../fase-1/coordenacao-frentes.md).
- Ponteiros em `packages/members/CLAUDE.md` e `packages/institutions/CLAUDE.md`.

### J1. Inventário e equivalências (`799e920ad`)

- Tabela `course_equivalences` (migration 0239): cópia `-adulto` → curso canônico, só com a prova
  do `metadata.contentMirror`. A prova descarta entradas que já não existem e deixa de fora,
  listados, os itens ambíguos. Nada é inferido por título, slug ou vídeo.
- Script `packages/members/scripts/jornada-unica.ts`: `inventory [--holders]` (só leitura) e
  `apply-equivalences --expect-database --actor`. Na produção quem roda é a coordenação.
- Curso com equivalência gravada não pode ser apagado (409 `COURSE_EQUIVALENCE_IN_USE`). A tabela
  não aceita UPDATE, DELETE nem TRUNCATE, também em sessão de réplica (0245, no padrão da 0231).

### J2. Tipo do sujeito nos fatos de aula (expansão)

A J2 da proposta ("chaves completas por sujeito") foi dividida em duas entregas, porque a migration
do preDeploy tem de valer para a versão que ainda está rodando (`docs/ambientes-e-fluxo.md`,
"Mudanças que precisam de sequência própria"). Trocar as chaves no mesmo deploy derrubaria as
gravações de aula da versão anterior até o container novo subir.

**Esta entrega (expansão), compatível com a versão em execução:**

- `subject_kind` (`learner_profile` ou `adult_account`) entra, opcional, nas 13 tabelas de fatos
  de aula: navegação, partes, blocos, tentativas, conclusões, quiz, posição do vídeo, entregas,
  vínculo do projeto, evidências, downloads de material, opinião antiga e cópias da galeria.
- Migrations:
  1. 0241: coluna opcional. Começa com `lock_timeout` de 5 s. O drizzle roda as pendentes
     numa transação só, e as travas valem até o commit. Se houver uma
     consulta longa na frente, o preDeploy falha, a versão anterior segue servindo e o deploy é
     refeito.
  2. 0242: tabela de recibos `subject_kind_backfill_receipts`.
  3. 0243 (custom): preenche o histórico e cria o gatilho de compatibilidade. A versão anterior
     continua gravando sem o tipo durante o deploy; o gatilho dá o tipo pela mesma regra do
     preenchimento.
  4. 0244: CHECK dos dois valores.
- O `ON CONFLICT` continua mirando as chaves antigas, que ainda valem. Mirar uma chave nova com a
  antiga em vigor faria a segunda de duas gravações simultâneas dar erro em vez de conflito
  resolvido.
- Duração no deploy: o preenchimento reescreve as 13 tabelas com as travas pegas. O volume da
  produção é pequeno hoje. Mesmo assim, a promoção deve ser fora do horário de aula, com a
  contagem das tabelas conferida antes.
- O preenchimento e o gatilho classificam cada fato, nesta ordem:
  1. pelo vínculo já classificado da aula (`learning_lesson_subjects`);
  2. pelo público do curso: Kids com criança dá perfil, o resto dá conta adulta;
  3. no fato sem aula, pela conta registrada.
  O preenchimento deixa recibo por tabela.
- As chaves antigas, sem o tipo, continuam valendo. A recusa por UUID igual também continua: o
  vínculo de uma aula é de um tipo só, e a recompensa mantém a recusa
  `reward_namespace_conflict`.
- Quem grava e lê:
  - O caminho nativo grava e lê pelo sujeito da sessão (`learningSubjectCoordinates`).
  - Os caminhos antigos gravam pelo curso (`legacyLessonFactKind`: público e tipo de aluno), a
    mesma regra do preenchimento, inclusive o `LearningService`. O tipo vindo do cabeçalho da
    sessão não decide nada nesses caminhos. A aula ao vivo segue a mesma regra, tirada do curso
    do bloco.
  - Os relatórios usam o público do recorte (`lessonFactKindOfAudience`), nunca o par (usuário,
    conta): um perfil pode ter o mesmo UUID da conta que o criou.
- Quando a equipe classifica o histórico de uma aula cujo curso já não existe, os fatos passam a
  ter o tipo decidido, junto com o vínculo (`relabelLessonFactsSubjectKind`). Nas outras aulas o
  tipo decidido é o do curso, igual ao gravado.
- Prova: `members/tests/db/lesson-fact-subject-kind.test.ts`. Cobre a gravação e a leitura pelo
  tipo, o gatilho da versão anterior, o preenchimento com recibo e o CHECK.

**J2b-1 (feito): as chaves novas ao lado das antigas.**

Uma troca de chave só é compatível com a versão em execução em dois passos. A versão do J2 mira
as chaves antigas no `ON CONFLICT`; se o contrato as tirasse no mesmo deploy, as gravações dela
dariam erro até o container novo subir.

- Migrations:
  - 0252 (custom): `lock_timeout` de 5 s. Com fila na frente, o preDeploy desiste e a versão
    anterior segue servindo;
  - 0253: índices únicos `(subject_kind, user_id, ...)` em navegação, partes, blocos, conclusões,
    posição do vídeo, entregas, downloads de material, opinião antiga e vínculo do projeto. As
    chaves antigas continuam valendo, então os dados de hoje já cabem nas novas.
- Cada índice trava a escrita da tabela até o commit do deploy. A promoção deve ser fora do
  horário de aula, com a contagem das tabelas conferida antes, como na expansão.
- Os `ON CONFLICT DO UPDATE` dessas tabelas passam a mirar as chaves novas, dentro de
  `upsertLessonFact`. Cada gravação roda num ponto de salvamento. Se esbarrar na chave antiga,
  ela grava de novo uma vez: na corrida de duas primeiras gravações, a linha já existe nas duas
  chaves. Se esbarrar de novo, a linha do mesmo UUID e da mesma aula tem o outro tipo de sujeito;
  a versão do J2 juntava as duas, e agora a gravação é recusada como conflito (409), sem misturar
  os sujeitos. O auxiliar sai no J2b-2.
- Os `ON CONFLICT DO NOTHING` (conclusão da aula e restauração de entregas) ficam sem alvo e
  cobrem as duas chaves. Isso continua valendo no J2b-2.
- Prova: os testes de fatos por tipo, entregas, opinião, restauração e migrations, com as tabelas
  montadas pelos arquivos das migrations (`studio-migration-tables.ts` inclui a 0253).

**J2b-2a (feito, enviado só depois de a J2b-1 estar rodando na staging): o contrato das chaves.**

- Migrations:
  - 0254 (custom): `lock_timeout` de 5 s;
  - 0255: `subject_kind` obrigatório nas 13 tabelas. Saem as chaves sem o tipo e os índices
    provisórios da J2b-1. As chaves novas começam pelo usuário, para as leituras por usuário
    seguirem no índice: PK `(user_id, subject_kind, ...)` em navegação, blocos, partes e vínculo
    do projeto, `(lesson_id, attachment_id, user_id, subject_kind)` nos downloads, e UNIQUE
    `(user_id, subject_kind, ...)` em conclusões, posição do vídeo, entregas e opinião antiga.
    As PKs têm nome curto e explícito (`<tabela>_subject_pk`), porque o nome gerado passava de 63
    caracteres.
- A versão em execução durante o deploy (J2b-1) já mira as chaves com o tipo, e o Postgres
  aceita a mesma lista de colunas em outra ordem.
- O gatilho que dá o tipo ao fato gravado sem ele (0243) continua, como rede.
- A remoção da conta adulta:
  - só apaga os fatos de aula do tipo adulto, numa aula com vínculo adulto: o perfil de UUID
    igual na mesma aula fica com os seus;
  - conta como ambíguo, para revisão, o fato sem vínculo DO PRÓPRIO TIPO na aula. Entram o fato
    sem vínculo de nenhum tipo (o tipo dele veio da heurística da 0243) e o fato adulto numa aula
    com vínculo só de perfil, que antes não era apagado nem contado.
  - Limite: o recibo continua `members-adult-namespace-v4`. Subir a versão e incluir os downloads
    de material, o vínculo do projeto e as cópias da galeria mexe no contrato de recibos do Core
    (`account-removal/peer-destination.ts`). Fica com a frente da remoção adulta, hoje desligada.
- A classificação do histórico pela equipe é recusada (conflito) quando o tipo decidido já tem
  fatos numa aula onde o outro tipo também tem: ela juntaria dois sujeitos.
- O público e o "Para quem" de um curso com progresso de alunos não mudam mais. O cadastro
  orienta duplicar o curso. Sem essa trava, os gravadores antigos, que tiram o tipo do curso,
  passariam a gravar o mesmo aluno com o outro tipo, e o histórico ficaria em duas partes.
- Prova obrigatória do documento da Jornada:
  `members/tests/db/lesson-fact-subject-kind.test.ts`. Adulto e perfil com o mesmo UUID na mesma
  aula e no mesmo bloco ficam cada um com a sua conclusão, posição do vídeo, entrega, navegação,
  bloco e download. O teste do preenchimento (0243) simula o banco antigo numa transação desfeita
  no fim.

**J2b-2b (feito, enviado depois da J2b-2a estar rodando): XP e recados pelo público.**

- Migrations:
  - 0256 (custom): `lock_timeout` de 5 s;
  - 0257: `xp_events` com UNIQUE `(user_id, audience, source_type, source_id)` e recados de
    contexto com UNIQUE parcial `(user_id, audience, context_type, context_ref)`.
  - Compatível com a versão da J2b-2a em execução: o XP grava sem alvo, e a conversa é criada sob
    a trava antiga, que a versão nova também pega (as duas se serializam no deploy).
- Sai a recusa `reward_namespace_conflict` na premiação e no aviso da opinião. O mesmo curso
  rende XP ao adulto e ao perfil de UUID igual, cada um no seu público. O auxiliar
  `learning-reward-namespace` foi removido.
- Recados: a busca, a trava e a chave da conversa de contexto usam o público. A fila de entregas
  só conta como respondida a conversa do mesmo sujeito: perfil e curso para pais vêm do Kids e o
  resto do adulto vem do Família. A abertura pela equipe aceita o público; sem ele, pega a
  conversa mais recente.
- Sai o auxiliar `upsertLessonFact` da J2b-1. Depois do contrato, as gravações voltam a ser
  diretas.

**J2b-3 (em espera): o vínculo de sujeito da aula por sujeito inteiro.**

A PK de `learning_lesson_subjects` com o tipo `(subject_id, subject_kind, lesson_id)` permite dois
vínculos no mesmo UUID e na mesma aula. O lote foi feito duas vezes, e a segunda revisão mostrou
que ele exige antes redesenhar o fluxo de classificação do histórico por (sujeito, tipo, aula).
Hoje o resumo, a prévia e a conferência depois da aplicação agrupam por (sujeito, aula); com dois
vínculos, a aula nunca sai da fila de classificação ou a aplicação dá conflito sempre.

O lote também precisa de:

- ações da equipe sobre a entrega pelo tipo (marcar revisada, restaurar e ler a versão anterior);
- contadores antigos de conclusão, quiz e entregas pelo tipo (do contrário o certificado conta a
  aula do outro sujeito);
- relatório do sujeito (pular a aula com vínculo do outro tipo, como antes);
- conflito tipado, e não um 23505 cru, ao aplicar um tipo que já tem vínculo.

O que já foi feito está guardado fora do repositório, em
`D:/sz-escola-patches/0001-feat-members-v-nculo-de-sujeito-da-aula-pelo-sujeito.patch`. Esse
material inclui a PK, a leitura do vínculo pelo sujeito inteiro, os leitores que ligam pelo tipo e
as provas de separação. Até a J2b-3, o vínculo segue a regra do J2: uma aula tem um tipo só por
UUID, e o outro tipo recebe a recusa clara.

**Ainda para a J4c:** os leitores antigos que leem só pelo UUID (progresso, entregas, quiz,
opinião, vínculo do projeto, histórico do admin) passam a filtrar pelo tipo quando o tipo deixa
de sair do curso. Até lá, o curso com progresso não muda de público (trava da J2b-2a).

### J3. Uma fonte curricular (desenho, 04/12)

O currículo está hoje dentro de duas políticas: `kids_journey_policy.policy.curriculum` (com
preparação, captura da coorte e revisões) e `adult_journey_policy.policy.curriculum` (troca no
lugar, sem revisões). Cada uma aponta para os próprios cursos. O adulto aponta para as cópias
`-adulto`, porque o seed gera a árvore duas vezes.

Desenho, na ordem da "Sequência segura" do documento da Jornada (passo 3 antes do 4 e do 5):

- **Fonte única:** tabela de revisões do currículo da Jornada, com o curso canônico (o Kids de
  origem das cópias). Cada publicação grava uma revisão nova, com hash, autor e motivo. Nunca
  muda uma revisão publicada.
- **Uma publicação:** a publicação da Jornada reaproveita a preparação e a captura da coorte
  Kids, que já existem. Na mesma transação, ela grava a revisão da fonte e captura o adulto
  (`captureAdultJourneyBeforeChange`), como hoje faz a troca da política adulta.
- **Políticas por público:** passam a guardar só as regras de apresentação e progressão. O
  currículo de cada público é lido da fonte.
- **Adulto até a J4 e a J5:** o adulto ainda estuda as cópias `-adulto` e tem conquistas
  gravadas com os IDs delas. Até a distribuição (J4) e a conversão do histórico (J5), o
  currículo do adulto é derivado da revisão canônica pelas equivalências provadas
  (`course_equivalences`, canônico → cópia). Curso canônico sem equivalência não entra no
  currículo adulto e aparece no relatório de impacto. A conversão das conquistas adultas para os
  IDs canônicos passa da J3 para a J5, junto com a conversão dos outros fatos. Converter antes
  quebraria a Jornada adulta, que ainda não tem acesso aos cursos canônicos.
- **Prévia de impacto:** antes de publicar, para crianças e adultos, quantos ganham e perdem
  cursos e marcos. Fica para a J6, na tela única de publicação.

**Como ficou (lote J3):**
- Migrations 0246 e 0247. A 0246 cria a tabela de revisões e a de recibos da sincronização
  adulta. A 0247 grava como revisão 1 o currículo Kids publicado e torna as duas tabelas
  imutáveis no banco, no padrão da 0231 e da 0245.
- A revisão sai da publicação Kids, na mesma transação, por `publishCreatorJourneyCurriculum`. Um
  currículo igual ao da última revisão não cria revisão nova; o hash é calculado pelo Postgres.
- A Jornada adulta recebe o currículo traduzido por `syncAdultJourneyCurriculum`, que faz a
  captura e troca a versão. Só entram cópias adultas gravadas. Tudo sem espera de trava, porque a
  cerca da publicação nunca espera segurando travas: travas ocupadas viram "catálogo ocupado".
- Recibos possíveis: `synced`, `unchanged`, `pending_equivalence` (com os cursos sem prova) e
  `pending_adult_policy` (o ambiente ainda não tem política adulta; as regras vêm do seed).
- A configuração adulta não cria nem muda currículo. O seed grava só o primeiro currículo de um
  ambiente novo (`seedCurriculum`). No Admin, o editor adulto mostra o currículo só para leitura,
  com o caminho para a Jornada do Criador.
- Prova: `members/tests/db/kids-journey.repository.test.ts`, caso "J3". Ele confere duas
  publicações: sem equivalências, o recibo fica pendente; com elas, sai uma revisão nova e a
  Jornada adulta recebe o currículo traduzido. Confere também a recusa de alterar uma revisão.
  Teste da tradução: `members/tests/unit/curriculum-translation.test.ts`.

### J4. Distribuição e autorização (em partes)

A J4 é dividida em três partes. Cada uma pode subir sozinha para a staging:

1. **J4a, distribuição no curso.** Colunas `origin` e `destination` em `courses`, sem nenhum leitor
   novo.
2. **J4b, app atestado pelo Auth.** A sessão passa a dizer de qual app ela veio (`app`: kids,
   familia ou escola), e o gateway repassa isso no cabeçalho `x-auth-app`. Nada vem do navegador.
3. **J4c, autorização pelo sujeito e pelo destino.** A V1 e a comparação em sombra continuam
   valendo. Curso específico só vale no app de destino. Compra pelo slug `-adulto` passa a valer no
   curso canônico pela equivalência.

Ordem para a produção: a J4c faz o curso canônico servir aos dois públicos. Por isso ela só pode
chegar à produção depois do contrato do J2 (J2b), e o J2b só depois de a expansão do J2 estar
rodando na produção.

**J4a (feito):**
- Migrations:
  - 0249: as colunas. `origin` tem padrão `app_specific`, então a tabela não é reescrita.
  - 0250: o preenchimento, a regra única e o gatilho.
  - 0251: o CHECK que amarra origem, destino, público e tipo de aluno, com `is not null`
    explícito, porque CHECK que dá NULL passa. Curso da Jornada é sempre Kids com criança e a
    cópia `-adulto` é sempre do público adulto.
- Preenchimento:
  - cursos de app viram específicos: Kids com criança vai para o Kids, o resto (adulto, curso
    para pais) para o Família;
  - depois roda a regra única (abaixo).
- Regra única, a função `members.sync_course_distribution()` da 0250. Roda no preenchimento,
  em cada publicação da Jornada (na mesma transação, pedindo a trava sem esperar) e em cada
  equivalência gravada. Ela só promove:
  - vira **curso da Jornada** o curso Kids com criança que está citado na revisão atual do
    currículo, que é canônico de uma equivalência provada ou que foi gerado pelo seed (o clone
    de um curso do seed fica de fora);
  - vira **cópia da Jornada** o curso adulto com equivalência provada (destino Família).
- Curso que nasce fora da Jornada recebe a distribuição explícita no próprio insert: cadastro,
  clone, cópia entre públicos e promoção entre ambientes. O seed segue a mesma regra do banco.
- Gatilho `course_destination_default`, com `ENABLE ALWAYS`:
  - dá o destino ao curso criado sem ele (a versão anterior, durante o deploy);
  - troca o destino quando um curso específico do Kids ou do Família muda de público ou de
    tipo de aluno. Curso do Escola só muda pela edição explícita.
- A sincronização entre públicos e ambientes não leva a distribuição. Cada banco decide a sua, e
  a conferência final compara só o conteúdo.
- Limites:
  - curso que sai do currículo continua da Jornada até a decisão editorial no cadastro (J6);
  - o curso promovido da staging chega específico na produção e vira da Jornada na primeira
    publicação da Jornada lá, ou pelo seed.
- Prova: `members/tests/db/course-distribution.test.ts`.

**J4b (feito): o app atestado pelo Auth.**
- Core: `@sistemazero/core/security`, arquivo `session-app.ts`. Os apps são `kids`, `familia` e
  `escola`, e o cabeçalho é `x-auth-app`. O `resolveSessionApp` aplica a regra única:
  - sessão Kids e sessão de perfil são do Kids;
  - só a sessão regular é do Família ou do Escola;
  - token antigo sem a claim vale como Família;
  - o desktop de marketing não tem app.
- Auth:
  - migration `0054_refresh_family_app` (coluna `app` na família de sessão, com CHECK);
  - claim `app` no token;
  - o app é gravado quando a família nasce e se mantém na renovação e no login reforçado;
  - o login por senha e por código aceita `app`, que o BFF manda e o navegador não;
  - o Escola exige vínculo de equipe ativo com uma escola, por consulta direta (sem o teto de 10
    vínculos da claim `inst`). Sem ele, o login devolve 403 `SCHOOL_STAFF_REQUIRED` com "Esta
    conta não faz parte da equipe de uma escola. Peça o convite para a gestão da sua escola.", e
    o member-shell repassa o código (não vira "conta inativa");
  - no login por código, o vínculo é conferido antes de gastar o código;
  - a renovação de uma sessão do Escola confere o vínculo de novo antes de consumir o token. Sem
    o vínculo, a sessão acaba;
  - a sessão do Escola não entra no perfil de uma criança (403 `SCHOOL_SESSION_PROFILE`), então
    sair do perfil nunca troca a sessão do Escola por uma do Família. O cadastro abre sessão do
    Família;
  - a sessão de suporte é sempre do Família, e a do navegador de marketing também;
  - o CHECK da coluna entra `NOT VALID`: a coluna nasce vazia e a tabela, que toda renovação
    usa, não é varrida no deploy.
- Gateway: tira o `x-auth-app` que vier do navegador e injeta o do token.
- member-shell: `ShellConfig.app` (o Escola vai passar `escola` na A1). O Família não manda nada
  e o Kids continua pelo `platform`.
- Limites:
  - o BFF do Escola ainda vai conferir que a sessão é do Escola (A1);
  - o Members passa a ler o cabeçalho na J4c;
  - curso específico do Escola vai exigir o app `escola` e o vínculo de equipe na claim `inst`,
    que o Auth relê em cada emissão.
- Provas:
  - `auth/tests/unit/session-app.test.ts` e `auth/tests/db/repositories.test.ts`;
  - `api-gateway/tests/unit/session-app-header.test.ts`;
  - `member-shell/tests/login-session-app.test.ts`;
  - `core/src/security/session-app.test.ts`.

**J4c (desenho, a implementar depois do contrato J2b-2a/2b/3 na staging):**

O curso canônico (Kids com criança, `shared_journey`) passa a servir também o adulto. A J4c
precisa de quatro mudanças, nesta ordem:

1. **Tipo do sujeito pela sessão.** Os 13 pontos que ainda tiram o tipo do curso
   (`legacyLessonFactKind`) passam a usar o da sessão (`resolveLearnerSubjectKind`, o
   `x-auth-account-id` só existe na sessão de perfil). Antes da J4c os dois coincidem, porque cada
   curso servia um público. A exceção é a prévia da equipe numa aula Kids pelo caminho antigo, que
   passa a gravar como adulto, o tipo real de quem estuda. Os pontos:
   - aula (`get-lesson`), conclusão, vídeo, quiz, entrega do Estúdio, avaliação do curso,
     download de material, certificado e rascunho;
   - o carryover do Estúdio;
   - o `LearningService`;
   - o projeto ao vivo;
   - os fatos do relatório.
2. **Leitores pelo tipo (vai com a J7).** Os leitores antigos que leem só pelo UUID passam a
   filtrar pelo tipo da sessão: progresso, entregas, quiz, opinião, vínculo do projeto e histórico
   do admin. Até a J7, o Família lista as cópias, e o adulto não chega aos cursos canônicos pelos
   leitores; por isso esse passo anda junto da troca dos leitores.
3. **Autorização pelo destino, mantendo a V1 e a sombra.**
   - Curso `shared_journey`:
     - vale para o perfil (Kids) e para o adulto (Família e Escola);
     - no adulto, vale a chave-mestra do adulto (`all_courses`) ou a compra da cópia `-adulto`,
       achada pela equivalência (canônico → cópia);
     - a trava da Jornada adulta é lida pela cópia equivalente até a conversão da J5.
   - Curso `journey_copy`: só o adulto no Família, como hoje.
   - Curso `app_specific`:
     - vale só no app de destino (`x-auth-app`);
     - curso do Escola exige também o vínculo de equipe na claim `inst`;
     - curso para pais, de destino Família, continua aberto ao responsável no Kids (Aprender dos
       pais), até a frente Família assumir essa área.
   - A sombra (`AccessShadowService.observeRecordedCourse`) recebe o recurso canônico.
4. **Core.** `courseState` deixa de marcar "indisponível" pelo público. O critério passa a ser "o
   curso está distribuído para este destino".

**J4c-1 (feito, commit local): o tipo do sujeito pela sessão nos caminhos vivos.**

- O `LearningService` e o rascunho da aula (Pinta, Estúdio e criações) usam o tipo que as rotas
  tiram da sessão. Sem ele, numa chamada direta, vale a regra do curso.
- O certificado usa a classificação confiável da sessão (`profileSession`).
- Ficam como estão:
  - os serviços antigos que nenhuma rota chama mais: aula, conclusão, vídeo, quiz, entrega,
    download de material, avaliação e carryover;
  - o projeto ao vivo, porque curso ao vivo é de um app só;
  - os fatos do relatório, que leem por público e são assunto da J7.

**J4c-3 (feito, commit local): autorização pelo destino e o adulto no curso canônico.**

- A regra fica no domínio, em `courseServesSession` (`domain/course/course-distribution.ts`), e
  só restringe:
  - o canônico serve a criança no Kids e o adulto no Família e no Escola;
  - a cópia serve só o adulto no Família;
  - o curso específico vale só no app de destino. O do Escola exige o vínculo de equipe, e o
    curso para pais segue aberto ao responsável no Kids;
  - token sem app ou curso sem distribuição não muda nada.
- A sessão (`resolveCourseSession`: app, tipo do sujeito, vínculo de equipe) chega à verificação
  de acesso pelos dois caminhos, o do `LearningService` e o novo, de curso e de aula. A equipe em
  prévia não passa pela regra.
- Adulto no canônico (`assertSharedJourneyAdult`):
  - vale a chave-mestra do adulto, a compra do próprio curso ou a compra antiga da cópia
    `-adulto`, achada pela equivalência (`adultCopiesOf`);
  - a trava é a da Jornada adulta, lida pela cópia até a J5.
- Provas: `tests/unit/course-serves-session.test.ts`,
  `tests/unit/shared-journey-adult-access.test.ts` e a consulta das cópias em
  `tests/db/course-distribution.test.ts`. Acesso, Jornada e pais seguem verdes nas provas
  integradas.
- Achados da revisão, corrigidos:
  - a conferência do projeto do Estúdio leva a mesma sessão do resto da aula;
  - a compra Kids pelo slug do canônico não abre o curso para o adulto (produtos vendidos à
    parte). Valem só a chave-mestra adulta e a compra da cópia, e a trava é a da cópia que deu
    o acesso. Sem cópia provada, o adulto não abre o canônico;
  - sem o app, o canônico segue a régua do público (só a criança), e o curso do Escola fecha,
    inclusive nos caminhos que ainda não passam a sessão;
  - a prévia da equipe mantém o tipo do curso até a J2b-3, para não quebrar os vínculos antigos
    da equipe;
  - o pedido de ajuda do adulto no canônico vai para o público adulto;
  - o cache do rascunho separa o tipo do sujeito.
- Passo 4 (feito): no Core, o `courseState` não marca "indisponível" o canônico
  (`origin: 'shared_journey'` no fato do catálogo) quando o público da Jornada é o outro. O
  Members passa a mandar a origem no catálogo quando a Jornada adulta citar o canônico (J5).
  Prova: `core/tests/creator-curriculum.test.ts`.
- A sombra (`AccessShadowService.observeRecordedCourse`) só existe no caminho gravado da criança,
  que já usa o curso canônico. O caminho do adulto nunca teve comparação em sombra, e a V1 dele
  segue decidindo.
- Vão com a J7, quando o adulto chegar ao canônico pelos leitores:
  - a sessão nos outros caminhos que verificam acesso (27 serviços, entre eles entrega da
    galeria e do Pinta, Jornada em execução, recados em massa e certificado). Até lá, neles o
    adulto não abre o canônico, e o curso do Escola fecha sem sessão;
  - o rascunho do Pinta e do Estúdio do adulto no canônico, que depende do público das criações.

Os leitores do Família (lista de cursos, Jornada do adulto) continuam mostrando as cópias até a
J7, e a conversão do histórico para os IDs canônicos é a J5.

Limite até a J2b-3: numa família antiga, o perfil-padrão tem o mesmo UUID da conta. O adulto e
esse perfil não estudam a mesma aula da Jornada pelo caminho novo: o segundo recebe a recusa
clara do vínculo, sem misturar os fatos. Nas outras famílias, adulto e criança têm UUIDs
diferentes e cada um tem o seu vínculo.

### J5. Conversão do histórico das cópias (em partes)

**J5a (feito, commit local): o motor da conversão.**

- Planejamento puro (`domain/journey-unification/history-conversion.ts`): para cada fato adulto
  gravado numa cópia, só a prova de equivalência (J1) decide o novo endereço de curso, aula,
  bloco, seção e anexo. Ficam pendentes, listados e sem chute:
  - o id sem mapa;
  - o id com duas origens;
  - o fato que o adulto já tem no canônico (não junta nem duplica).
- Tabelas convertidas: navegação, partes, blocos, tentativas, conclusões, posição do vídeo,
  quiz, entregas, evidências, downloads de material, opinião antiga e nova, e o vínculo de
  sujeito da aula. A colisão do vínculo é conferida sem o tipo, como a chave dele até a J2b-3.
- Migration 0258: o registro das execuções (equivalências com o hash da prova, contagens,
  pendências) e de cada fato convertido (chave de antes, de depois e a linha original).
- Repositório (`journey-history-conversion.repository.ts`):
  - `preview` só lê;
  - `apply` roda numa transação só, com as tabelas de fatos travadas para escrita. Os
    gravadores esperam até o commit, sem perder um salvamento nem gravar fato depois da
    conferência;
  - repetir não duplica;
  - `revert` desfaz pelo registro e preserva o fato novo: o fato antigo que colidiria com ele
    fica no canônico e entra nas contagens da reversão;
  - datas, autoria e ids das linhas não mudam, e nada é emitido de novo.
- Operação: `members/scripts/jornada-unica-historico.ts` (`preview`, `apply` e `revert`). Ele
  exige URL explícita, e para escrever exige `--expect-database` com o nome exato do banco e
  `--actor`.
- ⚠️ Num ambiente, `apply` só roda junto com os leitores únicos (J7). Antes deles o Família ainda
  lista as cópias, e o adulto veria o progresso sumir.
- Prova: `tests/unit/history-conversion-plan.test.ts` e
  `tests/db/journey-history-conversion.test.ts` (Postgres real). O teste cobre a conversão com
  datas e posição do vídeo preservadas, a criança intocada, as pendências, a repetição sem
  duplicar e a reversão.

**J5b (feito, commit local): recompensas e artefatos da Jornada adulta.**

- XP: a origem segue o tipo do evento. Aula, módulo e curso vão pelos mapas; quiz, Estúdio e
  entrega vão pelo bloco. Isso evita recompensa dupla quando o adulto repetir a aula no canônico.
  O XP de "objetivo extra" tem origem derivada (aula, parte e objetivo), não é alcançado pela
  busca e fica como está; no pior caso, o adulto ganha de novo um XP de objetivo extra.
- Certificados pelo curso (série e datas ficam), liberações da Jornada pelo curso no público
  adulto e a evidência da maestria pela aula.
- A reversão restaura também a coluna que segue o tipo da linha.
- Prova: os testes da J5a, mais a ida e a volta do XP no Postgres real.

**J5c (feito, commit local): Estúdio e currículo adulto.**

- O vínculo do projeto do Estúdio vai para o bloco canônico e passa a apontar para a base
  canônica da aula. Essa base é gravada com os ids canônicos e um id novo, pelo mesmo hash. A
  base original não muda, porque é compartilhada por quem estuda o mesmo bloco. A reversão
  devolve o vínculo à base original.
- A conversão passa a ser sempre completa. Se convertesse só parte, a Jornada adulta citaria
  cópias cujos fatos já foram para o canônico. `--course` fica só na prévia.
- Na mesma transação, a Jornada adulta passa a citar a última revisão da fonte única como está,
  com os ids canônicos. A troca usa a mesma captura da publicação e roda ANTES de mover os fatos,
  enquanto a política velha ainda os vê. A captura também passa a enxergar os cursos da Jornada
  compartilhada.
- Sem revisão na fonte única ou sem política adulta, a conversão é recusada.
- Também entram na conversão:
  - o certificado antigo sem tipo numa cópia adulta, que ganha o tipo do adulto;
  - a "Minha lista";
  - os fatos de aulas e blocos da cópia já apagados do catálogo, alcançados pelos mapas da
    prova.
- As conversas com a equipe só são contadas, porque conservam o contexto em que nasceram.
- Migration 0259: a execução guarda se trocou o currículo e o currículo adulto de antes.
- Enquanto houver conversão aplicada, a publicação da Jornada leva o currículo sem tradução. A
  validação do Admin adulto só aceita os cursos da Jornada compartilhada depois da conversão.
- Recusam a conversão inteira, salvo com `--aceitar-pendencias sim`:
  - o fato sem mapa ou ambíguo;
  - a cópia citada pela Jornada adulta sem prova de equivalência.

  Com essa opção, eles ficam na cópia e deixam de contar na Jornada; a prévia lista cada um. O
  fato que já existe no canônico e o XP de origem derivada não bloqueiam.
- A reversão segue a ordem inversa: a mais recente primeiro. Uma conversão nova precisa ser
  posterior à última aplicada.
  - Só a execução que trocou o currículo o devolve, antes de devolver os fatos. Isso vale ao
    desfazer a última conversão aplicada: a Jornada adulta volta à tradução da última revisão
    pelas cópias.
  - Sem tradução possível, ela volta ao currículo de antes, guardado na execução.
- A conversão e a publicação passam pela mesma trava da fonte curricular, sempre antes das
  tabelas de fatos.
- Prova: `tests/db/journey-history-conversion.test.ts` (Postgres real) cobre:
  - a recusa com pendência sem mapa;
  - a troca do currículo na conversão e a publicação seguinte sem tradução;
  - a execução no mesmo instante recusada;
  - a reversão fora de ordem recusada;
  - a volta ao currículo de antes;
  - o Estúdio indo e voltando.

  Também valem `tests/integration/adult-journey.test.ts` (curso da Jornada compartilhada aceito,
  específico do Kids recusado) e a prova J3 de `tests/db/kids-journey.repository.test.ts`.

### J6. Admin: um editor e prévias (em partes)

**J6a (feito, commit local): origem no cadastro do curso.**

- O cadastro aceita `distribution`: "Curso da Jornada compartilhada" ou "Curso específico" do
  Kids, do Família ou do Escola.
- O servidor confere a escolha contra o público, o "Para quem" e a modalidade. A regra fica no
  Core (`@sistemazero/core/course/distribution`) e vale igual no Admin e no Members:
  - Jornada compartilhada: curso Kids gravado para a criança;
  - Família: curso adulto ou para pais;
  - Escola: formação do professor, no público adulto.
- A origem só muda com o curso em rascunho. A cópia antiga da Jornada não muda de origem.
- Sair da Jornada é recusado, sob a trava da fonte curricular, quando o curso está no currículo
  publicado, é o canônico de uma equivalência ou foi gerado pela Jornada. É o mesmo critério da
  regra única do banco, que devolveria o curso à Jornada na publicação seguinte.
- Prova: `tests/integration/course-distribution-choice.test.ts` e o caso "J6" de
  `tests/db/course-distribution.test.ts` (Postgres real).

**J6b (feito, commit local): o formulário e a lista do Admin.**

- O formulário pede a origem e desliga as opções que não valem. A escolha que deixa de valer
  volta ao padrão do público, e o campo fica travado fora do rascunho.
- A lista mostra a origem de cada curso. O curso da Jornada não tem mais "Publicar e atualizar no
  adulto" nem a cópia para a outra comunidade.
- Prova: `admin/tests/course-distribution-field.test.tsx`.

**J6c (feito, commit local): o editor único.**

- `/admin/professor/jornada` é o único editor, nas duas lentes. Ele mostra quem recebe a revisão
  (Kids, Família e Escola em preparação) e tem três abas:
  - "Editar e publicar": o editor da Jornada, sem seguir a lente;
  - "Regras do Família";
  - "Prévias" Kids, Família e Escola da mesma revisão publicada. Cada curso aparece como
    "Aparece", "Fora deste app" ou "Ainda não publicado", e a prévia não grava nada.
- A publicação acontece uma vez e mostra os três destinos. O impacto nas crianças continua na
  comparação; para os adultos, aparece quantos têm progresso na Jornada (`countJourneyAdults`) e
  se o currículo adulto já é o canônico.
- `jornada-kids` e `jornada-adulta` redirecionam no servidor, levando `preparacao` e `posto`. O
  menu, as abas e os links apontam para o editor único.
- Prova: `admin/tests/creator-journey-workspace.test.tsx`, os testes de menu, e o caso "J6" de
  `members/tests/db/adult-journey.repository.test.ts`.
- Limite: o impacto nos adultos é a contagem de quem tem conquistas na Jornada (ferramentas,
  piso ou curso liberado), não a simulação por pessoa que o Kids faz. A captura preserva o que
  eles já conquistaram. A contagem é auxiliar: se falhar, a política abre sem ela.

**Revisão da J6 (correções, commit local):**

- Trocar a comunidade de um curso específico publicado volta a funcionar. O servidor não trata
  como troca de origem o destino que só acompanha o público; o formulário não muda a origem com o
  campo travado.
- O formulário guarda a escolha da pessoa e calcula a origem efetiva. Uma ida e volta (ao vivo e
  gravado, por exemplo) não tira mais o curso da Jornada.
- As abas do editor único ficam montadas, e trocar de aba não perde o rascunho, o motivo nem a
  comparação.
- "Publicar e atualizar no adulto" continua no curso da Jornada até a conversão do histórico:
  antes dela, o Família ainda lê as cópias.
- A regra da Jornada compartilhada só é conferida quando a origem ou o formato do curso muda. O
  curso ao vivo promovido pela regra do banco ainda edita o título.
- O cadastro devolve a origem gravada; a prévia segue a regra do servidor e lista o projeto da
  Maestria.

### J7. Kids e Família nos mesmos leitores (commit local)

A conversão do histórico (J5) é a chave única. Antes dela, o Família continua com as cópias
`-adulto`; depois dela, passa a ler os cursos canônicos da Jornada, os mesmos do Kids.

- **Espaço de aprendizagem** (`domain/learning/learning-space.ts`): a conta adulta fica nos cursos
  dela e nos da Jornada compartilhada; o perfil continua só nos cursos Kids para a criança. Os
  guardas de progresso, avaliação, certificado, partes, contexto da aula e "Minha lista" usam a
  regra. O app da sessão e o acesso continuam decidindo à parte.
- **Público pedido pelo app** (`courseMatchesAudience`): o `?audience=adult` do Família aceita o
  curso da Jornada no detalhe, na aula, no Estúdio da aula e no rascunho da fase.
- **Vitrine e "meus cursos"**:
  - depois da conversão, a vitrine adulta troca a cópia pelo canônico, no banco;
  - a compra da cópia vale no canônico, inclusive a compra avulsa
    (`listAdultJourneyCopyAliases`);
  - o cartão da Jornada no Família liga pelo id, que passa a ser o canônico.
- **Acesso**:
  - a trava da Jornada adulta é lida pelo curso que o currículo cita (a cópia antes da conversão,
    o canônico depois);
  - depois da conversão, a chave-mestra do adulto abre o curso da Jornada mesmo sem cópia (o
    curso novo da Jornada nasce sem cópia).
- **Endereço antigo**: depois da conversão, `/cursos/<cópia>` e a aula dela respondem
  `409 COURSE_MOVED` no Members, e o Família redireciona para o canônico. A aula vai pelo mapa da
  prova; sem par, vai para o curso (`movedJourneyCopy`, `movedCourseFromBody`).
- **Recompensas**: o adulto que conclui o curso canônico recebe os blocos do Estúdio, e as
  evidências da Maestria adulta contam as aulas canônicas (`courseInAudience`).
- **Sessão**: o rascunho da fase do Pinta passa a levar a sessão atestada.
- **Contrato do Escola**:
  - o professor estuda com a própria conta, pelos mesmos leitores (`courseServesSession`: o
    curso da Jornada serve o adulto no Escola, e o curso do Escola exige o vínculo de equipe);
  - a licença escolar continua fechada até a Etapa E.
- **Provas**:
  - `tests/integration/shared-journey-readers.test.ts`: regras, vitrine antes e depois e endereço
    novo;
  - `tests/unit/shared-journey-adult-access.test.ts`: chave-mestra sem cópia e trava pelo curso
    citado;
  - o caso "J7" de `tests/db/course-distribution.test.ts` (Postgres real);
  - as provas de banco da Maestria e dos cursos ao vivo.
- **Revisão da J7 (correções)**:
  - o curso da Jornada só vale para o adulto depois da conversão, pela compra da cópia ou pela
    chave-mestra dele (`adultSharedJourneyEntitlement`); a compra do Kids pelo slug do canônico
    não conta, em "meus cursos", na vitrine, nas missões e na lista do Zappy;
  - missões e a lista antiga (`ListMyCoursesService`, que o Zappy usa) seguem a troca;
  - o rascunho de Estúdio e Molda e a leitura do modelo do Pinta levam a sessão e o tipo do
    sujeito;
  - os apelidos só ligam cópia (`journey_copy`) a canônico (`shared_journey`);
  - o endereço movido só é consultado para slugs com o sufixo `-adulto`.
- **Limites (vão para a J8)**:
  - antes da conversão, o adulto consegue guardar em "Minha lista" o curso da Jornada, mas abrir
    o curso continua pedindo a compra da cópia;
  - o `409 COURSE_MOVED` mostra o endereço novo (curso e aula) mesmo a quem não tem matrícula. São
    endereços públicos da vitrine;
  - a sessão ainda não chega a alguns caminhos vivos: busca do Zappy, execução das atividades,
    upload de criação, baú da unidade, downloads de material e origem da ajuda. Neles vale a régua
    do público e do acesso, sem o recorte por app;
  - relatórios, missões e cobertura de habilidades ainda juntam pelo público do curso;
  - a prévia do histórico do Admin (`readLessonHistoryCourseFits`) segue o público do curso, como
    a reclassificação pendente da J2b-3.

### J8. Entrega da Jornada para a coordenação

- Guia de operação: [`docs/operations/jornada-compartilhada.md`](../../operations/jornada-compartilhada.md)
  (deploys e migrations na ordem, inventário e equivalências, publicação, prévia, aplicação e
  reversão da conversão, pendências, como desfazer uma publicação, Escola).
- SHAs na `staging` local:
  - J1–J5 até `711960450`;
  - J6 até `d678a23b1`;
  - J7 e J8 no commit desta entrega.
- Migrations: Members 0239, 0241–0247, 0249–0259 e Auth 0054. A ordem de deploy obrigatória está
  no guia e na seção "Integração e deploy".
- Provas com banco real (Postgres local nesta frente, no CI pelos passos de `tests/db`):
  - conversão (J5);
  - distribuição e origem (J4, J6, J7);
  - Jornada adulta, publicação (J3), Maestria e cursos ao vivo.
- **Pendente para a coordenação:**
  - a prova do caminho completo Auth → Gateway → Members → Família com serviços reais. A sessão
    regular do adulto passa pela autoridade de sessão do Auth, e a estrutura P1-02
    (`auth/tests/proposta/support/p102-stack.ts`) ainda não monta essa sessão nem o Gateway com
    JWT de usuário. As provas desta frente cobrem o Members com Postgres real e as rotas HTTP
    com dublês;
  - a J2b-3 (em espera) e os limites da J7.
- **Fica com a frente Família** (transição da comunidade adulta): a entrada sem filho, as telas, os
  endereços e o DNS, a comunicação e a retirada do app antigo.
- A Jornada fica **entregue para revisão**, sem aceite; o aceite é da coordenação. O Escola segue
  em cima dela.

### E1. Retirada de clínica, parceira, cortesia e código (commit local)

O `packages/institutions` passa a ser só das escolas. O nome técnico continua `institutions`.

- **Saiu do serviço `institutions`:**
  - a área de clínica e parceira (rotas, serviço, repositório e o `area.ts` do core);
  - a cortesia (rotas, serviço, ciclo, lock de sessão e as envs `KIDS_COMMUNITY_URL` e
    `COURTESY_CYCLE_INTERVAL_MS`);
  - o código de inscrição: consulta, criar a inscrição pelo código, opções, acompanhamento e as
    rotas internas do funil (`check`, `confirm` e `code-plan-eligibility`);
  - o plano da inscrição e o plano combinado (a tarefa do tipo `plano`);
  - o papel `profissional` nos convites novos;
  - criar clínica ou parceira e os modos `codigo`, `vagas` e `programa`. A escola nova contrata
    pela grade.
- **Saiu dos outros pacotes:**
  - core: o `area.ts` e as réguas da cortesia e do código que ninguém mais usa. Entram as listas
    do que se cria (`INSTITUTION_CREATABLE_KINDS`, `INSTITUTION_CREATABLE_CONTRACT_MODES`,
    `SCHOOL_STAFF_ROLES`). O `ageOnDay` mudou para o `index.ts`;
  - gateway: as rotas removidas, o consumidor `institutions` do `grant-manual` e as rotas que o
    `institutions` chamava;
  - members: o `journey-levels` e os pagantes do plano pelo código (`code-plan-payers`);
  - auth: a rota interna `/auth/internal/profiles/ages`;
  - funil: a inscrição pela instituição (`enroll-existing-plan`, conferência e confirmação), a
    elegibilidade ao plano pelo código lida no `institutions` e o termo
    `/termos/plano-pelo-codigo`.
- **Migrations do Institutions** (gerador oficial, em dois passos):
  - `0014_e1_sem_codigo_cortesia_e_plano`: apaga `courtesies`, `courtesy_counts`,
    `courtesy_grants` e `enrollment_plans`. Tira a chave estrangeira de `enrollments.code_id` e
    deixa a coluna aceitar nulo;
  - `0015_e1_sem_tabela_de_codigos`: apaga `institution_codes`.
  - Num passo só, o `DROP TABLE ... CASCADE` levava a chave junto e o `DROP CONSTRAINT` gerado
    depois falhava. Por isso são duas.
- **Histórico que fica de propósito:**
  - as listas completas do core (tipos, modos, papéis e tipos de tarefa) e as vistas que leem
    linhas antigas;
  - a coluna `enrollments.code_id`, os CHECKs do plano em `assignments` e o
    `invitations_role_check` com `profissional`;
  - a lógica do mural para clínica e o texto da autorização da clínica;
  - a origem `institution-enrollment` no `CommerceOriginSchema` e a chave dela no funil. O funil
    recusa essa origem com 403;
  - o `listCodePlanPayerAccounts` do members, as constantes da cortesia que a tela Planos do Kids
    usa e os modelos de e-mail no seed do messaging.
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - todos os arquivos de teste do `institutions`, um a um;
  - `tests/db/isolation.test.ts` num banco novo do Postgres local: 33 de 33;
  - os testes tocados do core, gateway, members, auth, funil e Kids, também com o Postgres local
    nos de banco do funil e do members.
- **Limites:**
  - o serviço `institutions` só existe na staging. As migrations rodam no preDeploy enquanto a
    versão anterior ainda serve: até o container novo subir, as rotas antigas de código e cortesia
    falham e o ciclo da cortesia registra erro;
  - os dados de códigos, cortesias e planos da inscrição da staging se perdem. Não há volta;
  - ninguém compra mais o plano pelo código pela tela Planos: sem fonte da elegibilidade, a
    resposta é "não". Quem já tem o plano continua com ele. A oferta e a tela Planos do Kids
    ficam como estão até a etapa F;
  - o `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI;
  - o `packages/core/CLAUDE.md` ainda descreve o `area.ts` como histórico do lote 19.

**Revisão da E1 (correções e decisões):**

- Migration 0016 (custom): as inscrições que esperavam o pagamento ou a criança viram canceladas
  pela equipe. Sem a inscrição pelo código, elas não tinham mais como ser confirmadas e ficariam
  abertas para sempre. Quem pagou continua com o plano.
- A troca para o plano pelo código já guardada na tela Planos antes da E1 conclui sem conferir de
  novo a elegibilidade: a família agendou com a de então, e a renovação antiga já foi cancelada.
  Compra nova do plano pelo código continua recusada pela elegibilidade, que sem a inscrição pelo
  código é sempre "não". Por isso o `codePlanEligibility` não pode ser ligado em produção.
- O termo do plano pelo código (`/termos/plano-pelo-codigo`) volta a ser publicado. Quem tem o plano
  e a troca guardada seguem com o termo que aceitaram.
- O convite antigo de clínica, parceira ou profissional aparece como "não vale mais" (`ended`), e
  não como instituição pausada.
- **Deploy da E1 na staging (decisão consciente):** a 0014 e a 0015 apagam as tabelas de código,
  cortesia e plano no mesmo deploy que tira o código que as lia. Durante o preDeploy, a versão
  anterior ainda no ar erra nas rotas de inscrição e no ciclo da cortesia, e a volta para uma
  imagem anterior à E1 não sobe mais. Aceito porque o serviço só existe na staging, com dados de
  teste, e o plano manda remover essas tabelas. Na produção, o serviço sobe já com todas as
  migrations.
- Ficam sem chamador, até a E3: `endByInstitution` (a escola vai encerrar a matrícula pela turma). O
  `listCodePlanPayerAccounts` do Members fica porque o teste de bolsas (outra frente) o usa.


### E2. Unidade, ano letivo, turma, contrato, cobranças e implantação (commit local)

O serviço das escolas passa a guardar a unidade, o ano letivo, as turmas e quem dá aula nelas, o
contrato com as vagas, as bibliotecas, as cobranças e a implantação. As telas que isso serve são as
do canvas: G1, G2, G3, G4, G5, G6, G7 e P1. Nenhuma tela entra neste lote.

- **Core:**
  - `@sistemazero/core/institutions` ganha `school.ts`: as listas (situação do ano, turno, situação
    da turma, regra do Zappy, situação do contrato, bibliotecas, tipo e situação da cobrança, tipo
    do passo), as réguas dos nomes, o aviso de 90 dias, a regra do Zappy que vale por ano escolar e
    as vistas do Admin e do app Escola. Roda no navegador, sem zod.
  - `InstitutionView` ganha `unitName`; `InvitationPublicView` ganha `unitName` opcional (G1).
  - O preço segue em `@sistemazero/core/school-pricing`, a mesma função no Admin e no app.
- **Migrations do Institutions** (gerador oficial):
  - `0017_e2_escola_unidade_turma_contrato` (gerada): `institutions.unit_name` e as tabelas
    `school_years`, `classes`, `class_teachers`, `contracts`, `contract_modules`, `charges` e
    `implantation_steps`;
  - `0018_e2_escola_rls` (custom): FORCE e as duas políticas em cada tabela nova. A escola lê tudo
    o que é dela. Ela grava só o ano letivo, as turmas e quem dá aula (`class_teachers` com
    `DELETE`, para tirar). Contrato, bibliotecas, cobranças e implantação são gravados só pela
    equipe do Sistema Zero. O espaço não muda `unit_name`.
- **As tabelas e as regras do banco:**
  - `school_years`: nome único por escola, no máximo um em andamento (único parcial), fim depois do
    começo.
  - `classes`: sempre num ano letivo da mesma escola (FK composta), nome único no ano, de 1 a 40
    alunos, turno (manhã, tarde, integral, noite), regra do Zappy só no ensino médio, `ended_at` só
    na encerrada.
  - `class_teachers`: chave (turma, pessoa) e FK composta para a turma da mesma escola.
  - `contracts`: de 20 a 5.000 vagas, de 1 a 4 professores, as faixas congeladas em jsonb (conferidas
    com `schoolPriceBandsRefusal` no serviço), a implantação em centavos, vigência e aviso. No máximo
    um contrato em vigor (ativo ou em aviso) por escola (único parcial). Em aviso, sempre com o aviso
    e o fim.
  - `contract_modules`: uma linha por biblioteca no contrato (hoje só `biblioteca_escolar`), todas as
    turmas ou a lista delas.
  - `charges`: mês `AAAA-MM`, vagas só na mensalidade, valor, vencimento (`due_on`), situação, texto
    do Pix, chave do arquivo da nota e a data do pagamento só na paga. Uma cobrança não cancelada por
    contrato, tipo e mês; uma implantação não cancelada por contrato.
  - `implantation_steps`: passo ou encontro, título, explicação (`detail`), data marcada, feito e
    ordem.
- **O que a equipe faz (Admin, `InstitutionSchoolAdminService`):**
  - o contrato: rascunho com as faixas do dia (ou as negociadas), descartar o rascunho, ativar,
    mudar, dar o aviso (o fim fica 90 dias depois, sem passar do fim combinado e nunca antes do
    começo) e encerrar o que está em vigor. Em vigor, só mudam as vagas, os professores e o fim (em
    aviso, nem o fim). As vagas nunca ficam abaixo dos alunos com matrícula ativa, e o limite de
    professores nunca abaixo dos convidados e aceitos, conferido com a linha do contrato travada;
  - a Biblioteca Escolar com as turmas cobertas (só turmas da própria escola);
  - a cobrança do mês: o valor sai das faixas congeladas e das vagas do contrato na hora de cobrar,
    só num mês da vigência, também depois de encerrado. A implantação usa o valor do contrato, uma
    vez. O rascunho nunca é cobrado. O texto do Pix e a chave da nota são gravados à mão; pagar e
    cancelar;
  - os passos e os encontros: criar, mudar, marcar feito e apagar;
  - o nome da unidade, pelo `PATCH /:id` de sempre (`unitName`).
- **O que a escola faz (espaço, `InstitutionSchoolService`):**
  - quem age vem dos vínculos de escola do cabeçalho (`schoolActor`, todos os papéis daquela
    escola). A cada pedido, o serviço confere no banco os convites aceitos da pessoa e vale o papel
    mais alto que ainda tem convite aceito. Nas escritas, confere ainda no auth os papéis de
    organizar. Escola pausada ou encerrada lê, mas não muda;
  - a gestão lê a unidade, o contrato em vigor com as contas do G5 (vagas usadas e livres, os
    professores, o preço do mês), as cobranças (o Pix só em aberto; a nota só diz se existe) e a
    implantação;
  - a gestão e a coordenação montam o ano letivo (encerrar o ano encerra as turmas dele), as turmas
    (criar, mudar, encerrar) e quem dá aula (professor ou coordenação desta escola);
  - o professor lê as turmas em que dá aula (P1), com o ano escolar, o turno e os alunos.
- **O limite de 4 professores:**
  - no convite: o `InstitutionPeopleService` recusa o convite de professor quando a escola já tem
    os que cabem (convites enviados, também os vencidos, e aceitos), com 409 `TEACHER_LIMIT`. A conta
    e a gravação saem na mesma transação, com uma trava por escola (dois convites ao mesmo tempo não
    passam do limite);
  - nas turmas: as pessoas distintas com convite de professor aceito que dão aula não passam do
    limite do contrato, com a mesma trava;
  - o limite é o do contrato em vigor; sem contrato em vigor, 4.
- **Rotas do serviço:**
  - equipe, prefixo `/institutions/admin/institutions/:id`: `GET /school`, `POST /contracts`,
    `PATCH` e `DELETE /contracts/:contractId` (o `DELETE` descarta o rascunho),
    `POST /contracts/:contractId/activate`, `/notice` e `/end`,
    `PUT /contracts/:contractId/modules`, `POST /contracts/:contractId/charges`,
    `PATCH /charges/:chargeId`, `POST /charges/:chargeId/paid` e `/cancel`,
    `POST /contracts/:contractId/steps`, `PATCH /steps/:stepId` e `DELETE /steps/:stepId`. Leitura
    da equipe, escrita só admin;
  - escola, prefixo `/institutions/space/:institutionId/school`: `GET ''`, `GET /contract`,
    `GET /charges`, `GET /implantation`, `GET /years`, `POST /years`, `PATCH /years/:yearId`,
    `GET /classes?yearId=`, `POST /classes`, `PATCH /classes/:classId`,
    `POST /classes/:classId/close`, `PUT` e `DELETE /classes/:classId/teachers/:userId` e
    `GET /my-classes`;
  - erros novos: 400 `SCHOOL_INVALID`, 404 `SCHOOL_NOT_FOUND`, 409 `SCHOOL_CONFLICT`, 409
    `TEACHER_LIMIT` e 409 `INSTITUTION_UNAVAILABLE` (escola pausada).
- **Borda:** as 29 rotas entram no `institutions-routes.ts`. As da equipe usam os papéis de
  `TEAM_ROLES` e `TEAM_ADMIN_ROLES`, com trilha nas escritas. As do espaço pedem conta ativa e
  deixam o vínculo para o serviço. O Kids não alcança nenhuma.
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - `institutions`: todos os arquivos de teste, um a um. Os novos: `institution-school-admin.service`
    (9), `institution-school.service` (10) e `school-routes` (6), mais os casos novos de pessoas,
    Admin e journal;
  - `tests/db/isolation.test.ts` em dois bancos novos do Postgres local: 39 de 39 nas duas vezes.
    As sete tabelas estão na lista `TABLES` e na semente. B não lê, não grava e não muda nada de A,
    caminho por caminho. O espaço não grava contrato, biblioteca, cobrança nem passo, nem os
    próprios. Há os CHECKs, os únicos e as FKs compostas, os dois convites ao mesmo tempo com a
    trava de verdade, o fluxo inteiro com o SQL de verdade e a prova por mutação das cobranças;
  - core: `institution-school` (6) e os de instituições e preço; gateway: `institutions-config`
    (34) e `route-registry` (41);
  - Biome nos arquivos mexidos.
- **Limites:**
  - a vaga usada conta as inscrições confirmadas e os alunos por turma ficam em 0. A matrícula na
    turma chega no E3 (costura em `seatsUsed` e `studentsByClass`);
  - a coordenação não vê o contrato nem as cobranças, como diz o G6. O professor lê a unidade sem as
    vagas e a equipe;
  - o convite vencido e não cancelado ocupa o lugar de professor, como no único dos convites abertos;
  - a coordenação pode dar aula numa turma e não conta no limite. Quem sai da equipe fica na turma
    como inativo e deixa de contar;
  - os convites continuam pela equipe do Sistema Zero. A turma escolhida no convite (G6) não é
    guardada: a turma é escolhida depois do aceite;
  - a Biblioteca Escolar só marca as turmas cobertas. O valor dela no contrato ainda não existe, e a
    cobrança é só da mensalidade e da implantação;
  - "Quem acompanha" a implantação (G2) e o contrato assinado para baixar (G5) não têm campo;
  - da nota fiscal, o E2 guarda só a chave do arquivo. O envio e o link de baixar são do Admin (G) e
    do app (A);
  - fora do pedido, entraram `charges.due_on` (vencimento, padrão dia 10 ou hoje se o dia 10 já
    passou, que o G3 e o G5 mostram),
    `implantation_steps.detail` (a linha de explicação do G2) e `classes.ended_at`. O único da
    cobrança do mês vale só para as não canceladas, para dar para refazer uma cobrança cancelada;
  - o aviso põe o fim em aviso + 90 dias. Se o fim combinado vem antes, fica o combinado. Nunca
    antes do começo do contrato;
  - encerrar o ano letivo encerra as turmas ativas dele. A exportação e o apagar em 90 dias são do
    E3;
  - no médio, sem escolha, a regra do Zappy é "quando o professor liga". O uso da regra é do E6;
  - com mais de um vínculo na escola, vale o papel mais alto que ainda tem o convite aceito no banco
    (nas escritas, também em vigor no auth);
  - o `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI.
- **Revisão da E2 (correções):**
  - ativar, mudar, dar o aviso e encerrar o contrato travam a linha dele (`select ... for update`)
    e decidem com os valores de agora. A conta das vagas e dos professores usa a linha travada, não
    a leitura de antes;
  - os tetos do preço ficam no core (`SCHOOL_MAX_UNIT_CENTS`, R$ 10.000,00 por vaga;
    `SCHOOL_MAX_IMPLANTATION_CENTS`, R$ 100.000,00; `SCHOOL_MAX_CHARGE_CENTS`, o `integer` do banco).
    O contrato cujo total do mês passaria disso é recusado com 400. A cobrança acima do teto dá 409
    e nada é gravado;
  - o rascunho não se encerra mais: ele se descarta (`DELETE /contracts/:contractId`, só admin),
    e o contrato some com as bibliotecas e os passos. Assim, encerrado sempre quer dizer que esteve
    em vigor. O encerrado ainda cobra os meses entre o começo e o fim e a implantação;
  - criar turma trava o ano letivo (`for share`) e encerrar o ano trava a linha (`for update`). Pôr
    e tirar quem dá aula travam a turma. A turma criada enquanto o ano é encerrado espera e é
    recusada;
  - o aviso não estica mais o fim combinado;
  - o vencimento padrão (implantação e mensalidade) é o dia 10 ou hoje, o que vier depois. A
    cobrança nunca nasce vencida;
  - a data e hora do pagamento e do encontro precisam do fuso (`Z` ou `-03:00`). Sem ele, 400 com
    a frase;
  - todos os papéis de escola do cabeçalho vão à conferência do banco. Quem perdeu a coordenação e
    segue professora entra como professora, sem o 403 de quem saiu;
  - nenhuma migration. Provas: os testes de serviço, rotas, core e gateway, um arquivo por vez, e a
    bateria do Postgres com as corridas de verdade (42 de 42).

### E3. Matrícula na turma e importação de alunos (commit local)

A escola põe os alunos nas turmas pela planilha da secretaria, vê a lista dos alunos, abre o acesso,
encerra a matrícula, muda o aluno de turma e fecha o ano. As telas que isso serve são as do canvas:
G7 Turmas, G8 Importar alunos e G9 Alunos e famílias. Nenhuma tela entra neste lote.

- **Decisão: tabela nova para a matrícula.** A `enrollments` antiga é a inscrição da família pelo
  código: a conta, a criança e o texto da autorização são obrigatórios, e as tarefas antigas apontam
  para ela. A matrícula do aluno na turma mora em `class_enrollments`. A `enrollments` fica como
  histórico e não conta mais nas vagas.
- **Core** (`@sistemazero/core/institutions`, roda no navegador, sem zod):
  - `school-students.ts`: as situações da matrícula (`solicitada`, `ativa`, `encerrada`), os
    motivos do fim (`saiu_da_escola`, `mudou_de_turma`, `fim_do_ano`, `equipe`), os 90 dias
    (`schoolRecordsDeleteAfter`), as situações do cadastro (`nova`, `matriculada`, `arquivada`) e
    da planilha (`previa`, `aplicada`, `descartada`), os resultados de cada linha e as vistas
    (`SchoolSeatsView`, `SchoolStudentView`, `SchoolImportBatchView`);
  - `school-import.ts`: a leitura da planilha (`parseSchoolImportCsv`), a chave estável, o nome da
    turma comparado sem acento (`schoolClassMatchKey`) e a planilha que a escola baixa
    (`formatSchoolCsv`, que neutraliza fórmula).
- **A planilha que vale:** CSV em UTF-8, separado por `;` ou `,`, com a linha dos títulos. Colunas:
  nome, turma e nascimento (obrigatórias), e-mail do responsável e matrícula (opcionais). Cada coluna
  vale pelo título inteiro, de uma lista fixa (os nomes aceitos estão na revisão, no fim desta
  seção). As outras colunas são ignoradas e a prévia diz quais. O nascimento é `dd/mm/aaaa` (também com hora zerada ou
  `aaaa-mm-dd`), com a idade entre 2 e 25 anos. Até 500 alunos e 200 mil caracteres por planilha.
  Aspas, aspas dobradas, quebra de linha dentro das aspas, BOM e CRLF são lidos.
- **A chave estável:** o número de matrícula da secretaria quando a planilha traz (`ra:12345`, sem
  zeros à esquerda); sem ele, o nome sem acento e o nascimento (`nome:ana clara|2016-03-14`). A
  turma fica fora da chave de propósito: o aluno que muda de turma ou de ano continua o mesmo. O
  cadastro guarda também a chave do nome (`name_key`): a planilha com o número acha o aluno
  cadastrado antes sem ele e, quando o aluno volta para uma turma por essa planilha, o cadastro passa
  a usar o número. Dois números diferentes com o mesmo nome e nascimento são dois alunos.
- **Migrations do Institutions** (gerador oficial):
  - `0019_e3_matricula_importacao` (gerada): as tabelas `import_batches`, `learner_registrations` e
    `class_enrollments`;
  - `0020_e3_matricula_rls` (custom): FORCE e as duas políticas em cada tabela. A escola lê e grava
    as três (`SELECT, INSERT, UPDATE`), só as linhas dela. Nunca apaga.
- **As tabelas e as regras do banco:**
  - `import_batches`: o ano letivo da mesma escola (FK composta), a situação, o nome do arquivo, até
    500 linhas, `rows` (jsonb com a linha, o resultado e a frase) e `applied_at` só na salva;
  - `learner_registrations`: um cadastro por chave estável em cada escola (único), nome de 3 a 120
    caracteres, nascimento, a turma como veio e a achada (FK composta), o e-mail em minúsculas, a
    planilha de onde veio (FK composta) e a situação;
  - `class_enrollments`: a turma e o cadastro da mesma escola (FKs compostas), `profile_id` (fica
    nulo até o E5), a situação, `started_at`, `activated_at` (obrigatório na ativa), `ended_at` e
    `ended_reason` só na encerrada (cada um conferido sozinho) e `delete_after` só na encerrada. No
    máximo uma matrícula aberta por aluno (único parcial).
- **As vagas:**
  - a vaga é de um aluno com matrícula ativa (G5): `seatsUsed` conta as ativas;
  - a solicitada guarda o lugar: matricular (salvar a planilha) cabe só se ativas mais solicitadas
    ficam dentro das vagas; ativar cabe só se as ativas ficam dentro das vagas;
  - encerrar libera a vaga na hora;
  - a unidade e o contrato do G5 mostram `used`, `reserved` e `free`; o Admin mostra as ativas;
  - o contrato nunca baixa para menos que as ativas mais as solicitadas, com a trava das vagas (na
    revisão; antes, só as ativas).
- **A turma:** até quantos alunos cabem conta as matrículas abertas. Baixar o limite da turma passa
  pela trava das vagas. A turma com matrícula aberta não se encerra (os alunos mudam de turma ou
  saem antes; no fim do ano, encerrar o ano encerra tudo).
- **A planilha (G8):**
  - enviar grava a prévia: cada linha com o resultado (`ok`, `erro`, `duplicada`, `ja_existe`,
    `turma_nao_existe`, `turma_cheia`, `sem_vaga`), a frase e as vagas depois de salvar. Nada entra
    ainda. Sem dizer o ano, vale o em andamento;
  - a turma é achada pelo nome exato; senão sem acento, sem `º` e sem "ano" ("5º B" acha "5º ano
    B"). Duas turmas que empatam dão erro na linha;
  - salvar decide cada linha de novo com o banco de agora, com as travas, e para cada linha que entra
    cria o cadastro (ou volta o que já existia) e a matrícula `solicitada`. A turma criada depois da
    prévia já vale;
  - salvar de novo devolve a mesma planilha. A mesma planilha enviada de novo diz "já está na
    escola". Nada duplica;
  - descartar não grava nada. Salvar e descartar tiram das linhas o nome, a turma, o nascimento e o
    e-mail (ficam a linha, o resultado e os ids).
- **Os alunos e a matrícula (G9 e G7):**
  - a lista mostra cada aluno com a matrícula de agora (a aberta ou, sem ela, a última) e a turma,
    com o filtro da turma e da situação, e as contagens;
  - ativar abre o acesso da solicitada (até o E5, quem ativa é a gestão ou a coordenação);
  - encerrar marca `saiu_da_escola`, libera a vaga e arquiva o cadastro sem outra matrícula aberta;
  - mudar de turma encerra a matrícula de agora com `mudou_de_turma` e abre outra na turma nova com
    a mesma situação (a ativa continua com a vaga). O cadastro passa a apontar a turma nova. Vale
    também para uma turma do ano seguinte, na virada;
  - toda matrícula encerrada ganha `delete_after` 90 dias depois do dia do fim (dia de São Paulo);
  - encerrar o ano letivo encerra as turmas e as matrículas abertas delas com `fim_do_ano` e arquiva
    os cadastros sem matrícula aberta;
  - a planilha das turmas do ano (CSV) é uma leitura: a escola baixa antes de encerrar o ano e, nos
    90 dias, também depois.
- **As travas** (para as corridas não passarem dos limites e não se travarem):
  - uma trava de transação por escola para as vagas (`institutions:seats:<id>`): salvar a planilha,
    ativar, mudar de turma e baixar o limite da turma. A mudança do contrato pega a dos professores e
    depois a das vagas;
  - salvar trava a planilha (`for update`), o ano (`for share`) e as turmas ativas do ano (`for
    share`): encerrar a turma ou o ano ao mesmo tempo espera;
  - mudar de turma trava a turma nova antes da matrícula e muda o cadastro por último, na mesma ordem
    de encerrar o ano (turmas, matrículas, cadastros). Na ordem contrária, as duas se travavam (prova
    na bateria);
  - encerrar a turma trava a linha dela (`for update`) antes de contar os alunos.
- **Rotas do serviço** (espaço, prefixo `/institutions/space/:institutionId/school`, só a gestão e a
  coordenação):
  - `POST /imports` `{fileName?, csv, schoolYearId?}` (201), `GET /imports/:batchId`,
    `POST /imports/:batchId/apply` e `/discard`;
  - `GET /students?classId=&status=&cursor=&limit=` (páginas de 200, até 500, com `nextCursor`);
  - `POST /enrollments/:enrollmentId/activate`, `/end` e `/move` `{classId}`;
  - `GET /years/:yearId/export` (CSV, `attachment`);
  - erros novos: 409 `SEATS_FULL` (as vagas do contrato) e 409 `CLASS_FULL` (a turma). Os outros são
    os do E2 (`SCHOOL_INVALID`, `SCHOOL_NOT_FOUND`, `SCHOOL_CONFLICT`, `INSTITUTION_UNAVAILABLE`);
  - o teto do corpo do serviço continua 16 KB (`MAX_REQUEST_BODY_BYTES`). Só a prévia da planilha
    aceita até 512 KB (na revisão; antes, o serviço inteiro aceitava 512 KB).
- **Borda:** as 9 rotas entram no `institutions-routes.ts` com o molde do espaço (conta ativa, sem
  papel na borda, trilha nas escritas). A prévia aceita até 512 KB e 20 s; salvar tem 30 s. As duas
  têm 10 pedidos por minuto. O Kids não alcança nenhuma.
- **Costuras para o E5 e o E6 (sem código novo):**
  - E5: o perfil provisório da escola chega pelo Auth com a matrícula como chave. Quando ele existir,
    o serviço grava `profile_id` e ativa a matrícula pelo mesmo caminho de `activate` (a trava das
    vagas e a conta são as mesmas). O bilhete, o crachá e a "família que já usa" (G8) são do E5;
  - E6: a vaga no Members (`profile_allocations`) acompanha ativar, encerrar e mudar de turma. A
    regra da vaga já está toda aqui; o E6 só espelha.
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - core: `institution-school-import` (13) e `institution-school` (6);
  - `institutions`: todos os arquivos de teste, um a um. Os novos: `institution-school-students.service`
    (11) e `students-routes` (3), mais os casos novos do journal e do E2;
  - `tests/db/isolation.test.ts` em bancos novos do Postgres local: 51 de 51. As três tabelas estão
    na `TABLES` e na semente. B não lê, não grava e não muda nada de A, nem pelo repositório; o espaço
    não apaga; os CHECKs, os únicos e as FKs compostas; o fluxo inteiro no SQL de verdade; as
    corridas com a trava de verdade (salvar duas vezes, o último lugar da turma, a última vaga do
    contrato, baixar as vagas no meio de uma ativação, salvar enquanto o ano é encerrado, mudar de
    turma enquanto o ano é encerrado) e a prova por mutação das matrículas;
  - provas por mutação feitas à mão e desfeitas: sem a trava das vagas na mudança do contrato, o
    caso de baixar as vagas reprova; com a ordem antiga de mudar de turma, o banco acusa a trava
    mútua (deadlock);
  - gateway: `institutions-config` (37) e `route-registry` (41);
  - Biome nos arquivos mexidos.
- **Limites:**
  - só CSV. O `.xlsx` não é lido neste lote: a secretaria salva como "CSV UTF-8";
  - o apagar em 90 dias só marca (`delete_after`). Nenhum ciclo apaga ainda; ele vem quando houver
    os registros da turma (tarefas e resultados, E4). A planilha das turmas ainda não leva tarefas
    nem resultados;
  - a prévia que ninguém salva nem descarta é descartada depois de 7 dias, sem os dados dos alunos
    (na revisão; antes, guardava os nomes para sempre);
  - "já está na escola" não muda o cadastro (o e-mail novo de uma linha que já existe não entra). O
    aluno que volta pela planilha ganha o e-mail novo, quando a linha traz. Quem volta achado pelo
    número ganha também o nome e o nascimento da planilha (na revisão);
  - o cadastro `nova` existe no vocabulário, mas a planilha sempre cria o cadastro já matriculado (a
    linha que não cabe fica de fora e entra quando a escola mandar a planilha de novo);
  - a "família que já usa o Sistema Zero", os irmãos na mesma família, o bilhete e o crachá do G8 e
    do G9 são do E5;
  - o cadastro avulso de um aluno (sem planilha) não existe neste lote;
  - o `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI.
- **Revisão da E3 (correções):**
  - duas linhas que acham o mesmo cadastro não entram as duas. Pode ser uma pelo número e outra pelo
    nome, ou dois números para o cadastro que não tinha número. A primeira que entra fica com ele; a
    outra sai `duplicada`, com a frase. Antes, a prévia mostrava as duas prontas e salvar dava 409;
  - cada coluna vale pelo título inteiro, de uma lista fixa (`SCHOOL_IMPORT_HEADER_NAMES`). A
    comparação ignora acento, maiúsculas, pontuação, `º` e `ª`. Parecido não vale mais: "Data da
    matrícula", "Situação da matrícula", "Local de nascimento", "Professor da turma" e "E-mail do
    aluno" são ignoradas. Dois títulos da mesma coluna recusam a planilha. Os nomes aceitos:
    - nome: nome, nome do aluno, nome da aluna, nome do estudante, nome completo, nome completo do
      aluno, nome completo da aluna, aluno, aluna, estudante;
    - turma: turma, turma do aluno, turma da aluna, classe, sala;
    - nascimento: nascimento, data de nascimento, data do nascimento, data nascimento, data de
      nasc., data nasc., dt. de nascimento, dt. nascimento, dt. nasc., nasc.;
    - e-mail do responsável (com ou sem hífen): e-mail, e-mail do responsável, e-mail da
      responsável, e-mail dos responsáveis, e-mail responsável, e-mail da família;
    - matrícula: matrícula, matrícula do aluno, número de matrícula, número da matrícula, nº (ou
      no.) de matrícula, nº (ou no.) da matrícula, RA, RA do aluno, registro, registro do aluno,
      código do aluno;
  - a chave do nome guarda letras e números de qualquer alfabeto (Ł, Ø, cirílico, hangul). Antes,
    só sobrava a-z e 0-9, e nomes diferentes podiam virar a mesma chave. O nome precisa ter pelo
    menos 2 letras;
  - o nome (3 a 120) e a turma (até 40) contam caracteres como o `char_length` do banco. O corte da
    linha com erro também conta caracteres e não parte uma letra ao meio;
  - as vagas do contrato nunca ficam abaixo das ativas mais as solicitadas, ao mudar e ao ativar o
    contrato, na linha travada. A frase diz "matrícula ativa ou esperando o acesso";
  - salvar com o aluno achado pelo número atualiza o nome, o nascimento e a chave do nome. A frase
    da linha na prévia avisa. Achado pelo nome e nascimento, os dados ficam;
  - mudar de turma muda também `class_id` e `class_name` do cadastro, na mesma transação, depois da
    matrícula;
  - a lista dos alunos vem em páginas, em ordem de nome e id: `limit` (200 sem dizer, até 500) e
    `cursor` (o `nextCursor` da página anterior). O cursor torto ou o `limit` fora da régua dão 400
    `SCHOOL_INVALID` com a frase. Antes, a lista parava em 5.000 sem avisar;
  - a prévia com mais de 7 dias (`SCHOOL_IMPORT_PREVIEW_DAYS`) vira `descartada` e perde os dados
    dos alunos, como no descartar. Cada pedido da planilha da escola faz isso nas prévias dela. A
    volta do ciclo da tarefa faz em todas as escolas, pela porta da equipe (`expireStalePreviews`).
    A prévia travada por quem salva agora fica para a próxima vez (`skip locked`). Com
    `ASSIGNMENT_CYCLE_INTERVAL_MS=0`, sobra o descarte a cada pedido;
  - o teto do corpo do serviço volta a 16 KB. Só `POST …/school/imports` aceita 512 KB
    (`SCHOOL_IMPORT_MAX_BODY_BYTES`). O `onParse` conta os bytes do corpo e responde 413
    `PAYLOAD_TOO_LARGE`, também sem `content-length`. O Bun.serve aceita até 512 KB. A borda não
    mudou;
  - na bateria, a corrida da última vaga grava o contrato abaixo das matrículas direto no banco
    (dado de antes da regra), porque o serviço não deixa mais baixar;
  - nenhuma migration. Provas locais, um arquivo por vez: core `institution-school-import` (16);
    `institutions` todos os arquivos (`institution-school-students.service` 16, `students-routes`
    5, `env` 10); a bateria do Postgres em bancos novos, 53 de 53 (o cadastro repetido, o número
    que corrige, a turma do cadastro, as vagas com as solicitadas, as páginas e a prévia vencida,
    com o `skip locked`). Cada correção tem a prova por mutação feita à mão e desfeita.

### E4. Atividade da escola, recados e aula em sala (commit local)

A professora atribui à turma uma aula da Jornada ou uma atividade da Biblioteca Escolar, com a
instrução e o prazo. Cada aluno recebe a sua versão. A professora e o aluno trocam recados por
atividade, e a família lê. A aula em sala liga a janela do Zappy do 6º ao 9º ano. As telas que isso
serve são as do canvas: P3, P5, P6, P7, P8, K3 e K4. Nenhuma tela entra neste lote.

- **Decisão: a atividade é a tarefa que já existia.** A linha de `assignments` com `class_id` é a
  atividade da turma. As situações são as da tarefa: `rascunho`, `ativa` (a aberta, depois de
  atribuir) e `encerrada`. A tarefa antiga (lote 18, a inscrição pelo código) fica como histórico e
  continua no serviço dela, que agora só lê as linhas sem turma. O plano combinado continua só como
  histórico.
- **Decisão: quem recebe mora numa tabela nova.** A `assignment_recipients` antiga tem o perfil na
  chave e aponta para a inscrição da família. O aluno da escola só tem perfil no E5. Quem recebe a
  atividade é a matrícula na turma (`assignment_students`).
- **Core** (`@sistemazero/core/institutions`, `school-activities.ts`, roda no navegador, sem zod):
  - o conteúdo (`jornada_aula`, `biblioteca_atividade`), para quem (`turma`, `alunos`), os tetos (a
    instrução e o recado com até 2.000 caracteres, as páginas) e a régua do texto
    (`normalizeSchoolText`: NFC, quebras de linha, sem caractere de controle, contado como o
    `char_length` do banco);
  - a biblioteca do contrato pelo slug do Members (`biblioteca_escolar` cobre `biblioteca-escolar`);
  - a aula em sala e a janela do Zappy: `schoolSessionOpen`, `schoolZappyWindowAllowed` (só a regra
    "quando o professor liga") e `schoolZappyOn` (livre, sempre; desligada, nunca; na aula, só com a
    aula aberta e a janela ligada);
  - a situação de cada aluno no resultado, sempre com a frase (`SCHOOL_ACTIVITY_PROGRESS_LABELS`);
  - o fio com o Members (os pedidos e as respostas do conteúdo e das tentativas) e as vistas.
- **Migrations do Institutions** (gerador oficial):
  - `0021_e4_atividade_da_turma` (gerada): as colunas da atividade em `assignments` (`class_id`, o
    conteúdo e a revisão, para quem, os escolhidos do rascunho, a versão da instrução, "pode
    continuar em casa"), as seis colunas do retrato do conjunto aceitando nulo, os CHECKs que separam
    a tarefa antiga da atividade e o único `(id, institution_id)` de `class_enrollments`;
  - `0022_e4_atividades_recados_aula` (gerada): `assignment_students`, `assignment_instructions`,
    `assignment_threads`, `assignment_messages` e `class_sessions`;
  - `0023_e4_atividades_rls` (custom): FORCE e as duas políticas em cada tabela nova. A escola lê e
    grava só as linhas dela e nunca apaga. Nos recados, ela só muda as duas colunas de leitura. A
    instrução e a conversa só se acrescentam;
  - são duas geradas porque a FK composta de quem recebe precisa do único da matrícula antes.
- **As tabelas e as regras do banco:**
  - `assignments` (a atividade): a turma da mesma escola (FK composta); o conteúdo inteiro, para quem
    e nada do conjunto; o plano combinado não vira atividade; os escolhidos só no rascunho, até 40;
  - `assignment_students`: uma linha por atividade e matrícula, com a revisão do conteúdo e a versão
    da instrução de quando recebeu, a última versão que o aluno abriu (sempre com a data da primeira
    abertura) e se entrou depois. FKs compostas para a atividade e a matrícula da mesma escola;
  - `assignment_instructions`: cada versão da instrução (de 1 em diante, sem repetir, até 2.000
    caracteres), com quem escreveu;
  - `assignment_threads`: uma conversa por atividade e aluno, só com quem recebeu (FK composta para
    `assignment_students`);
  - `assignment_messages`: o recado da professora ou do aluno, de 1 a 2.000 caracteres. A leitura do
    aluno só no recado da professora, e a da professora só no do aluno;
  - `class_sessions`: a aula em sala da turma da mesma escola, no máximo uma aberta por turma (único
    parcial), até 4 horas no banco, a atividade da turma opcional e a janela do Zappy desligada no
    fim (CHECK).
- **A atividade (P3 e P5):**
  - quem age: a professora da turma (`class_teachers`), a gestão e a coordenação. Escrever numa turma
    que não é dela dá 403; ler a atividade de outra turma dá 404;
  - criar guarda o rascunho; com `open: true`, já atribui. O mesmo `requestId` devolve a mesma;
  - o conteúdo é lido no Members antes da transação. A aula só da Jornada; a atividade só da
    Biblioteca Escolar e só nas turmas que o contrato em vigor cobre ("Turma sem biblioteca atribui só
    as aulas da Jornada"). Fora do ar: 409 `SCHOOL_CONTENT_UNAVAILABLE`. Sem a aula: 404. Members
    fora: 502;
  - atribuir lê o conteúdo de novo e prende a revisão publicada de agora. Recebem os alunos com a
    matrícula ativa da turma (ou os escolhidos que continuam ativos). A turma sem aluno ativo também
    abre;
  - depois de atribuir, só mudam a instrução, o prazo e o "pode continuar em casa". Trocar a atividade
    dá 409 com a frase do canvas ("crie uma nova; esta continua guardada");
  - encerrar fecha a aberta; no rascunho, descarta. Repetir devolve a mesma.
- **A versão por aluno e quem entra depois:**
  - cada instrução nova é uma versão nova; a mesma instrução não cria versão. Quem recebeu guarda a
    versão de quando recebeu; o aluno sempre vê a de agora quando abre, e a versão vista fica guardada;
  - quem ganha o acesso ou entra na turma depois aparece em `joiners` (só na turma toda e na aberta).
    Recebe só quando a professora confirma (`POST …/students`), com a revisão presa e a versão de
    agora.
- **O resultado (P7):** em páginas por nome (40 sem dizer, até 60), uma leitura do Members por página,
  depois da transação. A aula da Jornada pelas evidências da aula (`/members/internal/lesson-evidence`);
  a biblioteca pela tentativa mais nova com a origem `institution_assignment` desta atividade. Sem
  perfil: "Ainda sem acesso". Members fora: `progressUnavailable`, sem situação inventada. Mostra o que
  o aluno fez, não é nota.
- **Os recados (P8, K4):** a professora escreve na aberta e na encerrada; o aluno, só na aberta. Ler a
  conversa não marca nada; `POST …/read` marca os recados do aluno como lidos pela professora. Abrir a
  conversa no aluno marca os da professora. A família só lê.
- **A aula em sala (P6):** a professora começa a aula na turma (50 minutos sem dizer, de 10 minutos
  até o teto do env `CLASS_SESSION_MAX_MINUTES`, 120). A janela do Zappy só onde a regra da turma é
  "quando o professor liga" (do 6º ao 9º e no médio que escolheu assim). Ela liga e desliga durante a
  aula e desliga sozinha no fim: ao encerrar ou quando chega o fim marcado. A aula que passou do fim
  sem ninguém encerrar fecha no fim marcado quando a próxima começa.
- **As travas:** a turma (`share`) antes da atividade ou da aula (`update`), em todos os caminhos.
  Duas aberturas da aula ao mesmo tempo na mesma turma: uma abre, a outra recebe 409 (o único
  parcial, provado na bateria).
- **Rotas do serviço** (espaço, prefixo `/institutions/space/:institutionId/school`):
  - `GET /activities?classId=&state=&cursor=&limit=` (`abertas`, `rascunhos` ou `encerradas`),
    `POST /activities` (201; 200 com o mesmo `requestId`), `GET` e `PATCH /activities/:activityId`,
    `POST /activities/:activityId/open`, `/close` e `/students` `{enrollmentIds}`;
  - `GET /activities/:activityId/results?cursor=&limit=`;
  - `GET /activities/:activityId/threads/:enrollmentId?cursor=&limit=`, `POST …/messages` `{body}`
    (201) e `POST …/read`;
  - `GET` e `POST /classes/:classId/session` (201), `PATCH /sessions/:sessionId` `{zappyWindow}` e
    `POST /sessions/:sessionId/close`;
  - fora do espaço: `POST /institutions/internal/class-sessions/status` `{institutionId, classId}` ou
    `{institutionId, profileId}` (só o consumidor `members`, com o token interno) e
    `GET /institutions/family/children/:profileId/school-messages` (a conta da família; o auth confere
    que o perfil é dela);
  - erro novo: 409 `SCHOOL_CONTENT_UNAVAILABLE`. Os outros são os do E2 e do E3.
- **Borda:** as 15 rotas do espaço, a interna (HMAC só do `members`) e a da família entram no
  `institutions-routes.ts`, mais as duas leituras do Members (`members-internal-school-content-*`, HMAC
  só do `institutions`, na lista do consumidor). Criar, mudar e atribuir têm 20 s; o resultado, 15 s;
  o recado, 60 por minuto. O Kids não alcança nenhuma.
- **Members:** duas rotas internas novas, só leitura (`school-content.routes.ts`):
  `POST /members/internal/school-content/resolve` (a aula da Jornada com a revisão publicada do curso,
  pela mesma régua da execução da Jornada, ou a atividade com a revisão de agora e o slug) e
  `POST /members/internal/school-content/attempts` (a tentativa mais nova de até 60 perfis com a origem
  da atividade daquela escola). Nenhuma migration do Members: a origem `institution_assignment` já
  estava no CHECK de `activity_attempts`.
- **Costuras para o E5 e o E6 (o código já existe, sem rota):**
  - E5: as rotas do aluno chegam com a sessão do crachá. O serviço já tem `studentActivities` (a parte
    "Da escola" em Para fazer), `studentOpen` (a instrução de agora e a versão vista),
    `studentThread` e `studentSend`, todos pelo perfil do aluno na escola da sessão;
  - E6: o Members chama `POST /institutions/internal/class-sessions/status` para a regra do Zappy. A
    resposta traz a regra da turma, se há aula aberta e `zappyOn`. A tentativa com a origem
    `institution_assignment` leva `enrollmentId` = a matrícula na turma e `recipientId` = o `id` de
    `assignment_students`.
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - core: `institution-school-activities` (6);
  - `institutions`: todos os arquivos de teste, um a um. Os novos: `institution-school-activities.service`
    (16) e `activities-routes` (3), mais os casos novos de `gateway-client`, `env` e `migrations-journal`;
  - `tests/db/isolation.test.ts` em bancos novos do Postgres local: 59 de 59. As cinco tabelas estão na
    `TABLES` e na semente. B não lê, não grava e não muda nada de A, nem pelo repositório nem pela porta
    do sistema; o espaço não apaga e não muda o texto do recado, a instrução nem a conversa; os CHECKs,
    os únicos e as FKs compostas; o fluxo inteiro no SQL de verdade (a versão por aluno, quem entra
    depois, os recados, o resultado, a família, o cursor com microssegundos e a tarefa antiga sem ver a
    atividade); a aula em sala com as duas aberturas ao mesmo tempo; e a prova por mutação dos recados;
  - Members: `tests/integration/school-content.test.ts` (4) e `tests/db/school-content.test.ts` (3, num
    banco novo com as migrations oficiais);
  - gateway: `institutions-config` (40), `route-registry` (41) e `kids-access-policy` (24);
  - Biome nos arquivos mexidos.
- **Limites:**
  - nenhuma tela neste lote. As rotas do aluno chegam com o E5 (o perfil e a sessão do crachá); até
    lá, todo aluno aparece "Ainda sem acesso" no resultado;
  - o resultado é lido na hora, página por página, e não fica gravado. As contagens são da página. O
    "onde a turma mais trava", as habilidades e os testes do guia do P7 não existem ainda;
  - as evidências da aula são as da estrutura de agora, não as da revisão presa. A revisão presa da
    Jornada é a do curso inteiro (a régua da execução da Jornada);
  - a biblioteca vale pelo slug `biblioteca-escolar` no Members. Ela precisa existir publicada (o
    conteúdo é da equipe);
  - a mudança do prazo depois de atribuir não guarda o histórico (só a instrução tem versões). O fim do
    prazo não encerra a atividade sozinho;
  - "Marcar como concluída" (P8), a conferência antes de atribuir (tablet, guia, apoio de cada aluno,
    P5), quem está no tablet e quem está parado (P6), a fila de ajuda e o "Chamar a professora" (K3)
    ficam para o E5, o E6 e as telas;
  - o nome do aluno nos recados é o do cadastro da escola; o apelido do perfil chega no E5;
  - a família lê as 20 conversas mais novas, com os 50 recados mais novos de cada uma. Até o E5 a lista
    vem vazia (o perfil não existe);
  - o bloco "Tarefas" do Admin continua só com a tarefa antiga;
  - o `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI.
- **Revisão da E4 (correções):**
  - duas criações com o mesmo `requestId` ao mesmo tempo devolvem a mesma atividade. A segunda cai no
    único `assignments_request_uq`, relê numa transação nova e sai com `created: false`. Se o pedido é
    de uma tarefa antiga, a resposta é 409 com a frase;
  - a atividade da biblioteca só sai do ar com a retirada que bloqueia a execução
    (`blocks_execution = true`, a de segurança). A correção não tira do ar;
  - as leituras do Members (evidências, conteúdo e tentativas) esperam até 8 s, abaixo dos 10 s da
    borda. As outras chamadas seguem com os 5 s do `S2S_TIMEOUT_MS`. O Members lê as revisões das
    estruturas do curso numa consulta só;
  - o "Da escola" do aluno filtra quem recebeu no banco, antes do teto de 50;
  - com o Members fora, a linha do resultado sai "Sem informação agora" (`sem_leitura`), nunca "Não
    começou", e fica fora das contagens;
  - a aula da Jornada de curso sem as evidências da aula (não é Kids, das crianças, gravado) é
    recusada no Members com 409 e chega à escola como 409 `SCHOOL_CONTENT_UNAVAILABLE`;
  - a escola só muda as duas colunas da versão vista em `assignment_students`
    (`seen_instruction_version` e `first_opened_at`). A 0023 foi corrigida no lugar, porque ainda não
    saiu para nenhum ambiente;
  - provas: `institution-school-activities.service` (18), `gateway-client` (17), `activities-routes`
    (3), `migrations-journal` (7), o core (6), o Members `tests/integration/school-content.test.ts` (5)
    e `tests/db/isolation.test.ts` num banco novo (60 de 60). Os casos novos falham sem as correções.
    O `tests/db/school-content.test.ts` do Members (as duas retiradas, a Jornada ao vivo e as
    revisões numa consulta) não rodou aqui e fica com o CI.

### E5. O aluno da escola, o bilhete, o tablet e o crachá (commit local)

A escola importa o aluno e abre o acesso; o Auth cria o perfil provisório do aluno, sem conta. A
família faz o primeiro acesso com o bilhete. O aluno entra no tablet da escola com o crachá. As telas
que isso serve são as do canvas: G10 Bilhetes e crachás, G11 Tablets da escola, K1 Entrar com o
crachá, K6 Sair e F1 a F3. Nenhuma tela entra neste lote.

- **Decisão: o Auth é a fonte do perfil de cada aluno.** A tabela `institution_learner_profiles` liga
  a matrícula (o cadastro do serviço das escolas) ao perfil de agora. É a chave de idempotência da
  criação e muda só no resgate do bilhete. O serviço das escolas guarda o `profile_id` nas matrículas
  e corrige quando o aluno entra com outro perfil.
- **Core:**
  - `security/kids-session.ts`: a variante `KidsSessionClaim` `school` (`sessionId`, `deviceId`,
    `institutionId`, `badgeId`), lida de forma estrita, e o cabeçalho `x-auth-kids-institution-id`;
  - `institutions/school-access.ts`: o alfabeto dos códigos (sem 0, O, 1 e I), os tamanhos (bilhete 8,
    crachá 6, QR 32, tablet 7), os prazos (bilhete 30 dias, código do tablet 10 minutos, sessão parada
    10 minutos e no máximo 4 horas), o apelido do crachá ("Bruno T.") e o fio com o Auth.
- **Migration do Auth** `0055_e5_escola_acesso` (gerada):
  - `profiles.account_user_id` aceita NULL só com a guarda `institutional_provisional` (CHECK
    `profiles_owner_custody_ck`);
  - `institution_learner_profiles`: um perfil por matrícula, um aluno por perfil em cada escola
    (único), o provisório guardado, o modo do resgate só com quem ligou e quando;
  - `institution_access_tickets`: hash do código, a escola e a turma do papel, geração (única por
    aluno), um aberto por aluno (único parcial), até 5 nascimentos errados (o 5º trava), 30 dias, o
    resgate só com quem, quando, o perfil e o modo;
  - `institution_devices` e `institution_device_codes`: o tablet com o hash do token (desligado apaga
    o hash), o nome e o lugar, a última entrada e a turma; o código de 10 minutos de uso único;
  - `institution_badges`: hashes do código e do QR, o apelido, a turma e a escola do papel, um em uso
    por aluno (único parcial), válido até o fim do último dia do ano letivo;
  - `institution_school_sessions`: uma aberta por tablet (único parcial), parada até 10 minutos e no
    máximo 4 horas, o motivo do fim.
  - Os CHECKs são escritos à prova de NULL (`is not null and`), porque NULL passa num CHECK.
- **Migration do Members** `0260_e5_tentativa_da_escola` (gerada): `activity_attempts.family_id` e
  `creator_account_id` nulos só na origem `institution_assignment` (CHECK
  `activity_attempts_owner_check`).
- **O perfil provisório** (`POST /auth/internal/school/profiles`): o serviço das escolas pede quando a
  matrícula fica ativa, com o cadastro como chave. Repetir devolve o mesmo perfil. O nome ou o
  nascimento corrigidos pela secretaria corrigem o provisório enquanto ele não tem família. O
  provisório nasce sem conta, pronto, com público e fala desligados. Nenhum leitor de perfil da
  família o enxerga (`ownedProfilePredicate`).
- **O bilhete:**
  - a escola emite por turma (até 40). Cada bilhete troca o anterior do aluno. Quem já fez o primeiro
    acesso volta "já feito", sem código. O bilhete leva o nome e o nascimento de agora do cadastro;
  - conferir (`POST /auth/school/tickets/check`): código e nascimento. Só então aparecem o nome, a
    turma e a escola;
  - resgatar (`POST /auth/school/tickets/redeem`): a família liga o perfil que já tem (precisa
    organizar as atividades dele; a matrícula passa para ele, o provisório é arquivado, sem somar, o
    crachá passa junto e a sessão aberta do provisório acaba) ou assume o provisório (vira perfil da
    conta, com a admissão Kids de sempre). Tudo numa transação. Repetir pelo mesmo adulto devolve o
    mesmo; outro adulto recebe "já usado";
  - só a sessão regular do Família resgata, com login de até 15 minutos. A sessão adulta do Kids e a
    do Escola não.
- **O tablet:** quem trabalha na escola gera o código (10 minutos, uso único; outro código cancela o
  anterior da mesma pessoa). O tablet troca o código pelo token do aparelho (guardado pelo app). A
  gestão e a coordenação veem a lista (pronto, sem uso, desligado) e desligam o tablet perdido. O
  próprio tablet também se desliga.
- **O crachá e a sessão:**
  - a escola imprime por turma; cada crachá troca o anterior e o antigo para na hora;
  - no tablet, o "É você?" (`POST /auth/school/badge`) mostra o apelido, a turma e a escola. "Sou eu"
    (`POST /auth/school/enter`) abre a sessão: um aluno por tablet e um tablet por aluno;
  - o token é da claim `school`, sem conta, com o perfil no `sub` e 10 minutos de prazo. O tablet
    renova com o token do aparelho (`/auth/school/session/renew`) enquanto há atividade, até 4 horas;
    sair (`/auth/school/session/exit`) encerra. Parado 10 minutos, a sessão vence no servidor também;
  - a borda confere a sessão no Auth a cada pedido: aberta, no prazo, o tablet da claim ativo e da
    escola, o crachá em uso, o perfil de agora do aluno e ativo. Encerrar a matrícula, reimprimir o
    crachá, desligar o tablet e ligar o perfil da família derrubam a sessão na hora;
  - até 10 crachás errados a cada 10 minutos em cada tablet (não por IP). Só a falha conta.
- **A borda** (`kidsMayAccess`): a sessão do crachá só alcança as quatro rotas do aluno no serviço das
  escolas (`/institutions/school-student/activities`, `…/:id/open`, `…/:id/thread` e
  `…/:id/messages`). A escola vem da claim (`x-auth-kids-institution-id`), nunca da URL.
- **O serviço das escolas:**
  - ativar pede o perfil ao Auth e grava o `profile_id`; encerrar pede o fim do bilhete, do crachá e
    da sessão;
  - espaço: `POST …/school/classes/:classId/tickets` e `/badges`, `GET …/school/devices`,
    `POST …/school/devices/codes` e `POST …/school/devices/:deviceId/revoke`;
  - aluno: as costuras do E4 (`studentActivities`, `studentOpen`, `studentThread` e `studentSend`)
    ganham rota. Quando o perfil da sessão ainda não está na matrícula, o serviço pergunta ao Auth e
    corrige a matrícula, uma vez por pedido.
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - core: `kids-session` (9) e `institution-school-access` (7);
  - Auth: `tests/unit/school-access` (11), `token-issuer` (8), `route-param-names` (2),
    `migration-safety` (3), `purge-expired` (2), `study-access-policy` (4), `session-app` (6),
    `guardian-session-carrier` (7), `profile-cohort` (4), `profile-adult-notice` (18),
    `institution-links` (13) e `tests/integration/http-server` (151);
  - Auth no Postgres local, cada arquivo num banco novo: `tests/db/school-access` (13 de 13: o CHECK
    da conta, a idempotência com corridas, a correção do cadastro, a reemissão, a trava do bilhete, as
    tentativas, os dois resgates, o resgate ao mesmo tempo, o tablet, o crachá, a sessão em cada fim
    e a borda HTTP das internas), `tests/db/study-access` (28) e `tests/db/repositories` (14);
  - Members: `tests/unit/migrations-journal` (3) e `tests/db/school-content` num banco novo (4 de 4,
    com o CHECK da tentativa da escola);
  - member-shell: `kids-study-bff` (24, a sessão do crachá não vira sessão nos apps);
  - institutions: `institution-school-access.service` (9), `school-student-routes` (3),
    `gateway-client` (19), `institution-school-students.service` (16),
    `institution-school-activities.service` (18), `students-routes` (5), `activities-routes` (3),
    `school-routes` (6), `env` (11) e `tests/db/isolation` num banco novo (61 de 61: o perfil entra só
    na matrícula aberta da escola certa);
  - gateway: `school-session` (7: a política caminho por caminho, a introspecção, o resolvedor, os
    cabeçalhos, os moldes e as colisões), `institutions-config` (40), `route-registry` (41),
    `kids-access-policy` (24), `kids-access-consertos` (8), `kids-jwt` (3), `claims-user-resolver`
    (14), `edge-auth-headers` (24), `institution-links-header` (5) e `session-app-header` (4);
  - Biome nos arquivos mexidos.
- **Limites:**
  - nenhuma tela neste lote (K1, K6, G10, G11 e F1 a F3 são das etapas A, K e F);
  - a aula da Jornada (Members) e o mural da escola (Hub) não abrem para a sessão do crachá: a borda
    só deixa as quatro rotas do aluno. Os dois serviços aprendem a sessão da escola no E6, com a fonte
    `institution_contract`;
  - ligar o perfil da família corrige a matrícula quando o aluno entra no tablet com ele (ou quando a
    escola ativa de novo). Até lá, o resultado da turma (P7) e a leitura da família ainda leem o
    provisório. O Família pode chamar a correção no F1 a F3;
  - assumir o provisório faz dele um perfil legado da conta (custódia NULL, a conta como dona), como
    os perfis de hoje. A família canônica da fase 1 segue com a coordenação;
  - o fim do ano letivo não revoga os crachás no Auth: eles vencem no fim do último dia do ano.
    Encerrar a matrícula revoga na hora quando o Auth responde; senão fica no log, e as rotas do aluno
    já recusam a matrícula encerrada;
  - a exclusão física de uma conta que assumiu um perfil da escola é recusada pelo banco (FKs
    `restrict`); fica para a remoção adulta;
  - a borda tem teto alto por IP nas rotas do tablet (600 por minuto), porque a sala inteira usa a
    mesma internet. O limite que vale é o do Auth, por tablet;
  - o Members, o Hub, o Helpdesk e o Arquipélago não conhecem o contexto `school`; a borda não deixa a
    sessão chegar a eles. O member-shell recusa a sessão do crachá até o K1;
  - ninguém grava ainda a tentativa da escola sem conta no Members (o player da escola é do E6 e do K);
  - `profiles.account_user_id` passou a aceitar NULL: o `typecheck` dos pacotes e as suítes inteiras
    não rodaram aqui. Ficam com o CI;
  - assumir o provisório não consulta o teto do plano. Se o plano da família já está cheio quando ela
    assume, o modelo antigo do Members dá a esse filho o acesso pago do Kids da conta, porque o teto
    vale só na criação de perfis. Fecha com a alocação por perfil (a fonte `institution_contract` do
    E6, ou a reserva de acesso da coordenação);
  - a vaga da tentativa é reservada antes de conferir. Mais de 10 tablets preparados no mesmo
    instante, do mesmo IP, podem receber 429 num código certo enquanto as vagas não voltam;
  - revisão final: ligar o perfil da família só vale enquanto o provisório não tem trabalho da
    escola (`SCHOOL_PROVISIONAL_HAS_WORK`); com trabalho, a família usa o perfil da escola. Ver
    "Revisão final".
- **Revisão** (05/12/2026, por cima da E5c):
  - tentativas ao mesmo tempo: a vaga da tentativa é reservada no banco antes de conferir o código
    (`INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, contar e ler numa instrução só). Só o código
    errado gasta a vaga; o acerto e o que não é código errado a devolvem na mesma janela. Vale para o
    crachá por tablet, o bilhete por adulto e o código do tablet por IP. Os 5 nascimentos errados
    já contavam na linha travada do bilhete; agora há prova com 12 adultos ao mesmo tempo;
  - assumir o provisório não consulta o teto do plano: a família que só tem a escola (F7, teto 0)
    assume. Depois de assumido, o perfil que veio da escola conta no teto da família como qualquer
    outro filho da conta, com a matrícula em curso ou não. Não contar abriria mais acesso pago: a
    família assumiria o aluno e ainda criaria perfis próprios até o teto. A admissão desse perfil só
    prepara a Jornada no Members (`profile_admissions`): não abre reserva nem alocação da vaga da
    família;
  - `gatewayKidsContextFromHeaders` (core) lê `school` como contexto Kids (com a escola da claim).
    Nas rotas de perfil do Auth a sessão do crachá é recusada (`KIDS_CONTEXT_FORBIDDEN`): listar,
    criar, editar, arquivar, entrar e sair do perfil. Os outros leitores do cabeçalho (Members, Hub,
    Helpdesk, Arquipélago e o serviço das escolas) comparam com `student` ou `parent` e já recusavam
    qualquer outro valor;
  - o prazo de 2 segundos da guarda vale só em ligar o perfil da família e segue o relógio do
    serviço, também no fim do SQL;
  - fim da matrícula: o vínculo guarda `ended_at` (migration gerada `0056_e5_revisao_fim_da_matricula`).
    O provisório ainda sem família é arquivado. Ativar de novo a mesma matrícula (ou imprimir para
    ela) devolve o mesmo perfil, sem duplicar. Na purga do Auth, 90 dias depois do fim, o provisório
    que ficou sem conta perde o nome e o nascimento, e os bilhetes, os crachás e as sessões daquele
    aluno saem. O perfil e o vínculo ficam, porque o serviço das escolas guarda o `profile_id` nas
    matrículas. Quem volta depois disso recebe o mesmo perfil com o cadastro de agora;
  - o tablet vencido aparece como `vencido`, "Precisa preparar de novo", e não como pronto;
  - imprimir os escolhidos lê as matrículas pelo id (a turma e a situação ativa conferidas no banco),
    e não mais da primeira página da lista por nome. O aluno do fim do alfabeto de uma turma grande
    também imprime;
  - na impressão, os perfis que faltavam vão ao Auth 5 de cada vez. Um perfil que não veio, ou mais
    de 15 segundos nessa busca, param tudo antes de emitir qualquer código (502);
  - as rotas do aluno só perguntam ao Auth quando a matrícula do perfil não é achada (o 404 do
    serviço). A lista vazia de quem está matriculado não custa mais nenhuma consulta;
  - provas locais (um arquivo por vez, cada banco novo): Auth `tests/db/school-access` (23),
    `tests/db/repositories` (14), `tests/db/profile-admission.repository` (20),
    `tests/unit/school-access` (14), `purge-expired` (3), `migration-safety` (3),
    `migration-archive` (1) e `tests/integration/http-server` (151); core
    `guardian-session-carrier` (9) e `institution-school-access` (7); institutions
    `institution-school-access.service` (12), `school-student-routes` (4),
    `institution-school-activities.service` (18), `institution-school-students.service` (16) e
    `tests/db/isolation` (61). Cada teste novo falhou antes da correção (a correção desfeita na
    hora, e depois refeita). O `typecheck` e as suítes inteiras ficam com o CI. Os dois limites
    novos estão na lista de limites acima.

### E6. Vagas, licenças e regras no Members, no serviço das escolas e no member-shell (commit local)

O contrato da escola vira fonte de acesso no Members. Cada aluno com matrícula ativa ocupa uma vaga.
A professora ganha a Jornada do professor. O Zappy segue a regra do ano escolar. A aula ganha as
referências da BNCC, e a família decide o "Feita antes". Nenhuma tela do Escola entra neste lote (as
telas são das etapas A, K e F); o editor de aula do Admin ganha o campo da BNCC.

- **Vagas (Members).** O contrato em vigor é a fonte `institution_contract` com o id do contrato,
  beneficiária a escola e capacidade igual às vagas, com a Jornada no público Kids
  (`{kind:'journey', audience:'kids'}`). A Biblioteca Escolar mora numa fonte irmã (id derivado do
  contrato), com a concessão da biblioteca `biblioteca-escolar` no catálogo das instituições. As duas
  passam pela mesma porta da compra e da bolsa (`applyAccessSourceInTransaction`), com a fonte
  travada.
  - A vigência vai do começo do primeiro dia ao fim do último dia de São Paulo.
  - Repetir o mesmo contrato não abre revisão nova. Mudar as vagas, o fim ou a biblioteca abre uma.
  - A capacidade nunca fica abaixo das vagas já alocadas (o serviço das escolas já recusa baixar as
    vagas abaixo das matrículas).
  - O contrato encerrado revoga as duas fontes e encerra as vagas na mesma transação (causa
    `commercial_end`). Encerrado não volta.
  - A biblioteca tirada do contrato não revoga a fonte (fonte revogada não volta): as vagas dela saem
    pela conciliação das vagas.
- **A vaga de cada aluno** é uma alocação do perfil na fonte (`profile_allocations`). O pedido é o
  estado desejado: quem tem vaga agora (com a Biblioteca só nas turmas cobertas) e quem perdeu. Quem
  perdeu sai primeiro, então a troca do provisório pelo perfil da família cabe na mesma capacidade.
  Repetir não aloca de novo.
- **Rotas internas do Members** (só o consumidor HMAC `institutions`, token interno; senão 403):
  `PUT /members/internal/school-access/contracts/:contractId`, `PUT …/seats` (até 200 vagas e 200
  solturas) e `PUT …/staff`. O fio e as réguas moram no Core (`school-licenses.ts`).
- **O serviço das escolas espelha** (`SchoolLicenseSyncService`), sempre depois de gravar e fora das
  transações. Nunca lança: o Members fora fica no log `institutions.school_license.*_failed`.
  - Ativar, mudar e dar o aviso, encerrar o contrato e trocar as bibliotecas mandam o contrato e,
    em vigor, todas as vagas de novo.
  - Ativar, encerrar e mudar de turma mandam as vagas daquele aluno.
  - Ligar o perfil da família (o resgate do bilhete corrigido na matrícula) lê as vagas antes e
    depois: o provisório solta e o perfil da família ocupa. Vale também para o perfil que o Auth
    devolve na ativação.
  - Fechar o ano letivo solta as vagas dos alunos das turmas dele.
  - O convite aceito abre a Jornada do professor; sair da escola (sem outro convite aceito nela)
    fecha.
- **Jornada do professor.** Fonte `institution_link` por pessoa e escola (id derivado), beneficiária
  a escola, capacidade 1, com a Jornada no público adulto (`{kind:'journey', audience:'adult'}`).
  Nenhuma conta adulta entra em `profile_allocations`: a leitura é pelo id da fonte. Sair fecha a
  concessão numa revisão nova (sem revogar), e a volta abre outra.
  - O `CheckAccessService` aceita a licença só no app Escola, com o vínculo de equipe atestado
    (`resolveCourseSession` leva as escolas do vínculo em `schoolStaffInstitutionIds`). O progresso
    é o da conta adulta, o mesmo do Família. No Família a licença da escola não vale.
- **A aula da Jornada no tablet da escola** (sessão do crachá, perfil sem conta):
  - `GET /members/school-student/lessons/:lessonId`, `PUT …/position` e `POST …/complete`. Só curso
    da Jornada compartilhada (Kids, das crianças, gravado) e só com a vaga da escola da sessão
    (`SchoolSeatAccess`: as concessões do perfil filtradas para a escola, pela régua
    `licenseCoverage` de sempre).
  - O contexto `school` é aceito só aqui (`resolveSchoolStudent`). Os outros leitores do Members
    continuam recusando a sessão do crachá.
  - Grava só a posição do vídeo e a conclusão (`learner_profile`), sem XP nem conquistas. A aula
    que pede o que só a conta guarda (quiz, Estúdio, Pinta, Molda, certificado, "em breve" ou parte
    com critério de conclusão) abre para ler, mas a conclusão é recusada com 409
    `SCHOOL_LESSON_GATED` (`school.completionAvailable: false` na leitura).
- **Borda.** A política do Kids abre para a sessão do crachá exatamente as três rotas da aula, cada
  uma com o seu método. A criança da família e o responsável não alcançam `/members/school-student`.
  As rotas novas moram em `api-gateway/src/infrastructure/config/school-licenses-routes.ts`; as
  internas entram na lista do consumidor `institutions`.
- **Zappy pela regra da escola.** Vale para a criança com vaga numa escola, em qualquer aparelho:
  até o 5º ano, desligado; do 6º ao 9º, só com a aula em sala aberta e a janela ligada; no médio,
  pela regra da turma.
  - O Members pergunta ao serviço das escolas (`POST /institutions/internal/class-sessions/status`,
    HMAC do consumidor `members`) e guarda a resposta 15 s no processo. Sem conseguir ler, desligado
    (`indisponivel`).
  - A gamificação do Kids leva `schoolControls` junto de `parentControls`. O member-shell fecha o
    Zappy do Estúdio e o que pede `ai` por `aiChatAllowed` (pais E escola).
  - O servidor confere de novo: `ParentControlsService.aiChatRefusal` (Zappy, Pensa e IA do Estúdio)
    recusa primeiro pelos pais e depois pela escola, com a frase de quem desligou. Os pais só
    desligam; ninguém liga além da regra da escola.
- **BNCC.** Tabela `lesson_curriculum_refs` (aula, código, texto, ordem), até 20 por aula, com o
  código e o texto conferidos em CHECK e no Core (`@sistemazero/core/learning/curriculum-refs`).
  - Admin: `GET` e `PUT /members/admin/lessons/:id/curriculum-refs` (gravar troca a lista inteira; a
    escrita é só da administração, com trilha na borda).
  - O editor de aula do Admin ganha "Referências da BNCC" no painel Dados.
- **"Feita antes".** Chave nova dos pais `shareJourneyCompletionsWithSchool`, desligada por padrão.
  - O pedido das evidências ganha `assignedSince` (quando cada aluno recebeu a atividade).
  - Sem a família deixar, o Members tira da resposta o que o aluno fez antes de receber.
  - Com a família deixando, a conclusão de antes aparece na escola como "Feita antes"
    (`feita_antes`).
- **Migration do Members** `0261_e6_bncc_e_feita_antes` (gerada): a tabela `lesson_curriculum_refs` e
  a coluna `parent_controls.share_journey_completions_with_school` (padrão `false`). As fontes e as
  alocações usam as tabelas da P1-03 (nenhuma tabela nova de acesso).
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - Members no Postgres local, banco novo: `tests/db/school-access.test.ts` (9 de 9: as duas
    fontes, repetir sem revisão, a Biblioteca só nas turmas cobertas, a troca do provisório na mesma
    capacidade, a vaga cheia, a aula no tablet pela vaga, a Jornada do professor que fecha e reabre,
    o contrato encerrado, o CHECK da capacidade, a BNCC e o "Feita antes");
  - Members: `tests/unit/school-e6.test.ts` (13), `tests/integration/lesson-evidence.test.ts` (16),
    `parent-controls` (8 e 13), `studio-ai-usage-parent-controls` (3),
    `shared-journey-adult-access` (5), `migrations-journal` (3) e `lesson-evidence-build` (12);
  - Core: `institution-school-licenses` (7), `curriculum-refs` (2), `parent-controls` (5),
    `institution-school-activities` (6) e `lesson-sets` (31);
  - institutions: `school-license-sync.service` (6), `gateway-client` (20) e os serviços tocados
    (pessoas 29, acesso 12, atividades 18, Admin 15, alunos 16, escola 12);
  - gateway: `school-licenses-routes` (6), `school-session` (7), `kids-access-policy` (24),
    `institutions-config` (40), `route-registry` (41), `config` (64), `assurance-config` (2) e
    `kids-access-consertos` (8);
  - member-shell: `parent-ai-chat-gates` (4), `studio-zappy` (90), `kids-study-bff` (24) e
    `parent-child-controls-route` (6); Kids: `journey-canonical-ui` (15); Admin:
    `lesson-curriculum-refs` (2);
  - Biome nos arquivos mexidos.
- **Limites:**
  - **Autorização vigente preservada.** Em casa, a criança da família continua decidida pela V1 (e
    a comparação em sombra passa a ver a vaga da escola como "só a licença nova libera", o esperado
    até o corte comercial). Só a sessão do crachá, que a V1 não atende (não tem conta), usa a vaga.
  - **A aula no tablet sem conta é parcial.** As partes, os quizzes, as entregas, a navegação e o
    vínculo do sujeito guardam a conta criadora (`account_id`, `creator_account_snapshot_id`), que o
    perfil provisório não tem. No tablet só a posição e a conclusão das aulas sem trava são gravadas.
    Atualização de 05/12: o modelo foi decidido — o mesmo perfil, com proveniência institucional
    real e sem conta fictícia. O esquema e as fronteiras estão preparados; faltam arquivos,
    admissão e player completos antes de retirar a contenção. Ver a passagem de trabalho acima.
  - **A tentativa da biblioteca sem conta** (`activity_attempts` com família e conta nulas, Members
    0260) ainda não tem gravador: falta a rota interna do serviço das escolas que confirma quem
    recebeu a atividade (matrícula, `recipientId` e a revisão presa) e a variante padrão da revisão.
    Fica para o K, com a licença `libraryLicenseId` = a concessão da fonte da Biblioteca Escolar.
  - **"Chamar a professora".** O `HelpRequestService` recusa a origem `institution_assignment` (a
    tarefa institucional era F2), e `help_requests.account_id` e a entrega nos recados da equipe
    (`teacher_threads`) exigem conta e a sessão de estudo do Auth. Não existe ainda uma caixa da
    escola no Members. Hoje o caminho que chega à professora é o recado da atividade no serviço das
    escolas (`/institutions/school-student/activities/:id/messages`, aberto ao crachá no E5, lido no
    P8). Abrir o pedido de ajuda pede a coluna da conta opcional nessa origem e a leitura pela escola.
  - **Mural da escola.** O mural de instituição do Hub está contido desde 03/12 (coordenação:
    `wallAccess` responde 503 sem a autoridade institucional atual). Reabrir com a aprovação pela
    professora pede essa autoridade (o vínculo conferido no Auth a cada pedido). Helena autorizou
    a implementação em 05/12; falta a fonte atual por turma e a aprovação vinculada à revisão/hash.
    A sessão do crachá ainda não publica jogo; o fluxo de projetos sem conta está em preparação.
    A borda continua fechando o Hub para o crachá.
  - **A regra do Zappy vem da turma, não do claim `inst`.** O crachá não leva `inst`, e os alunos do
    E3 e do E5 não têm vínculo de aluno no Auth. O ano e a regra vêm do serviço das escolas pela
    vaga do perfil.
  - **As solturas perdidas.** Com o Members fora no momento, a soltura de uma vaga fica no log e não
    é refeita pela conciliação (que só ocupa). O efeito é pequeno: a vaga sobrando não abre nada em
    casa (a V1 decide), a sessão do crachá exige a matrícula ativa no Auth e a regra do Zappy ignora
    a escola onde o perfil não está numa turma. Nenhum ciclo periódico concilia ainda.
  - **O limite do E5** (o plano da família já cheio quando ela assume o provisório) continua. A
    vaga da escola facilita fechar: com a fonte por perfil, a decisão positiva pode exigir a vaga
    da família ou a da escola, sem cair no acesso pago da conta. A troca da V1 continua com a
    coordenação.
  - A Jornada do professor vale para toda a equipe da escola (gestão, coordenação e professor). A
    listagem dos cursos no app Escola (A3) ainda não lê a licença: o acesso já abre pela aula (desde a
    A4, o curso e a aula abrem no próprio Escola).
  - O pedido das vagas manda até 200 vagas e 200 solturas por chamada; a escola com mais vai em
    várias chamadas.
  - O `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI.
- **Revisão** (05/12/2026, por cima da E6c):
  - a regra do Zappy só lê como "sem regra" o 404 com o código do Core `SCHOOL_PROFILE_NOT_IN_CLASS`
    (o perfil sem matrícula ativa na escola, que o serviço das escolas agora responde). Qualquer
    outro 404, como o da borda sem as rotas do serviço das escolas, é regra indisponível: o Zappy
    fica desligado;
  - a Jornada do professor só existe com um contrato ativo ou em aviso. O aceite sem contrato em
    vigor não abre. O contrato que entra em vigor abre a equipe de agora (os convites aceitos), e o
    que acaba sem outro em vigor fecha a equipe inteira numa revisão nova (sem revogar, então reabre
    com um contrato novo). No Members, `applyStaff` não abre sem contrato em vigor (o pedido de abrir
    fecha), e a leitura do acesso confere o contrato em vigor agora;
  - "Feita antes" com a aula refeita: a conclusão continua única, e a passada nova fica em
    `lesson_completions.last_completed_at` (migration gerada `0262_e6_revisao_ultima_conclusao`,
    coluna nula). Casa, certificado e tablet usam o mesmo gravador (`recordLessonCompletion`). Só a
    primeira conclusão devolve verdadeiro, então XP, conquistas e certificado não se repetem, e
    `completed_at` não muda. Sem a família deixar, a conclusão de antes conta só com uma passada
    depois de receber, e a escola vê a data dessa passada;
  - o Pensa do Kids usa `aiChatAllowed` (pais e escola). Com a escola desligando, o recado é
    "Combinado da escola" com a frase de `SCHOOL_AI_CHAT_REASON_LABELS`; os pais vêm primeiro, com o
    recado de sempre. Nenhuma outra porta de IA do Kids, do Família ou do member-shell lia só a
    chave dos pais;
  - a retirada da equipe fecha a licença antes de sincronizar com o Auth, lendo os convites direto
    no repositório. A repetição de uma retirada já gravada fecha de novo (no Members, repetir não
    muda nada);
  - antes da conversão da J5, a licença do professor abre só o curso com cópia provada, com a trava
    e o currículo da cópia (a régua do adulto). Depois da conversão, o canônico;
  - o `assignedSince` fica no máximo no corte (`until`). O `created_at` vem do relógio do banco, e um
    instante depois do corte fazia o Members recusar o pedido inteiro;
  - a regra do Zappy em casa vale só com a vaga na vigência: `seatInstitutions` lê a concessão da
    revisão de agora, ativa, entre o começo e o fim do contrato;
  - a fonte do professor normaliza os ids em minúsculas (`schoolStaffSource`): a leitura com o id em
    maiúsculas acha a mesma fonte da escrita;
  - o consumo de IA recusado pela escola responde `scope: 'school'` com a frase (`aiChatBlock`). O
    member-shell devolve o escopo e a frase, e `aiQuotaMessage('school', frase)` diz que foi a
    escola;
  - limites da revisão: em casa, a aula já concluída não confere de novo os requisitos (a regra de
    antes), então a passada nova é a própria conclusão. As conclusões de antes da 0262 não têm a
    passada guardada até a próxima. O contrato que começa no futuro já abre a licença no aceite, e a
    leitura só deixa entrar quando ele começa. Cada mudança de contrato manda a equipe inteira de
    novo (uma chamada por pessoa);
  - provas locais (um arquivo por vez, cada banco novo): Members `tests/db/school-access` (14),
    `tests/unit/school-e6` (17), `tests/integration/lesson-evidence` (16),
    `tests/integration/parent-controls` (14), `parent-controls.service` (8),
    `studio-ai-usage-parent-controls` (3), `lesson-evidence-build` (12),
    `shared-journey-adult-access` (5), `migrations-journal` (3) e `ai-usage` (12); core
    `institution-school-licenses` (8); institutions `institution-school-activities.service` (19),
    `activities-routes` (3), `institution-people.service` (30), `school-license-sync.service` (8) e
    o caso do convite aceito de `tests/db/isolation`; member-shell `parent-ai-chat-gates` (5),
    `ai-quota` (4) e `ai-credits` (5); Kids `kids-pensa-ai-off` (2), `pensa-page-support` (4 no
    processo próprio), `copy-sem-ia` (3), `copy-sem-travessao` (3) e `copy-vocabulario` (7); Biome
    nos arquivos mexidos. Cada teste novo falhou antes da correção. O `typecheck` e as suítes
    inteiras ficam com o CI.

### G. Admin: a parte das escolas (commit local)

A equipe do Sistema Zero cuida das escolas pelo Admin. Ela cria a escola com a unidade, faz o
contrato, marca a Biblioteca Escolar, registra as cobranças, prepara a implantação, convida a gestão
e encerra. É a "equipe do Sistema Zero" do G1, do G2 e do G5 do canvas. Nenhuma tela do app Escola
entra neste lote.

- **Menu.** Item "Escolas" em Pessoas (`/admin/escolas`, ícone `School`), com os papéis da equipe do
  core (`TEAM_ROLES`). A equipe lê; só Admin e Superadmin mudam (a borda confere com
  `TEAM_ADMIN_ROLES`). O professor do Admin não vê o item nem abre a tela.
- **Lista.** Nome, unidade, situação, contrato, vagas em uso das contratadas e cobranças em aberto,
  com as vencidas. São 20 escolas por página. O BFF faz um pedido só por página: a lista do serviço
  (`kind=escola`) já traz o resumo de cada escola (`school`). A linha sem resumo aparece "Não
  carregou", sem número inventado.
- **Nova escola.** Nome, unidade e CNPJ. O BFF cria sempre `escola` com a grade e grava a unidade
  pelo `PATCH` de sempre. Se a escola nasce e a unidade não entra (recusada, ou o `PATCH` cai na rede
  ou no tempo), a resposta é 201 com o recado, e a tela avisa e abre a escola.
- **Página da escola.** Os números do G3 e do G5 (vagas em uso, preço do mês, cobranças em aberto,
  passos feitos), mudar o nome e a unidade, e seis abas:
  - **Contrato:** o contrato que vale (em vigor, o rascunho ou o último encerrado). Mostra o plano,
    as vagas usadas e contratadas, os professores, a vigência, o aviso de 90 dias, a implantação, o
    CNPJ, as faixas congeladas e o preço do mês faixa por faixa. O rascunho novo mostra o preço com
    `schoolMonthlyPrice` enquanto se digita (mínimo de 20 vagas, até 4 professores). Dá para mudar,
    ativar e descartar o rascunho. Em vigor, mudam as vagas, os professores e o fim; em aviso, só as
    vagas e os professores. Uma frase diz o efeito do E6 em cada situação.
  - **Bibliotecas:** a Biblioteca Escolar contratada ou não, as turmas cobertas e quantos alunos ela
    alcança ("44 alunos do 5º A e do 5º B"). Todas as turmas ou as escolhidas, por ano letivo.
  - **Cobranças:** a mensalidade (o valor das faixas e das vagas do contrato, mostrado antes de
    registrar) ou a implantação, o texto do Pix, o PDF da nota, marcar como paga e cancelar. A nota
    sobe pelo upload privado do Admin (`/api/media/files/presign`), e o serviço guarda a chave sem o
    `r2priv:`. Só PDF: a tela recusa outro tipo, e o BFF e o serviço recusam a chave que não termina
    em `.pdf` (`schoolInvoiceKeyRefusal` do core). A situação vai sempre em texto ("Em aberto, vence em 10/02/2030", "Vencida em
    10/03/2030", "Paga em 09/02/2030").
  - **Implantação:** passos e encontros com a explicação e a data, marcar feito, desmarcar e apagar.
    A hora digitada é de Brasília e vai com `-03:00`.
  - **Gestão:** convidar a gestão por e-mail (o papel é sempre `gestao`), reenviar, cancelar o
    convite e retirar. A lista mostra todas as pessoas da escola, cada uma com a situação em texto.
  - **Encerramento:** dar o aviso (com a prévia do fim pela régua do core), encerrar o contrato e
    trocar a situação da escola.
- **Serviço das escolas (só leitura nova).** O bloco da escola do Admin
  (`GET /institutions/admin/institutions/:id/school`) ganha `classes`: as turmas com o ano letivo e
  os alunos (matrículas abertas), do ano mais novo para o mais antigo e por nome. Sem elas, a equipe
  não tinha como escolher as turmas da Biblioteca Escolar. A leitura é da porta da equipe
  (`classSummaries`), sem rota nova e sem mudança na borda. Core: `SchoolAdminClassView`. Na
  revisão, a lista da equipe (`GET /institutions/admin/institutions`) ganhou `school` em cada escola
  (`SchoolAdminListItemView` e `SchoolAdminSummaryView` do core): a situação do contrato, as vagas
  em uso das contratadas e as cobranças em aberto e vencidas. São três leituras de conjunto pela
  porta da equipe (`SchoolStaffRepository.summaries`), nunca uma por escola. A clínica e a parceira
  antigas vêm com `school: null`.
- **BFF.** `packages/admin/src/server/schools.ts` e 18 rotas finas em `src/app/api/admin/schools/**`:
  - `GET` e `POST /api/admin/schools` (`?page=`); `GET` e `PATCH /api/admin/schools/:id` (o
    cadastro e o bloco da escola juntos; nome, unidade e situação);
  - `GET …/people`, `POST …/invitations`, `POST …/invitations/:invitationId/resend` e `/revoke`;
  - `POST …/contracts`, `PATCH` e `DELETE …/contracts/:contractId`, `POST …/activate`, `/notice` e
    `/end`, `PUT …/modules`, `POST …/charges` e `POST …/steps`;
  - `PATCH …/charges/:chargeId`, `POST …/paid` e `/cancel`; `PATCH` e `DELETE …/steps/:stepId`.
  - Cada rota remonta o corpo só com os campos da regra. O id fora do formato para no BFF com 404,
    sem ir ao gateway. As rotas da equipe já estavam todas na borda desde o E2 (`institutions-routes.ts`).
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - Admin: `tests/schools-bff.test.ts` (20), `tests/schools-ui.test.tsx` (16: a lista, a nova
    escola, o rascunho com o preço do mês, o contrato em vigor e a biblioteca, a cobrança do mês, a
    cobrança recusada no rascunho, o convite da gestão com o Reenviar, a situação de cada pessoa e os
    oito casos da revisão) e `tests/nav.test.ts` (21);
  - institutions: `institution-school-admin.service` (17), `tests/integration/school-routes` (7) e
    `tests/db/isolation.test.ts` (61, num banco novo e descartável);
  - core: `tests/institution-school.test.ts` (7);
  - Biome nos arquivos mexidos.
- **Limites:**
  - os quatro estados do pedido (convidado, aceito, ativo e revogado) usam os cinco do serviço, com o
    rótulo do core e a data: "Convite enviado" e "Convite vencido" (convidado), "Ativa, aceitou em…"
    (aceito e ativo são o mesmo estado no serviço), "Retirada" e "Convite cancelado" (revogado);
  - o Admin convida só a gestão. A coordenação e os professores são convidados pela gestão no app
    Escola (A2); até lá, a lista do Admin mostra quem já existe e permite reenviar, cancelar e retirar;
  - o valor da Biblioteca Escolar não tem campo no contrato, e a cobrança do mês leva só as vagas;
  - as faixas negociadas existem no serviço, mas o formulário do Admin usa as faixas do dia;
  - a nota fiscal é só PDF (a lista do upload privado não aceita XML). O Admin guarda a chave, mas
    ainda não baixa o arquivo; o link de baixar é do app Escola (A);
  - "Quem acompanha" a implantação (G2) e o contrato assinado para baixar (G5) continuam sem campo;
  - a lista custa um pedido à borda por página. O serviço calcula o resumo de todas as escolas da
    lista (até 500) em três leituras de conjunto, e o BFF corta a página de 20;
  - o `typecheck` dos pacotes e as suítes inteiras não rodaram aqui. Ficam com o CI.
- **Revisão** (05/12/2026), um item por achado:
  - a lista fazia um pedido por escola e travava a equipe no teto de leituras. Agora o resumo vem na
    lista do serviço, e a página custa um pedido;
  - o `PATCH` da unidade que cai na rede ou no tempo dava 500 com a escola já criada. Agora é 201
    com o recado da unidade;
  - a nota fiscal só PDF: a tela recusa outro tipo de arquivo, e o BFF e o serviço recusam a chave
    sem `.pdf`. A chave já gravada não é conferida de novo;
  - as turmas escondidas (encerradas ou de ano encerrado) saem da escolha da Biblioteca Escolar ao
    abrir e ao salvar. A conta de "pelo menos uma turma" vale só para as que aparecem;
  - o Cancelar das bibliotecas não deixa sobra: o formulário abre com o que está salvo;
  - a leitura que falha depois de uma mudança mostra um aviso na página, com "Carregar de novo";
  - convidar, cancelar o convite e retirar leem a escola de novo, e as contagens do topo e do
    Contrato ficam certas. Reenviar não muda as contagens;
  - trocar de aba escreve `?aba=` no endereço e guarda os outros parâmetros;
  - para quem só lê, os botões e os formulários das abas ficam apagados, com a faixa "Só leitura".

### A1. App Escola: esqueleto (commit local)

O app da gestão e dos professores nasce vazio de telas, mas inteiro por fora: pacote, marca,
entrada, menu por função e registros. As telas chegam na A2 (gestão) e na A3 (professor).

- **Pacote.** `packages/escola` (`@sistemazero/escola`), Next.js 16, porta 3018. É o BFF do
  member-shell, no molde do Família: `createShell({ cookieBase: 'sz_escola', audience: 'adult',
  app: 'escola' })`, cookies `sz_escola_*`, proxy `createMemberProxy` e Dockerfile com o build do
  próprio pacote e o `boot-check` do member-shell. Guia do pacote: `packages/escola/CLAUDE.md`.
- **Entrada.** O login (senha ou código no e-mail) pede ao Auth a sessão do Escola, como a J4b
  preparou. Sem vínculo de equipe ativo com uma escola, o Auth recusa com
  `SCHOOL_STAFF_REQUIRED`, e a tela diz para pedir o convite à gestão.
- **Portão do app.** O member-shell passou a expor o app da sessão (`SessionUser.app`, pela régua
  `resolveSessionApp` do core). O app só abre com sessão do Escola e vínculo de equipe com escola
  na claim `inst`. Sessão de suporte, de perfil ou do Kids não entra. Quem tem sessão e não pode
  entrar vê o motivo e o Sair.
- **Menu por função.** Vale o vínculo de maior alcance (gestão, coordenação, professor).
  - Gestão: Visão da unidade, Turmas, Alunos e famílias, Atividades, Jornada, Formação e o grupo
    UNIDADE (Equipe, Tablets e crachás, Contrato e vagas, Relatórios).
  - Coordenação: o mesmo, menos Equipe e Contrato e vagas, como na tabela do canvas.
  - Professor: Turmas, Atividades, Jornada e Formação.
  - Ajuda no pé, para todos. A primeira tela é a unidade (gestão e coordenação) ou as turmas
    (professor). Área de outra função volta para a primeira tela.
  - Cada área tem uma página com o título real e uma frase do que vem.
  - O cartão da unidade lê `GET /institutions/space/:id/school` (E2) e some se o serviço não
    responder.
- **Marca.** `data-sz-system="escola"` com a paleta azul fixa, a folha
  `packages/ui/src/styles/system-escola.css` (só papéis, sem cor própria) e o teste dela. A marca e
  os favicons saem de `bun scripts/marca/gerar-icones.ts escola`. O gerador ganhou o filtro por
  área.
- **Registros.**
  - Scripts da raiz (`dev:escola`, `build:escola`, `start:escola`, `typecheck:escola`,
    `test:escola`) e `scripts/dev.ts`.
  - `.railway/staging-services/escola.json`, `.railway/variables.ts` (`escola`, só staging) e
    `.railway/staging-sources.ts` (origem literal, a do Institutions).
  - Portão da IaC (revisão): `.railway/staging-gates.mjs`. O `railway.ts` só declara o `escola`
    com o id em `ESCOLA_SERVICE_ID`. Vazia, o serviço fica fora da IaC e o plano não pede criação.
  - `scripts/ci/railway-config.mjs` aceita atualizar build e deploy do `escola`, nunca criar.
  - `ci.yml`: `ESCOLA_SERVICE_ID` vem de `vars.RAILWAY_ESCOLA_SERVICE_ID`. Vazia, o app fica fora
    da IaC e da onda. Com ela, o app entra na IaC, no mapa, nos caminhos (o pacote e as bibliotecas
    que o member-shell compila) e na guarda do autodeploy nativo.
  - README (portas), `CLAUDE.md` da raiz e `docs/ambientes-e-fluxo.md` ("App Escola").
- **Antes da ativação.** O código pode chegar ao staging sem o serviço e sem a variável. O
  `escola` fica fora da IaC e da onda, e o deploy do staging segue verde.
- **Ativar o app no staging (quem coordena o deploy), nesta ordem.** Fazer tudo de uma vez: entre
  o passo 1 e o passo 8, a onda do staging para (sem apply e sem deploy) e precisa ser repetida.
  1. Criar o serviço `escola` no painel do staging, a partir do repositório, na branch `staging`,
     sem diretório raiz, na região `us-west2` com 1 réplica.
  2. Desligar o autodeploy nativo do serviço logo em seguida. A guarda do CI exige `enabled=false`.
  3. Criar as variáveis do serviço com os valores do `community` do staging: `GATEWAY_URL`,
     `JWT_AUDIENCE`, `JWT_ISSUER`, `JWT_JWKS_URL`, `MEMBER_SHELL_HMAC_SECRET` e `NODE_ENV`. `PORT`
     fica 3018. Desde a A4, também as da aula, com os valores do `community`: as `R2_*`, as
     `STUDIO_PRO_RUNTIME_*`, as `STUDIO_PYTHON_*` e `STUDIO_CLASSIC_SHELL_ENABLED`. As
     `STUDIO_PYTHON_FRAME_ORIGINS` e `STUDIO_PRO_RUNTIME_URL` entram na CSP no `next build`: precisam
     existir antes do primeiro deploy (passo 9). Revisão da A4: `APP_PUBLIC_URL` com a URL pública do
     Família (a do `community`, que serve `/validar`), a base do QR do certificado. Não criar
     `ELEVENLABS_*` nem `STUDIO_EXAMPLES_ORIGIN` (saíram na revisão da A4; criadas no painel e fora da
     declaração, o plano as mostraria como exclusão). Lote F: `FAMILIA_URL` com a URL pública do
     Família (a do `community`, `https://…`, sem barra no fim), a base do QR e do endereço impresso
     do bilhete (`<FAMILIA_URL>/bilhete#codigo=…`). Sem ela, o bilhete sai sem QR, com o caminho da
     Conta em texto.
  4. Deixar build e deploy iguais a `.railway/staging-services/escola.json`: construtor
     Dockerfile, `packages/escola/Dockerfile`, os caminhos vigiados do arquivo, healthcheck
     `/api/healthz` e até 3 reinícios.
  5. Gerar o domínio público, na porta 3018.
  6. Revisão da A2: criar a variável `ESCOLA_URL` no serviço `institutions` do staging, com esse
     domínio (`https://…`, sem barra no fim). É o link do e-mail do convite da equipe
     (`<ESCOLA_URL>/convite/instituicao`). Ela entra na IaC junto com o `escola`, pelo portão
     (`.railway/staging-gates.mjs`); criada antes da variável de repositório, o plano a mostra como
     exclusão e a onda para até o passo 8.
  7. Conferir à mão, com o staging vinculado: `ESCOLA_SERVICE_ID=<id> railway config plan`. O
     plano não pode ter mudança do `escola` nem do `institutions`. O CI recusa criar o serviço e o
     `check-plan` recusa build, deploy e origem do `escola` no apply, como nos outros apps do
     member-shell. O que sobrar se acerta no painel até o plano ficar sem os dois.
  8. Criar a variável de repositório `RAILWAY_ESCOLA_SERVICE_ID` com o id do serviço.
  9. Disparar o CI na `staging` (`workflow_dispatch`) com `services=escola` para o primeiro deploy.
- **O que o CI faz depois do passo 8.**
  - A guarda lê o autodeploy nativo do `escola` (antes da configuração e antes da onda).
  - O `railway-config.mjs` confere o id e o repassa à CLI. O `railway.ts` declara o `escola`, e o
    `variables.ts` declara a `ESCOLA_URL` no `institutions`. O gate geral aceitaria atualizar build e
    deploy do `escola`, mas o `check-plan` recusa: o plano precisa chegar sem mudança do `escola`
    (passo 7). Mudança futura no `escola.json` pede a mesma onda operacional dos outros apps do
    member-shell.
  - A onda publica o `escola` quando mudam o pacote ou as bibliotecas que ele compila.
- **Se a ordem sair errada, o CI para e diz o passo.**
  - Serviço criado e variável vazia: "O serviço escola existe no staging, mas
    RAILWAY_ESCOLA_SERVICE_ID está vazia".
  - `ESCOLA_URL` criada no institutions e variável vazia: "A variável ESCOLA_URL existe no
    institutions do staging, mas RAILWAY_ESCOLA_SERVICE_ID está vazia".
  - Variável preenchida e serviço ausente: "o serviço escola não existe no staging".
  - Variável preenchida e `ESCOLA_URL` esquecida: o plano não muda (na CLI 5.62.1, o `preserve()`
    de um nome que o painel não tem é pulado) e o convite segue na `COMMUNITY_URL`. Criar a
    variável no institutions resolve, sem mudar o repositório.
  - Variável com valor que não é id: o CI recusa antes da CLI e a guarda falha com
    `escola-invalido`.
- **Provas locais** (um arquivo por vez):
  - escola: `tests/escola-menu.test.ts` (7), `tests/escola-session.test.ts` (6) e
    `tests/escola-sidebar.test.tsx` (4);
  - ui: `tests/system-escola.test.ts` (4) e `tests/system-brand.test.ts` (5);
  - member-shell: `tests/session-app-claim.test.ts` (3);
  - CI: `scripts/ci/railway-config.test.ts` (39), `staging-native-autodeploy-guard.test.ts` (16),
    `staging-deploy-backlog.test.ts` (1) e `staging-deploy-workflow.test.ts` (22);
  - Biome nos arquivos mexidos.
- **Limites:**
  - o `next build`, o `typecheck` e as suítes inteiras não rodaram aqui. Ficam com o CI e com o
    build do Railway;
  - o `createShell` monta todas as rotas do member-shell, então o build e o `tsc` do Escola passam
    pelo mesmo grafo do Família (Estúdio, Pinta, Molda);
  - quem trabalha em mais de uma escola entra na do vínculo de maior alcance. A troca de escola fica
    para depois;
  - o e-mail do código de entrar sai com o contexto adulto do member-shell, sem marca do Escola;
  - o convite da gestão ainda leva ao endereço do Família (`COMMUNITY_URL` do serviço das escolas).
    O aceite pelo Escola (G1) é da A2;
  - o push e o deploy ficam com quem coordena. O push pode vir antes do serviço: a IaC só declara
    o `escola` com a variável.
- **Revisão** (correções da revisão de código do A1):
  1. A IaC segue o portão da onda: `.railway/staging-gates.mjs` só deixa o `railway.ts` declarar o
     `escola` com o id em `ESCOLA_SERVICE_ID`. O `railway-config.mjs` confere o id, repassa à CLI e
     para com o passo que falta. Sem a variável, o plano não tem o `escola` e passa. Teste:
     `scripts/ci/railway-config.test.ts`.
  2. A guarda do autodeploy segue a IaC: com o `escola` na IaC, o id é obrigatório
     (`escola-ausente`). Atrás do portão e com a variável vazia, ele fica fora. Teste:
     `scripts/ci/staging-native-autodeploy-guard.test.ts`.
  3. O `check-plan` da jornada Kids recusa build, deploy e origem do `escola` no apply, como no
     Família, no Kids e no Admin. Teste: `scripts/ci/kids-journey-railway.test.ts`.
  4. O portão do app lê a sessão pela verificação estrita (`verifyAccessTokenLocally`). Access
     vencido sem renovação mostra "Não foi possível confirmar o seu acesso agora", com Tentar de
     novo e Sair, sem ir ao login. Teste: `packages/escola/tests/escola-session.test.ts`.
  5. `PASSWORD_NOT_SET` e o modo senha levam a "Criar ou recuperar senha" (`/senha`), pelas rotas
     do member-shell que o Família usa (`otp/request` com `password_reset` e `password/reset-otp`).
     A copy fala com a equipe da escola. Teste: `packages/escola/tests/escola-login.test.tsx`.
  6. O `boot-check` do member-shell recebe o app em `--app=`. O Família passa o próprio nome (a
     saída não muda) e o Escola passa `@sistemazero/escola`. Teste:
     `packages/member-shell/tests/boot-check.test.ts`.
  7. O link para uma área volta depois do login. O proxy do member-shell ganhou `loginNext` (o
     Escola liga), as páginas mandam a própria área e o login confere o `next` em
     `safeEscolaNext`: uma barra só, sem barra invertida nem controle, e só as áreas do Escola.
     Testes: `packages/escola/tests/escola-next.test.ts`, `escola-login.test.tsx` e
     `packages/member-shell/tests/proxy-login-next.test.ts`.
  8. `packages/ui/CLAUDE.md` diz que a Escola tem app e ganhou a seção do `system-escola.css`.
- **Provas da revisão** (um arquivo por vez; cada correção tem teste que falhou sem ela):
  - CI: `railway-config.test.ts` (48), `staging-native-autodeploy-guard.test.ts` (17),
    `kids-journey-railway.test.ts` (47), `staging-build-paths.test.ts` (14) e
    `staging-deploy-workflow.test.ts` (22);
  - escola: `escola-session.test.ts` (10), `escola-next.test.ts` (5), `escola-login.test.tsx` (5),
    `escola-menu.test.ts` (7) e `escola-sidebar.test.tsx` (4);
  - member-shell: `boot-check.test.ts` (3), `proxy-login-next.test.ts` (2),
    `kids-proxy-entrada.test.ts` (9), `proxy-palette.test.ts` (7) e `session-app-claim.test.ts` (3);
  - Biome nos arquivos mexidos. `typecheck` (inclusive o da IaC), `next build` e suítes inteiras
    ficam com o CI.

### A2. App Escola: as telas da gestão (commit local)

As doze telas da gestão do canvas (G1 a G12) entram no `packages/escola`, no lugar das páginas
provisórias da A1. Cada tela lê o espaço da escola pelo servidor e muda pelo BFF `/api/escola/*`.
O visual é o do app (a marca Escola e as peças de `globals.css`), com a copy do canvas.

- **G1 Aceitar o convite** (`/convite/instituicao?token=`, pública). O convite com a escola, a
  unidade, a função, o e-mail mascarado e até quando vale. "Entrar e aceitar o convite" (senha) ou
  "Ainda não tenho conta com este e-mail" (criar a conta). Quem aceita ainda não tem vínculo, e o
  Auth só abre a sessão do Escola com vínculo. Por isso o BFF (`server/invite.ts`):
  1. entra (ou cria a conta) sem app, numa sessão de passagem que nunca vira cookie;
  2. aceita o convite com o Bearer dessa sessão;
  3. encerra a sessão de passagem no Auth;
  4. entra no Escola com a mesma senha e grava os cookies `sz_escola_*`.
  - O serviço das escolas manda o link do convite da equipe para `<ESCOLA_URL>/convite/instituicao`
    (env nova, criada na ativação do `escola`, A1). Sem ela, o link continua na `COMMUNITY_URL`, como
    antes. A consulta pública ganhou `expiresAt`.
  - Para criar a conta, o BFF confere antes o convite (vale e é deste e-mail) pela consulta pública.
- **G2, G3 e G4 na Visão da unidade** (`/unidade`). Em implantação (escola "preparando"), os
  primeiros passos, como diz a nota do canvas. Em uso sem nenhum aluno nas turmas, a unidade só com
  professores. Com alunos, a visão da unidade.
  - G2 (também em `/unidade/passos`): cinco passos que leem o que já foi feito (contrato, equipe,
    turmas, alunos e tablets) e, depois, os passos e os encontros que a equipe registrou no Admin,
    com o calendário.
  - G3: as vagas em uso, os alunos esperando o acesso, as atividades abertas, os tablets prontos, as
    turmas com a atividade em andamento, "Pede sua atenção" (cobrança vencida para a gestão, alunos
    esperando o acesso, tablet sem uso ou vencido), a equipe e o contrato (gestão).
  - G4: os professores e os convites, as vagas reservadas no plano, a equipe, o próximo encontro e
    "Criar a primeira turma".
- **G5 Contrato e vagas** (gestão). O preço faixa por faixa (as faixas congeladas do contrato), a
  média por aluno e o preço da próxima vaga, a Biblioteca Escolar com as turmas cobertas, as
  cobranças com a situação em texto e "Copiar o Pix", o contrato e o que acontece se terminar.
- **G6 Equipe** (gestão). As pessoas com a função, as turmas e a situação; convidar (professor,
  coordenação ou gestão); reenviar e cancelar o convite; tirar da equipe, com a confirmação na linha.
  - Serviço das escolas: rotas novas do espaço `GET …/school/people` (gestão e coordenação) e
    `POST …/school/invitations`, `…/:invitationId/resend` e `/revoke` (só a gestão, com o papel
    conferido no Auth na hora: `SchoolAccess.manage`). O limite de professores do plano é o do
    `InstitutionPeopleService` (409 `TEACHER_LIMIT`). Ninguém tira a si mesmo pelo app.
- **G7 Turmas** (gestão e coordenação; o professor segue com "Minhas turmas" provisória até a A3).
  Sem ano letivo, criar o ano. As turmas do ano com quem dá aula, os alunos, a regra do Zappy e a
  Biblioteca Escolar. Criar turma com o ano escolar, o turno, até quantos alunos e quem dá aula, com a
  dica do Zappy do ano escolar (e a escolha da regra no médio). Pôr e tirar quem dá aula, encerrar a
  turma vazia e baixar a planilha das turmas do ano (o CSV do E3).
- **G8 Importar alunos** (`/alunos/importar`). Mandar o CSV, conferir a prévia ("Pedem atenção" e
  "Todas", o que vai acontecer com cada linha, as colunas ignoradas, as vagas depois de salvar) e
  salvar ou descartar. A prévia fica no endereço (`?planilha=`). A planilha modelo sai pronta.
- **G9 Alunos e famílias** (`/alunos`). Os alunos com a matrícula em texto, o apelido do crachá e
  o responsável do cadastro; os filtros pela situação e pela turma; o aluno escolhido com abrir o
  acesso, reimprimir o crachá (vai ao G10 com o aluno), mudar de turma e encerrar a matrícula.
- **G10 Bilhetes e crachás** (`/alunos/impressos`). A turma (ou os alunos escolhidos no G9) e o que
  imprimir. `POST /api/escola/impressos` emite pelo serviço das escolas e monta o PDF no mesmo
  pedido:
  - 4 bilhetes por folha A4 e 8 crachás por folha (`@cantoo/pdf-lib` e `qrcode`, os mesmos do
    certificado do member-shell; texto vetorial com as fontes de série). O QR do crachá é o do Auth;
  - os códigos só existem nessa resposta e no PDF. Nada é gravado no app; o resumo (contagens) volta
    no cabeçalho `x-escola-impressos`;
  - bilhetes e crachás são emitidos juntos, com um prazo só, e o PDF fica pronto antes da resposta;
  - o bilhete sai sem QR e diz o caminho que existe no Família: o app, Conta, "Tenho um código". O QR
    `<FAMILIA_URL>/bilhete#codigo=…` (o código depois de `#`, que não chega ao servidor) fica no código
    para o lote F e só aparece com a `FAMILIA_URL`, que ainda não está declarada;
  - os crachás que falham não apagam os bilhetes já emitidos no mesmo pedido.
- **G11 Tablets da escola** (`/tablets`). A situação de cada tablet em texto (pronto, sem uso há N
  dias, precisa preparar de novo, desligado em), a última entrada, o código de 10 minutos para
  preparar e desligar com confirmação.
- **G12 Relatórios** (`/relatorios`). A turma e o período (no endereço), as abas BNCC Computação, Uso
  por turma e Habilidades praticadas, e a planilha (CSV) e o PDF para baixar
  (`GET /api/escola/relatorios`).
  - O servidor lê as atividades da turma no período (as 30 mais recentes, com aviso quando há mais),
    o resultado de cada uma e as referências da BNCC das aulas da Jornada no Members
    (`POST /members/school/curriculum-refs`, rota nova, só a sessão do app Escola com vínculo de
    equipe, sem a sessão de suporte).
  - A planilha e o PDF baixam com `fetch`: a recusa aparece na página.
  - "Com registro" é quem fez algo na atividade da escola, também "Feita antes" (quando a família
    deixou, E6). Mostra prática, não nota.
- **BFF e leituras.**
  - Mutações numa tabela só (`server/space-routes.ts`, rota `/api/escola/[...caminho]`): a escola é
    a do vínculo da sessão; a função da tela é conferida antes; o corpo leva só os campos da régua; a
    resposta do serviço volta como veio, com `private, no-store`.
  - Rotas próprias para o aceite do convite, o PDF, o relatório e a planilha do ano.
  - Leituras de Server Component em `server/school-reads.ts`. Cada parte que falha vira o cartão de
    erro dela, nunca um número inventado.
- **Borda.** As rotas novas em `institutions-routes.ts`: as quatro da equipe e
  `members-school-curriculum-refs`. O Kids não alcança `/members/school/*`.
- **Antes do push** (revisão): nenhuma variável precisa ser criada antes do push. O push da A2 pode
  chegar ao staging com o painel como está hoje.
  - `ESCOLA_URL` no `institutions` (o domínio do serviço `escola`) faz parte da ordem de ativação
    (A1, passo 6). Ela não está na lista do `institutions` em `.railway/variables.ts`: entra com o
    portão do `escola` (`.railway/staging-gates.mjs`), só com `RAILWAY_ESCOLA_SERVICE_ID`.
  - `FAMILIA_URL` no `escola` não está declarada: entra com o `/bilhete` do Família (lote F).
- **Provas locais** (um arquivo por vez; o resto roda no CI):
  - institutions: `tests/integration/school-people-routes.test.ts` (4),
    `institution-people.service` (31), `people-routes` (8) e `env` (12);
  - members: `tests/integration/school-curriculum-refs.test.ts` (3);
  - gateway: `institutions-config` (41), `kids-access-policy` (24) e `route-registry` (41);
  - escola: `gestao-rules` (9), `escola-bff` (9), `gestao-telas-1` (12), `gestao-telas-2` (8),
    `gestao-telas-3` (8), `impressos-pdf` (7) e `relatorio-server` (3), mais os da A1 (menu 7,
    sessão 10, next 5, login 5, menu lateral 4);
  - CI: `railway-config` (48), `runtime-browser-install` (2) e `configure-ubuntu-apt` (11);
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `next build`, `typecheck` e as 12 provas de navegador
  (`packages/escola/tests/*-browser.mjs`, telas reais com CSS e fontes de verdade e BFF falso, com
  captura em 1440 e 390 px em `.cache/escola-telas/`), no passo "Telas da gestão do app Escola".
- **Limites:**
  - **Primeiro acesso e crachá por aluno.** O serviço das escolas não expõe a situação do bilhete
    (feito, vence em, vencido) nem a do crachá. Por isso o G9 não tem a coluna "Primeiro acesso da
    família" nem os filtros dela. No G3, "Estudaram na semana" e "Primeiro acesso" deram lugar a
    "Esperando o acesso" e "Tablets prontos", e "Pede sua atenção" não tem os bilhetes vencidos nem
    o aluno que saiu. O Auth já tem a leitura do perfil de cada cadastro (provisório ou ligado);
    falta a rota do espaço.
  - **G1.** O título é neutro ("Você recebeu um convite para a equipe da…"). "Feito por" não aparece
    (o convite não guarda quem convidou). O aceite é com a senha ou criando a conta; quem não tem
    senha usa "Esqueci a senha" e volta pelo link do e-mail. O link do e-mail leva o token na busca,
    como antes; o BFF manda o token só no corpo.
  - **G2.** "Quem acompanha" não aparece (sem campo, limite do E2).
  - **G5.** A nota fiscal não baixa (o espaço só diz que ela existe; falta o link assinado), o
    contrato assinado não tem campo, a Biblioteca Escolar não tem valor e o CNPJ não está na vista do
    espaço. "Pedir mais vagas" e "Pedir proposta" levam à Ajuda, ainda provisória.
  - **G6.** Mudar a função de quem já aceitou não existe (cancelar e convidar de novo). A turma do
    professor é escolhida em Turmas, depois do aceite. Passar as atividades de quem sai para outra
    pessoa não existe: elas continuam com a turma.
  - **G7.** Encerrar o ano letivo e "Preparar o ano seguinte" não têm tela. A planilha do ano é a do
    E3 (ainda sem tarefas e resultados).
  - **G8.** Os irmãos e a "família que já usa" não aparecem (limites do E3 e do E5). Corrigir uma
    linha na tela não existe: corrige na planilha e manda de novo. Só CSV.
  - **G10.** A prévia é um desenho com dados de exemplo; os códigos só existem no PDF. As fontes de
    série do PDF trocam a letra que não escrevem pela letra sem acento ou `?`. A marca é texto, sem
    o desenho do logo.
  - **G10, o bilhete até o lote F.** O bilhete sai sem QR e sem endereço, com o caminho da Conta no
    app. O lote F precisa: criar o `/bilhete` no Família e ler o código depois de `#`; pôr a
    `FAMILIA_URL` na lista do `escola` em `.railway/variables.ts` (o domínio do `community`), criando
    a variável no painel antes do push que a declara; e conferir a prévia e o PDF com o QR.
  - **G10, o prazo.** Uma emissão que passa do prazo pode ter trocado os códigos sem que o PDF os
    receba. A tela diz para imprimir de novo; os códigos dessa tentativa se perdem.
  - **G12.** "Habilidades praticadas" ainda não tem dado. Não há o filtro de atividades (entram todas
    da turma no período). As 30 atividades mais recentes do período (lidas em até 5 páginas de 100 por
    situação) e duas páginas de resultado por atividade. A BNCC vem só das aulas da Jornada. As contas
    são lidas na hora, não ficam gravadas.
  - **Coordenação.** Lê a lista da equipe pelo serviço (para escolher quem dá aula no G7), mas não
    vê o menu Equipe nem o contrato.
  - O `next build`, o `typecheck` e as provas de navegador não rodaram aqui.
- **Revisão** (correções da revisão de código da A2):
  1. A `ESCOLA_URL` do `institutions` entra na IaC com o portão do `escola`. O `staging-gates.mjs`
     ganhou as variáveis com portão, e o `variables.ts` só a declara com `ESCOLA_SERVICE_ID`. Criada
     no painel antes da variável de repositório, o `railway-config.mjs` para e diz o passo. No
     `institutions`, a `ESCOLA_URL` vazia vale como ausente. A `FAMILIA_URL` saiu da lista do
     `escola`. Testes: `scripts/ci/railway-config.test.ts` e `packages/institutions/tests/unit/env.test.ts`.
  2. O bilhete sai sem QR e sem o endereço do `/bilhete`, que o Família ainda não tem. Ele diz para
     abrir o app Sistema Zero Família, entrar em Conta e tocar em "Tenho um código". A prévia segue
     o PDF (`lib/ticket-copy.ts`). O QR fica no código, atrás da `FAMILIA_URL`. Testes:
     `impressos-pdf.test.ts` e `gestao-telas-3.test.tsx`.
  3. Criar a conta no aceite confere antes o convite (`lookupInvitation`): só `valid`, e o e-mail
     digitado precisa dar a mesma dica mascarada do convite. Cada recusa tem a sua frase. Teste:
     `escola-bff.test.ts`.
  4. O relatório segue o cursor das atividades (até 5 páginas de 100 por situação), fica com as 30
     mais recentes do período e avisa "Mostrando as 30 atividades mais recentes do período." na
     tela, na planilha e no PDF. Teste: `relatorio-server.test.ts` e `gestao-telas-3.test.tsx`.
  5. A impressão confere tudo antes de emitir. Bilhetes e crachás são emitidos juntos, com um prazo
     de 40 s dentro do `maxDuration` de 60 s. O PDF fica pronto antes da resposta. A falha depois de
     emitir vira `PRINT_FAILED`, e a emissão fora do prazo vira `PRINT_TIMEOUT`. As duas mandam
     imprimir de novo. Teste: `impressos-pdf.test.ts`, com dublês do prazo e do PDF.
  6. As escritas da equipe pelo app (convidar, reenviar, tirar) vão com `actingAs`. Cada transação
     do serviço de pessoas confere de novo o convite aceito de gestão (`StaffActorLeftError`, 403).
     Quem sai da gestão no meio não grava nada. Testes: `school-people-routes.test.ts` e, no Postgres
     do CI, `tests/db/isolation.test.ts`.
  7. O relatório para baixar devolve 401, 403 e 404 com a frase de cada um, e não mais 502. A tela
     baixa com `fetch` e mostra a recusa na página. Testes: `relatorio-rota.test.ts`,
     `gestao-telas-3.test.tsx` e a prova de navegador `relatorios-browser.mjs` (CI).
  8. As leituras conferem a forma do corpo. A escola sem `school` (e cada lista sem o array) é
     `{ok:false}`, e a página mostra o cartão de erro. Teste: `escola-leituras.test.ts`.
  9. `POST /members/school/curriculum-refs` recusa a sessão de suporte (`x-auth-impersonator-id` ou
     o modo de impersonação). Teste: `packages/members/tests/integration/school-curriculum-refs.test.ts`.
- **Provas da revisão** (um arquivo por vez; cada correção tem teste que falhou sem ela):
  - CI: `railway-config.test.ts` (52), `staging-native-autodeploy-guard.test.ts` (17) e
    `kids-journey-railway.test.ts` (47);
  - institutions: `env` (13), `school-people-routes` (5), `institution-people.service` (31) e
    `people-routes` (8). `tests/db/isolation.test.ts` pula aqui sem banco: o caso novo só qualifica
    o SQL no CI;
  - members: `school-curriculum-refs` (4);
  - escola: `impressos-pdf` (12), `escola-bff` (10), `relatorio-server` (6), `relatorio-rota` (2),
    `gestao-telas-3` (10), `escola-leituras` (3) e `gestao-rules` (9);
  - Biome nos arquivos mexidos. `typecheck` (inclusive o da IaC), `next build`, as provas de
    navegador e as suítes inteiras ficam com o CI.

### A3. App Escola: as telas do professor (commit local)

As nove telas do professor do canvas (P1 a P9) entram no `packages/escola`, no lugar das páginas
provisórias. Elas seguem o molde da A2: a página do servidor faz o portão e lê, a vista mora em
`components/screens/` e as ações chamam o BFF `/api/escola/*`. A copy é a do canvas. Onde o dado não
existe, a tela não inventa: o item fica de fora e está listado nos limites.

- **P1 Minhas turmas** (`/turmas`, o professor). As turmas da professora (`class_teachers`), a
  atividade aberta de cada uma com quem começou e concluiu e o prazo, "Abrir a turma" e "Começar a
  aula". "Pede sua atenção" mostra os trabalhos para olhar e os recados de alunos sem ler. "Antes da
  aula" lembra a aula da Jornada em andamento que a professora ainda não fez. "Sua formação" mostra a
  trilha em andamento. A gestão e a coordenação seguem no G7, que ganhou "Abrir a turma".
- **P2 A turma** (`/turmas/[id]`). A atividade atribuída com os primeiros alunos, os rascunhos, as
  atividades anteriores, o andamento e o recado do "Feita antes". A aba Alunos (`?parte=alunos`)
  mostra cada matrícula com a situação em texto.
- **P3 Atividades** (`/atividades`). O catálogo da Biblioteca Escolar com o guia de cada atividade (o
  que o aluno faz, como saber se praticou, os apoios e a BNCC), o filtro do tempo e "Atribuir". O
  catálogo só aparece quando alguma turma de quem lê está coberta pelo contrato. Sem turma coberta, a
  tela diz que a turma sem biblioteca atribui só as aulas da Jornada.
- **P4 Jornada** (`/jornada`). O currículo publicado, posto por posto, com os nomes de lá. Em cada
  posto, o curso da trilha 2D, o 3D e a missão, com as aulas numeradas como na execução. Cada aula diz
  o que a conta da professora já fez e o que as turmas fazem com ela, com "Ver aula" e "Atribuir". O
  cartão da aula mostra o curso, o tempo, a BNCC e se ela conclui no tablet da escola.
- **P5 Atribuir atividade** (`/atividades/atribuir?aula=` ou `?atividade=`). A turma (no endereço), a
  turma toda ou alguns alunos, a instrução, o prazo e "pode continuar em casa". "Salvar rascunho" ou
  "Atribuir a N alunos". Cada formulário tem um `requestId`, então o clique repetido não cria duas
  atividades. "Antes de atribuir" confere os alunos, o tablet, o guia, quem ainda não entrou e quem
  espera o acesso. A atividade da biblioteca só vai para as turmas cobertas.
- **P6 Em sala** (`/turmas/[id]/aula`). Sem aula aberta: começar, com a duração, a atividade e o Zappy
  desde o começo (só onde a regra da turma é "quando o professor liga"). Com a aula aberta: o horário,
  quem concluiu, quem está fazendo, quem não começou, a turma agora, o interruptor do Zappy (desliga
  sozinho no fim) e "Encerrar a aula" com confirmação.
- **P7 Resultado da atividade** (`/atividades/[id]`). Os quatro números, a tabela por aluno com o
  filtro "Para você olhar", os objetivos da aula e os recados novos. A professora muda o prazo e a
  instrução (versão nova), envia para quem entrou depois, encerra e baixa a planilha. O rascunho
  mostra "Atribuir agora" e "Descartar o rascunho". A aula que não conclui no tablet diz isso em texto.
- **P8 Trabalho do aluno** (`/atividades/[id]/alunos/[matricula]`). A situação e os objetivos da aula, a
  instrução e a versão que o aluno viu, e a conversa da atividade com ele. Abrir a conversa marca os
  recados novos do aluno como lidos. O recado da professora aparece para o aluno na atividade; a
  família lê no Família.
- **P9 Formação** (`/formacao`). As trilhas da formação (cursos publicados com destino `escola`) com o
  progresso da conta, a próxima aula, os encontros da implantação, a Jornada do professor e os
  certificados das trilhas para baixar.
- **Serviço das escolas.**
  - `GET …/school/my-classes` devolve a vista inteira da turma (`SchoolTeacherClassView` estende
    `SchoolClassView`): a regra do Zappy, a Biblioteca Escolar do contrato em vigor e quem dá aula
    junto, mais o ano letivo.
  - `GET …/school/implantation` abre ao professor só com os encontros.
  - Rota nova `GET …/school/classes/:classId/students`: as matrículas abertas da turma. A professora
    só nas turmas dela; a de outra pessoa é 404.
- **Members** (`SchoolTeachingService`, só leitura, só a sessão do app Escola com vínculo de equipe,
  sem contexto Kids e sem suporte; a rota da BNCC da A2 passou a usar a mesma régua):
  - `GET /members/school/journey?level=`: os postos e o posto pedido, só com o curso canônico da
    Jornada no ar, as aulas publicadas e as conclusões da própria conta (`adult_account`);
  - `POST /members/school/lessons` `{lessonIds}` (até 20): o cartão de cada aula, com
    `tabletCompletion` pela régua `schoolLessonGated` do E6;
  - `GET /members/school/library`: a Biblioteca Escolar publicada com o resumo de cada atividade no ar;
  - `GET /members/school/formation`: os cursos publicados com destino `escola`.
- **Borda.** `institutions-space-school-class-students` e as quatro leituras
  `members-school-journey|lessons|library|formation` em `institutions-routes.ts`. O Kids não alcança
  nenhuma.
- **BFF.** A tabela da A2 ganhou o `PATCH`, o prazo de cada chamada e as mutações do professor:
  criar e atribuir, mudar o prazo, a instrução e "em casa", atribuir o rascunho, encerrar, enviar para
  quem entrou, o recado e o lido, começar a aula, o Zappy e encerrar a aula. Gestão, coordenação e
  professor chamam; o serviço confere a turma de quem chama. O download do certificado reexporta a
  rota do member-shell (`api/certificates/[id]/download`).
- **Provas locais** (um arquivo por vez):
  - institutions: `institution-school.service` (12), `institution-school-activities.service` (20),
    `activities-routes` (4) e `school-routes` (7);
  - members: `tests/integration/school-teaching.test.ts` (5) e `school-curriculum-refs` (4);
  - gateway: `institutions-config` (42) e `route-registry` (41);
  - escola: `professor-rules` (13), `professor-bff` (6), `professor-leituras` (6), `professor-telas-1`
    (8) e `professor-telas-2` (10), mais os da A1 e da A2 que a A3 toca (`escola-bff` 10,
    `gestao-telas-1` 12, `escola-menu` 7, `escola-leituras` 3, `escola-next` 5, `escola-sidebar` 4);
  - os nove fixtures de navegador empacotados com o `bun build` (só o pacote, sem navegador);
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `next build`, `typecheck`, as suítes inteiras, as nove provas de
  navegador (`packages/escola/tests/<tela>-browser.mjs`, passo "Telas do professor do app Escola (A3,
  P1 a P9)") e o SQL real: o caso do `myClasses` em `institutions/tests/db/isolation.test.ts` e
  `members/tests/db/school-teaching.test.ts` (as conclusões só da conta adulta, com um perfil de mesmo
  UUID ao lado, e a biblioteca sem a revisão retirada por segurança).
- **Limites:**
  - ~~**Sem player de aula no Escola.**~~ Fechado na A4: o Escola abre o curso e a aula, e "Fazer a
    aula" (P4, P1) e "Continuar" (P9, P1) levam a eles. "Testar como aluno" (P3) segue fora (ver A4,
    Limites).
  - ~~**As trilhas da formação não abrem pela licença.**~~ Fechado na A4: o curso com destino
    `escola` abre só pela licença do professor, com o contrato em vigor.
  - **Antes da conversão da J5**, a Jornada do professor lê as conclusões nas aulas canônicas. O que a
    conta concluiu nas cópias `-adulto` não aparece até a conversão.
  - **Pedidos de ajuda e mural.** P1, P2 e P6 não têm os pedidos de ajuda, a fila nem o mural da turma
    (os limites do E6). "Pede sua atenção" mostra só os trabalhos para olhar e os recados sem ler.
  - **"Chamar a professora" (lote K).** O recado marcado ainda não existe em `SchoolMessageView`. O P8
    já tem o gancho (`isHelpCall`) e o desenho próprio (`data-kind="ajuda"`, "Chamou a professora").
  - **P1.** "Próxima aula" não aparece: não existe horário da turma.
  - **P3.** Os filtros Conteúdo e Ano não têm dado (a atividade não tem matéria nem ano escolar). Só a
    Biblioteca Escolar existe como biblioteca do contrato. A leitura do catálogo no Members serve
    qualquer sessão da equipe de uma escola (é conteúdo de autoria, igual para todas); o "só o que a
    escola contratou" vale na tela e ao atribuir, no serviço das escolas.
  - **P4.** O mapa mostra a trilha 2D, a 3D e a missão. Os Poderes, os Extras e as Maestrias (a aba
    Lenda do canvas) não entram. O cartão não tem a ferramenta da aula nem as habilidades.
  - **P5.** A versão para a turma e o apoio de cada aluno não existem (limite do E4). A mudança do
    prazo não guarda histórico, então a dica fala só da instrução.
  - **P6.** "Nos tablets", "Pedem ajuda", "Parados" e a fila de ajuda não têm dado. Os números são os
    do resultado da atividade da aula.
  - **P7.** "Onde a turma mais trava", as habilidades, os testes do guia e a coluna de ajuda não
    existem (limites do E4). A planilha é montada no navegador com a página da tela (até 60 alunos, a
    turma inteira).
  - **P8.** "Jogar o projeto" e "Ver os blocos" não aparecem (a escola não lê o projeto do aluno).
    "O que a aula pede" mostra quantos objetivos foram cumpridos, sem o nome de cada um. "Marcar como
    concluída" não existe (limite do E4).
  - **P9.** Os certificados são os da própria conta cujo curso é uma trilha (pelo `courseId`; o
    Members anterior ao campo, pelo slug da emissão).
  - **Funções.** A gestão e a coordenação também abrem Atividades, Jornada, Formação, a turma, a aula em
    sala, o resultado e o trabalho do aluno (o serviço deixa). O P1 é só do professor.
  - **SQL local.** No lote, a leitura das credenciais do Postgres local foi recusada pelo classificador
    de permissões (`docker inspect sz-p103-pg`). Na revisão, a bateria das instituições rodou no
    Postgres local (abaixo); a do Members segue para o CI.
- **Revisão** (05/12/2026, os achados da revisão de código da A3, um por linha):
  1. **Planilha do P7.** `resultsCsv` usa o `formatSchoolCsv` do core, a mesma régua do G12. O nome ou
     o título que começa com `=`, `+`, `-` ou `@` sai com `'` na frente e não vira fórmula. O app não
     monta outro CSV (a planilha do G7 vem pronta do serviço).
  2. **P8 sem a conversa.** A marca de lido só existe quando os recados apareceram na tela. A conversa
     que não carregou não marca nada.
  3. **P8 da gestão e da coordenação.** Só o vínculo `professor` marca os recados do aluno como lidos
     ao abrir (`markRead`, dito pela página). A gestão e a coordenação leem sem marcar.
  4. **`requestId` do P5.** O id é de cada pedido, não do formulário. Repetir o mesmo pedido mantém o
     id. Trocar a turma, quem recebe, o conteúdo ou o botão (rascunho ou atribuir) faz um id novo.
  5. **A turma até o P5.** "Atribuir nova" e "Escolher na Jornada" do P2 levam `?turma=`. A Jornada
     guarda a turma (só um uuid) nos postos, em "Ver aula" e nos "Atribuir", e o "Trocar" do P5 também.
     O P5 escolhe a turma quando ela é de quem atribui; senão, a primeira.
  6. **"Pede sua atenção" contado no serviço.** Rota nova `GET …/school/attention`
     (`activities.attention`; na borda, `institutions-space-school-attention`, 15 s). Só nas turmas da
     própria pessoa (`class_teachers`): as atividades abertas e as encerradas com recado de aluno sem
     ler (até 20 de cada), com os recados sem ler e os trabalhos para olhar da biblioteca (uma leitura
     das tentativas no Members por atividade, depois da transação). A porta nova `unreadActivities`
     lê no espaço da escola, sob a política. O P1 usa essa conta; sem ela, diz que não carregou.
  7. **Jornada não publicada.** O `journey()` do Members devolve a vista vazia quando a política da
     Jornada está sendo preparada ou não está publicada. O P4 e o P9 dizem "A Jornada ainda não foi
     publicada". Outra falha continua falha.
  8. **"Fazendo" do P6.** Conta só em andamento e parou no meio (`doing`). Quem está "Para você olhar"
     fica só no número dele.
  9. **Certificados do P9.** A lista do Members manda o `courseId` (o `courseRef` é o slug da emissão).
     O P9 acha o certificado pelo curso da trilha; sem o id, pelo slug. A leitura segue o `nextCursor`
     até 5 páginas, e uma página que falha faz a leitura falhar.
  10. **Volta do P7.** A volta para a turma só aparece quando a página da turma abre para quem lê
      (`readTeachingClass`); a turma de um ano encerrado volta para Turmas. A volta do P8 é o P7, que
      sempre abre quando o P8 abre.
  - **Provas** (um arquivo por vez; cada teste novo reprovou sem o conserto e passou com ele):
    - escola: `professor-rules` (15), `professor-telas-1` (10), `professor-telas-2` (15),
      `professor-leituras` (8), `escola-leituras` (3) e o novo `professor-paginas` (5, as páginas do
      servidor chamadas como função);
    - institutions: `institution-school-activities.service` (21), `activities-routes` (5) e
      `school-student-routes` (4);
    - members: `tests/integration/school-teaching` (6), `tests/unit/learner-certificate` (5) e
      `tests/integration/certificate` (31);
    - gateway: `institutions-config` (42) e `route-registry` (41);
    - banco local: `institutions/tests/db/isolation.test.ts` (63) num banco novo, com o caso novo da
      atenção (quem dá aula só no 6º não vê a conta do 5º; a escola D não vê a de C nem pedindo pelos
      ids). Tirar da consulta o filtro da turma derruba o caso.
  - **Não rodou aqui:** `members/tests/db/school-teaching.test.ts` (o comando foi recusado pelo
    classificador), o `typecheck`, as suítes inteiras, o `next build` e as provas de navegador (os
    fixtures do P1, P4, P7 e P8 foram atualizados).

### A4. App Escola: a aula da professora (commit local)

A professora estuda com a própria conta no Escola: a Jornada do professor (os cursos da Jornada
compartilhada) e as trilhas da formação (os cursos com destino `escola`). O curso e a aula moram
dentro das duas áreas do menu. O player é o do Família, com as mesmas peças do member-shell e as
mesmas rotas de aula.

- **Onde mora.** `/jornada/cursos/[slug]` e `/jornada/cursos/[slug]/aulas/[lessonId]`, e o mesmo em
  `/formacao/cursos/...`. Os `page.tsx` só chamam `escolaCoursePage` e `escolaLessonPage`
  (`server/course-pages.tsx`), com a área. O portão é o de toda página (sessão estrita do Escola,
  vínculo de equipe, área da função), e o `next` do login leva o endereço do curso ou da aula.
- **Leitura.** `server/course-reads.ts` lê `/members/courses/:slug` e `/members/courses/:slug/lessons/:id`
  com `audience=adult` (as rotas que o Família lê), sem renovar o token. A página trata cada resposta:
  - 200: o curso (`CursoView`) ou o player;
  - 403: "Este curso não abre para a sua conta agora" (sem a licença ou sem o contrato em vigor);
  - 423: a trava da Jornada adulta ou, na aula, "Aula bloqueada" (a anterior);
  - 409 `COURSE_MOVED`: a cópia `-adulto` vai para o curso canônico na mesma área (J7);
  - 404 e slug ou id tortos: `notFound`.
- **O curso** (`components/screens/curso-screen.tsx`, no visual do Escola). As aulas na ordem, com o
  estado em texto ("Você fez", "Continue aqui", "Abre quando a anterior for concluída"), a aula
  travada sem link, o progresso da conta e o botão "Começar", "Continuar" ou "Ver de novo".
- **A aula** (`components/course/escola-lesson-player.tsx`). As mesmas peças do Família:
  `LessonResume`, `LessonSections`, `CreatorLessonBlocks` (vídeo com a posição, partes, blocos, quiz,
  Estúdio, Pinta, Molda, materiais, certificado), a lista de aulas e a celebração. Fica de fora o que
  o Escola não tem:
  - as recompensas da gamificação na tela (o servidor grava o mesmo que no Família);
  - o "Preciso de ajuda" (o Escola não tem Recados). Chave nova no member-shell, `helpRequests: false`;
  - o Compartilhar no Mural (`enableStudioShare={false}`): os projetos ficam com a professora;
  - os links do "Como fazer" (`helpLinks: false`, viram texto).
  O Pinta guarda na conta adulta (`PintaAccountSession`), e a prévia do Clássico vem do servidor
  (`classicShellUrlForHost`).
- **A moldura** (`components/escola-frame.tsx`). Nas telas da escola, o menu e a área clara, como
  antes. Na aula, a barra escura com "Voltar para a Jornada" ou "Voltar para a Formação" no lugar do
  menu, e a aula na largura inteira. O curso, sozinho, segue com o menu.
- **CSS.** O mesmo gerador do Família (`ui/scripts/lesson-theme.mjs`): `globals.generated.css` junta
  o `globals.css` do Escola (as regras dele só valem fora da aula ou dentro de `sz-community-chrome`,
  onde moram o menu e a barra) e o tema das aulas (`creator-theme.css`, só sob `sz-lesson-ui`). O
  layout importa a folha gerada. O `globals.css` ganhou os pares de `@import` e `@source` do Estúdio,
  do Pinta, do Molda, do Molda Cenários, do Pensa, da ajuda e das cenas, e troca o
  `community-kids-theme.css` pelo `theme-kids.css` (que o importa e soma os apelidos `--sz-kids-*`).
  Depois de mexer no `globals.css`, `bun run lesson-theme:gen` na raiz (gera os dois apps).
- **CSP.** A régua da aula do Família, para o app inteiro (a navegação do Next conserva a CSP do
  primeiro documento): YouTube nocookie e Vimeo em `frame-src`, `https:` e `data:` onde o bloco
  interativo e o Estúdio pedem, `'wasm-unsafe-eval'` para o Molda, as origens do Python e do Pro
  publicado (o `Dockerfile` as passa ao `next build`). O microfone fica fechado (revisão da A4). A
  casca da prévia do Clássico tem a regra dela, na última posição, e a rota `v1/classic-shell/1.html`.
- **Rotas.** 47 atalhos de aula iguais aos do Família, byte a byte (`shell.routes.*`): aula,
  partes, blocos, quiz, entregas do Estúdio, do Pinta e do Molda, certificado, anexos e e-book,
  criações (o rascunho na conta), Estúdio da aula (runtime, contexto, carryover, Python), Pinta da
  conta e imagens da aula. O Pro da aula usa o mesmo construtor (`createLessonProRuntimeBuild`) com o
  `shell` do Escola. Revisão da A4: só as rotas que o player chama do navegador no Escola. Ficam de
  fora o Compartilhar no Mural e o jogo publicado (`publication`, `publish`, `publish-standalone`,
  `remix`, `describe`, `play/[id]`, `public-runtime`), as limpezas S2S (`cleanup`,
  `reservation-cleanup`), o Estúdio livre (`dependencies`, `free-build`, `free-options`,
  `free-runtime`, `student-tests`, `activity`, `example-files`, o tutor `zappy/*` e `ai-credits`), a
  medida dos mundos, o pedido de ajuda do Pinta (`recovery-help`), a voz (`narrate`, `transcribe`) e o
  `section-help`.
- **Botões das telas do professor.**
  - P4: "Fazer a aula" (ainda não feita) e "Ver aula" (feita) abrem a aula. O título da aula escolhe
    o cartão ao lado, que também ganhou o botão da aula. Revisão da A4: só a aula que abre para a
    conta; a travada leva ao curso ("Ver o curso").
  - P9: "Continuar" ou "Começar" no cartão da trilha em andamento e em cada trilha; a trilha
    concluída abre o curso ("Ver a trilha").
  - P1: "Fazer a aula N" na aula de antes (revisão da A4: só quando ela abre; senão "Ver o curso") e
    "Continuar" na formação.
- **Members: a trilha da formação pela licença.** `CheckAccessService.assertSchoolCourse`: o curso com
  destino `escola` abre só com a sessão do app Escola, o vínculo de equipe atestado e a fonte
  `institution_link` vigente com o contrato da escola em vigor (`staffJourneyLicensed`, a mesma da
  Jornada do professor). A compra pelo slug e a chave-mestra do adulto não abrem nem são consultadas.
  No Kids e no Família o curso é recusado antes (`courseServesSession`), também pelo id direto. Sem
  trava de posto e sem currículo. A Jornada compartilhada segue a regra da revisão da E6 (antes da
  conversão da J5, só o curso com cópia provada). A V1 e a sombra dos cursos gravados da criança não
  mudam.
- **Progresso.** É o da conta adulta (`adult_account`), pelos mesmos gravadores do Família. A mesma
  aula feita no Família aparece feita no Escola, e o contrário. Antes da conversão da J5, o Família
  ainda lista as cópias `-adulto`: aí o que a conta fez na cópia aparece no Escola só depois da
  conversão (limite da A3).
- **Registros.**
  - `packages/escola/package.json`: o dev e o build sincronizam os recursos da aula, conferem a folha
    gerada e copiam a arte do Zappy, como o Família. O `Dockerfile` roda esse build.
  - Raiz: `lesson-theme:gen` e `lesson-theme:check` cobrem o Escola; `biome.json` ignora a folha
    gerada; `.gitignore` ignora `packages/escola/public/edisvg/`, e o do pacote ignora o som e a moeda
    copiados.
  - `public/studio-blockly` (pelo `studio/scripts/sync-blockly-media.ts`, que ganhou o host do
    Escola) e `public/studio-sounds`.
  - `.railway/variables.ts`: o `escola` declara as variáveis da aula (`R2_*`, `STUDIO_PRO_RUNTIME_*`,
    `STUDIO_PYTHON_*`), a `APP_PUBLIC_URL` (revisão da A4) e, só no staging,
    `STUDIO_CLASSIC_SHELL_ENABLED`. Na ativação do serviço, criar também essas, com os valores do
    `community` do staging (`docs/ambientes-e-fluxo.md`, "App Escola"). Declarada e ausente do painel,
    a variável é pulada pelo plano. Revisão da A4: `ELEVENLABS_*` e `STUDIO_EXAMPLES_ORIGIN` saíram
    com as rotas do Estúdio livre e da voz.
  - `ci.yml`: passo "Aula da professora no app Escola (A4, curso e aula)". O executor das provas de
    navegador usa a folha gerada e ganhou `splitting` (a aula traz o Estúdio, o Pinta e o Three.js).
- **Provas locais** (um arquivo por vez; os testes novos falharam sem a mudança):
  - members: `tests/unit/school-formation-access.test.ts` (6, falhou sem a mudança),
    `school-e6` (17), `course-serves-session` (4) e `shared-journey-adult-access` (5);
  - member-shell: `tests/lesson-help-requests.test.tsx` (2, falhou sem a mudança);
  - escola: `aula-telas` (8), `aula-paginas` (6), `aula-rotas` (4), `aula-csp` (3),
    `professor-telas-1` (11), `professor-telas-2` (16), `professor-rules` (15), `professor-paginas`
    (5), `professor-leituras` (8), `escola-next` (6), `escola-session` (10), `escola-sidebar` (4) e
    `escola-menu` (7);
  - ui: `lesson-theme` (9, com o caso do Escola), `system-escola` (4) e `tool-chrome` (45);
  - studio: `src/blockly/media.test.ts` (1, confere o host novo);
  - CI: `railway-config` (52), `kids-journey-railway` (47), `staging-deploy-workflow` (22) e
    `staging-build-paths` (14);
  - os fixtures `curso`, `aula` (com `splitting`), `minhas-turmas`, `jornada` e `formacao` empacotados
    com o `bun build` (só o pacote, sem navegador);
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `next build`, `typecheck`, as suítes inteiras e as provas de navegador
  (`curso-browser.mjs`, `aula-browser.mjs` e as da A3 que mudaram: P1 e P4). Nenhum SQL novo: a
  licença com o contrato em vigor já tem a prova de banco da E6 (`members/tests/db/school-access`).
- **Limites:**
  - **"Testar como aluno" (P3) fica de fora.** O botão é da atividade da Biblioteca Escolar, e o
    player de atividades (P1-11) só existe com tentativa gravada. A prévia que não grava nada
    (`LessonPreviewProvider`) é o ensaio de autoria do Admin, para blocos de aula, e mora no Admin.
    Abrir uma prévia segura da atividade pede um modo de ensaio no player de atividades.
  - **Sem "Preciso de ajuda" na aula.** O Escola não tem Recados para a resposta da equipe. A Ajuda do
    Escola segue provisória.
  - **Sem fala na aula (revisão da A4).** O microfone fica fechado (`microphone=()`). Ligar a fala
    (voz para texto) na aula do Escola pede `VOICE_INPUT_ENABLED` e `OPENROUTER_API_KEY` no serviço, a
    rota `voice/transcribe`, o `voiceInput` no player e `microphone=(self)`.
  - **Ferramenta à parte.** A parte da aula com `externalTool` aponta para `/pinta` ou `/estudio`,
    que o Escola não tem. O Pensa também não abre no Escola.
  - **Gamificação.** A conta ganha no servidor o que o Família daria, mas a tela não mostra XP,
    conquistas nem o troféu do quarto. O baú da unidade recusa a licença do professor (pede a compra
    do curso).
  - **Prévia da equipe** (`content_preview`). Usa as peças do member-shell com o visual do Família. A
    leitura da prévia não diz a distribuição, então a área do endereço vale; e o P1 e o P4 levam ao
    curso, não à aula.
  - **A `APP_PUBLIC_URL` do Escola é a base do Família (revisão da A4).** O QR do certificado leva ao
    `/validar` do Família. As rotas do member-shell que leem a variável como a própria origem
    (publicar no Mural, OpenRouter, Estúdio livre do Pro, arquivos do avatar e da morada) não existem
    no Escola, e o `aula-rotas.test.ts` recusa que entrem. Se uma delas for preciso, a base do QR
    pede uma variável própria.
  - **O P1 e o P4 leem o curso de cada aula** para saber se ela abre (uma leitura por curso do posto,
    a mesma da página do curso). Curso que não carregou leva ao curso, não à aula.
  - O push, o deploy e a criação das variáveis no painel ficam com quem coordena.
- **Revisão** (correções da revisão de código da A4):
  1. O `Dockerfile` do Escola declara os `ARG` que o `next.config.ts` lê no build
     (`STUDIO_PYTHON_FRAME_ORIGINS` e `STUDIO_PRO_RUNTIME_URL`), como o do Família. Sem eles a CSP
     publicada saía sem as origens do Python e do Pro. Teste: `scripts/ci/next-csp-build.test.ts`
     (confere cada `process.env` do `next.config.ts` nos quatro apps).
  2. O registro do download do bloco de material leva a sessão que o BFF verificou (o app e os
     vínculos da claim `inst`). O Members monta a mesma `CourseSession` dos outros caminhos, com o
     sujeito do ator, e recusa o app que não casa com o ator. A professora grava o download da trilha
     no Escola; o canônico da Jornada no Família também (fecha o limite da J7). Kids e Família seguem
     recusados no curso do Escola. Testes: `members/tests/integration/school-material-download.test.ts`
     e `member-shell/tests/material-download-protection.test.ts`.
  3. O certificado do Escola sai com o QR: a `APP_PUBLIC_URL` entra na lista do `escola` (no staging,
     a URL pública do Família, que serve `/validar`). A chave do PDF no R2 leva a base da verificação:
     o PDF sem QR nunca serve o pedido com QR. Testes: `member-shell/tests/certificate-pdf.test.ts` e
     `scripts/ci/railway-config.test.ts`.
  4. O curso ao vivo com destino `escola` passa pela licença do professor antes da régua da vaga. Os
     outros cursos ao vivo seguem como sempre. Testes: `members/tests/unit/school-formation-access.test.ts`
     e `tests/integration/live-course.test.ts` (sem mudança).
  5. "Fazer a aula N" (P1) e "Fazer a aula" (P4) só levam à aula que abre para a conta. A página lê o
     curso (a trava de cada aula); a travada leva ao curso ("Ver o curso"). Testes:
     `escola/tests/professor-telas-1.test.tsx` e `professor-paginas.test.ts`.
  6. A área segue o curso lido. O Members passou a mandar `origin` e `destination` no detalhe do
     curso: o curso da Jornada vai para a Jornada, a trilha para a Formação e o resto é 404. A trava
     do curso inteiro é da Jornada, e o recado diz a área. Testes: `escola/tests/aula-paginas.test.ts`
     e `members/tests/unit/course-detail-distribution.test.ts`.
  7. O microfone fica fechado no Escola (`microphone=()`). A CSP não tinha relaxação só da voz.
     Teste: `escola/tests/aula-csp.test.ts`.
  8. Só ficam as rotas de aula que o player chama no Escola (47 atalhos e o Pro da aula). Saíram 20
     rotas: o jogo publicado, as limpezas S2S, o Estúdio livre, a medida dos mundos, o pedido de ajuda
     do Pinta, a voz e o `section-help`. Teste: `escola/tests/aula-rotas.test.ts` (as de fora existem
     no Família e não existem no Escola).
- **Provas da revisão** (um arquivo por vez; cada correção tem teste que falhou sem ela):
  - CI: `next-csp-build.test.ts` (8) e `railway-config.test.ts` (52);
  - members: `school-material-download.test.ts` (5), `school-formation-access.test.ts` (11),
    `course-detail-distribution.test.ts` (1), `live-course.test.ts` (30), `school-e6.test.ts` (17),
    `shared-journey-adult-access.test.ts` (5), `native-material-download-review.test.ts` (1) e
    `material-video-sections.test.ts` (4);
  - member-shell: `material-download-protection.test.ts` (5) e `certificate-pdf.test.ts` (20);
  - escola: `aula-rotas` (5), `aula-csp` (4), `aula-paginas` (9), `professor-telas-1` (13),
    `professor-paginas` (7), `aula-telas` (8), `professor-telas-2` (16), `professor-leituras` (8),
    `professor-rules` (15), `escola-next` (6), `escola-session` (10), `escola-menu` (7) e
    `escola-sidebar` (4);
  - Biome nos arquivos mexidos. `typecheck`, `next build`, suítes inteiras e as provas de navegador
    (P1 e P4 mudaram os dados dos fixtures) ficam com o CI. Nenhum SQL novo.

### K. Kids com escola: o tablet, o crachá e as telas do aluno (commit local)

O aluno entra no tablet da escola com o crachá e faz as atividades da escola no Kids. As telas são
as do canvas: K1 a K7. O Kids de casa ganha a parte Atividades (K7).

- **Onde mora.** Tudo no `community-kids`, em `/escola/*`, fora do `(app)` e fora dos prefixos
  protegidos do proxy. O `/login/aluno` (a entrega do aparelho da família, com `?perfil=`) não
  mudou.
  - `/escola/entrar` (K1), `/escola/sair` (K6) e, com a moldura do tablet, `/escola` (K2),
    `/escola/atividades` (K7), `/escola/atividades/[id]` (K3), `/escola/aula/[lessonId]` (K3),
    `/escola/recados` (K4) e `/escola/mural` (K5). Em casa, `/atividades` (K7).
  - BFF em `/api/escola/*`: 13 atalhos de uma linha para `shell.routes.school*` do member-shell.
- **A sessão do crachá no app (member-shell).**
  - Cookies próprios do tablet, fora da sessão do Kids: `<base>_tablet` (o token do aparelho, um
    ano), `<base>_escola` (o access token da claim `school`, sem refresh) e `<base>_escola_apelido`
    (só para a tela, preso ao id da sessão). Todos HttpOnly e `__Host-` em produção.
  - `verifySchoolAccessToken` (`server/session.ts`) é a única porta que aceita a claim `school`:
    assinatura, prazo e forma (sem `act`, `pfl`, `inst` nem `app`). O `claimsToUser` continua
    recusando a sessão do crachá; nenhuma outra rota nem página do app a enxerga.
  - `server/school-tablet.ts` guarda e lê os cookies e chama a borda com o Bearer do tablet
    (`bearerGatewayFetch`). `routes/school-tablet.ts` tem as rotas: preparar o tablet, o "É
    você?", entrar, renovar, sair, a lista, abrir, os recados, o chamado, a tentativa da
    biblioteca e a aula (ler, posição, concluir).
  - As mutações exigem a prova da página (`x-sz-session` igual à sessão do crachá de agora): a
    página esquecida do colega anterior não fala por quem entrou depois. O token do aparelho
    nunca vai para o navegador.
  - O proxy não aplica a prova da sessão do Kids em `/api/escola/*`, e o `kidsMayUseBff` deixa a
    área para os handlers. O anti-CSRF de mesma origem continua.
- **K1 Entrar com o crachá.** Sem o tablet preparado, um adulto da escola digita o código de 10
  minutos do G11. Preparado, o aluno aponta o crachá para a câmera (QR pelo `BarcodeDetector` do
  navegador) ou digita o código, e o tablet pergunta "É você?" com o apelido, a turma e a escola.
  A câmera abre só nesta página (`Permissions-Policy` própria no `next.config.ts`). Erros em texto:
  crachá errado, 10 tentativas por tablet, tablet desligado.
- **K2 Início no tablet.** A moldura escura do Kids com o menu reduzido (`navItemsForSession('school')`
  em `nav.ts`): Início, Atividades e Mural da escola; Recados e Sair no rodapé; o apelido e a turma
  no pé. Sem Criar livre, Oficinas, Arquipélago, Comunidade, Meu espaço e Cursos. O cartão "Da
  escola" no topo e o aviso de recado novo.
- **K3 Atividade da escola.** A instrução de agora (abrir guarda a versão vista, depois que a tela
  aparece), as partes da aula da Jornada e "Continuar a aula", ou a atividade da biblioteca com
  "Começar a atividade".
  - **"Chamar a professora".** Um recado do aluno marcado (`kind: 'ajuda'`) na conversa da própria
    atividade, pela rota de recados que a sessão do crachá já alcançava. Migration gerada
    `0024_k_recado_ajuda`: a coluna `assignment_messages.kind` (`recado` ou `ajuda`, padrão
    `recado`) e o CHECK que deixa o chamado só para o aluno. A `0023` não deixa o espaço mudar a
    coluna. Chamar de novo antes de a professora ler devolve o mesmo chamado (200). O P8 do app
    Escola mostra "Chamou a professora" (`isHelpCall` lê o campo), e o P1 conta os chamados à parte
    (`helpCalls`).
  - **A aula no tablet** (`/escola/aula/[lessonId]`): o texto e o vídeo de cada parte, a posição do
    vídeo guardada e "Travei nesta parte" (o chamado leva a parte). O que pede a conta fica "com a
    professora". A aula com trava diz "Essa aula você termina com a professora" e não mostra o
    "Concluir"; o 409 `SCHOOL_LESSON_GATED` vira o mesmo recado.
  - **A tentativa da biblioteca sem conta.** Rota interna nova do serviço das escolas
    `POST /institutions/internal/school-student/recipient` (só o HMAC do `members`): confirma a
    matrícula ativa do perfil na escola da sessão, o `recipientId`, a atividade aberta e da
    biblioteca e a revisão presa. No Members, `SchoolStudentActivityService` e a rota
    `POST /members/school-student/activities/:activityId/attempt`: a revisão presa sem retirada que
    bloqueia, a primeira variante `home`, a vaga da Biblioteca Escolar da escola da sessão (a
    concessão vira a licença) e o gravador `startSchoolAttempt` (família e conta nulas, origem
    `institution_assignment`, a aberta volta como está, a corrida cai no único parcial). Na borda,
    `members-school-student-activity-attempt` (só a sessão do crachá, só `POST`) e
    `institutions-internal-school-student-recipient`.
- **K4 Recados.** Uma conversa por atividade da escola. Abrir marca os recados da professora; o
  recado do aluno vai para a conversa. O chamado aparece como "Você chamou a professora".
- **K5 Mural da escola.** Estado em texto ("O mural da escola ainda não abriu"), sem jogos e sem
  "Publicar".
- **K6 Sair.** A lista do que a criança fez nesta vez fica só na memória da página
  (`lib/school-tablet-work.ts`): a gravação em andamento espera até 5 segundos, e o que não salvou
  ou não foi mandado aparece antes de sair ("Voltar e terminar" ou "Sair mesmo assim"). Com tudo
  salvo, encerra a sessão no Auth, mostra o que ficou guardado e devolve o tablet ao crachá com a
  página carregada de novo.
  - **Parado.** O relógio (`school-tablet-watch.tsx`) renova a sessão com atividade (no máximo a
    cada 2 minutos), pergunta "Você ainda está aí?" aos 8 minutos e sai sozinho aos 10, encerrando
    a sessão. A sessão encerrada no servidor também volta ao crachá.
- **K7 Atividades.** A mesma tela (`activities-view.tsx`) no tablet e em casa.
  - No tablet: o Para fazer com o "Da escola".
  - Em casa (item novo "Atividades" no menu, fora da barra do celular): Para fazer, Minhas
    bibliotecas e Continuar (as bibliotecas e as tentativas da família da P1-11) e o cartão "Cada
    coisa no seu lugar".
- **Provas locais** (um arquivo por vez; cada teste novo falhou sem a mudança):
  - core: `institution-school-activities` (8, com o caso de importações que já estava vermelho);
  - institutions: `school-student-routes` (7), `institution-school-activities.service` (21),
    `activities-routes` (5), `institution-school-access.service` (12), `migrations-journal` (8) e
    `tests/db/isolation.test.ts` num banco novo (64 de 64, com o caso K do chamado);
  - members: `tests/unit/school-student-activity` (5), `school-e6` (17) e
    `tests/db/school-access.test.ts` num banco novo (15 de 15, com a tentativa sem conta e a corrida);
  - gateway: `school-licenses-routes` (9), `school-session` (7), `institutions-config` (42),
    `kids-access-policy` (24) e `route-registry` (41);
  - member-shell: `school-tablet-bff` (12), `kids-proxy-entrada` (10), `kids-bff-policy` (8) e
    `kids-study-bff` (24);
  - Kids: `school-nav` (4), `school-entry` (6), `school-exit` (7), `school-activity` (6),
    `school-activities-sections` (6), `escola-entrar-headers` (1), `nav-back` (23), `nav-menu` (9),
    `kids-nav-walls` (8) e os de copy;
  - escola: `professor-rules` (16), `professor-telas-1` (14) e `professor-telas-2` (16);
  - o fixture das telas (`tests/fixtures/school-tablet-browser.tsx`) empacotado com o `bun build`;
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as sete provas de
  navegador (`packages/community-kids/tests/escola-<tela>-browser.mjs`, passo "Kids com escola no
  tablet").
- **Limites:**
  - **"Chamar a professora" é um recado, não um pedido de ajuda.** O `HelpRequestService` recusa a
    origem `institution_assignment` e `help_requests.account_id` exige conta. A fila de ajuda do P6
    continua sem dado; o chamado aparece no P8 e na conta do P1.
  - **A aula no tablet é de leitura.** Só o texto, o vídeo, a posição e a conclusão das aulas sem
    trava (limite do E6). Quiz, Estúdio, Pinta, Molda, materiais e certificado ficam com a
    professora. As partes não têm "Feito" e "Agora" no tablet (o Members não guarda o progresso por
    parte do perfil sem conta), então o Início e a atividade não dizem "parte 3 de 5".
  - **A atividade da biblioteca começa, mas não abre o player.** O player de atividades (projeto,
    materiais, conferir) continua só na sessão de estudo da família. No tablet, "Começar" grava a
    tentativa da escola (a professora vê "Começou" no P7), e o resto é com a professora. A variante
    é a primeira `home` da revisão; sem ela, 409. A tentativa aberta por outro caminho (a da
    família) dá 409.
  - **Mural da escola contido.** O mural de instituição do Hub está contido desde 03/12 e a borda
    fecha o Hub para o crachá. Reabrir é decisão da coordenação (dependência). Por isso o K3 diz "A
    turma não vê este trabalho".
  - **O que o tablet não mostra.** Cursos, Meu espaço e o avatar (a sessão do crachá não alcança).
    O recado novo do Início não traz o trecho do recado: ler a conversa a marcaria como lida. Sem
    "Falar em vez de escrever" nos recados (a voz não abre para o crachá).
  - **Sem internet não há fila guardada.** A lista do "Sair" vive na memória da página. Sem
    internet, o tablet avisa e não sai; o texto não mandado não fica guardado para depois. A dica do
    canvas foi ajustada para o que é verdade.
  - **A câmera** depende do `BarcodeDetector` do navegador (Chrome no Android). Sem ele (iPad), o
    tablet diz em texto e o código digitado vale. A `Permissions-Policy` da câmera vale para o
    primeiro documento. O tablet abre o `/escola/entrar` como página nova; quem chega sem carregar
    (a sessão acabou e um link do tablet caiu no crachá) faz uma recarga (revisão, item 4).
  - **"Pode fazer em casa".** O K3 mostra o aviso quando a professora deixou. A continuação em casa
    (a leitura do "Da escola" pelo Kids de casa e o combinado da família) é da frente Família.
  - **Dependências da frente Família no K7:** o "Da escola" em casa e o "De casa" (sugestão dos
    responsáveis). Os dois não aparecem até a frente Família os criar. Em casa, o Para fazer fica
    vazio, com a frase de quando algo aparece.
  - Os números do menu do tablet vêm da lista lida no layout e só mudam na próxima página.
- **Revisão** (05/12/2026, os achados da revisão de código do K, um por linha; cada teste novo
  falhou sem a correção):
  1. **O vídeo conta como atividade.** O player do YouTube e do Vimeo é um iframe e a janela não vê
     o toque. A sessão do crachá expõe `markActivity` (`useSchoolActivity`), o relógio ouve, e a
     aula chama no andamento, na pausa e no play do vídeo. Assistir não pergunta "Você ainda está
     aí?" e renova a sessão. Teste: `school-activity.test.tsx`.
  2. **Um rascunho por conversa.** O texto do recado mora na memória da página
     (`writeSchoolDraft` em `lib/school-tablet-work.ts`), um por atividade. Trocar de conversa não
     leva o texto, e ir ao "Sair" e voltar encontra o texto. Apagado ou mandado, o item sai da lista
     do "Sair"; o mandado entra à parte como "Enviado". O item diz de qual atividade é ("Recado
     sobre ..."). Teste: `school-activity.test.tsx`.
  3. **O "Sair" sai sozinho.** O `/escola/sair` fica fora da moldura e ganhou o relógio só de saída
     (`renew={false}`). Com 10 minutos parado, encerra a sessão se ainda vale, apaga os cookies do
     crachá, esquece a lista e carrega o crachá de novo. Teste com relógio falso, na página de
     verdade: `school-exit.test.tsx`.
  4. **A câmera depois de chegar sem carregar.** "Voltar e terminar" renova a sessão: viva, volta
     sem carregar (a lista e os rascunhos continuam); encerrada, abre o crachá como página nova. O
     `BadgeCamera` carrega a página uma vez quando a política do documento bloqueia a câmera
     (`?camera=1` impede a segunda). Testes: `school-exit.test.tsx`, `school-entry.test.tsx` e a
     prova `escola-sair-browser.mjs`.
  5. **A conversa atrasada.** A resposta de uma conversa já trocada não entra na tela (a leitura
     guarda se ainda vale). Teste: `school-activity.test.tsx`.
  6. **Gravações da posição sobrepostas.** Cada gravação tem número, e só a mais nova muda o estado
     do "Sair". A conclusão confirmada passa na frente das posições que ainda voltam. Teste:
     `school-activity.test.tsx`.
  7. **O corpo do Auth nunca volta cru.** Preparar, o "É você?", entrar e renovar levam o token do
     aparelho ao Auth. A recusa devolve só o status, o código e o `retry-after`; o sucesso sem os
     campos esperados vira 502 fixo. O token do aparelho só vai para o cookie HttpOnly. Teste:
     `member-shell/tests/school-tablet-bff.test.ts`.
  8. **JSDoc no lugar.** O comentário do `insertAttempt` voltou para cima dele no
     `activity-attempts.repository.ts`; o `startSchoolAttempt` tem o próprio.
  - **Provas locais:** Kids `school-activity` (10), `school-exit` (9), `school-entry` (8) e os de
    copy (`copy-sem-travessao`, `copy-vocabulario`, `copy-sem-ia` e `copy-jornada`); member-shell
    `school-tablet-bff` (13); o fixture das telas empacotado com o `bun build`; Biome nos arquivos
    mexidos. O `copy-jornada` estava vermelho desde o K7 (o menu de casa ganhou "Atividades" e a
    lista do teste não): a lista foi acertada. **No CI:** `typecheck`, as suítes inteiras e as
    provas de navegador.

### F. Família com escola: o bilhete, a aba Escola, a fonte Escola e a família só com a escola (commit local)

A família faz o primeiro acesso com o bilhete da escola e acompanha o filho na escola pelo Família.
As telas são as do canvas: F1 a F7. A Conta e os Planos continuam no Kids, como a frente Família
deixou; o quadro "De onde vem o acesso de cada filho" mudou onde está (`/pais/conta` do Kids).

- **F1 a F3, o bilhete** (`/bilhete` no Família, fora do `(app)` e dos prefixos do proxy).
  - O QR do papel abre `/bilhete#codigo=…`. O código depois de `#` não chega ao servidor; a página o
    lê no navegador e o tira do endereço na hora. A família digita o nascimento do filho.
  - Sem sessão, a página pede para entrar e guarda o código só nesta aba (`sessionStorage`). O login
    volta ao bilhete (`/login?next=%2Fbilhete`, a única volta que o login do Família aceita); a
    sessão que acaba no meio do bilhete faz o mesmo, com o código digitado guardado na aba.
  - Conferir (`POST /api/familia/bilhete/conferir` → `/auth/school/tickets/check`): só depois de o
    código e o nascimento conferirem aparecem o nome, a turma e a escola.
  - Qual perfil segue: os perfis que o adulto organiza, com o mesmo nascimento primeiro (marcado só
    quando é um só). "Nenhum destes é <nome>" assume o perfil da escola, que passa a contar entre os
    filhos da conta (regra da revisão do E5). Nada se junta sozinho. Os filhos que não deu para ler
    não viram uma lista vazia: a tela pede para tentar de novo e não oferece o perfil da escola.
  - Resgatar (`POST /api/familia/bilhete/resgatar` → `/auth/school/tickets/redeem`): o "entre de
    novo" (`PARENT_REAUTH_REQUIRED`, login de até 15 minutos) abre a confirmação na própria página
    (senha ou código no e-mail, o `ConfirmIdentityForm` com `onConfirmed`) e refaz o pedido sem perder
    o que foi digitado.
  - Pronto: o que a escola vê e não vê, os combinados com a escola e "Ir para Minha família" (a aba
    Escola do filho). O mesmo adulto que abre um bilhete já usado vê "Este bilhete já foi usado por
    você".
  - "Tenho um código" na Conta do Família (`/conta`), só na própria conta do responsável.
- **A correção da matrícula depois do bilhete.** Ligar o perfil que a família já tinha muda o perfil
  no Auth, mas a matrícula do serviço das escolas ainda apontava o provisório (limite do E5). O BFF
  chama `POST /institutions/family/children/:id/school-sync` logo depois do resgate: o serviço
  confere no Auth quem pede (a regra está em "Serviço das escolas"), pergunta ao Auth os vínculos do
  perfil em todas as escolas e grava o perfil nas matrículas abertas, com as vagas do E6
  (`syncProfileLinks`; repetir não muda nada). A falha não desfaz o resgate: a tela diz que a escola
  ainda vai atualizar. O mesmo adulto que abre de novo um bilhete que já usou, ligando o perfil, faz
  a correção outra vez e vê o resultado dela.
- **F4, Minha família.**
  - O selo da escola ("Escola Ipê Amarelo · 5º ano B") nos cartões das crianças e na página do filho.
  - A aba Escola só para o filho com matrícula ativa (`ChildTab` `escola`).
  - O filtro Em casa e Na escola no Progresso. As habilidades contam o que o filho faz em casa (o
    tablet da escola não grava habilidade nem XP); "Na escola" diz isso e leva à aba Escola.
  - Os tablets da escola em Aparelhos: "Com o crachá, só na escola", selo "Da escola".
  - Em Limites, a conversa com o Zappy "Desligada pela escola", com a frase de quem desligou (os
    mesmos motivos de `SCHOOL_AI_CHAT_REASON_LABELS`, ditos ao adulto) e "Você pode desligar mais
    coisas, nunca ligar o que a escola desligou". A chave dos pais continua valendo para desligar.
- **F5, a aba Escola.** A escola, a turma, quem dá aula e desde quando; as atividades que o filho
  recebeu (aberta com o prazo e "pode continuar em casa", encerrada com a data); os recados da
  professora só para ler; os combinados ("Feita antes", a chave `shareJourneyCompletionsWithSchool`,
  desligada até a família ligar; o Zappy pela regra da escola); o que a escola vê e não vê; "Se
  <nome> sair da escola".
- **F6, a fonte Escola** (Kids, `/pais/conta`; desde o D1, Conta › Compras do Família). A vaga é POR PERFIL: a concessão efetiva do perfil na
  fonte `institution_contract`, lida no Members, nunca deduzida da conta. O filho com vaga ganha o
  selo "Escola" e "A escola paga a vaga de <nome> nas atividades da escola"; com o plano da família
  ativo, "As duas fontes somam". "Se algo mudar" ganha a escola: a escola deixar de pagar não muda a
  assinatura; a assinatura terminar não tira as atividades da escola na escola; a escola nunca cobra
  da família.
- **F7, a família só com a escola.** Filho com matrícula ativa, nenhum curso e o plano da família lido
  como `none`: o Início mostra a semana de cada filho na escola (a atividade aberta, o que praticou
  e o recado mais novo da professora), o que ele tem pela escola e o cartão comum do Sistema Zero
  Família. O cartão é o mesmo para qualquer adulto sem assinatura e não recebe nada do filho nem da
  escola. Plano que não deu para ler não vira "sem plano".
- **Serviço das escolas.** `GET /institutions/family/children/:profileId/school` (a escola do filho:
  as matrículas ativas, quem dá aula pelo convite aceito e as atividades abertas e encerradas que ele
  recebeu, até 20 por matrícula; nada do rascunho, dos colegas nem do resultado) e o `school-sync`
  acima. Quem decide é o Auth (`assertFamilyChild`, também nos recados do E4): a dona do perfil
  (`profiles/ownership`), como antes, ou quem acompanha o perfil com a sessão de responsável de agora
  e a permissão na guarda de agora (`/auth/internal/guardian-authorization`, a mesma consulta do
  resgate). As leituras pedem `read_progress` (a do progresso do filho no Família) e a correção pede
  `organize_activities` (a que o resgate confere). A sessão de suporte não corrige. Nenhuma migration.
- **Members.** As chaves dos pais (`GET /members/parents/children/:id/controls`) ganham `school`
  (`{aiChat, reason}`) quando o filho tem vaga numa escola, lido depois da autorização dos pais
  (`SchoolZappyService.parentView`). Sem vaga, a resposta é a de antes. A vaga que não deu para ler
  vem como `{aiChat: false, reason: 'indisponivel', seatUnavailable: true}`, nunca ausente. Nenhuma
  migration.
- **Core.** `SchoolFamilyChildView` e `parseSchoolFamilyChild` (`school-activities.ts`);
  `ParentChildSchoolView` (com `seatUnavailable`), `PARENT_CHILD_SCHOOL_UNAVAILABLE` e
  `parseParentChildSchool` (`school-licenses.ts`).
- **Borda.** `institutions-family-school` (GET, conta ativa, sem trilha) e
  `institutions-family-school-sync` (POST, conta ativa, com trilha, corpo de até 1 KB) em
  `institutions-routes.ts`. O Kids não alcança nenhuma das duas. Revisão:
  `auth-internal-guardian-authorization` (POST, só o HMAC do `institutions`, o token interno do
  auth), para a guarda de quem acompanha.
- **O bilhete impresso volta a ter o QR.** `FAMILIA_URL` entrou na lista do `escola` em
  `.railway/variables.ts`. O `escola` só entra na IaC com o portão (`staging-gates.mjs`), então a
  variável entra com a ativação: passo 3 da ordem da A1 (a URL pública do Família, a do
  `community`). Sem ela, o bilhete continua sem QR, com o caminho da Conta em texto.
- **Arquivos da frente Família que este lote tocou** (só o necessário, sem mudar a estrutura):
  - Família: `app/(app)/conta/page.tsx` (o botão "Tenho um código"), `app/(app)/page.tsx` (o ramo do
    Início só com a escola), `minha-familia/parent-routes.ts` (a aba `escola`),
    `minha-familia/crianca/[id]/page.tsx`, `child-client.tsx` e `guarded-child-client.tsx` (a aba, o
    selo, o filtro e os tablets), `minha-familia/criancas/page.tsx` e `family-client.tsx` (o selo),
    `minha-familia/_components/child-card.tsx`, `guarded-child-card.tsx` e `child-limits.tsx` (o selo
    e a regra do Zappy), `minha-familia/confirmar/confirm-form.tsx` (`onConfirmed`, opcional) e
    `tests/parent-courses.test.tsx` (a lista das abas);
  - Kids: `app/pais/conta/page.tsx`, `account-client.tsx`, `_components/children-access.tsx` e
    `_components/if-something-changes.tsx`, mais `tests/conta-planos.test.tsx` e o
    `tests/fixtures/conta-planos-guard.fixture.tsx` (o dublê do leitor novo);
  - o que é novo mora em arquivos próprios: `components/familia/school/*`, `lib/child-school.ts`,
    `lib/school-ticket.ts`, `server/child-school.ts`, `server/school-ticket.ts`,
    `server/school-routes.ts`, `app/bilhete/` e `app/api/familia/{bilhete,children/[id]/escola}/` no
    Família; `server/child-school-seats.ts` no Kids.
- **Provas locais** (um arquivo por vez):
  - core: `institution-school-family` (3);
  - members: `tests/integration/parent-controls` (16) e `tests/unit/school-e6` (18);
  - institutions: `institution-school-activities.service` (22), `activities-routes` (7),
    `institution-school-access.service` (13) e `tests/db/isolation.test.ts` num banco novo (65 de 65,
    com o caso F);
  - gateway: `institutions-config` (42);
  - Família: `school-ticket` (10), `child-school` (7), `school-screens` (6), `parent-courses` (3),
    `child-limits` (7), `parents-area` (14), `guarded-parent-area` (8), `child-consents` (6),
    `clube-parent-off` (2), `parent-streak` (2), `usage-time` (3) e `familia-routes` (5);
  - Kids: `conta-planos` (27, com o processo próprio da Conta);
  - escola: `impressos-pdf` (12) e `gestao-telas-3` (10); CI: `railway-config` (53);
  - os cinco fixtures das telas empacotados com o `bun build`; Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as cinco provas de
  navegador (passo "Família com escola", capturas em 1440 e 390 px em `.cache/fase1-familias/`):
  `familia/tests/bilhete`, `minha-familia-escola`, `escola-do-filho`, `familia-so-escola` e
  `community-kids/tests/conta-escola` (`*-browser.mjs`).
- **Limites:**
  - **Bilhete pendente.** O sistema não liga um bilhete a uma família antes do resgate (a família
    achada pelo e-mail não existe, limite do E3). Por isso "Bilhete da escola esperando você" (F4) e
    "Bilhete pendente" (F6) não aparecem, e "Fazer o bilhete da Sofia" virou "Fazer outro bilhete".
  - **Família sem conta.** O resgate pede a sessão regular do Família, e o Família não tem cadastro
    aberto. A família que só tem a escola e ainda não tem conta não cria uma pelo bilhete. A entrada
    é da frente Família.
  - **Usar em casa.** A continuação em casa (o "Da escola" no Kids de casa) é dependência da frente
    Família (limite do K), e a admissão depois do resgate e os consumidores do S01 continuam na
    passagem da continuidade (item 3). Por isso saíram "Pode deixar ele continuar em casa" (F1),
    "Deixar o Bruno usar em casa" e "Na escola e em casa, no aparelho que você autorizar" (F7). O
    bilhete impresso do A2 ainda diz "pode deixar usar em casa": fica para quem cuida do Escola.
  - **O que o filho fez.** A aba Escola mostra a situação da atividade (aberta ou encerrada), não a do
    filho ("parte 3 de 5", "Concluída"): a família não lê as evidências da escola. As habilidades não
    separam casa e escola, e "2 aulas na escola esta semana" não aparece.
  - **F7.** "Mural da escola, avatar e quarto" saiu (o mural está contido e o tablet não mostra o
    avatar). O preço do cartão do Família não aparece: não há leitura do catálogo para ele aqui, e
    preço não se escreve à mão. Mostrar o cartão a todo adulto sem assinatura é decisão da frente
    Família; aqui ele aparece só no Início da família com escola.
  - **"Se algo mudar".** "Projetos guardados e exportáveis por 90 dias depois do fim da última fonte"
    não entrou: o sistema não garante isso hoje.
  - **Responsável acompanhante.** Segue a regra do Auth no resgate: quem acompanha com
    `organize_activities` aparece no bilhete e corrige a matrícula; com `read_progress` vê a aba
    Escola, o selo e os recados. Sem a permissão, não vê. Na sessão de suporte, só a dona lê e
    ninguém corrige. No Kids, a Conta mostra "Escola" sem o nome (a sessão dos pais do Kids não
    alcança o serviço das escolas).
  - **A guarda custa uma pergunta a mais.** Para quem acompanha sem ser a dona, cada leitura da escola
    pergunta ao Auth a dona e depois a guarda. As duas rotas do Auth pela borda têm 300 pedidos por
    minuto para o serviço das escolas inteiro.
  - **Combinados logo depois de assumir o perfil.** As chaves dos pais pedem o perfil admitido no
    Members. Enquanto a admissão do perfil assumido não termina, a tela diz que não deu para abrir os
    combinados.
  - **A correção da matrícula** roda só no resgate que liga o perfil da família. Se ela falha, a
    matrícula é corrigida quando o aluno entra no tablet com o perfil ou quando a escola ativa de
    novo (como no E5). Nenhum ciclo periódico concilia.
  - **Leituras.** Crianças, a página do filho e o Início fazem uma leitura da escola por filho (com a
    conferência da conta no Auth em cada uma).
  - O passo do bilhete fica no corpo da página, não na barra do topo (a barra é a pública do
    Família).
  - Na primeira rodada da bateria de isolamento num banco novo, dois casos que não são deste lote
    falharam com a corrida da equipe ("Você não faz mais parte da equipe desta escola"); a rodada
    seguinte, noutro banco novo, passou 65 de 65.
  - O `copy-sem-ia` do Família passou do prazo de 5 s aqui (a varredura dos arquivos no Windows); os
    arquivos novos não têm "IA" nem travessão (conferido com `grep`). Fica com o CI.
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador não rodaram aqui.
  - **Revisão final: o perfil da escola com trabalho.** Ligar o perfil que a família já tem só vale
    enquanto o perfil da escola não tem atividades. Depois disso, a tela explica e oferece usar o
    perfil da escola, e a família pode ficar com dois perfis (o de casa e o da escola). A escola
    evita isso entregando o bilhete antes da primeira aula no tablet (G2, G10 e o papel). Próximo
    passo decidido pela Helena: depois do corte global da fonte das criações, a junção qualificada
    do perfil da escola no da família, no modelo da J5 (prévia, recibos, idempotente e reversível,
    sem apagar nada; leva progresso, rascunhos, entregas e jogos do mural com a aprovação mantida;
    resolve as famílias com dois perfis). Não implementada.
- **Revisão** (correções da revisão de código do lote F):
  - Os filhos que não deu para ler no `/bilhete` viram um estado próprio ("Não deu para carregar os
    seus filhos agora. Tente de novo."), sem perfil da escola marcado nem oferecido. Prova:
    `school-screens`.
  - A escola do filho segue a regra do resgate no Auth. A dona como antes; quem acompanha lê com
    `read_progress` e corrige com `organize_activities`, pela guarda de agora
    (`guardianAuthorization`, rota nova na borda só do `institutions`). Ex-responsável e sem
    permissão: 404. Provas: `institution-school-activities.service`, `activities-routes`,
    `gateway-client` e `institutions-config`. Nenhum SQL mudou.
  - Depois de confirmar que é você, a recusa do resgate sai da confirmação e aparece junto da
    escolha, que continua marcada. Prova: `school-screens`.
  - O bilhete já usado pelo mesmo adulto, ligando o perfil, refaz a correção da matrícula e mostra o
    resultado dela ("a escola ainda vai atualizar" quando falha). Repetir a correção não muda nada.
    Provas: `school-ticket`, `school-screens` e `institution-school-access.service`.
  - A vaga que o Members não conseguiu ler vira o estado indisponível (`seatUnavailable`), nunca
    "sem escola": no Família, "Não deu para conferir a regra da escola agora." com o selo "Desligada
    até conferir"; no Kids, a linha da escola some. Provas: `institution-school-family` (core),
    `parent-controls` (Members), `child-limits` e `school-screens` (Família) e
    `child-school-seat` (Kids).
  - O login do Família volta ao bilhete (`/login?next=%2Fbilhete`, a única volta aceita), e a sessão
    que acaba no bilhete guarda o código só nesta aba antes de sair. O código nunca vai no endereço.
    Provas: `login-next` e `school-screens`.
  - O BFF do bilhete lê o código antes do status: um 401 com um código que a tela conhece passa; sem
    ele, é o "entre de novo". Os códigos da sessão saíram da lista. Prova: `school-ticket`.
  - Provas locais da revisão, um arquivo por vez: institutions `institution-school-activities.service`
    (23), `activities-routes` (8), `institution-school-access.service` (14) e `gateway-client` (21);
    gateway `institutions-config` (42) e `route-registry` (41); core `institution-school-family` (4);
    Members `parent-controls` (17); Família `school-ticket` (12), `school-screens` (11), `login-next`
    (2), `child-limits` (8) e `child-school` (7); Kids `child-school-seat` (2). Os cinco fixtures das
    telas empacotados com o `bun build`; Biome nos arquivos mexidos. Sem SQL novo, sem bateria de
    banco. O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador ficam com o CI.

### C1. Arquivos e admissão do S02 (commit local)

Primeiro item da passagem da continuidade (`docs/plans/2026-12-05-escola-continuity-handoff.md`). Os
rascunhos do Estúdio, do Pinta e do Molda dentro da aula passam a ter um caminho completo para a
sessão do crachá, pelo escritor canônico do perfil da escola. É o mesmo `learner_profile`, com a
origem institucional, sem conta inventada. Nenhuma tela entra neste lote: o player do tablet é do
C2.

- **Members: o serviço do crachá** (`application/school-access/school-lesson-creations.service.ts`).
  - Compõe `LessonCreationAccessService`, `NativeLessonCreationsService` e
    `SchoolLearningAdmissionService` (`school-lesson-creations.composition.ts`). A composição só tem
    a autoridade do crachá: a de conta, a de responsável e o ciclo de vida da conta recusam.
  - Cada operação monta o próprio pedido (`lesson_creation_access_v1`, a aula de origem obrigatória)
    e resolve uma fonte atual nova no Auth. Nada fica guardado entre operações.
  - A admissão explícita vem antes da reserva (a primeira escrita), com a vaga da escola de agora.
    Ler e baixar nunca admitem: o perfil sem admissão responde vazio, sem criar perfil canônico,
    âncora, recibo ou intenção.
  - Só a revisão confirmada conta como guardada. A reserva sozinha não aparece na leitura.
  - `schoolLearningExecutionRequest` monta o pedido escolar a partir das claims que o BFF
    conferiu. A versão dos cabeçalhos da borda passou a usar a mesma função.
- **Members: o transporte privado** (`interfaces/http/routes/school-lesson-creations.routes.ts`).
  - `POST /members/internal/school-student/lesson-creations/:tool/:blockId/` com `read`,
    `download`, `reserve`, `intent`, `confirm` e `remove`.
  - Só o HMAC do consumidor `member-shell`, com o token interno. Recusa `authorization` e qualquer
    cabeçalho `x-auth-*`. O corpo só aceita o ator `school_student`.
  - `download` devolve a revisão e a fonte privada (sujeito e geração) para o BFF derivar o que
    assina. Sem o serviço montado, 424.
- **Dois defeitos do escritor preparado**, achados pela primeira prova positiva em banco real:
  - `assertLessonCreationObjectsPromotable` usava `FOR UPDATE OF` com a tabela qualificada pelo
    schema, que o PostgreSQL recusa. Agora trava só as linhas dos objetos, na ordem das chaves,
    antes da leitura com a intenção;
  - `retireLessonCreationReferences` mandava um `Date` cru num `sql` do postgres.js. Agora vai o
    instante ISO com `::timestamptz`.
- **Borda** (`api-gateway/src/infrastructure/config/school-lesson-creations-routes.ts`). As 18 rotas
  exatas: cada ferramenta no seu caminho literal, seis operações, só `POST`, só o HMAC do
  member-shell, limite por perfil do crachá (`actor.school.profileId`). A política do Kids não
  alcança nenhuma delas.
- **member-shell: o BFF** (`routes/school-lesson-creations.ts` e
  `server/school-lesson-creation-files.ts`). No Kids,
  `/api/escola/aulas/:lessonId/rascunhos/:tool/:blockId` (ler e apagar), `/baixar`, `/reservar` e
  `/confirmar`.
  - Toda chamada pede a sessão do crachá de agora e a prova da página (`x-sz-session` igual),
    inclusive as leituras. A página do colega anterior não lê nem grava nada.
  - O Members recebe só as claims conferidas do crachá. A recusa dele volta só com o status e o
    código.
  - Reservar: o BFF hasheia o pedido e confere o tíquete (perfil, hash do pedido, gzip, formato,
    partes e endereços derivados do sujeito, da geração, da ferramenta, do bloco e da revisão).
    Só então assina os PUTs, criados uma vez, com o tamanho e o SHA-256 do gzip assinados.
  - Confirmar: relê a intenção imutável, confere o pedido completo de novo e lê os bytes. O
    Estúdio confere o manifesto selado, cada parte, os materiais, o programa e a impressão digital.
    O Pinta confere o documento completo e o sela do endereço de envio para o definitivo. O Molda
    confere a cena e a impressão digital. A prova vai ao Members, que confirma com uma fonte atual
    nova. A intenção já confirmada (resposta perdida) devolve o mesmo ACK, conferido contra o
    pedido.
  - Baixar assina só o endereço derivado da fonte do perfil do crachá. Nada incerto é apagado.
- **member-shell: o cliente** (`lib/school-lesson-draft-transport.ts`).
  `createSchoolLessonDraftCloud` implementa o contrato `LessonDraftCloud` dos três blocos sobre
  esse BFF.
  - Estúdio no envelope selado (versão 2), com o nome do índice e os requisitos do programa. Pinta
    só no documento da aula (formato 8). Molda na cena (formato 2).
  - Conflito pela regra de sempre do bloco. Rede espera e tenta de novo. Recusa do servidor ou
    outro aluno no tablet param sem laço.
  - `schoolLessonDraftCloudFor` guarda uma nuvem por sessão do crachá e aula.
- **Provas locais** (um arquivo por vez):
  - members: `tests/unit/school-lesson-creations.service.test.ts` (4),
    `tests/integration/school-lesson-creations-routes.test.ts` (4),
    `tests/unit/school-learning-execution-request.test.ts` (5) e
    `tests/unit/lesson-creation-access.test.ts` (11);
  - members no Postgres local, banco novo: `tests/db/school-lesson-creations.test.ts` (4 de 4: ler
    antes da admissão sem materializar nada, a vaga recusada sem gravar, reservar com a admissão,
    confirmar, repetir a confirmação, ler, baixar, base vencida e apagar, e o colega que não alcança
    o rascunho) e `tests/db/learning-lesson-creations.test.ts` (3). Os dois defeitos acima fizeram a
    prova nova falhar antes da correção;
  - gateway: `school-lesson-creations-routes` (3), `config` (64), `route-registry` (41),
    `school-licenses-routes` (9) e `assurance-config` (2);
  - member-shell: `school-lesson-creations-bff` (9), `school-lesson-draft-transport` (6),
    `school-tablet-bff` (13) e `kids-bff-policy` (8);
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras. Nenhuma tela nova,
  então nenhuma prova de navegador nova.
- **Limites:**
  - **O player do tablet ainda não monta o cliente.** O K3 continua dizendo que o editor fica com a
    professora. O C2 passa `schoolLessonDraftCloudFor` ao player comum.
  - **Entrega de galeria e do Pinta.** Não foi ligada ao crachá neste lote. Depende do player e das
    entregas do C2, e a fonte da entrega escolar passa a ser o objeto canônico confirmado aqui. O
    transporte privado de entrega continua só com ator de conta e recusa o crachá pelo esquema.
  - **Partes do Estúdio já guardadas.** O tíquete usa o SHA-256 e o tamanho do gzip que o pedido
    declara, também para as partes que o servidor já tem. O cliente recomprime cada parte com o
    mesmo `CompressionStream` e guarda o que já comprimiu ou baixou na página. Um aparelho que
    comprima diferente recebe recusa (409) e o trabalho fica no aparelho, sem perda. Corrigir pede
    o tíquete com os dados guardados de cada parte no Members.
  - **Retirada dos objetos antigos.** A confirmação e o apagar marcam os objetos antigos para
    retirada no Members, mas o trabalhador que apaga os objetos canônicos ainda não foi ligado (já
    era assim). O BFF nunca apaga: o temporário do Pinta e as revisões anteriores ficam guardados.
  - **Sem lista.** O crachá não lista os rascunhos de outros blocos; só lê o bloco da aula aberta.
  - `tests/unit/lesson-creation-protocol.test.ts` falhava sozinho já no `b1b98d6433`. Corrigido na
    revisão (ver abaixo).
  - O `typecheck`, o `next build` e as suítes inteiras não rodaram aqui.
- **Revisão** (correções da revisão de código do C1):
  - O `confirm` de um bloco já resolvido responde na hora pelo estado, mesmo com outro bloco da
    mesma ferramenta subindo. Só espera o bloco que está na fila ou subindo agora. Prova:
    `school-lesson-draft-transport`.
  - O tíquete aceito tem folga de 30 s no começo (`acceptedAt`), para o relógio do BFF um pouco
    atrás do Members. O fim (`expiresAt`) continua exato. Prova: `school-lesson-creations-bff`.
  - O nome e o tipo cortados no limite perdem o espaço do fim, e o pedido passa no esquema do core.
    O transporte da conta não corta o nome no cliente e ficou como estava. Prova:
    `school-lesson-draft-transport`.
  - A reserva confere o pedido e autoriza a aula e o bloco sem gravar
    (`NativeLessonCreationsService.authorizeReserve`). Só depois admite o perfil e reserva, com uma
    fonte nova. Pedido torto ou bloco fora da licença não grava perfil, âncora, recibo nem intenção.
    Provas: `school-lesson-creations.service` e `tests/db/school-lesson-creations.test.ts`.
  - A leitura do Molda acima do formato 2 (`LESSON_MOLDA_FORMAT_VERSION`) pede a página nova
    (`LessonDraftOutdatedError`), como na conta. Prova: `school-lesson-draft-transport`.
  - A intenção pendente sem tíquete ou sem hash na resposta do Members vira 502 `UPSTREAM_ERROR`,
    na confirmação e na reserva. Prova: `school-lesson-creations-bff`.
  - Um 401 ou 403 da borda ou do token interno vira 502 no BFF. Só `ACCESS_DENIED` (a fonte do
    crachá negada no Auth) e `SCHOOL_SEAT_REQUIRED` passam com o código. O cliente mostra o recado
    de outro aluno só para `SESSION_CHANGED` e `SCHOOL_SESSION_REQUIRED`. Provas:
    `school-lesson-creations-bff` e `school-lesson-draft-transport`.
  - Base vencida tem no máximo 2 novas subidas por salvamento. Revisão que não é um inteiro maior
    ou igual a zero para no estado de conflito, sem marcar nada. O trabalho fica no tablet. Prova:
    `school-lesson-draft-transport`.
  - `lesson-creation-protocol` volta a rodar sozinho. O ciclo veio da continuidade (`b526288551`):
    `creation-subject-generation.schema.ts` importava o `schema.ts`, que reexporta
    `lesson-creation-intent.schema.ts`. A tabela `canonicalLearnerProfiles` foi para
    `canonical-learner-profile.schema.ts` com a definição idêntica, e o `schema.ts` reexporta.
    Nenhum SQL mudou.
  - Provas locais da revisão, um arquivo por vez: members `school-lesson-creations.service` (5),
    `native-lesson-creations.service` (3), `lesson-creation-protocol` (12, sozinho) e
    `school-lesson-creations-routes` (4); no Postgres local, banco novo,
    `tests/db/school-lesson-creations.test.ts` (5 de 5), `learning-lesson-creations` (3) e
    `school-profile-provenance` (6); member-shell `school-lesson-creations-bff` (12) e
    `school-lesson-draft-transport` (11). Cada prova nova falhou antes da correção. Biome nos
    arquivos mexidos. O `typecheck`, o `next build` e as suítes inteiras ficam com o CI.
  - **Limites da revisão.** A reserva do crachá agora pergunta ao Auth três vezes (autorizar,
    admitir e reservar). O escritor numerado da conta (`native-numbered-creation-files.ts`) tem a
    mesma borda exata do `acceptedAt`, e o transporte da conta também sobe de novo a cada base
    vencida sem teto. O caminho da conta não mudou.

### C2. Entrada e player do crachá com a autoridade real (commit local)

Segundo item da passagem da continuidade. A entrada, os cookies HttpOnly, a renovação e o isolamento
da navegação já vinham do lote K. Aqui a aula do tablet passa a ser o player comum, o mesmo do Kids
de casa, com a autoridade da sessão do crachá. É o mesmo `learner_profile`, com a origem
institucional, sem conta inventada.

- **Members: os gravadores nativos para o crachá.**
  - `LearningExecutionService` chama a admissão explícita (`SchoolLearningAdmissionService`) em
    toda escrita da sessão do crachá. Ela vem depois da autorização da aula, da vaga e da trava de
    sequência, e antes do gravador canônico, na mesma janela curta do Auth.
  - Escritas: conclusão, posição, navegação, progresso e tentativa das partes, quiz, objetivos do
    projeto, entrega do Estúdio e do Molda e o vínculo confirmado do Estúdio.
  - Leituras nunca admitem: abrir a aula e o curso, o contexto do Estúdio sem confirmação, a
    continuação, as vagas de arte, a entrega guardada e o ambiente do Estúdio. Um GET não cria
    perfil canônico, âncora, recibo nem fato.
  - A trava genérica do E6 saiu. A regra real da aula decide: sem o quiz, sem a entrega ou sem o
    objetivo, a conclusão é recusada com o código de sempre (`QUIZ_GATE_NOT_PASSED`,
    `STUDIO_GATE_NOT_SUBMITTED` e os outros).
  - `GET /members/courses/:slug` despacha o crachá para `LearnerCourseService.schoolDetail` (a vaga
    da escola, nunca a licença da conta). O curso aceita o slug ou o id da atividade da escola. O
    público adulto é recusado.
  - Saíram as três rotas da aula do E6, `SchoolStudentLessonService`, o gravador
    `DrizzleSchoolStudentLessonFacts` e `SCHOOL_LESSON_GATED`. A tentativa da biblioteca (lote K)
    continua em `/members/school-student/activities/:id/attempt`.
  - `tabletCompletion` do cartão do professor (A3) segue a régua nova `schoolTabletCompletion`, no
    core. O app Escola diz "Não conclui no tablet" e explica o que falta.
- **Borda.** A política do Kids abre ao crachá só os caminhos nativos provados, cada um com o seu
  método: o curso, a aula, a conclusão, a navegação, o progresso e a tentativa das partes, o quiz,
  os objetivos, o contexto e a entrega do Estúdio e do Molda, as leituras do Pinta, a continuação e
  as vagas de arte. As três rotas do E6 saíram da borda.
- **member-shell: o BFF do player** (`routes/school-learning.ts`). No Kids, `/api/escola/membros/*`.
  - Só a lista acima. O caminho de dentro é o do Members sem o `/members/`. O resto é 404, sem ir à
    borda.
  - Toda chamada, inclusive a leitura, pede a sessão do crachá de agora e a prova da página
    (`x-sz-session` ou `x-sz-viewer`, iguais à sessão). A página do colega anterior não lê nem grava.
  - O corpo passa pelo mesmo esquema do player da família (`learningSchemas`). A recusa volta só com
    o código, a frase do Members e o prazo do quiz. Um 401 é a sessão que acabou e apaga o cookie.
  - As leituras do Pinta recusam um desenho entregue (só a família assina a cópia).
- **member-shell: o player fala com o BFF certo.**
  - O layout do tablet declara a prova da sessão (`sz-session`) e o BFF do player
    (`<meta name="sz-lesson-api">`). O `sessionFetch` manda só `/api/members/lessons/...` e
    `/api/members/courses/...` para `/api/escola/membros/...`. O resto de `/api/members` continua no
    BFF do Kids, que recusa a página do tablet. Sem a meta, nada muda.
  - Contexto do player: `onLearnerActivity` (o vídeo renova a sessão do tablet) e
    `deliveryUnavailable` (o Pinta e a galeria mostram o texto no lugar do envio).
- **Kids: a aula no tablet** (`/escola/aula/[lessonId]`, `components/escola/school-lesson-player.tsx`).
  - Abre só pela atividade que o aluno recebeu (`?atividade=`). O curso vem do id da atividade.
  - O player comum: partes, vídeo, quiz, Estúdio, Pinta, Molda, objetivos e "Concluir aula". Os
    rascunhos dos três editores vão pelo cliente do C1 (`schoolLessonDraftCloudFor`).
  - "Chamar a professora" manda o recado da atividade com a parte de agora. Sem ajuda da aula,
    Zappy, voz, certificado, mural e opinião.
  - O "Sair" sobe o rascunho do editor antes de conferir (`registerSchoolFlush`, até 5 s).
  - O K3 lê as partes pela mesma leitura e o aviso "Essa aula você termina com a professora" pela
    régua do core. A vista de leitura do K e os atalhos da aula do E6 saíram.
- **Provas locais** (um arquivo por vez; cada prova nova falhou sem a mudança):
  - members no Postgres local, banco novo: `tests/db/school-lesson-player.test.ts` (4 de 4). Abrir o
    curso, pelo slug e pelo id, e a aula antes da primeira escrita sem materializar nada; concluir
    antes do quiz recusado pela regra real, já com a admissão; quiz errado e certo; posição;
    conclusão e repetição; Estúdio (contexto, entrega e leitura) e Molda pela regra do bloco;
    continuação e vagas de arte; navegação; objetivo do projeto (sem o laço recusa, com o laço
    passa); partes (vídeo assistido e tentativa interativa); Pinta (leituras abertas, conclusão
    recusada); reabrir com os mesmos fatos; outro aluno sem nada do colega; vaga retirada que não
    grava nem admite; curso fora da Jornada recusado. Também `school-access` (15);
  - members: `school-course-detail` (2), `school-e6` (18), `school-teaching` (6),
    `school-learning-execution-request` (5), `learning-execution-window` (6),
    `school-learning-admission` (2), `school-lesson-creations.service` (5) e
    `school-lesson-creations-routes` (4);
  - gateway: `school-licenses-routes` (10), `school-session` (7), `kids-access-policy` (24),
    `school-lesson-creations-routes` (3), `route-registry` (41), `config` (64),
    `kids-access-consertos` (8), `institutions-config` (42) e `assurance-config` (2);
  - member-shell: `school-learning-bff` (5), `session-fetch-lesson-api` (2), `school-tablet-bff`
    (13), `kids-bff-policy` (8), `school-lesson-creations-bff` (12),
    `school-lesson-draft-transport` (11), `kids-study-bff` (24) e `lesson-video-float` (18);
  - Kids: `school-lesson-player` (3), `school-activity` (5), `school-exit` (9), `school-entry` (8),
    `school-nav` (4), `school-activities-sections` (6), `lesson-completion-refresh` (10),
    `lesson-gallery-delivery` (1), `lesson-quiz-retry` (2) e os de copy;
  - escola: `professor-telas-1` (14) e `professor-telas-2` (16);
  - o fixture das telas do tablet empacotado com o `bun build`; Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de
  navegador. A prova nova `community-kids/tests/escola-aula-browser.mjs` entrou no passo "Kids com
  escola no tablet"; `escola-atividade-browser.mjs` e as provas `jornada` e `resultado` do app
  Escola foram acertadas.
- **Limites:**
  - **Entrega do desenho do Pinta e entrega pela galeria.** Continuam fechadas ao crachá: a entrega
    privada só aceita o ator de conta, e a fonte da entrega escolar tem de ser o objeto canônico
    confirmado no C1, nunca um recibo de ferramenta livre. O Pinta desenha e guarda o rascunho no
    tablet, mas a aula com Pinta não conclui lá (o bloco diz em texto). O crachá não tem galeria.
  - **Python no tablet.** O ambiente Python (`studio-runtime`), o aquecimento do contêiner
    (`project-check/warm`) e a análise da linguagem não abrem ao crachá. O projeto JavaScript e os
    blocos rodam no navegador. A prova JS e Python do C5 depende de abrir esses caminhos antes.
  - **Objetivos que rodam o jogo.** O caminho é o mesmo do objetivo estático, provado no SQL, mas o
    executor (`/v1/check`) não roda aqui. Fica para o CI e a staging.
  - **Fechados ao crachá:** certificado, mural (`showcase-payload`), ajuda da aula e "Preciso de
    ajuda", ação na plataforma, anexos, e-book, download de material, opinião, progresso do curso e
    Minha lista. A aula que depende de um deles não conclui no tablet (`schoolTabletCompletion`).
  - **Gamificação.** Os gravadores canônicos dão XP, moedas e conquistas ao perfil da escola, na
    origem institucional que a admissão prepara (a prova SQL viu o XP e as conquistas). O tablet não
    mostra XP nem moedas. A frase do lote F "o tablet da escola não grava habilidade nem XP" deixou
    de valer: alinhar as telas do Família no C3.
  - **A primeira escrita é a abertura.** O player grava a parte de agora ao abrir a aula (a navegação
    nativa). Essa escrita admite o perfil, depois da vaga conferida. Um GET nunca admite.
  - **O navegador não recebe o perfil.** As marcas de sincronia dos rascunhos ficam só na memória
    da página, por sessão do crachá (revisão), e o rascunho local do player usa o id da sessão:
    outro aluno no mesmo tablet não vê nada. A volta do mesmo aluno numa sessão nova lê a revisão
    confirmada da nuvem.
  - **A sequência no tablet (revisão).** A aula abre fora da ordem só quando o serviço das escolas
    confirma a atividade aberta que a professora mandou. A pergunta vai a cada leitura e escrita
    dessa aula, sem cache, com prazo de 1 s dentro da janela do Auth. Sem resposta, com erro ou com
    a atividade encerrada, a trava continua (423) e o tablet diz "Esta aula abre depois das
    anteriores. Fale com a professora.". O teto da rota na borda é do consumidor `members` inteiro
    (6000 por minuto, todos os tablets juntos).
  - **O "Sair" sobe a fila da nuvem (revisão).** A edição dos últimos segundos que o editor ainda
    não pôs na fila não entra na conferência.
  - **Os limites do C1 continuam:** partes do Estúdio com o gzip do aparelho, retirada dos objetos
    antigos sem o trabalhador ligado, sem lista de rascunhos. Cada escrita do crachá agora confere a
    vaga duas vezes (autorizar e admitir) com uma fonte do Auth por pedido.
  - A posição do vídeo vai pelo progresso do bloco de vídeo, como na família. A rota de posição do
    curso não é usada pelo player do tablet e ficou fora da borda do crachá.
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador não rodaram aqui.
- **Revisão** (correções da revisão de código do C2):
  - **A trava de sequência.** A atividade da professora decide, nunca o navegador. Rota interna
    nova no serviço das escolas, `POST /institutions/internal/school-student/lesson-assignment`
    (só o HMAC do `members`). Ela diz só se o perfil recebeu, numa matrícula ativa da escola da
    sessão, uma atividade aberta da Jornada para a aula, e o id dela. Na borda,
    `school-lesson-assignment-routes.ts`. No Members, a porta `SchoolLessonAssignmentSource` e o
    gateway HTTP (prazo de 1 s). `LearningExecutionService` só pergunta quando a sequência tranca a
    aula do crachá, e só a trava cede: vaga, licença e curso continuam. Erro, prazo ou outra forma
    mantêm o 423. No Kids, `readSchoolPlayer` ganhou o estado `locked`, com o texto próprio na aula
    e na atividade. Provas: `school-lesson-sequence`, `tests/db/school-lesson-player.test.ts`
    (curso com 7 aulas e trava ligada: a mandada abre, a do meio dá 423), `school-student-routes`,
    o caso C2 de `isolation`, `school-lesson-assignment-routes` e `school-tablet-pages`.
  - **Concluir no tablet.** O Members calcula `tabletCompletion` na leitura da aula do crachá pela
    estrutura guardada, com a mesma função do cartão da professora (`schoolLessonTabletCompletion`).
    O tablet usa só esse campo; sem ele, não promete concluir. Provas: `school-lesson-sequence`,
    `school-lesson-player` (parte de material e ação na plataforma numa parte trancada) e
    `school-tablet-pages`.
  - **O modelo do Pinta.** `GET .../blocks/:blockId/pinta-model` abriu ao crachá na borda e no BFF.
    O Members já servia com a mesma autorização das outras leituras, sem admitir. Provas:
    `school-licenses-routes`, `school-learning-bff` e `school-lesson-player`.
  - **O "Sair".** Um prazo só para subir o rascunho e esperar as gravações. Só entra na lista o
    editor com rascunho que a nuvem não confirmou (`unsaved()` da nuvem do crachá). Depois da
    subida, "Salvo" ou "Não salvou" pelo que a nuvem diz. Provas: `school-exit` (relógio falso) e
    `school-lesson-draft-transport`.
  - **As marcas de sincronia.** Ficam só na memória da página, uma coleção por sessão do crachá.
    Nada vai ao `localStorage` do tablet, e a sessão nova descarta as da anterior. Saiu a opção
    `profileId`. Prova: `school-lesson-draft-transport`.
  - **Os detalhes da recusa.** O BFF do player passa só `currentRevision`, `requiredVersion` e
    `hashes` (até 64), cada um na sua forma, como o cliente comum lê. O resto do corpo nunca sai.
    Prova: `school-learning-bff`.
  - **A prova SQL da admissão.** Pendurava em `expect(promise).rejects` com o postgres.js. Virou um
    `try/catch` que confere `SchoolSeatRequiredError`. O `schoolDetail` não tinha defeito: recusa
    na hora. Não havia outro `.rejects` nos arquivos `school-*`.
  - **Achado na conferência.** O fixture do tablet não empacotava no `bun build` das provas de
    navegador. O player traz o Estúdio, que importa CSS, e com `--outfile` o JS e o CSS caíam no
    mesmo arquivo. `kids-component-browser.mjs` passou a `--outdir` com o nome fixo e serve o CSS
    do pacote. Valia para todas as provas `escola-*-browser.mjs` desde o C2.
  - Provas locais da revisão, um arquivo por vez (cada prova nova falhou antes da correção):
    - members: `school-lesson-sequence` (6), `school-e6` (18), `school-teaching` (6),
      `school-course-detail` (2), `lesson-locking` (7), `lesson-opening` (6), `learning` (15),
      `pinta-lesson-model-authoring` (8), `learning-execution-window` (6),
      `school-learning-execution-request` (5) e `school-learning-admission` (2);
    - members no Postgres local, banco novo em cada arquivo: `school-access` (15),
      `school-content` (4), `school-learning-admission` (2), `school-legacy-creation-fence` (3),
      `school-lesson-creations` (5), `school-lesson-player` (5), `school-profile-provenance` (6) e
      `school-teaching` (2);
    - institutions: `school-student-routes` (8), `institution-school-activities.service` (23) e
      `activities-routes` (8); no Postgres local, banco novo, `isolation` (66);
    - core: `institution-school-activities` (9);
    - gateway: `school-lesson-assignment-routes` (3), `school-licenses-routes` (10),
      `institutions-config` (42), `kids-access-policy` (24), `route-registry` (41), `config` (64),
      `kids-access-consertos` (8) e `school-lesson-creations-routes` (3);
    - member-shell: `school-learning-bff` (6), `school-lesson-draft-transport` (13),
      `learning-routes` (14), `kids-study-bff` (24), `session-fetch-lesson-api` (2),
      `school-tablet-bff` (13) e `kids-bff-policy` (8);
    - Kids: `school-tablet-pages` (processo próprio, 2 casos), `school-exit` (12),
      `school-lesson-player` (3), `school-activity` (5), `school-entry` (8), `school-nav` (4) e os
      de copy;
    - o fixture do tablet empacotado com o mesmo `bun build` da prova; Biome nos arquivos mexidos.
  - **Limites da revisão.** Ver "A sequência no tablet" e "O Sair sobe a fila da nuvem" acima.
    Nenhuma rota do player do crachá manda hoje os detalhes permitidos: o contrato fica igual ao da
    família para quando mandar. O `typecheck`, o `next build`, as suítes inteiras e as provas de
    navegador ficam com o CI.

### C2b. Python e entrega do Pinta no tablet (commit local)

Fecha as duas lacunas do C2 que travavam o aceite do C5: o Python não rodava no tablet, e a entrega
do desenho do Pinta e da galeria não abriam ao crachá. Não é decisão nova de produto: é o item 2 da
passagem ("quiz, partes, projetos do Estúdio, do Pinta e do Molda, objetivos, entregas e conclusão
para a sessão do crachá com os mesmos gravadores e critérios").

- **Python: o projeto pela sessão do crachá.** A página do tablet nunca recebe o perfil (C2). O
  editor guarda o projeto da aula como `lessonStudioProjectId(bloco, sessão)`. O Members compara o
  projeto pela sessão da fonte atual do Auth (`lessonProjectViewerId`) no ambiente, na entrega Python
  e nos objetivos Python. O dono dos fatos e dos arquivos continua o perfil.
- **Python: o ambiente.** `POST .../blocks/:blockId/studio-runtime` já despachava o crachá
  (`nativeLearningExecutionRequest`). A decisão sai do Members com o ator escolar completo (perfil,
  escola e sessão), presa à aula, ao bloco, ao vínculo e ao projeto. Pedir o ambiente nunca admite.
  - O BFF confere a decisão inteira contra a sessão de agora e troca o ator pela vista do tablet
    (`school_tablet_session_v1`, só a sessão). Qualquer diferença é 502. O core ganhou esse terceiro
    ator, que o Members nunca emite. O perfil de validação do studio-runtime foi regenerado.
  - O aquecimento dos objetivos (`project-check/warm`) também abriu. Ele só liga o executor.
  - A análise da linguagem: `/api/escola/python-language*` no Kids, com a prova da página, só o
    contexto da aula, a decisão pela borda do crachá e conferida contra o ator escolar. O contêiner
    usa uma chave da escola, do perfil e da sessão. O `sessionFetch` do tablet desvia para lá. No
    Members, a sessão do crachá com outro contexto (Estúdio livre, autoria, ao vivo) é recusada.
- **Pinta: a entrega do desenho da aula.** Serviço novo `SchoolLessonDeliveryService` e transporte
  privado `POST /members/internal/school-student/lesson-deliveries/pinta/:lessonId/:blockId/prepare`
  e `/commit` (só o HMAC do member-shell, como o C1).
  - A fonte é só o objeto canônico confirmado do C1 (o mesmo bloco, a revisão pedida, formato 8, a
    chave rederivada do sujeito e da geração). Nunca um recibo da ferramenta livre, ator de
    responsável ou permissão de outra operação.
  - Primeiro autoriza sem gravar (aula, vaga, trava e parte final) e lê o objeto. Depois admite e só
    então reserva a cópia. O BFF confere o plano, deriva ele mesmo a origem, copia, assina e confirma.
    O Members relê os bytes, confere a impressão com a do objeto confirmado e grava pelo gravador
    canônico (`LearningExecutionService.submit`, com a admissão). No SQL, o perfil de origem
    institucional é conferido em `learning_creations`, nunca na fonte antiga.
  - A leitura do desenho entregue no tablet (`pinta-submission`, `pinta-carryover` e `art-slots`):
    o BFF confere que a cópia é do perfil do crachá, lê os bytes, confere o documento e devolve o
    desenho no lugar da referência. A página continua sem o perfil.
  - **Achado do C2.** O modelo da professora (`pinta-model`) saía do BFF do crachá sem o endereço
    assinado, e o player não abre o modelo sem ele: o bloco do Pinta semeado pelo modelo não abria
    no tablet. Agora o BFF assina só o endereço derivado do hash do modelo, como a rota da conta.
- **O que segue fechado, com recusa explícita.**
  - A galeria: ela escolhe trabalhos da galeria de casa (ferramenta livre), que o crachá não tem. O
    Members recusa (`SCHOOL_GALLERY_DELIVERY_CLOSED`) e o BFF responde 403 sem sair dele. O tablet
    mostra "Esta entrega usa a galeria de casa e não abre no tablet. Chame a professora.".
  - A publicação: mural, galeria pública, Hub, remix e links de jogar. A origem da publicação no
    Members recusa o crachá (`SCHOOL_PUBLICATION_CLOSED`). O bloco do Estúdio no tablet não monta o
    "Compartilhar" e diz "No tablet da escola o jogo não vai para o mural.". O mural da escola, com a
    aprovação da professora, é o C4.
- **Concluir no tablet.** `schoolTabletCompletion` (core), o `tabletCompletion` da leitura da aula
  do crachá e o do cartão da professora: o Python e o Pinta da aula não fecham mais. O Pinta de
  experimento ou de arte para o Estúdio nunca fecha. Só fecham a galeria obrigatória (não é
  experimento e está no critério de uma parte; sem como saber, fecha), o certificado, o "em breve",
  a ação na plataforma e o material. O texto do app Escola não cita mais o desenho do Pinta.
- **Provas locais** (um arquivo por vez):
  - members no Postgres local, banco novo: `tests/db/school-lesson-c2b.test.ts` (3 de 3). O
    ambiente Python preso ao perfil e à sessão; o projeto do perfil ou de outra sessão recusado; a
    entrega Python pela mesma regra; outro aluno e sem vaga recusados. O desenho entregue do objeto
    do C1; a conclusão aceita depois; repetir devolve o mesmo recibo; nenhum recibo de publicação e a
    origem do mural recusada. O desenho mudado depois da cópia, os bytes de outra revisão, outro
    aluno e sem vaga recusados, sem gravar. Falhou sem a mudança no Members (patch revertido). Também
    `school-lesson-player` (5 de 5);
  - members: `school-lesson-deliveries-routes` (5), `school-e6` (18), `studio-python-analysis` (3),
    `studio-runtime` (7), `learning-execution-window` (6), `python-section-project` (21),
    `python-activity-submission` (6) e `studio-context` (6);
  - core: `institution-school-tablet-completion` (4) e `runtime-school-actor` (2);
  - gateway: `school-licenses-routes` (11), `school-lesson-creations-routes` (6),
    `kids-access-policy` (24), `config` (64), `route-registry` (41), `school-session` (7) e
    `kids-access-consertos` (8);
  - member-shell: `school-learning-c2b-bff` (11), `school-learning-bff` (6),
    `session-fetch-lesson-api` (3), `studio-python-language` (8), `school-lesson-draft-transport`
    (13), `studio-publication-school-owner` (1), `studio-zappy-python` (13), `school-tablet-bff`
    (13) e `kids-bff-policy` (8);
  - Kids: `school-lesson-player` (4) e os de copy; escola: `professor-telas-1` (14) e
    `professor-telas-2` (16);
  - studio-runtime: `check:validation-profile` depois de regenerar; o fixture do tablet empacotado
    com o mesmo `bun build` da prova; Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de
  navegador. `escola-aula-browser.mjs` ganhou o passo da aula com Python: o ambiente pedido ao BFF do
  crachá com a prova da sessão, o bloco pronto sem o "Não foi possível preparar o ambiente Python",
  sem o "Compartilhar" e com os textos do mural e da galeria.
- **Limites:**
  - **A galeria segue fechada.** A entrega pela galeria escolhe trabalhos da ferramenta livre. O
    formato da galeria (itens da galeria de casa, lidos pela professora e pela família) não tem o
    corte para o objeto canônico da aula. Escolher entre os desenhos da própria aula pede decidir o
    formato e os leitores. A aula com galeria obrigatória não conclui no tablet.
  - **O projeto Python é por sessão.** A cada sessão nova do crachá o projeto local tem outra
    identidade. O rascunho da nuvem (C1) leva o trabalho, e a entrega e os objetivos comparam pela
    sessão daquele pedido. Uma entrega Python guarda o id do projeto da sessão em que foi feita.
  - **A prova de navegador da entrega do Pinta não entrou.** O clique "Enviar" no tablet depende de
    emular o protocolo dos rascunhos do C1 com bytes reais do Pinta. A entrega está provada no BFF
    e no Members (SQL real); o componente prova a galeria fechada. No passo do Python, a página responde a aula, o vínculo e
    a decisão (dependem dos bytes do catálogo); o servidor da prova só grava as chamadas.
  - **Objetivos que rodam o jogo e o executor Python.** O caminho é o mesmo, mas o `/v1/check` e o
    contêiner da linguagem não rodam aqui. Ficam para o CI e a staging.
  - **Studio-runtime.** Só o arquivo do perfil de validação mudou (a impressão). Vale no próximo
    deploy do Worker; nenhum deploy aqui.
  - **A leitura do desenho entregue passa pelo BFF.** O desenho vem inteiro na resposta (até o teto
    do documento do Pinta), em vez de um endereço assinado. Desde a revisão, com o gunzip
    assíncrono, até 2 cópias por vez no processo e falha por vaga. O proxy por item, sem ler o
    documento no BFF, ficou para depois (ver a Revisão).
  - **O crachá do perfil criado pela família (revisão).** Com a fonte global das criações ainda na
    V1, o C1 recusa esse perfil com `CREATION_HISTORY_UNAVAILABLE`: no tablet ele não guarda nem lê
    o rascunho de nenhum dos três editores, e a entrega do Pinta recusa antes da cópia. Só o perfil
    de origem institucional escreve na fonte canônica antes da ativação, que ainda não existe. A
    fonte da entrega já é escolhida por quem entrega e vale quando a ativação chegar. O cartão da
    professora e o `tabletCompletion` ainda dizem que a aula conclui no tablet para esse aluno.
  - Os limites do C1 e do C2 continuam (partes do Estúdio com o gzip do aparelho, sem lista de
    rascunhos, retirada dos objetos antigos sem o trabalhador, a fonte do Auth a cada pedido).
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador não rodaram aqui.
- **Revisão** (correções da revisão de código do C2b):
  - **A fonte da entrega sai de quem entrega.** `assertLearningSubmissionSource` recebe o contexto da
    entrega. A sessão do crachá confere só o objeto canônico do C1 em `learning_creations`, com a
    conta de origem do próprio perfil: NULL na origem institucional, a conta da família no perfil
    ligado com `link_existing`. A conta e a família seguem na V1, como antes do C2b, qualquer que
    seja a origem do perfil. O C1 guarda o perfil da família na mesma tabela canônica, mas só depois
    da ativação da fonte canônica (ver Limites). Provas: `learning-submission-source` (4) e o caso
    novo de `tests/db/school-lesson-c2b.test.ts` (o crachá entrega do objeto do C1, nunca da V1, e a
    família do mesmo perfil entrega pela V1). O caso novo falhou sem a correção (409 na V1).
  - **A leitura do desenho entregue (escolha: o mínimo aceitável).** Gunzip assíncrono, até 2 cópias
    por vez no processo (todas as leituras juntas) e falha por vaga. A vaga cuja cópia falta ou não
    abre volta vazia com `unavailable`, e o Estúdio liga o aviso e abre as outras. Uma referência de
    outro perfil ainda recusa a leitura inteira (502). O proxy por item ficou de fora: a entrega não
    guarda o hash nem o tamanho do gzip copiado, e a página do tablet não tem o perfil para o
    carregador de hoje conferir o endereço. Provas: `school-learning-c2b-bff` (uma cópia faltando e
    outra torta, sem `gunzipSync`, o teto de 2 entre duas leituras) e `lesson-art`.
  - **O confirmar tem prazo próprio.** São 60 s contados do começo dele (a borda dá 55 s). Sem
    resposta depois de enviado (prazo, 502, 503 ou 504), o BFF responde 503
    `PINTA_DELIVERY_UNCERTAIN` com `retry-after`. O bloco do Pinta repete o mesmo pedido até 3 vezes
    e recebe o recibo guardado. A família nunca recebe esse código. Provas: `school-learning-c2b-bff`
    (relógio controlado) e `pinta-delivery-send` (3).
  - **A impressão do objeto do C1 é obrigatória.** Preparar recusa antes da admissão e da reserva da
    cópia. Confirmar recusa antes do gravador. Prova: `school-lesson-delivery.service` (3).
  - **O selo do desenho vem do servidor.** A leitura do C1 diz `pintaLessonStorage` quando o objeto
    guardado é o definitivo da revisão (formato 8, sem partes). O BFF passa o selo só no Pinta, e o
    cliente do tablet não supõe mais. Provas: `school-lesson-creations.service`,
    `school-lesson-creations-bff`, `school-lesson-draft-transport` e o caso do Pinta em
    `tests/db/school-lesson-c2b.test.ts`.
  - **`tests/db/conversation-submission-target.test.ts`, anterior ao C2b.** Dois casos falhavam por
    dois commits da continuidade. O primeiro, `9392f3b039` (0267), pôs o tipo do sujeito na chave do
    vínculo da aula: a conta adulta com o mesmo UUID agora tem vínculo próprio. A premissa ficou
    velha pela decisão da Jornada única (J2, "o vínculo da aula inclui o tipo do sujeito na chave").
    O teste agora confere que os dois vínculos convivem e que o leitor segue no vínculo infantil. O
    segundo, `7e8323c82f`, tirou a guarda da conta NULL para aceitar a origem institucional e trocou
    a classificação pedida por um conflito genérico. Era regressão do leitor: a entrega sem conta com
    vínculo de conta concreta volta a pedir a classificação, e o NULL institucional (vínculo também
    NULL) segue para a conferência institucional. Prova: o próprio arquivo (3 de 3).
  - Provas locais da revisão, um arquivo por vez (cada prova nova falhou sem a correção):
    - members: `learning-submission-source` (4), `school-lesson-delivery.service` (3),
      `school-lesson-creations.service` (6), `school-lesson-deliveries-routes` (5),
      `school-lesson-creations-routes` (4), `school-e6` (18), `studio-runtime` (7),
      `python-section-project` (21), `python-activity-submission` (6), `studio-context` (6),
      `lesson-creation-access` (11), `school-learning-admission` (2) e
      `school-learning-execution-request` (5);
    - members no Postgres local, banco novo em cada arquivo: `school-lesson-c2b` (4 de 4),
      `school-lesson-creations` (5), `school-lesson-player` (5), `school-learning-admission` (2),
      `conversation-submission-target` (3), `canonical-conversation-runtime` (5),
      `staff-learning-review` (6) e `learning-storage-context` (295);
    - member-shell: `school-learning-c2b-bff` (15), `school-lesson-creations-bff` (13),
      `school-lesson-draft-transport` (14), `lesson-art` (18), `pinta-delivery-send` (3),
      `school-learning-bff` (6), `learning-routes` (14), `pinta-lesson-delivery` (7, o caminho da
      família), `pinta-lesson-document` (13) e `session-fetch-lesson-api` (3);
    - Kids: `school-lesson-player` (4) e `lesson-gallery-delivery` (1);
    - o fixture do tablet empacotado com o mesmo `bun build` da prova; Biome nos arquivos mexidos.
  - **Limites da revisão.** O perfil criado pela família segue sem rascunho no tablet até a ativação
    da fonte canônica (ver Limites). A leitura do desenho entregue continua inteira no BFF, no teto
    de 2. O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador ficam com o CI.

### C3. Admissão após o resgate e consumidores do S01 (commit local)

Terceiro item da passagem da continuidade. Depois do bilhete, o perfil continua o mesmo: o mesmo id,
o nascimento, a origem da matrícula, a geração dos arquivos e o progresso. Não herda a assinatura
cheia da conta. Não é decisão nova de produto: é o item 3 da passagem.

- **O que estava quebrado na admissão.** Assumir o provisório (`take_provisional`) põe o perfil na
  fila de admissão do Auth. O worker mandava só a conta ao Members.
  - Com o crachá antes, o Members respondia 202 para sempre: o perfil ficava pendente no Auth e a
    família não usava o filho em casa.
  - Sem o crachá antes, o Members gravava a Jornada na conta da família. O perfil ficava com dono
    errado: toda escrita canônica (em casa e no tablet) e a admissão do crachá davam conflito.
- **Auth: o claim lê a origem.** `DrizzleProfileAdmissionRepository` lê a origem da matrícula
  original e o nascimento do perfil (`readLearnerStorageProvenance`, a mesma leitura do estudo e do
  crachá) e põe no job (`institution`). O filho criado pela conta segue sem ela.
- **Auth: a rota institucional.** Com a origem, o worker chama
  `POST /members/internal/kids-journey/admission/institutional` (a credencial dedicada da admissão,
  sem contexto humano). O recibo tem de repetir o pedido inteiro (perfil, dona, escola, matrícula,
  nascimento e hash). Só então o Auth marca pronto. Sem isso, o perfil continua pendente.
- **Members: a mesma admissão do crachá.** `materializeInstitutionalFamilyAdmission`
  (`institutional-family-admission.ts`), na mesma ordem de travas:
  - o registro canônico com a conta criadora nula e a origem da matrícula;
  - a âncora da geração;
  - os cinco recibos dos domínios vazios (aprendizagem, currículo, gamificação, criações e persona),
    com a fonte `learner_materialization_v2`, que já estava no CHECK;
  - a Jornada Kids (`initializeQualifiedKidsProfileOn`, conta nula).
- **Repetir e a ordem.** Repetir devolve o mesmo recibo. O crachá que admitiu antes deixa tudo pronto
  e a família só recebe o recibo. A família antes e o crachá depois reaproveitam os mesmos recibos.
- **Recusas (conflito, nada muda).** Outra matrícula, outra escola ou outro nascimento para o mesmo
  perfil. Histórico V1 de arquivos. A Jornada já gravada na conta (o caminho de antes). Nada é
  adotado pela dona de agora, e a conta que assumiu nunca entra nos fatos.
- **Política em preparação:** 202, e o Auth tenta de novo. A fonte das criações congelada fecha.
- **Core:** `profile-admission/institutional-admission` (o comando, o recibo e o hash). Nenhuma
  migration.
- **O crachá do perfil criado pela família (a lacuna do C2b).** O perfil da família ligado à escola
  (`link_existing`) tem a fonte das criações na conta. O C1 recusa os rascunhos dele
  (`CREATION_HISTORY_UNAVAILABLE`) enquanto a fonte global for a antiga.
  - **Decisão: não ativar a fonte canônica só para esse perfil.** O desenho diz que o legado dos
    outros sujeitos segue o corte global próprio, sem dois gravadores por perfil e sem adotar o
    histórico V1. O marcador `creation_profile_origins` também só aceita a origem institucional.
    Ativar por perfil pediria cortar todos os gravadores V1 do perfil em casa e converter o histórico.
  - **A escolha mais restritiva: cada tela diz a verdade.**
  - Core: `schoolTabletCompletion(..., {lessonDrafts: 'closed'})` fecha a conclusão pela entrega
    obrigatória do Estúdio, do Pinta ou do Molda. `isSchoolTabletLessonEditor` diz qual bloco é
    editor da aula.
  - Members: a leitura da aula do crachá diz `tabletLessonDrafts` (`available` ou `family_profile`)
    e calcula o `tabletCompletion` daquele aluno. O cartão da professora ganha
    `familyProfileTabletCompletion`.
  - Tablet: com o perfil da família, o bloco do Estúdio, do Pinta e do Molda mostra "Com o seu perfil
    da família, este trabalho ainda não fica guardado no tablet da escola. Faça esta parte em casa ou
    chame a professora." no lugar do editor (`editorUnavailable` no contexto do player). Nada começa
    para depois se perder. O K3 diz que a aula termina com a professora pelo mesmo campo.
  - App Escola: P4, P5 e P7 avisam, quando a aula conclui no tablet, que para quem entra com o perfil
    da família o Estúdio, o Pinta e o Molda ficam para casa.
- **Família: o Progresso alinhado.** O filtro dizia que o tablet não grava XP nem habilidades. Desde
  o C2 o tablet grava as aulas no mesmo perfil, pelos mesmos gravadores. Agora "Tudo" diz que o
  progresso junta casa e escola, "Em casa" diz que ainda não dá para separar (com "Ver tudo"), e "Na
  escola" diz que as aulas do tablet entram no mesmo progresso e leva à aba Escola.
- **Consumidores do S01 (conferência).** A classificação comercial do Auth (`profile_allocation`
  para o perfil que veio da escola) já decide no curso (`CheckAccessService`, interseção com a conta),
  no `/members/access` das ferramentas, no Hub (comunidades e mural, por
  `readProfileHubAccess`), em "Meus cursos" e no Arquipélago. `profileEvidence` só traz concessões
  do próprio perfil ou de fonte alocada a ele: vaga da escola, vaga da família alocada, bolsa alocada
  e compra cujo beneficiário é o perfil. O curso avulso V1 da conta não alcança esse perfil, e curso
  avulso não abre ferramenta.
  - **Corrigido aqui:** as Maestrias decidiam só pela chave-mestra Kids da conta. Agora, no Kids, a
    classificação do perfil vem antes; o perfil legado e o adulto seguem como antes.
  - **Ainda pela conta (ver Limites):** o catálogo "Todos os cursos", `ListMyCoursesService`
    (missões e o escopo do Zappy), ranking e liga (`fullPlan`/degrau pela conta), a continuação da
    oficina ao vivo, a equipe do Pensa, a publicação do Estúdio livre no Hub (conta sem `profileId`)
    e o público dos recados da equipe.
- **Provas locais** (um arquivo por vez; cada prova nova falhou sem a mudança):
  - auth: `members-profile-journey-gateway` (6), `profile-admission-worker` (8) e, no Postgres local
    num banco novo, `tests/db/school-access.test.ts` (26 de 26, com o caso C3 do claim; sem a mudança
    o caso falhou noutro banco novo);
  - members: `kids-profile-admission` (10), `school-lesson-sequence` (8), `school-teaching` (6),
    `school-e6` (18) e `mastery` (14); no Postgres local, banco novo em cada arquivo,
    `tests/db/institutional-family-admission.test.ts` (5 de 5: sem o crachá antes, o crachá antes,
    origem divergente, a Jornada gravada na conta pelo caminho antigo e o histórico V1) e
    `school-learning-admission` (2);
  - core: `institution-school-tablet-completion` (6);
  - member-shell: `lesson-video-float` (18);
  - Kids: `school-lesson-player` (6), `lesson-gallery-delivery` (1), `copy-sem-travessao` (3),
    `copy-vocabulario` (7) e `copy-sem-ia` (3);
  - escola: `professor-telas-1` (15) e `professor-telas-2` (18);
  - Família: `school-screens` (12); a prova `minha-familia-escola-browser.mjs` foi acertada aos
    textos novos;
  - Biome nos arquivos mexidos.
- **Achado na conferência.** `members/tests/integration/school-teaching.test.ts` estava vermelho desde
  o C2b: o desenho do Pinta já conclui no tablet e o teste ainda esperava o contrário. Corrigido.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de navegador.
  Nenhuma tela nova, então nenhuma prova de navegador nova.
- **Limites** (atualizados pela revisão abaixo):
  - **O perfil da família no tablet.** Sem rascunho do Estúdio, do Pinta e do Molda no tablet até o
    corte global da fonte das criações (ou uma decisão de produto que permita ativar por perfil, com
    a conversão qualificada do histórico V1). Quiz, vídeo, partes e conclusão das aulas sem esses
    editores seguem funcionando. Desde a revisão, a leitura da aula e o cartão da professora leem o
    modo da fonte global: quando ela virar canônica, o editor abre para esse perfil sem outra mudança.
  - **Os rascunhos e as ferramentas livres do perfil assumido, em casa.** Não existe gravador
    canônico montado para a família em casa: o das ferramentas livres
    (`NativeFreeCreationsService`) está preparado e sem rota, e o das aulas
    (`NativeLessonCreationsService`) só tem o transporte do crachá. Os gravadores V1 (Estúdio livre,
    Pinta, Molda e os rascunhos `lesson-*` de casa) recusam esse perfil com o código
    `CREATION_PROFILE_SCHOOL_ORIGIN` (409), antes de gravar, e o editor diz "Com o perfil que veio
    da escola, este trabalho ainda não fica guardado na conta. Ele continua guardado neste
    aparelho.". Os rascunhos guardados no tablet também não aparecem em casa. Ligar os dois
    gravadores canônicos para a família é trabalho do C5 (o aceite pede continuar nos mesmos ids e
    arquivos) e precisa da revisão do corte.
  - **Consumidores ainda pela conta** (lista acima). Não abrem curso nem ferramenta (o curso e o
    `/members/access` já decidem pelo perfil), mas mostram o catálogo, a liga e as missões pela conta.
    A publicação do Estúdio livre no Hub passa também pelo degrau do mural, que já é do perfil.
  - **Implantação.** Auth e Members juntos. Desde a revisão, um Auth antigo que mande só a conta para
    um perfil já admitido pela escola recebe 409 e não grava nada. O caso sem nenhuma admissão antes
    (nem crachá nem família) não deixa marca no Members: lá a recusa não tem como acontecer. Nenhum
    dado de cliente existe nesse estado (a frente Escola segue local).
  - **As Maestrias e o Auth.** Toda leitura das Maestrias Kids de um perfil pergunta a classificação
    ao Auth (até 2 s), também para o perfil legado. Sem resposta, a tela mostra o aviso de
    indisponível; o que já foi conquistado não some, mas não aparece até o Auth responder.
  - A tentativa da admissão chama o Members uma vez por job; o Auth reconfere conta, perfil e lease
    antes de marcar pronto, como antes.
  - **Revisão final: migrar o trabalho para o perfil da família.** Levar o trabalho do perfil da
    escola para um perfil que a família já tem não existe: o resgate recusa ligar quando o
    provisório tem trabalho (`SCHOOL_PROVISIONAL_HAS_WORK`) e a família usa o perfil da escola. A
    Helena decidiu o próximo passo: a junção qualificada depois do corte global da fonte das
    criações, no modelo da J5 (detalhes em "Revisão final"). Não implementada.
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador não rodaram aqui.
- **Revisão** (correções da revisão de código do C3 e das lacunas do relato):
  - **Maestrias pela licença do perfil.** O perfil de alocação decide pela Jornada Kids coberta para
    ele mesmo (`ProfileScopedAccessService.kidsJourney`, a mesma régua do curso), nunca pelo
    `hasMasterKids` que a classificação sempre dava falso. O legado segue a conta. Prova:
    `mastery` (17), com o serviço de classificação real e portas falsas.
  - **Maestrias sem o Auth.** Escolha: indisponível tipado, sem cair na conta. A regra do desenho é
    "autoridade indisponível responde indisponibilidade, sem conceder". A leitura responde 200 com
    `accessUnavailable` e as duas telas do Kids mostram o aviso que já existia. O envio recusa com
    `MASTERY_ACCESS_UNAVAILABLE` (409). A leitura da classificação no Auth também troca rede, prazo e
    resposta torta por essa indisponibilidade. Provas: `mastery`,
    `profile-commercial-origin-gateway` (1) e `maestrias-pages` (Kids, processo próprio).
  - **A fila de admissão do Auth não para.** A origem é lida por job, depois do claim e fora da
    transação dele. Origem que não abre marca só aquele job: ele espera com o motivo
    `ORIGIN_UNAVAILABLE` e os outros seguem. Os ids usam `IdentityUuidSchema`, como o Members e a
    borda. Provas: `profile-admission-worker` (11) e, no Postgres local em banco novo, o caso novo de
    `tests/db/school-access.test.ts` (um job com o nascimento torto e outro com o id da escola fora
    do RFC; sem a correção o ciclo inteiro caía).
  - **O tablet lê o modo da fonte global.** `schoolTabletLessonDrafts` e
    `familyProfileTabletCompletion` recebem o modo (`DrizzleCreationSourceModeReader`): `canonical`
    abre o editor ao perfil da família. Provas: `school-lesson-sequence` (10), `school-teaching` (7) e
    o modo lido no SQL real em `tests/db/school-origin-free-creations.test.ts`.
  - **A rota da conta recusa o perfil da escola.** `/members/internal/kids-journey/admission`
    responde 409 `PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN` para o perfil com registro canônico
    institucional ou marcador `institutional`, antes de qualquer escrita. O worker do Auth trata
    como "use a rota institucional" (`INSTITUTIONAL_ROUTE_REQUIRED`), nunca como pronto. Provas:
    `kids-profile-admission` (11), `members-profile-journey-gateway` (7), `profile-admission-worker`
    e o caso novo de `tests/db/institutional-family-admission.test.ts`.
  - **O filtro do Progresso.** A frase vale para os dois perfis (ver a lacuna A). "Em casa" e "Na
    escola" mudam a frase e mantêm o progresso embaixo. Provas: `school-screens` (12) e a prova de
    navegador `minha-familia-escola-browser.mjs` acertada (o fixture empacota).
  - **Lacuna A, o Progresso do Família.** A tela não usa `GetChildrenStatsService`: a rota
    `/members/parents/children-stats` já vai por `GetGuardianChildrenStatsService`, perfil a perfil
    pela guarda do Auth e com os fatos pela identidade guardada. A prova nova em banco real mostra o
    perfil assumido (fatos sem conta) e o irmão legado lado a lado, o filho de outra família
    recusado e a guarda sem leitura recusada. `GetChildrenStatsService` não é montado em nenhuma rota
    nem job (só testes). O defeito real estava no resumo semanal por e-mail
    (`DrizzleParentReportFactsReader`): ele conferia a geração com `NULL=NULL` e derrubava o resumo
    da família inteira. Agora compara a proveniência inteira e a geração institucional. Provas:
    `tests/db/guardian-progress-taken-profile.test.ts` (2) e o caso novo de
    `tests/db/parent-report-facts.test.ts` (sem a correção, falhou).
  - **Lacuna B, as ferramentas livres.** Decisão: o gravador canônico das ferramentas livres existe
    (`NativeFreeCreationsService`, `learning_creations`), mas está preparado e sem rota: montar é o
    corte da fonte, com revisão própria. Então os gravadores V1 recusam antes de gravar
    (`assertLegacyCreationProfileOrigin` na reserva, na confirmação e no grafo do Pinta), com o
    código tipado e o texto no editor. O perfil da família e o namespace adulto seguem iguais.
    Provas: `tests/db/school-origin-free-creations.test.ts` (4, nada gravado na recusa; sem a
    correção, a cerca do banco respondia), `c3-review-error-codes` (2) e member-shell
    `school-profile-cloud-text` (1).
  - Provas locais da revisão, um arquivo por vez (cada prova nova falhou sem a correção):
    - auth: `profile-admission-worker` (11), `members-profile-journey-gateway` (7) e
      `profile-creation-admission` (4); no Postgres local, banco novo em cada arquivo,
      `tests/db/school-access.test.ts` (27 de 27) e `profile-admission.repository` (20 de 20);
    - members: `mastery` (17), `profile-scoped-access` (2), `mastery-routes` (2),
      `profile-commercial-origin-gateway` (1), `c3-review-error-codes` (2), `kids-profile-admission`
      (11), `school-lesson-sequence` (10), `school-teaching` (7), `school-e6` (18),
      `learning-execution-window` (6), `school-learning-admission` (2), `guardian-children-stats` (5)
      e `children-stats` (9);
    - members no Postgres local, banco novo em cada arquivo: `school-origin-free-creations` (4 de 4),
      `guardian-progress-taken-profile` (2 de 2), `parent-report-facts` (5 de 5),
      `institutional-family-admission` (6 de 6), `school-learning-admission` (2),
      `school-lesson-player` (5), `school-legacy-creation-fence` (3), `canonical-learner-admission`
      (14), `pinta-causal` (23), `kids-journey.repository` (47), `school-lesson-creations` (5) e
      `school-lesson-c2b` (4);
    - member-shell: `school-profile-cloud-text` (1), `studio-cloud-transport` (6),
      `pinta-causal-cloud` (4) e `pinta-focal-account` (1);
    - Kids: `maestrias-pages` (1, processo próprio), `copy-sem-travessao` (3), `copy-vocabulario` (7)
      e `copy-sem-ia` (3);
    - Família: `school-screens` (12) e o fixture de `minha-familia-escola-browser.mjs` empacotado com
      o mesmo `bun build` da prova;
    - Biome nos arquivos mexidos.
  - **Achado na conferência.** `members/tests/unit/parent-report.test.ts` tem 4 de 9 casos vermelhos
    já no `dd11678379`, sem estas mudanças. É a prova do serviço semanal V1
    (`SendParentReportsService` com `GetChildrenStatsService`), que não está montado. Não foi mexido.
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador ficam com o CI.

### Tipos (CI 47600256225) (commit local)

O CI da staging em `b4e1f91fe5` (esta frente até o C2b) reprovou o `typecheck` de members,
member-shell, institutions, community-kids, familia e api-gateway, e o `next build` do e2e do Kids.
Eram 80 erros de tipo. O comportamento não muda.

- **Rotas do tablet no member-shell.** O guarda e o `deviceOr409` devolviam dois objetos literais.
  O TypeScript juntava os dois com `denied?: undefined`: o `'denied' in x` não separava e o handler
  parecia devolver `undefined`. Agora o retorno é explícito (o `deviceOr409` com a assinatura que a
  outra frente já pôs na staging).
- **O curso do tablet no Kids.** `readSchoolPlayer` lia `viewMode` num `CourseDetailView`. Agora lê
  a vista nativa que o `schoolDetail` devolve (`NativeCourseDetailView`) e entrega a de estudo. Era o
  mesmo erro do `next build`.
- **As partes do rascunho no Members.** A parte guardada é a numerada (`rev`) ou a selada. O
  `download` da escola só aceita a numerada. A selada (só do Estúdio livre) recusa com conflito. O
  `read` ganhou o tipo explícito, com o selo do Pinta opcional.
- **Família.** O `gatewayFetch` do bilhete usa os campos do `CallOpts`.
- **Testes.** O `toEqual` do Bun confere o tipo do esperado: o esperado agora tem o tipo do valor (a
  trava da aula, o recibo do commit, a identidade da escola com a matrícula). Listas de cabeçalhos
  são `Record<string, string>`. Conjuntos com ids do `randomUUID()` são `Set<string>`. O bloco da
  galeria no banco tem `initialAsset: null`. Os bytes do gzip são `Uint8Array<ArrayBuffer>`. O
  `fetch` falso leva o `preconnect`.
- **O mesmo padrão no C3, antes do CI.** `kids-profile-admission` (cabeçalhos),
  `profile-commercial-origin-gateway` (a origem tipada), `guardian-progress-taken-profile`
  (conjunto de ids) e, no Auth, `school-access` (o `learner` e o `ticket` aceitam o id da escola fora
  do RFC).
- Provas locais, um arquivo por vez, todas verdes: api-gateway `school-licenses-routes` (11); Kids
  `school-tablet-pages` (1, processo próprio, com o fixture de 2); Família `school-ticket` (12);
  member-shell `school-learning-c2b-bff` (15), `school-lesson-creations-bff` (13) e
  `school-tablet-bff` (13); members `school-lesson-creations.service` (6),
  `learning-submission-source` (4), `kids-profile-admission` (11),
  `profile-commercial-origin-gateway` (1) e `school-lesson-deliveries-routes` (5); members no
  Postgres local `school-lesson-c2b` (4), `school-lesson-player` (5),
  `guardian-progress-taken-profile` (2) e `school-lesson-creations` (5); institutions `isolation`
  (66) e Auth `school-access` (27), cada um num banco novo; Biome nos arquivos mexidos.
- O fixture de navegador `school-tablet-browser.tsx` só roda no CI. A prova dos tipos é a próxima
  rodada do CI: o `typecheck` e o `next build` não rodam na máquina.
- **Junção da origin/staging (CI 47605982507 e 47607321933).** Members: o catálogo pede
  `adultJourneyReading` na porta estreita; a atividade da biblioteca só aceita a sessão de estudo da
  conta (`AccountSessionLearningStorageContext`, com ator e família), e o crachá da escola, outro
  principal, não entra; a prova do guardião usa a `journeyAuthority` no lugar do `courseAccess`; as
  chaves dos pais do E6 levam `liveVoice` e `liveChat`. Kids: a prova da aula no tablet passa pela
  parte "Faça o quiz" e pelo "Começar!" (a aula sem partes de autor sempre teve as duas partes; a
  prova nunca tinha rodado) e, quando falha, imprime o texto visível e os pedidos sem rota do BFF
  falso; o `school-exit` lê o roteador do contexto (no CI, o `useRouter` sem contexto de outro
  arquivo vazava); no menu de casa, Oficinas fica logo depois de Cursos (a regra testada da frente
  das Oficinas) e Atividades vem em seguida, ao contrário do canvas do K7.


### C3b. Os rascunhos da aula em casa do perfil assumido da escola (commit local)

Fecha a parte da lacuna do C3 que trava o C5: o perfil que a família assumiu da escola não guardava
em casa os rascunhos do Estúdio, do Pinta e do Molda da aula, e não via em casa o que guardou no
tablet. Não é decisão nova de produto. O desenho manda um gravador por perfil, sem adotar o
histórico V1. Para o perfil de origem institucional, o único gravador permitido é o canônico, então
montá-lo em casa não cria dois gravadores.

- **Members: o serviço de casa** (`application/school-access/school-origin-lesson-creations.service.ts`,
  `createSchoolOriginLessonCreations` em `school-lesson-creations.composition.ts`).
  - Usa o mesmo `NativeLessonCreationsService` e o mesmo repositório canônico do tablet (C1). São os
    mesmos itens: perfil, ferramenta, bloco e geração. Nada é copiado.
  - A autorização é o `LessonCreationAccessService` de sempre, só com a fonte atual do Auth da sessão
    do perfil (`createCurrentLearningActorHttpGateway`). O crachá, o responsável e o ciclo de vida da
    conta recusam.
  - `SchoolOriginLessonCreationAccess` decide antes de qualquer leitor ou gravador. Só passa o perfil
    de origem institucional que o Auth atesta (conta criadora nula). O perfil criado pela família
    recusa com `CREATION_PROFILE_NOT_SCHOOL_ORIGIN` (409) e segue no V1.
  - O perfil tem de estar admitido (C3 ou crachá): o registro canônico vivo com a mesma impressão da
    escola, a âncora da geração e o recibo das criações (`DrizzleSchoolOriginAdmissionReader`, só
    leitura). Sem isso, `CREATION_PROFILE_NOT_ADMITTED` (409). O caminho de casa nunca admite e nunca
    materializa o perfil, nem num GET nem numa reserva.
  - O dono dos fatos é o perfil. A conta da família só autoriza a sessão e nunca entra numa linha.
- **Members: o transporte privado** (`interfaces/http/routes/school-origin-lesson-creations.routes.ts`).
  `POST /members/internal/school-origin/lesson-creations/:tool/:blockId/` com `read`, `download`,
  `reserve`, `intent`, `confirm` e `remove`. Só o HMAC do consumidor `member-shell`, com o token
  interno. Recusa `authorization` e `x-auth-*`. O corpo só aceita o ator `learner_profile`.
- **Members: a decisão na leitura da aula.** `LearningExecutionService.open` devolve
  `lessonDraftSource: 'canonical'` na sessão do perfil de origem institucional. O perfil da família
  não recebe o campo. Quem decide é o servidor, pela proveniência que o Auth atesta.
- **Borda** (`api-gateway/src/infrastructure/config/school-origin-lesson-creations-routes.ts`). As 18
  rotas exatas: cada ferramenta no seu caminho literal, seis operações, só `POST`, só o HMAC do
  member-shell, limite por perfil (`actor.actor.profileId`). A política do Kids não alcança nenhuma.
- **member-shell: o BFF** (`routes/school-lesson-creations.ts`). O BFF do C1 virou uma fábrica sobre
  uma autoridade, e o tablet segue igual. `createSchoolOriginLessonCreationRoutes` é a casa. No Kids,
  `/api/aulas/:lessonId/rascunhos/:tool/:blockId` (ler e apagar), `/baixar`, `/reservar` e
  `/confirmar`.
  - Só a sessão do perfil do Kids (`readLearningDeliverySession`), nunca o responsável, o suporte ou
    o crachá. Toda chamada pede `x-sz-session` igual à sessão do perfil e `x-sz-viewer` igual ao
    perfil, inclusive as leituras.
  - As mesmas conferências do C1, pelos mesmos auxiliares (`server/school-lesson-creation-files.ts`):
    pedido hasheado no BFF, tíquete conferido, bytes, gzip, formato, impressão digital, partes,
    intenção imutável, só endereços derivados da fonte, PUT criado uma vez e confirmação com uma fonte
    nova. Em casa, o tíquete e a fonte também precisam da conta criadora nula.
  - Do Members passam com o código só os 403 `ACCESS_DENIED`. Outro 401 ou 403 vira 502.
- **member-shell: o cliente** (`lib/school-lesson-draft-transport.ts`).
  `createSchoolOriginLessonDraftCloud` e `schoolOriginLessonDraftCloudFor({lessonId, viewerId})`:
  o mesmo contrato `LessonDraftCloud` e o mesmo protocolo do tablet, com os recados de casa ("neste
  aparelho"). As marcas de sincronia ficam no aparelho, numa chave própria
  (`sz:creations-synced:canonical-lesson-*`), sem misturar as revisões do V1.
- **Kids.** O player da aula e o da oficina ao vivo usam essa nuvem quando a leitura da aula diz
  `lessonDraftSource: 'canonical'`. O que a criança guardou no tablet abre em casa. O recado do C3
  "este trabalho ainda não fica guardado na conta" não aparece mais na aula desse perfil. O envio do
  desenho do Pinta e a entrega pela galeria mostram o texto no lugar do botão (ver Limites).
- **Provas locais** (um arquivo por vez):
  - members no Postgres local, banco novo: `tests/db/school-origin-lesson-creations.test.ts` (4 de 4).
    O rascunho guardado no tablet abre em casa na mesma revisão e no mesmo endereço; a casa grava a
    próxima revisão e o tablet lê a mesma; apagar em casa vale no tablet; nenhuma linha leva a conta
    nem a família. Sem admissão, ler e reservar recusam sem perfil, âncora, recibo, intenção ou item.
    Outro perfil admitido não alcança o rascunho do colega. O perfil criado pela família recusa com
    o código e o V1 segue gravando. Sem as duas guardas, os dois casos de recusa falharam (patch
    revertido). Também `school-lesson-creations` (5) e `school-lesson-c2b` (4);
  - members: `school-origin-lesson-creations` (7), `school-origin-lesson-creations-routes` (4),
    `school-lesson-creations.service` (6), `school-lesson-creations-routes` (4),
    `school-lesson-sequence` (10) e `learning-execution-window` (6);
  - gateway: `school-origin-lesson-creations-routes` (3), `config` (64), `route-registry` (41),
    `assurance-config` (2), `native-free-creations-routes-config` (4) e
    `protected-route-telemetry` (10);
  - member-shell: `school-origin-lesson-creations-bff` (5), `school-origin-lesson-draft-transport`
    (3), `school-lesson-creations-bff` (13), `school-lesson-draft-transport` (14),
    `school-learning-c2b-bff` (15) e `kids-bff-policy` (9);
  - Kids: `copy-sem-travessao` (3), `copy-vocabulario` (7), `copy-sem-ia` (3),
    `lesson-completion-refresh` (10), `lesson-footer-layout` (4), `lesson-refresh` (6) e
    `lesson-sections` (59); o fixture novo empacotado com o mesmo `bun build` da prova;
  - Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de navegador.
  A prova nova `community-kids/tests/escola-casa-browser.mjs` entrou no passo "Kids com escola no
  tablet": a aula de casa com o player real do Kids e um bloco do Pinta, o rascunho lido, reservado e
  confirmado pelo BFF de casa com as duas provas, nada na nuvem de sempre, o texto do envio e
  nenhum "ainda não fica guardado na conta".
- **Limites:**
  - **As ferramentas livres do perfil assumido seguem sem guardar na conta.** O Estúdio, o Pinta e o
    Molda livres continuam no V1, que recusa esse perfil com `CREATION_PROFILE_SCHOOL_ORIGIN` e o
    texto honesto ("ainda não fica guardado na conta. Ele continua guardado neste aparelho."). O
    caminho canônico existe só preparado para o corte global: `NativeFreeCreationsService`, o
    transporte `/members/internal/free-creations/{learner,adult}/*`, as rotas da borda
    `native-free-creations-routes.ts`, o cliente `server/native-free-creations-client.ts` e os
    auxiliares de arquivo do member-shell, e o grafo causal canônico do Pinta. Ligar exige portar
    seis pontos de chamada a três protocolos canônicos: o Estúdio completo e o Estúdio Pro
    (`studio-full-client.tsx` e `studio-pro-client.tsx`, o protocolo selado: cabeça, tíquete e prova
    do selo), o Pinta (`pinta-client.tsx`, a paleta e o grafo causal), o Molda (`molda-client.tsx`,
    as intenções numeradas e o espelho da paleta do Pinta), os Cenários (`cenarios-client.tsx`, as
    intenções numeradas do Molda) e a aparência do Arquipélago (`arquipelago-aparencia.ts`). É o
    corte global da fonte das criações para esses perfis, com risco no caminho V1 da família. Nenhum
    transporte das ferramentas livres foi montado. Nenhum texto do Kids ou do Família promete guardar
    criação livre desse perfil.
  - **A galeria em casa, para esse perfil (atualizado na revisão).** O envio do desenho do Pinta abriu
    em casa (ver a Revisão). A galeria segue fechada: ela escolhe criações das ferramentas livres, que
    esse perfil não guarda. O Members recusa com `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED` (403) e o
    bloco mostra o texto no lugar do botão. A aula com galeria obrigatória não conclui em casa para
    esse perfil (o mesmo motivo do C2b no tablet).
  - **A conferência "envio em dia" lê o índice V1** (`readCreationDraftStateRows`), para todo sujeito,
    em casa e no tablet (já era assim desde o C2). Para esse perfil ela não vê o rascunho canônico e
    não pede o reenvio depois de uma mudança. Não trava nada.
  - **O perfil da família ligado à escola** (`link_existing`) segue no V1 em casa e sem rascunho no
    tablet, até o corte global (C3).
  - **Publicação.** Mural, galeria pública, remix e links de jogar desse perfil seguem como estavam. O
    mural da escola é do C4.
  - Os limites do C1 continuam: as partes do Estúdio com o gzip do aparelho, a retirada dos objetos
    antigos sem o trabalhador ligado, sem lista de rascunhos. Cada operação de casa pergunta ao Auth
    pela sessão do perfil (três leituras paralelas) e lê a admissão no Members.
  - O `typecheck`, o `next build`, as suítes inteiras e as provas de navegador não rodaram aqui.
- **Revisão** (correções da revisão de código do C3b e a entrega do Pinta em casa):
  - **Perfil ainda sem admissão.** A leitura da aula só diz `canonical` quando o perfil já foi
    admitido (`SchoolOriginAdmissionReader.admitted`, só leitura). Antes disso diz
    `school_origin_preparing`: o player não abre o Estúdio, o Pinta e o Molda e mostra "Este perfil
    ainda está sendo preparado. Volte daqui a pouco para fazer esta parte.". Sem nuvem e sem V1. O
    cliente trata `CREATION_PROFILE_NOT_ADMITTED` como estado conhecido, com o recado do domínio.
    Provas: `school-origin-lesson-creations` (unidade), o caso novo de
    `tests/db/school-origin-lesson-creations.test.ts`, `school-origin-lesson-draft-transport` e
    `school-origin-lesson-player` (Kids).
  - **Casa nunca admite, dentro do gravador.** O contexto de casa sai marcado
    (`LearningCreationContext.requirePriorAdmission`). Na transação do gravador, sob as travas dele,
    `qualifyCreationSubjectGeneration` nunca cria a âncora (sem ela, recusa) e
    `assertLessonCreationSqlContext` confere de novo o registro vivo, a âncora e o recibo das
    criações (`readSchoolOriginAdmissionOn`). Prova no Postgres local: o recibo que some entre a
    conferência e a escrita, o perfil apagado nesse meio e a conferência velha sem admissão recusam,
    sem âncora, intenção ou item. Dois desses casos falharam sem a correção.
  - **`VIEWER_CHANGED`.** O BFF de casa diz `VIEWER_CHANGED` (como as rotas irmãs da entrega) e o
    cliente e o coordenador dos rascunhos tratam esse código como troca de perfil. Provas:
    `school-origin-lesson-creations-bff`, `school-origin-lesson-draft-transport` e
    `lesson-draft-coordinator`.
  - **Sessão vencida.** `UNAUTHORIZED` tem o recado próprio ("Entre de novo para continuar
    guardando.") e não diz mais que o perfil mudou. Prova: `school-origin-lesson-draft-transport`.
  - **Falha ao ler a sessão.** O BFF lê a sessão dentro do tratamento de erro: a falha vira 503
    `SESSION_UNAVAILABLE` em JSON, sem cache (antes, um 500 cru do Next). Prova:
    `school-origin-lesson-creations-bff`.
  - **A entrega do Pinta em casa (lacuna fechada).** O padrão do C2b na sessão do perfil:
    `SchoolOriginLessonDeliveryService` sobre o mesmo núcleo do crachá
    (`CanonicalPintaLessonDelivery`). Ordem: autorização sem gravar, o objeto canônico confirmado do
    mesmo bloco (os rascunhos do C3b, a chave rederivada), a admissão que já existe (nunca admite),
    a reserva da cópia e o gravador canônico. No SQL, `assertLearningSubmissionSource` escolhe o
    objeto canônico pelo contexto de quem entrega (`isSchoolOriginLearningStorageContext`, a sessão
    do próprio perfil de origem institucional), nunca pela origem sozinha. Rotas privadas
    `POST /members/internal/school-origin/lesson-deliveries/pinta/:lessonId/:blockId/{prepare,commit}`
    (só HMAC do member-shell), as duas rotas exatas na borda
    (`school-origin-lesson-deliveries-routes.ts`), o BFF `POST /api/aulas/:lessonId/entregas/pinta/:blockId`
    no Kids, com as duas provas da sessão. O player de casa troca o envio pela leitura da aula
    (`pintaDeliveryUrl`). O desenho entregue volta pelas leituras de sempre de casa
    (`pinta-submission`, a cadeia e as vagas de arte), porque a página de casa tem o perfil. A galeria
    segue fechada, com recusa explícita. O perfil criado pela família segue no V1 igual. Provas:
    `tests/db/school-origin-lesson-delivery.test.ts` (4 de 4), `school-origin-lesson-deliveries-routes`
    (Members e borda), `school-origin-pinta-delivery-bff`, `kids-bff-policy`,
    `school-origin-lesson-player` (Kids) e o passo novo de `escola-casa-browser.mjs` (o clique
    "Enviar meu desenho" pelo BFF de casa, no CI).
  - **Premissa velha do C2b.** `learning-submission-source` dizia que a família segue na V1 "qualquer
    que seja a origem do perfil". Para o perfil de origem institucional em casa isso mudou no C3b (o
    V1 recusa esse perfil). O teste foi acertado; o perfil criado pela família segue na V1.
  - Provas locais da revisão, um arquivo por vez (cada prova nova falhou sem a correção):
    - members: `school-origin-lesson-creations` (8), `school-origin-lesson-creations-routes` (4),
      `school-origin-lesson-deliveries-routes` (4), `school-lesson-delivery.service` (3),
      `school-lesson-deliveries-routes` (5), `learning-submission-source` (5),
      `school-lesson-creations.service` (6), `school-lesson-creations-routes` (4),
      `lesson-creation-access` (11), `school-lesson-sequence` (10), `learning-execution-window` (6),
      `school-e6` (18), `c3-review-error-codes` (2), `native-lesson-creations.service` (3),
      `lesson-creation-protocol` (12), `pinta-lesson-delivery` (9) e `school-learning-admission` (2);
    - members no Postgres local, banco novo em cada arquivo: `school-origin-lesson-creations`
      (8 de 8), `school-origin-lesson-delivery` (4 de 4), `school-lesson-c2b` (4),
      `school-lesson-creations` (5), `school-lesson-player` (5), `learning-lesson-creations` (3),
      `school-learning-admission` (2), `institutional-family-admission` (6),
      `conversation-submission-target` (3), `school-origin-free-creations` (4) e
      `learning-storage-context` (295);
    - gateway: `school-origin-lesson-deliveries-routes` (3), `school-origin-lesson-creations-routes`
      (3), `config` (64), `route-registry` (41), `assurance-config` (2), `protected-route-telemetry`
      (10), `native-free-creations-routes-config` (4), `school-lesson-creations-routes` (6) e
      `kids-access-policy` (25);
    - member-shell: `school-origin-lesson-creations-bff` (7), `school-origin-lesson-draft-transport`
      (4), `school-origin-pinta-delivery-bff` (4), `school-lesson-creations-bff` (13),
      `school-lesson-draft-transport` (14), `school-learning-c2b-bff` (15), `pinta-delivery-send` (3),
      `pinta-lesson-delivery` (7), `lesson-draft-coordinator` (12), `kids-bff-policy` (10),
      `lesson-art` (18), `pinta-lesson-read` (10), `session-fetch-lesson-api` (3) e
      `adult-lesson-draft-scope` (6). `school-learning-bff` e `school-tablet-bff` não carregam nesta
      cópia (o `@sistemazero/ai-contracts` não está ligado no `node_modules` da worktree): ficam com
      o CI;
    - Kids: `school-origin-lesson-player` (2), `school-lesson-player` (8), `copy-sem-travessao` (3),
      `copy-vocabulario` (7), `copy-sem-ia` (3), `lesson-completion-refresh` (10),
      `lesson-refresh` (6), `lesson-footer-layout` (4) e `lesson-gallery-delivery` (1); o fixture de
      `escola-casa-browser.mjs` empacotado com o mesmo `bun build` do executor;
    - Biome nos arquivos mexidos.
  - **Achado na conferência (commit próprio, antes desta revisão).** A prova de navegador do Python
    do C2b (`escola-aula-browser.mjs`) falhava no CI porque o parser dos blocos da aula do
    member-shell recusava o documento Python da versão 3 e o bloco do Estúdio sumia da aula, em casa
    e no tablet. Corrigido à parte, sem tocar arquivo do C3b.
  - **Limites da revisão.** A leitura da aula de casa do perfil da escola faz mais uma leitura no
    Members (a admissão), em paralelo com a da aula. O caminho V1 de entrega do Pinta não recusa esse
    perfil de forma explícita (o player nunca o chama; ele falharia na leitura da fonte V1). O clique
    "Enviar" pelo navegador e o `typecheck` ficam com o CI.

### C4. S03, o mural da escola (commit local)

Abre o mural da escola com a aprovação da professora. Não é decisão nova de produto: a Helena já
autorizou a reabertura com a aprovação presa à revisão e à impressão do jogo (handoff, item 4). O
tablet troca a recusa de publicar pelo envio ao mural da escola. O Mural dos Criadores, a galeria
pública, o Hub, o remix e os links de jogar seguem fechados ao crachá.

- **A fonte de agora.** O serviço das escolas decide quem vê e quem decide a cada pedido, pela
  matrícula ativa, pela turma e pelo vínculo de equipe. Claims e projeções velhas não decidem.
  - O aluno do crachá: a escola da sessão e a matrícula ativa de agora. Vê os jogos aprovados do
    mesmo segmento (anos iniciais, anos finais ou médio), da turma e os próprios envios. Vê só o
    apelido do crachá ("Bruno T."), nunca o nome.
  - A equipe: o professor só nas turmas dele (`class_teachers`), a coordenação e a gestão na escola
    inteira. Ler confere o convite aceito no banco. Decidir confere o vínculo no Auth na hora e pede
    a escola em uso (pausada: lê e joga, não publica; desde a revisão final, tira do mural e recusa,
    mas não aprova).
  - Clínica e parceira ficam fechadas (`SCHOOL_WALL_CLOSED`).
  - Quem saiu da escola some do mural com a matrícula: a lista só pede ao hub os autores que a
    autoridade de agora alcança.
- **O conteúdo e a aprovação no hub** (migration `0037_school_wall_posts`, gerada).
  - Tabela `hub.school_wall_posts`: um envio vivo por jogo (escola, perfil e bloco). A versão nova
    substitui a anterior (`substituido`). O mesmo `requestId` devolve o mesmo envio.
  - Situações: `esperando`, `aprovado`, `recusado`, `retirado`, `substituido` e `cancelado`. As
    CHECKs prendem quem decidiu e quando, a revisão positiva, a impressão `v1:`/`v2:` e o motivo.
  - Rotas internas `POST /hub/internal/school-wall/{submit,query,count,decide,withdraw}` (a conta
    veio na revisão), só do consumidor HMAC `institutions`, sem cabeçalho de pessoa. Toda consulta e decisão filtra pela
    escola e pelos autores que o serviço das escolas mandou.
  - Aprovar e não aprovar prendem a revisão e a impressão que a pessoa viu. Tirar do mural vale
    para o aprovado.
- **A fonte do jogo no Members.** `POST /members/internal/school-wall/{sources,download}`, só do
  consumidor `institutions`. A fonte é o objeto canônico confirmado do Estúdio da aula (C1), numa
  aula publicada, num bloco com a vitrine ligada pelo admin. O título vem da vitrine ou da aula; a
  criança não escreve título. O endereço guardado tem de bater com o derivado da geração do perfil.
  Nunca é recibo de ferramenta livre.
- **Editar invalida.** Toda leitura compara a revisão e a impressão do envio com a fonte de agora.
  O jogo editado ou apagado vira `mudou`: sai do mural dos alunos, não abre e não é aprovado. O
  aluno manda de novo pela aula.
- **Revogar vale nos arquivos.** Jogar devolve o projeto montado pelo BFF a partir dos bytes lidos
  no servidor. O BFF deriva os endereços (perfil, geração, bloco, revisão e partes), confere o
  gzip, o manifesto selado, as partes e a impressão. Nenhum endereço assinado vai ao navegador:
  o jogo tirado, recusado ou editado não abre mais, nem por um link antigo.
- **A borda, caminho por caminho** (`api-gateway/.../school-wall-routes.ts`).
  - Aluno: as cinco rotas `/institutions/school-student/wall*` (lista, detalhe, mandar, jogar e
    tirar o envio). A política do Kids abre ao crachá só estas (`kids-access-policy.ts`).
  - Equipe: as quatro de `/institutions/space/:institutionId/school/wall*` (a revisão da turma, a
    atenção, decidir com trilha de auditoria e jogar).
  - Internas: as cinco do hub (com a conta da revisão) e as duas do Members, só para o consumidor
    `institutions`.
- **Tablet (K5 e o bloco do Estúdio).**
  - BFF do member-shell `/api/escola/mural*` (`routes/school-wall.ts`): toda chamada pede a sessão
    do crachá e a prova da página (`x-sz-session`).
  - Mandar: o bloco do Estúdio com vitrine mostra "Mandar para o mural da escola". O rascunho do
    bloco sobe e é confirmado antes (`withSavedDrafts`). O BFF lê a versão confirmada pelo
    transporte do C1, confere os bytes e manda a revisão e a impressão. O serviço confere de novo no
    Members.
  - K5 no Kids: Todos, Minha turma e Meus (com a situação e o motivo da professora), jogar e tirar o
    envio. O início do tablet diz que os jogos aparecem depois que a professora aprova.
  - O perfil da família no tablet segue sem mural, com o texto no bloco.
- **App Escola (P1 e P2).**
  - P2 ganha a aba "Mural da turma · N" (`/turmas/[id]?parte=mural`). Mostra os jogos esperando e
    os do mural, com o nome do cadastro e o apelido do mural. Ações: aprovar, não aprovar com o
    motivo que o aluno lê, tirar do mural e jogar. O jogo que mudou aparece em texto e, desde a
    revisão, só com "Não aprovar".
  - P1 ganha "N publicações esperando o mural" em "Pede sua atenção", com "Olhar" na aba da turma
    com mais jogos esperando. A conta vem por turma do serviço das escolas.
  - BFF: a decisão entra na tabela do espaço (`POST /api/escola/mural/:id/decisao`, só os campos da
    régua). Jogar (`POST /api/escola/mural/:id/jogar`) lê os bytes no servidor, presos à aula, ao
    bloco, à revisão e à impressão da linha que a pessoa vê.
- **Carry-over do S01.** A publicação do Estúdio livre no hub confere a posse do perfil na sessão
  de perfil Kids (`checkAccess` com o `profileId`). O perfil da escola não herda a conta cheia.
- **Decisão da galeria.** A entrega pela galeria segue fechada ao crachá
  (`SCHOOL_GALLERY_DELIVERY_CLOSED`) e não vai ao mural da escola. A galeria escolhe criações das
  ferramentas livres, que não têm o objeto canônico da aula como fonte. Só o jogo do bloco do
  Estúdio da aula, com a vitrine, vai ao mural.
- **Achados no caminho (commits próprios, sem arquivo do C4).**
  - `escola-casa-browser.mjs` não respondia a leitura de novo da aula de casa (`bba3bcefe1`).
  - CI 47618425292: o dublê de `next/navigation` dos testes de tela do Escola vazava sem
    `notFound` e `redirect` (`095a126e2d`). Os oito arquivos espalham o módulo de verdade e o
    devolvem no `afterAll`; `professor-paginas` ganhou o `help: []` do lote K.
- **Provas locais, um arquivo por vez.** Testemunhas vermelhas antes da correção: o filtro dos
  autores no hub, o segmento no serviço das escolas, o `profileId` da publicação livre no hub, a
  confirmação do rascunho antes de mandar (member-shell) e a regra de quem decide no P2 (Escola).
  As provas:
  - core: `institution-school-wall` (7);
  - hub: `school-wall-routes` (4), `showcase` (46); no Postgres local, banco novo:
    `tests/db/school-wall.test.ts` (7);
  - members: `school-wall-source-routes` (3); no Postgres local: `tests/db/school-wall-source.test.ts`
    (3, com uma gravação real do C1);
  - institutions: `institution-school-wall.service` (9), `school-wall-routes` (4), `gateway-client`
    (22); no Postgres local, banco novo: `tests/db/isolation.test.ts` (67, com o caso C4);
  - gateway: `school-wall-routes` (4), `institutions-config` (42), `kids-access-policy` (25),
    `route-registry` (41), `config` (64), `assurance-config` (2), `school-licenses-routes` (11),
    `school-session` (7) e `kids-access-consertos` (8);
  - member-shell: `school-wall-bff` (5) e `school-wall-send` (1, o fixture com 5 casos);
  - Kids: `school-mural` (5), `school-lesson-player` (8), `copy-sem-travessao` (3),
    `copy-vocabulario` (7), `copy-sem-ia` (3) e `copy-jornada` (3);
  - Escola: `mural-telas` (9), `professor-bff` (10), `professor-paginas` (9), `professor-telas-1`
    (15), `professor-telas-2` (18), `professor-leituras` (8), `escola-bff` (10), `professor-rules`
    (16) e `escola-leituras` (3);
  - os fixtures `school-tablet-browser.tsx` (Kids) e `mural-turma-browser.tsx` (Escola) empacotados
    com o mesmo `bun build` dos executores; `node --check` nas provas;
  - Biome nos arquivos mexidos.
- **Provas de navegador (só no CI).** `community-kids/tests/escola-mural-browser.mjs` (K5, no passo
  das provas do tablet) e `escola/tests/mural-turma-browser.mjs` (P2, no passo "Telas do professor
  do app Escola"). A prova do P1 (`minhas-turmas-browser.mjs`) ganhou a linha do mural.
- **Ordem de implantação.** Hub com a migration `0037_school_wall_posts` e Members primeiro; depois
  o serviço das escolas; depois a borda; por último o Kids e o Escola. Sem o hub e o Members, o
  serviço responde `SCHOOL_WALL_UNAVAILABLE` (503) e as telas dizem em texto.
- **Limites.**
  - Comentários, reações, anexos e notificações não existem no mural da escola. As rotas genéricas
    de mural de instituição do hub seguem em 503.
  - Revisão final: com a escola pausada, a equipe tira do mural e recusa ("Não aprovar"), mas não
    aprova. A escola com mais de 2000 alunos no segmento manda os autores ao hub em lotes.
  - Só jogos de blocos e JavaScript (o Clássico) vão ao mural. Python e Pro recusam com
    `SCHOOL_WALL_ONLY_JAVASCRIPT`, com o texto no bloco.
  - O título vem da vitrine do admin ou da aula; a criança não escreve título.
  - A conferência da fonte é na leitura: cada lista pede as fontes ao Members (até 100 por vez).
  - A revisão da turma mostra até 50 esperando e 50 no mural. O número da aba e a atenção do P1 são
    a conta exata do hub. "No mural" não diz quando há mais de 50.
  - O jogo que mudou depois do envio não é aprovado. Dá para não aprovar (com o motivo) ou tirar do
    mural. Ele conta no número da aba e na atenção, e a lista diz isso em texto.
  - No tablet, quando a conferência esvazia uma página, o serviço lê até 4 páginas do hub (96
    jogos) por resposta. Depois disso a tela mostra "Ver mais", nunca "Ainda não há jogos".
  - A publicação do Estúdio livre com a tag do desafio, numa sessão de perfil Kids, pede a ref do
    Clube: o Members lê a chave dos pais, e uma falha dela fecha a publicação (como qualquer falha
    do Members ali). Sem desafio, a chave não é lida.
  - O BFF passa os bytes do jogo pelo servidor (teto de 24 MB), sem endereço assinado.
  - As vagas de arte da aula (o desenho do Pinta no jogo) não são resolvidas no mural.
  - Jogando no tablet, a sessão conta como uso por até 30 minutos (o toque dentro do jogo não chega
    à página).
  - O início do tablet não conta os jogos novos (o canvas mostra "3 jogos novos"): diz em texto que
    os jogos aparecem depois da aprovação.
  - A gestão e a coordenação não têm a linha do P1 (o G7 não tem "Pede sua atenção"); veem o
    número na aba de cada turma.
  - O perfil da família no tablet não manda jogo ao mural.
  - A entrega pela galeria segue fechada (decisão acima).
  - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.
- **Revisão (achados do code-review, um commit próprio).**
  - Paginação do K5: "Ver mais" com o cursor, que passa pelo BFF e pelo serviço. A página que a
    conferência esvazia não diz "vazio": o serviço segue lendo até 4 páginas e devolve o cursor.
  - "Meus" mostra só o envio mais novo de cada jogo (aula e bloco). O recusado ou tirado que tem um
    envio mais novo fica de fora. A recusa mais nova aparece com o motivo dela (`latestPerGame` no
    hub).
  - O jogo que mudou: a equipe pode não aprovar (com o motivo) ou tirar do mural. Só aprovar confere
    a fonte. O aluno tira o próprio envio que mudou. O número da aba conta o que mudou, com texto.
  - Jogar no K5: cada pedido leva um número. A resposta que chega depois de "Voltar ao mural" ou de
    outro "Jogar" não entra na tela.
  - Decidir responde pelo envio gravado no hub. Uma falha do Members depois da decisão salva não
    vira 503.
  - A posse do Estúdio livre do perfil Kids não depende da chave dos pais. O Members só lê a chave
    quando a ref do Clube é pedida (ou quando a consulta do hub por espaço pede de propósito).
  - A atenção do P1 e o número da aba do P2 vêm da conta exata do hub (`POST
    /hub/internal/school-wall/count`, rota nova na borda só para o institutions). O "Olhar" vai para
    a turma com mais jogos esperando pela conta exata.
  - O cursor torto é 400 no hub, no serviço e no BFF, nunca a primeira página de novo.
  - O botão do bloco fica depois do envio, como "Mandar de novo".
  - A frase do envio segue o que o servidor devolveu: "Este jogo já está no mural." ou "Este jogo já
    está esperando a professora." quando nada novo foi criado.
  - Provas, um arquivo por vez: core `institution-school-wall` (9); hub `school-wall-routes` (6),
    `showcase` (47) e, no Postgres local em banco novo, `tests/db/school-wall.test.ts` (10);
    gateway `school-wall-routes` (4) e `institutions-config` (42); institutions
    `institution-school-wall.service` (15), `school-wall-routes` (4), `gateway-client` (22) e, em
    banco novo, `tests/db/isolation.test.ts` (67); members `access-check-clube` (8),
    `access-check` (14); member-shell `school-wall-bff` (6) e `school-wall-send` (fixture com 5);
    Kids `school-mural` (9) e `school-lesson-player` (8); Escola `mural-telas` (11),
    `professor-paginas` (9) e `professor-bff` (10). Os fixtures de navegador do K5, do P2 e do P1
    empacotados com o `bun build` dos executores.
- **O que o C5 precisa saber.**
  - O aceite ponta a ponta inclui o mural: mandar pela aula, a professora aprovar no P2, o colega do
    segmento jogar no K5, o aluno editar e o jogo sair do mural, e tirar do mural.
  - A fonte do mural é o rascunho canônico da aula do crachá (C1). O perfil assumido pela família
    guarda em casa no mesmo objeto (C3b), então editar em casa também tira o jogo do mural.
  - Python e Pro no mural, as vagas de arte e a galeria são decisões para depois do C5.
  - O aceite inclui a revisão: "Ver mais" no K5, "Meus" sem os envios velhos do mesmo jogo, não
    aprovar um jogo que mudou, e o número da aba igual ao da atenção do P1.
  - A borda leva a rota nova `hub-internal-school-wall-count` junto com as outras do mural. Sem ela,
    a atenção e o número da aba respondem `SCHOOL_WALL_UNAVAILABLE` e as telas dizem em texto.

### C5. Aceite conjunto (commit local)

Quinto e último item da passagem da continuidade. O caminho inteiro do aluno da escola fica provado
com os mesmos ids, do tablet até a casa, em JavaScript e em Python. Depois disso saem as contenções
cuja prova agora existe. Não é decisão nova de produto: é o item 5 da passagem.

- **A prova com serviços reais.** A estrutura que sobe serviços de verdade juntos é a da P1-02
  (`auth/tests/proposta/support/p102-stack.ts`, de outra frente): o Auth no processo do teste e o
  Members e o Hub em processos próprios. Ela não tem as rotas da escola do Auth, o serviço das
  escolas nem a borda com o JWT do usuário (o J8 já registrava isso). Escolha: o aceite em provas
  SQL reais por pacote, encadeadas pelos mesmos ids, mais as provas de navegador com BFF falso. A
  tabela abaixo diz o que é real e o que é dublê.
- **Members: o aceite num banco só** (`tests/db/school-acceptance.test.ts`, 7 casos, PostgreSQL
  real). As composições de produção do C1 ao C4, num banco novo. A vaga é o serviço real do E6
  (`SchoolAccessService` grava o contrato e as vagas; `SchoolSeatAccess` decide). O Auth é dublê
  rotulado: a fonte do crachá por sessão (encerrar a sessão fecha a fonte; sessão e perfil
  trocados são negados) e a sessão do perfil em casa, com os mesmos quadros que o capturador real
  confere. Os bytes ficam com o BFF.
  - **JavaScript.** Abrir o curso e a aula sem materializar o perfil. Criar e salvar o rascunho do
    Estúdio (a reserva admite o perfil, sem conta). Sair: a sessão acaba e a página antiga não lê
    nem grava. Reabrir noutra sessão, outro dia: o mesmo rascunho, a mesma revisão e o mesmo
    endereço. A regra real da aula: concluir antes recusa, o quiz antes da entrega é
    `SECTION_LOCKED`, depois da entrega o quiz errado e o certo, e a conclusão. A fonte do mural na
    revisão 1. A família resgata: a admissão institucional reaproveita o registro, a âncora e os
    cinco recibos. Em casa: a aula concluída no tablet aparece concluída, o rascunho é o mesmo
    (mesmo endereço, a origem da matrícula e a geração), a casa grava a revisão 2 e conclui a aula
    seguinte no mesmo perfil (o curso conta as duas). Editar em casa muda a fonte do mural: a
    versão aprovada não abre mais. De volta ao tablet: a revisão de casa, a aula feita em casa, e o
    tablet grava a revisão 3. Um só dono: o perfil, com a conta criadora nula; a conta e a família
    da casa não aparecem em nenhuma linha.
  - **Python.** O ambiente preso à sessão no tablet (o projeto de outra sessão recusa) e ao perfil
    em casa. O programa da versão 3 salvo, reaberto noutra sessão, entregue e concluído no tablet.
    Em casa: o mesmo programa no mesmo endereço, o ambiente e a revisão 2, que o tablet lê.
  - **Troca de aluno no tablet.** O colega no mesmo tablet começa do zero. A página que ficou com a
    sessão do outro não lê nem grava, nos dois sentidos. Quem volta numa sessão nova acha só o que é
    seu.
  - **Licença e sessão vencidas.** A vaga tirada pelo serviço do E6: abrir, quiz, concluir, ler e
    reservar recusam com `SCHOOL_SEAT_REQUIRED`, sem gravar nem apagar. A família segue em casa no
    mesmo rascunho. A sessão encerrada recusa. A vaga de volta, numa sessão nova, reabre o mesmo
    trabalho.
  - **Origem divergente.** O resgate com outra matrícula, outra escola ou outro nascimento e a casa
    com outra matrícula atestada recusam com `LEARNER_PROFILE_CONFLICT`, também na leitura. O mesmo
    perfil num crachá de outra escola é recusado já na fonte do Auth (`denied`, a origem é da
    escola em que o perfil nasceu; revisão final), e o Members nega o acesso. Nada muda.
  - **Concorrência.** Duas primeiras escritas ao mesmo tempo: um perfil, uma âncora, cinco recibos.
    O tablet e a casa salvando sobre a mesma revisão: um vence e o outro recebe o conflito (o
    trabalho dele fica no aparelho). Duas conclusões ao mesmo tempo: uma conclusão gravada.
  - **Regressões.** O perfil criado pela família recusa o escritor de casa e segue gravando na V1. A
    cerca recusa o V1 Kids do perfil da escola, e o namespace adulto com o mesmo UUID grava sem mexer
    no rascunho do aluno.
- **Serviço das escolas: o aceite do mural** (caso C5 de
  `tests/application/institution-school-wall.service.test.ts`). O serviço real, com o hub e o
  Members dublês do arquivo (o hub em memória, com as mesmas regras do SQL). A Ana manda pela aula
  (repetir devolve o mesmo envio). A professora do 5º B vê o jogo, e a conta da aba é a da atenção
  do P1. Ela aprova, presa à revisão. O colega do segmento vê e joga a versão aprovada; os anos
  finais não veem. A Ana edita e o jogo sai do mural (ela vê "mudou"). Ela manda de novo: o envio
  antigo vira `substituido` e a aprovação não passa. A professora aprova e depois tira, com o motivo
  que a Ana lê. A Ana retira o envio seguinte.
- **Achados no caminho (commits próprios).**
  - `f467f84474`: a prova `escola-casa-browser.mjs` (CI 47626703953) nunca via o bloco do Pinta. O
    fixture usava `initialAsset: null` fora da galeria, forma que o core não publica e que o parser
    dos blocos descarta. Agora o fixture usa um desenho legado publicável, o caso em happy-dom da
    página confere o bloco montado e o pedido do rascunho com as duas provas da sessão, e a prova
    de navegador espera o botão, o GET e a confirmação gravados (até 90 s cada).
  - `6942a6db25`: defeito real. O parser dos blocos (`member-shell/lib/lesson-block-content.ts`)
    recusava o modelo completo da professora (`pinta-lesson-model`, a forma que o Admin publica
    desde 30/11). O bloco do Pinta sumia da aula em casa e no tablet, com a aula pedindo o envio sem
    o editor. O modelo passa agora pela régua do core, só fora da galeria.
- **O que é real e o que é dublê.**

  | Parte | Prova | Como |
  |---|---|---|
  | Vaga, admissão, rascunhos, player, Python, resgate, casa e fonte do mural | members `tests/db/school-acceptance.test.ts` | PostgreSQL real, um banco, os mesmos ids; o Auth é dublê |
  | Tablet, crachá, sessão, bilhete, resgate e origem | auth `tests/db/school-access.test.ts` | PostgreSQL real |
  | Envio, aprovação presa, substituição, conta e cursor do mural | hub `tests/db/school-wall.test.ts` | PostgreSQL real |
  | Autoridade de agora do mural e isolamento entre escolas | institutions `tests/db/isolation.test.ts` (caso C4) | PostgreSQL real |
  | O caminho do mural, do envio à retirada | institutions, caso C5 do serviço | serviço real; hub e Members dublês |
  | Bytes, tíquetes, endereços e provas da sessão | member-shell, provas dos BFFs | R2 e Members dublês |
  | Telas do tablet, de casa e do Escola | `escola-*-browser.mjs` (Kids), `mural-turma` e `minhas-turmas` (Escola) | BFF falso, no CI |
  | Auth, borda, Members, Hub e serviço das escolas juntos por HTTP | nenhuma | não provado (ver Limites) |

- **Contenções retiradas** (a prova agora existe):
  - O K3 dizia "A turma não vê este trabalho." pela contenção do mural. Agora segue o canvas, com a
    aprovação. Na revisão final, a frase ficou "Os colegas da escola só veem o jogo depois que você
    mandar para o mural da escola e a professora aprovar." (o segmento vê, não só a turma), só na
    aula com um jogo que vai ao mural. Prova: `community-kids/tests/school-activity.test.tsx`.
  - O aviso do topo deste documento e o da passagem diziam que o tablet e o mural não estavam
    concluídos. Agora dizem o estado de verdade (implementado na staging local, sem implantação).
  - O gravador antigo do E6 já tinha saído no C2. Nenhum outro portão, cerca ou resposta 503 desta
    frente ficou para o C5.
- **O que fica** (contenções que seguem, com o motivo):
  - O mural de instituição antigo do Hub (lote 17) segue em 503
    (`HUB_INSTITUTION_AUTHORITY_UNAVAILABLE`). O mural da escola do C4 é outro caminho. Comentários,
    reações, anexos e notificações não têm fonte de autoridade nem prova. Clínica e parceira
    continuam fora.
  - `SCHOOL_PUBLICATION_CLOSED`: o crachá não publica no Mural dos Criadores, na galeria pública,
    no Hub, no remix nem nos links de jogar. Só no mural da escola, com a aprovação.
  - `SCHOOL_GALLERY_DELIVERY_CLOSED` e `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`: a galeria escolhe
    criações das ferramentas livres, que esses perfis não guardam no canônico.
  - `CREATION_PROFILE_SCHOOL_ORIGIN`: as ferramentas livres do perfil assumido seguem sem guardar na
    conta. O escritor canônico delas existe só preparado (`NativeFreeCreationsService`, sem rota).
    Ligar é o corte global da fonte das criações (seis pontos de chamada, ver o C3b).
  - `tabletLessonDrafts: 'family_profile'`: o crachá do perfil criado pela família segue sem
    rascunho no tablet e sem mural, até o mesmo corte global.
  - `SCHOOL_TABLET_CLOSED_BLOCKS`: certificado, "em breve", ação na plataforma, material e galeria
    obrigatória não concluem no tablet. Também seguem fechados ao crachá a ajuda da aula, o Zappy,
    a voz, a opinião, o progresso do curso, Minha lista e os downloads.
  - `SCHOOL_WALL_ONLY_JAVASCRIPT`: Python e Pro não vão ao mural (decisão para depois do C5).
  - O F7 (família só com a escola) segue sem o mural: a família não lê o mural da escola. Ler pede
    uma autoridade de responsável sobre o mural, que não existe.
  - A cerca `creation_profile_origins` (0285) não é contenção: é a proteção permanente contra os
    gravadores V1 no perfil da escola.
  - Os consumidores que ainda leem a conta (catálogo, missões, Zappy, liga, ranking, oficina ao
    vivo, equipe do Pensa, público dos recados da equipe) seguem como no C3.
- **Provas locais** (um arquivo por vez; Biome nos arquivos mexidos):
  - members no Postgres local, banco novo: `tests/db/school-acceptance.test.ts` (7 de 7);
  - institutions: `institution-school-wall.service` (16);
  - Kids: `school-activity` (5, falhou antes do texto novo), `school-origin-lesson-player` (4, o
    caso novo falhou sem o fixture novo), `lesson-sections` (59), `copy-sem-travessao` (3),
    `copy-vocabulario` (7) e `copy-sem-ia` (3); o fixture de `escola-casa-browser.mjs` empacotado
    com o mesmo `bun build` do executor (o módulo do Pinta e o desenho no pacote); `node --check`;
  - member-shell: `lesson-block-content-pinta` (3, o caso do modelo falhou sem a correção),
    `pinta-lesson-read` (10), `pinta-seed` (8) e `pinta-lesson-document` (13).
- **No CI (não rodou aqui):** `typecheck`, as suítes inteiras, o `next build` e as provas de
  navegador. O passo "Testes DB members (Postgres real)" roda `tests/db` inteiro, com o aceite
  novo. A prova `escola-casa-browser.mjs` segue no passo "Kids com escola no tablet".
- **Limites:**
  - **Nenhuma prova junta os serviços por HTTP.** O aceite do Members usa o Auth dublê; o do mural
    usa o hub e o Members dublês; cada serviço tem a própria prova SQL real. Estender a estrutura
    P1-02 com as rotas da escola do Auth, o serviço das escolas e a borda com JWT fica para a
    coordenação, antes da implantação.
  - **O executor e o contêiner Python** (`/v1/check` e a análise da linguagem) não rodam aqui. Ficam
    para o CI e a staging.
  - **A revisão confirmada pode pular um número** quando uma reserva é abandonada (a corrida do
    tablet com a casa). O cliente segue a revisão que o servidor devolve.
  - Os limites do C1 ao C4 que não saíram acima continuam: as partes do Estúdio com o gzip do
    aparelho, a retirada dos objetos antigos sem o trabalhador, nenhuma lista de rascunhos, a fonte
    do Auth a cada pedido, a conferência "envio em dia" pelo índice V1 e as vagas de arte no mural.
  - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.
- **Estado final.** Implementado na staging local: o tablet com o crachá (entrada, player comum,
  rascunhos, Python, entrega do Pinta), o resgate com a admissão institucional, os rascunhos e o
  envio do Pinta em casa do perfil assumido, e o mural da escola com a aprovação da professora.
  Nada disso está no ar. Só preparado, sem rota: as ferramentas livres do perfil assumido. Nenhum
  texto do Kids, do Família ou do Escola anuncia o que está só preparado.

### Revisão final (06/12/2026: revisão de código xhigh e revisão de segurança)

Correções dos achados da revisão final da frente, na staging local, sem push. Cada correção tem uma
prova que falhou sem ela (o teste escrito antes, ou a correção desfeita por um patch e refeita).
Commits: `33640d1bff` (S1), `f7ffe7ceff` (achado 1 e o bilhete antes do tablet), `d917e575be`
(achados 2, 3, 4, 6 e 7 e as CHECKs NOT VALID do Hub) e o commit desta documentação, com a 0037.

- **S1, segurança (média).** O `GET /auth/me` é público na borda, então a política do Kids não
  roda nele. O Auth mandava a sessão do crachá para a conta pelo `sub`. O perfil-padrão antigo tem o
  mesmo id da conta, e a equipe da escola consegue o crachá dele (o código do tablet e o do crachá
  impresso). Ela lia a ficha do responsável. Agora o `GET /auth/me` e as escritas da conta
  (`PATCH /auth/me` e `/auth/me/password`, pelo `requireBearer`) recusam a sessão `school` com 403
  `KIDS_CONTEXT_FORBIDDEN`. A sessão adulta do Kids (`parent`) segue lendo a própria conta.
  Auditoria das outras rotas públicas com Bearer: desktop e operações da equipe já recusavam
  qualquer sessão Kids; step-up, aparelhos do Kids e bilhete recusam pelo portador do responsável
  (nulo para `school`); a autoedição do aluno só aceita `student`; as demais não usam o Bearer.
  Prova: auth `tests/integration/http-server.test.ts` (153, os dois casos novos) e
  `tests/unit/guardian-session-carrier.test.ts` (7, o crachá na lista dos recusados).
- **1. Ligar o perfil da família só sem trabalho da escola.** Desde o C1 ao C4 o provisório guarda
  rascunhos, progresso, conclusões e jogos no mural. Ligar o perfil da família arquivava o
  provisório sem levar nada, e a matrícula, os relatórios e o mural leem o perfil de agora: o
  trabalho ficava preso. Agora, dentro da transação do resgate (aluno e bilhete travados), o Auth
  pergunta ao Members (`POST /members/internal/kids-journey/school-provisional-work`, a credencial
  da admissão). A fonte escolhida é o Members: ele admite o perfil do crachá antes de toda escrita
  canônica e nunca numa leitura, e o mural exige o objeto canônico da aula. O leitor olha o registro
  canônico do perfil e a tentativa da Biblioteca Escolar. Com trabalho, 409
  `SCHOOL_PROVISIONAL_HAS_WORK` e nada muda (provisório, matrícula, crachá, bilhete e sessão). Sem
  resposta do Members, 503, nunca "sem trabalho". O Família explica e oferece "Usar o perfil da
  escola" (`take_provisional`). A frase do ligar não diz mais que o trabalho fica guardado com a
  escola. Provas: auth `tests/unit/school-access.test.ts` (15),
  `tests/unit/members-school-provisional-work-gateway.test.ts` (3) e `tests/db/school-access.test.ts`
  (o caso "revisão final"); members `tests/unit/kids-profile-admission.test.ts` (15) e
  `tests/db/school-provisional-work.test.ts` (2); Família `school-screens` (13) e `school-ticket`
  (13).
- **O bilhete antes da primeira aula no tablet (pedido da Helena).** Para o caso não acontecer, a
  escola entrega o bilhete às famílias antes do primeiro uso do tablet. Assim, "ligar o perfil que
  já temos" funciona sem perder nada. O texto está no guia dos primeiros passos da unidade (G2), na
  tela Bilhetes e crachás (G10), ao lado de imprimir, e no próprio bilhete impresso ("Use uma vez
  só, de preferência antes da primeira aula no tablet."). Provas: escola `gestao-telas-1` (12),
  `gestao-telas-3` (10) e `impressos-pdf` (13, a linha cabe ao lado do QR); as provas de navegador
  `passos-browser.mjs` e `impressos-browser.mjs` esperam o texto.
- **2. O mural com a escola pausada.** A equipe não conseguia tirar um jogo do mural, e os alunos
  ainda viam e jogavam os aprovados. Agora tirar do mural e não aprovar valem com a escola pausada;
  só aprovar pede a escola em uso. O vínculo no Auth, o convite aceito, o papel e as turmas do
  professor seguem conferidos (`SchoolAccess.teach` com `whilePaused`). Sem SQL novo. Prova:
  institutions `institution-school-wall.service` (18, o caso "escola pausada").
- **3. Mais alunos que o teto do hub.** A lista do mural parava em 2000 alunos pelo nome. Depois
  disso, o próprio aluno ia como o 2001º autor e o hub recusava, e a coordenação perdia os alunos do
  fim da lista. Agora a lista vem inteira, os autores vão ao hub em lotes de 2000, as páginas se
  juntam na ordem do hub (o cursor seguinte é o do último jogo entregue) e as contas somam exatas.
  Decidir manda só o autor do envio. O hub não mudou. Provas: institutions
  `institution-school-wall.service` (o caso com 2100 alunos) e `tests/db/isolation.test.ts` (70 de
  70, o caso com 2001 matrículas); core `institution-school-wall` (10).
- **4. A frase do K3.** O jogo aprovado aparece para o segmento inteiro (o "Todos" do mural), não só
  para a turma, e a frase aparecia em toda atividade. Agora: "Os colegas da escola só veem o jogo
  depois que você mandar para o mural da escola e a professora aprovar.", só quando a aula tem um
  jogo do Estúdio que vai ao mural (blocos ou JavaScript, com a vitrine; a régua do botão do bloco,
  `schoolLessonSendsToWall`). Provas: Kids `school-activity` (6) e `school-wall-lesson` (2); o fixture
  do tablet empacota.
- **5. As CHECKs do Hub.** A 0034 e a 0035 (não publicadas) trocavam CHECKs inteiras em seis tabelas
  existentes, `reactions` e `read_state` entre elas, com varredura sob ACCESS EXCLUSIVE no preDeploy.
  Agora as CHECKs entram `NOT VALID` (corrigidas no lugar) e a nova
  `0038_school_hub_origin_validate` (custom, do gerador oficial) faz `SET LOCAL lock_timeout = '5s'` e
  `VALIDATE CONSTRAINT` de cada uma. Snapshots e `when` vieram do gerador; o `db:generate` seguinte
  não gerou nada. Provas: hub `tests/unit/migration-safety.test.ts` (3, novo: nenhuma CHECK que
  varre tabela existente da 0034 em diante e toda NOT VALID validada depois),
  `migrations-journal` (2) e `tests/db/school-wall.test.ts` (11 de 11: num banco novo, as 38
  migrations aplicam do zero e as sete CHECKs ficam com `convalidated = true`).
- **6. A origem escolar por escola.** O Auth real lia a origem só pelo perfil, sem olhar a escola do
  crachá. O perfil de A que a família ligou em B aprendia pelo crachá de B com a origem de A. Regra
  (a mais restritiva): o crachá de B para um perfil de origem A é recusado na fonte (`denied`; o
  Members responde acesso negado). A prova C5 do Members segue a forma real da consulta. Provas: auth
  `tests/db/school-access.test.ts` (29 de 29, o caso "crachá de outra escola") e members
  `tests/db/school-acceptance.test.ts` (7 de 7).
- **7. A busca longa no mural.** O BFF descartava a busca com mais de 120 letras e devolvia o mural
  sem filtro como resultado. Agora a busca vai normalizada e cortada em 60 letras, como no serviço e
  no hub. Prova: member-shell `school-wall-bff` (7).
- **Próximo passo decidido (Helena, 06/12/2026).** Depois do corte global da fonte das criações, uma
  junção qualificada do perfil da escola no perfil da família, no modelo da conversão do histórico
  da Jornada (J5): prévia, recibos, idempotente e reversível, sem apagar nada. Leva o progresso, os
  rascunhos, as entregas e os jogos do mural com a aprovação mantida (a mesma revisão). Resolve
  também as famílias que ficaram com dois perfis. Não foi implementada agora.
- **Implantação.** Members antes do Auth (sem a rota nova, o Auth recusa ligar com 503, o resgate
  pode ser repetido). O Hub sobe com a 0035 a 0037 num deploy e a 0038 num deploy seguinte: o
  `db:migrate` aplica as pendentes numa transação só, e a VALIDATE junto com a 0035 rodaria ainda com
  as travas dela. Juntas, não ficam piores que antes.
- **Limites.**
  - A pergunta ao Members vem dentro da transação do resgate, mas a escrita do crachá não espera a
    trava do Auth: uma escrita do crachá já em voo no mesmo instante do resgate ainda pode cair no
    provisório. O resgate encerra a sessão do provisório na mesma transação.
  - O registro canônico conta como trabalho mesmo quando a única escrita foi recusada depois da
    admissão (a escolha mais restritiva).
  - Escrita nova do crachá que não passe pela admissão do Members precisa entrar no leitor do
    trabalho do provisório (`DrizzleSchoolProvisionalWorkReader`).
  - O crachá de outra escola para o perfil de origem escolar diferente não aprende no tablet até a
    junção decidida acima.
  - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.
- **Provas locais** (um arquivo por vez, cada banco novo; Biome nos arquivos mexidos): as listadas em
  cada item. Bancos: auth `school-access` (29 de 29), members `school-provisional-work` (2 de 2) e
  `school-acceptance` (7 de 7), institutions `isolation` (70 de 70) e hub `school-wall` (11 de 11).
  Também verdes: Kids `copy-sem-travessao` (3), `copy-vocabulario` (7), `copy-sem-ia` (3) e
  `copy-jornada` (3); Família `copy-sem-ia` (3); institutions `school-wall-routes` (4) e
  `institution-school-activities.service` (23); auth `school-learning-scope` (2). Os fixtures de
  navegador `bilhete-browser.tsx` (Família), `school-tablet-browser.tsx` (Kids), `passos-browser.tsx`
  e `impressos-browser.tsx` (Escola) empacotam com o mesmo `bun build` dos executores.

### D1. A fonte Escola por perfil no Família (commit local)

Decisão da Helena (06/12): levar o F6 para o Família. O lote F pôs a fonte Escola por perfil e o "Se
algo mudar" com a escola na Conta dos pais do Kids (`/pais/conta`). Depois a frente Família tirou a
área dos pais do Kids (fase 1 do corte). O `/pais/conta` só leva ao Família, e o F6 não tinha ido junto.

- **Onde.** Em Conta › Compras do Família (`/conta/compras`, "Compras e assinatura"). É a tela
  equivalente: a assinatura ("Você paga hoje" no canvas), as compras ("Minhas compras") e as bolsas
  dos filhos, que vieram da mesma Conta do Kids. O `/pais/conta/planos` do Kids já levava para lá.
- **"De onde vem o acesso de cada filho"**, logo depois da assinatura. Um cartão por filho, os mesmos
  de Minha família. O filho com a vaga da escola ganha o selo "Escola" e "A escola paga a vaga de
  <nome> nas atividades da escola.". O cartão leva a "Ver as vagas da família de <nome>"
  (`/minha-familia/crianca/:id/acessos`, onde o Família mostra as vagas da família de cada perfil)
  quando quem vê pode abrir essa página. "As duas fontes somam" não aparece (revisão).
- **"Se algo mudar"**, no fim da página. Com o plano que a família paga ela mesma: "Se a escola deixar
  de pagar, a sua assinatura continua igual.", "Se a assinatura terminar, <quem tem a vaga> continua
  com as atividades da escola na escola." e "A escola nunca cobra nada da família.". Sem esse plano, ou
  sem a leitura dele, só a última: a tela não fala de uma assinatura que não é da família.
- **A vaga é POR PERFIL e vem do Members**, como no F. O servidor da página lê, para cada filho,
  `GET /members/parents/children/:id/controls`: o campo `school`, a concessão efetiva do perfil na
  fonte `institution_contract`, com a autorização dos pais do Members. A vaga nunca é deduzida da
  conta e nunca vem do navegador.
- **O que não deu para saber nunca vira "sem escola"** (a regra da revisão do F). A leitura que falha
  ou lança, o id torto, o campo torto e a vaga que o Members não leu (`seatUnavailable`) ficam sem a
  linha da escola. Sem filho com a vaga lida, as duas seções não aparecem e a página fica como antes:
  a família sem escola não vê mudança.
- **O plano da família** (`readFamilyPlan` do shell, o mesmo do F7) só é lido quando algum filho tem
  a vaga. Conta como pago pela família só a Comunidade (`selfPaidFamilyPlan`). A falha nunca vira esse
  plano.
- **Os filhos** são os do diretório dos pais, como em Minha família: os perfis da conta e os
  acompanhados, com o rótulo da guarda. Só a sessão própria do responsável lê. A sessão de suporte, a
  de perfil e a do Kids não veem as duas seções.
- **A página não espera as vagas** (revisão). A leitura começa no servidor e as duas seções a esperam
  dentro do `<Suspense>`, sem nada no lugar enquanto isso. A assinatura e as compras aparecem antes.
- **Código.** Família: `lib/child-school-seat.ts` (puro: `schoolSeatFromControls`,
  `selfPaidFamilyPlan`, `schoolAccessChildren`, `childrenSchoolAccess` e `schoolChanges`),
  `lib/children-school-access-reader.ts` (puro: `readChildrenSchoolSeats` e
  `createChildrenSchoolAccessReader`), `server/school-routes.ts` (`readChildrenSchoolAccessReadonly`,
  a composição com o shell), `components/familia/school/children-school-access.tsx` e
  `app/(app)/conta/compras/page.tsx` (só o acréscimo das duas seções).
- **Kids.** A página dos pais do Kids não existe mais nesta árvore (`/pais` e `/pais/[...movido]` só
  levam ao Família). Saiu o código morto do F6: `server/child-school-seats.ts`,
  `lib/child-school-seat.ts` e `tests/child-school-seat.test.ts`. Nada do Kids lê mais as chaves dos
  pais.
- Nenhuma migration. Nenhuma rota nova na borda (a das chaves dos pais é a de sempre,
  `members-parent-child-controls-get`). Nenhum BFF novo.
- **Provas locais** (um arquivo por vez): Família `child-school-seat` (7: a vaga lida, sem vaga e o
  que não deu para saber; uma leitura por filho no Members, com o id em minúsculas e o id torto que
  nem sai; o plano lido só com vaga e `unknown` na falha; as frases) e `children-school-access` (4: o
  selo só no filho com a vaga, nada de "sem escola", o link das vagas da família, as fontes somam só
  com o plano ativo, "Se algo mudar" por plano). O fixture `conta-escola-browser.tsx` empacota com o
  mesmo `bun build` do executor. Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e a prova de navegador
  `familia/tests/conta-escola-browser.mjs`, no passo "Família com escola" do `ci.yml` (capturas a
  1440 e 390 px em `.cache/fase1-familias/familia-escola-conta/`). Ela espera os textos, confere o
  selo no Theo e na Lia e nunca na Sofia, o link da Sofia, a Lia sem link, a ausência de "As duas
  fontes somam" e que a 390 px a página não rola para o lado. O fixture monta só as peças da tela: a
  leitura no servidor é provada no `compras-escola`. O `copy-sem-ia` do Família passou do prazo de 5 s
  aqui, como no F (a varredura no Windows); os arquivos novos não têm "IA" nem travessão (conferido
  com `grep`).
- **Limites.**
  - O nome da escola não aparece no cartão. A vaga vem do Members, que não diz de qual escola ela é;
    juntar com a matrícula do serviço das escolas seria deduzir. O selo com o nome da escola continua
    em Minha família (F4).
  - "Bilhete pendente" (o cartão da Sofia no canvas) não aparece: o sistema não liga um bilhete a uma
    família antes do resgate (limite do F).
  - O cartão não diz a fonte da família de cada filho ("Assinatura" no canvas). No Família, a vaga da
    família é por perfil (as vagas atribuídas do P1-02). O cartão leva às vagas da família em vez de
    afirmar a fonte sem ler as vagas.
  - "Projetos guardados e exportáveis por 90 dias depois do fim da última fonte" continua fora: o
    sistema não garante isso hoje (limite do F).
  - "As duas fontes somam" não aparece. Para dizer isso de um filho, a página teria de ler as vagas
    da família de cada perfil (as famílias que o adulto gerencia e as vagas de cada uma, como faz a
    página de vagas no navegador). Sem essa leitura, a frase afirmaria o que não leu.
  - Quem acompanha um perfil sem `manage_consents` vê o cartão desse filho sem a linha da escola: o
    Members não deixa ler as chaves dos pais sem essa permissão. Sem `organize_activities`, o cartão
    fica sem o link das vagas da família.
  - A Comunidade liberada à mão pela equipe conta como o plano da família (o core não a separa da
    paga). O plano pelo código e a cortesia da escola nunca contam.
  - Uma leitura das chaves dos pais por filho que a guarda deixa ler, em cada abertura de Compras,
    cada uma com a autorização dos pais no Members. A página não espera essas leituras.
  - O endereço antigo `/pais/conta` do Kids continua levando a `/conta` (Meu perfil), como a frente
    Família deixou. As duas seções estão em Conta › Compras.
- **Revisão** (correções da revisão de código do lote D1):
  - Os acompanhados entram, com o rótulo da guarda: os filhos são os mesmos de Minha família. A vaga
    só é pedida com `manage_consents`. O link das vagas só aparece com `organize_activities`. Provas:
    `child-school-seat` e `compras-escola`.
  - As frases da assinatura só aparecem com o plano pago pela família (a Comunidade). O plano pelo
    código e a cortesia ficam com a frase neutra. Provas: `child-school-seat` (pela régua do core) e
    `compras-escola`.
  - A página não espera as vagas: as duas seções vêm num `<Suspense>` sem nada no lugar. Prova:
    `compras-escola` (a página sai com as vagas ainda lendo).
  - "As duas fontes somam" saiu, porque a vaga da família é de cada filho e a página não a lê. Provas:
    `children-school-access` e a prova de navegador.
  - "Se a assinatura terminar" diz quem tem a vaga da escola ("Theo continua", "Theo e Lia
    continuam"). Provas: `child-school-seat` e `children-school-access`.
  - A prova de navegador perdeu a conferência de `/api/`, que não provava nada (o fixture não monta a
    página). A composição do servidor ganhou prova própria com um shell falso, num processo próprio
    (`compras-escola`: a régua da sessão, uma leitura por filho, os acompanhados).
  - A leitura testável foi para `lib/children-school-access-reader.ts` (pura, sem segredo). Saiu
    `server/child-school-seats.ts`, que não tinha `server-only`; `school-routes.ts` só compõe. Prova:
    `child-school-seat` (onde mora a leitura).
  - Cada prova falhou sem a sua correção (a correção desfeita por um momento, com um patch) e passou
    com ela.
  - Provas locais da revisão, um arquivo por vez: Família `child-school-seat` (12),
    `children-school-access` (5) e `compras-escola` (1, que roda os 4 casos do
    `fixtures/compras-escola.fixture.tsx` no processo próprio). O fixture de navegador empacota com o
    mesmo `bun build` do executor, sem `node:crypto`. Biome nos arquivos mexidos. O `typecheck`, o
    `next build`, as suítes inteiras e a prova de navegador ficam com o CI.

### D2. Python e Pro no mural da escola (commit local)

Decisão da Helena (06/12): o mural da escola abre os jogos de Python e do Estúdio Pro com as mesmas
regras do Clássico. Antes, o BFF recusava com `SCHOOL_WALL_ONLY_JAVASCRIPT`. Esse código saiu.

- **A mesma régua.** A fonte é o rascunho canônico da aula do C1 (o mesmo bloco com a vitrine, numa
  aula publicada). A aprovação fica presa à aula, ao bloco, à revisão e à impressão. Editar
  invalida. O recorte por segmento e turma é o do C4. Os bytes são lidos e conferidos no BFF; nenhum
  endereço assinado do jogo vai ao navegador.
- **O que abre.** O Python da versão 3 (Clássico e árvore do Pro) e o Pro do JavaScript, além do
  Clássico. O leitor do BFF (`readSchoolWallProject`) não recusa mais pela linguagem; confere que a
  linguagem do projeto é a do manifesto selado e devolve de onde o jogo veio (autor, aula e bloco).
- **Jogar o Python.** Um contexto novo no core, `school-wall` (o envio, a revisão e a impressão), só
  de execução, com quem joga no ator.
  - O BFF (`/api/escola/mural/:postId/ambiente` no tablet e no Escola) pergunta de novo ao serviço
    das escolas se o envio abre para quem joga, lê e confere os bytes, calcula o sujeito e a revisão
    do projeto lido e pede a decisão ao Members.
  - Members: `POST /members/internal/school-wall/runtime`, só do consumidor HMAC `member-shell`
    (`SchoolWallRuntimeService`). A fonte de agora tem de ser a mesma revisão e impressão do envio
    (senão `SCHOOL_WALL_SOURCE_CHANGED`). O projeto é o do bloco. Só Python. Só executar e pausar, com
    a régua de jogar a versão pronta (a mesma da página pública). Nenhuma escrita.
  - O ator: no tablet, o Members dá o escopo do crachá (perfil, escola e sessão); o BFF confere
    tudo contra o crachá de agora e entrega a vista do tablet (`school_tablet_session_v1`, só a
    sessão), como o C2b. No Escola, a conta da pessoa da equipe.
  - Studio: `createSchoolWallPythonRuntimeEnvironment` (`@sistemazero/studio/school-wall-runtime`).
    O host manda só o envio; sem análise, exportação, terminal ou paleta. Cada início pede ao BFF
    de novo, e a decisão tem de nomear esta página, este envio e esta versão.
- **Jogar o Pro.** O BFF (`/pro`) confirma o envio do mesmo jeito e compila o projeto lido no
  servidor no compilador do Pro de sempre (`buildStudioProProject`, o modelo do próprio projeto, a
  régua da publicação). A página recebe só o artefato isolado. O projeto do navegador nunca sobe.
- **O player.** `SchoolWallPlayer` (member-shell) serve ao K5 e ao P2. O Clássico roda no iframe de
  sempre; o Python no quadro do ambiente aprovado; o Pro no quadro do artefato. Sem o `runtime` do
  mural, o Python e o Pro não rodam: nunca pelo player do JavaScript. Jogar devolve a versão do envio
  (`version`) e, no Escola, quem joga (`viewerId`).
- **Mandar.** O botão do bloco do Estúdio aparece também no Python e no Pro. O K3 diz quem vê pelo
  mural também nessas aulas (`schoolLessonSendsToWall`).
- **A extensão em construção (regra da Helena, pela frente Multiplayer).** O projeto com o
  Multiplayer escondido (hoje só a equipe instala) não vai ao mural. O predicado é o do core,
  aprovado pela Helena e trazido por cherry-pick (`a093d4cf8e`, `@sistemazero/core/studio/
  unreleased-extensions`). Código `SCHOOL_WALL_UNRELEASED_EXTENSION` (409), com a frase
  `STUDIO_UNRELEASED_EXTENSION_REFUSAL`.
  - BFF: o programa do manifesto com a extensão recusa em mandar, jogar, no ambiente e no Pro (no
    tablet e no Escola), antes de ler as partes.
  - Members: a fonte do mural devolve nada para o bloco cujo projeto inicial usa a extensão. O
    serviço das escolas recusa mandar (`SCHOOL_WALL_NOT_PUBLISHABLE`), não aprova e tira do mural. O
    ambiente recusa o sujeito com a extensão.
  - O bloco com a extensão mostra a frase no lugar do botão; o K3 não fala do mural.
- **Borda.** Uma rota nova, `members-internal-school-wall-runtime`, só HMAC do `member-shell`, limite
  por envio (`request.context.postId`). Fica na borda de sempre (`gateway.config.ts`), fora do
  módulo do serviço das escolas. As rotas do hub e do serviço das escolas não mudaram.
- **Hub e serviço das escolas.** Nenhuma mudança: o download do Members passa como veio.
- **Studio-runtime.** O perfil de validação foi regenerado (o contexto novo no core e o predicado do
  cherry-pick estão em `core/src/studio`). Vale no próximo deploy do Worker; nenhum deploy aqui.
- Nenhuma migration.
- **Implantação.** O Members e a borda (a rota nova) antes do Kids e do Escola. Sem eles, o ambiente do
  Python responde indisponível e a tela diz em texto; o Clássico e o Pro seguem. O Worker do
  studio-runtime sobe com o perfil novo no próximo deploy dele.
- **Provas locais** (um arquivo por vez):
  - core: `runtime-school-wall` (4) e `unreleased-extensions` (3, do cherry-pick);
  - studio: `schoolWallEnvironment` (4), `publicEnvironment` (4), `challengeEnvironment` (2),
    `lessonEnvironment` (8), `publicEnvironment.architecture` (3) e `unreleasedParity` (1);
  - studio-runtime: `check:validation-profile` depois de regenerar;
  - members: `school-wall-runtime.service` (5), `school-wall-source-routes` (4) e, no Postgres local,
    `tests/db/school-wall-source.test.ts` (5 de 5: o Python e o Pro gravados pelo escritor real do
    C1 vão à fonte, o ambiente preso à versão, editar recusa a versão antiga, o Pro não pede ambiente
    Python, o bloco com o Multiplayer fica fora);
  - gateway: `school-wall-routes` (5), `config` (64), `route-registry` (41), `institutions-config` (43)
    e `kids-access-policy` (25);
  - serviço das escolas (sem mudança): `institution-school-wall.service` (18) e `school-wall-routes`
    (4); hub (sem mudança): `school-wall-routes` (6);
  - member-shell: `school-wall-runtime-bff` (7: jogar o Python e o Pro sem endereço nem autor; o
    ambiente com o serviço de novo, os bytes, o Members e a vista do tablet; a decisão de outro
    crachá, de outra versão ou vencida recusada; sem envio ou com outros bytes nada vai ao Members;
    o Pro do projeto lido, nunca o da página; mandar o Python e o Pro; o Multiplayer recusado),
    `school-wall-bff` (6) e `school-wall-send` (o fixture com 5);
  - Kids: `school-mural` (11), `school-wall-lesson` (4), `school-lesson-player` (8),
    `school-activity` (6), `copy-sem-travessao` (3), `copy-vocabulario` (7) e `copy-sem-ia` (3);
  - Escola: `mural-telas` (13), `professor-bff` (13), `professor-paginas` (9) e `professor-telas-2`
    (18);
  - os fixtures `school-tablet-browser.tsx` (Kids) e `mural-turma-browser.tsx` (Escola) empacotados
    com o mesmo `bun build` dos executores; `node --check` nas provas; Biome nos arquivos mexidos.
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de navegador.
  `escola-mural-browser.mjs` (passo do tablet) ganhou o Python (o pedido do ambiente ao BFF do mural
  com a prova da sessão e o corpo vazio, nunca à aula nem à página pública, e a recusa em texto) e o
  Pro (o quadro isolado com o artefato). `mural-turma-browser.mjs` (passo do professor) ganhou o
  mesmo para a equipe e a recusa do Multiplayer em texto. `escola-aula-browser.mjs` espera o botão
  "Mandar para o mural da escola" na aula com Python.
- **Limites.**
  - O executor Python não roda nas provas de navegador: o BFF falso não tem os bytes do catálogo do
    ambiente e responde 503. A prova mostra o pedido certo e a recusa em texto; o jogo rodando fica
    para a staging.
  - O Pro do mural compila a cada "Jogar" (o compilador remoto, com o limite por pessoa e por envio).
  - O modelo do Pro vem do próprio projeto (a régua da publicação), não do conteúdo da aula.
  - A decisão do Python pede ao Members o ator que o BFF conferiu no mesmo pedido (a sessão do crachá
    que a borda aceitou na chamada ao serviço das escolas, ou a pessoa da equipe). O Members não
    pergunta ao Auth de novo: a decisão é só da tela, e o quadro do ambiente é o da página pública.
  - A fonte do Members não lê os bytes: confere a extensão em construção no projeto inicial do bloco.
    A extensão instalada só no rascunho da criança é recusada pelo BFF (mandar e jogar) e pelo
    ambiente.
  - Pelo código, a aula com o Pro no tablet ainda não compila no player da aula: a rota do Pro da
    aula (`/api/studio/pro-runtime/build`) pede a sessão do Kids, e o `sessionFetch` do tablet não a
    desvia. O mural compila pelo próprio BFF. Abrir o Pro da aula ao crachá fica fora do D2.
  - As vagas de arte da aula (o desenho do Pinta no jogo) seguem sem resolver no mural.
  - A prova SQL rodou no banco local `sistemazero` já migrado, não num banco recém-criado (apagar e
    recriar o banco foi recusado pela permissão da sessão).
  - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.
- **Revisão (achados do code-review, um commit próprio).**
  - Limite da borda (importante): o ambiente do Python contava por envio (`request.context.postId`).
    A turma jogando o mesmo jogo dividia 120 pedidos por minuto e todos viam "indisponível". Agora
    são duas rotas: `members-internal-school-wall-runtime-student` (`/runtime/student`, pela sessão
    do crachá) e `members-internal-school-wall-runtime-staff` (`/runtime/staff`, pela pessoa da
    equipe), com 60 por minuto para cada um que joga. O Members recusa o corpo de outro tipo (400).
  - A extensão em construção no Members: a fonte devolve a recusa com motivo
    (`{ refused: 'unreleased_extension' }`) para o bloco do mural com o Multiplayer no projeto
    inicial. O ambiente responde `SCHOOL_WALL_UNRELEASED_EXTENSION` (409), não "mudou". O BFF do
    tablet e o do Escola passam o 409 com a frase do core, e a tela mostra essa frase. Para o
    serviço das escolas, as fontes e o download seguem iguais.
  - Prazos: `/ambiente` e `/pro` têm um prazo só para a cadeia inteira, contado da chegada do
    pedido (30 s e 80 s), abaixo do prazo da página (40 s e 90 s, `school-wall-runtime-limits.ts`).
    No fim, o BFF responde 504 `SCHOOL_WALL_TIMEOUT`. A tela diz "Demorou demais para abrir o jogo.
    Tente de novo.", também quando acaba o prazo da página.
  - Reiniciar o Python: a primeira leitura conferida fica guardada na memória do processo por 5
    minutos, por quem joga e pelo envio, com a revisão e a impressão lidas (até 200 entradas,
    sujeito até 256 KB). O reinício só pede ao Members, que confere a fonte de agora. Qualquer
    recusa tira a entrada. Jogar (`/jogar`) segue o caminho inteiro.
  - O Pro: o artefato fica guardado por envio, impressão e origem da página, por até 10 minutos (e
    sai um minuto antes de vencer no compilador; até 200 entradas). Quem abre junto espera a mesma
    compilação, que tem o próprio prazo. A falha não fica guardada. O envio é confirmado sempre.
  - Provas, um arquivo por vez (testemunhas vermelhas antes da correção, por arquivo ou por patch
    desfeito): gateway `school-wall-routes` (6, com o limitador de verdade: 40 colegas no mesmo
    envio), `config` (64), `route-registry` (41), `institutions-config` (43), `kids-access-policy`
    (25) e `assurance-config` (2); members `school-wall-runtime.service` (7),
    `school-wall-source-routes` (4) e, no Postgres local (`sistemazero`),
    `tests/db/school-wall-source.test.ts` (5); member-shell `school-wall-runtime-bff` (14, com o
    relógio falso), `school-wall-runtime-host` (5, novo, com o relógio falso), `school-wall-bff` (6)
    e `school-wall-send` (1); Kids `school-mural` (12), `school-lesson-player` (8) e
    `school-wall-lesson` (4); Escola `professor-bff` (16), `mural-telas` (14) e `professor-paginas`
    (9); os fixtures do K5 e do P2 empacotados com o `bun build` dos executores; Biome nos arquivos.
  - Limites: tirar do mural, recusar ou sair da turma vale no reinício do Python em até 5 minutos
    (abrir de novo vale na hora). Os caches são de cada processo (cada réplica tem o seu). O
    artefato do Pro compilado para uma pessoa serve a outra da mesma origem, e o limite do
    compilador conta para quem compilou. A borda tem uma regra de limite por rota: não há teto por
    envio.

### D3. Galeria da aula no tablet (commit local)

Decisão da Helena (06/12): no tablet da escola, e em casa para o perfil que a família assumiu da
escola, o bloco da galeria da aula escolhe entre os trabalhos DA MESMA AULA. Antes, a galeria ficava
fechada ao crachá (`SCHOOL_GALLERY_DELIVERY_CLOSED`) e a esse perfil em casa
(`SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`), porque ela escolhia criações das ferramentas livres.

- **Os trabalhos da aula.** São os editores da aula da mesma ferramenta da galeria (o Estúdio para a
  galeria do Estúdio, o Pinta para a do Pinta), fora da galeria, de propósito ou de experimento. O
  trabalho de cada um é o rascunho canônico confirmado do bloco: o do C1 no tablet e o do C3b em casa
  (o mesmo item). A régua é uma só, no core (`schoolLessonGalleryWorks`): o Members confere cada
  escolha com ela e o player monta a lista com ela. Nunca entra uma criação da ferramenta livre. O
  Molda não entra: a galeria só recebe Estúdio ou Pinta.
- **Members.** `CanonicalGalleryLessonDelivery`
  (`application/school-access/school-lesson-gallery-delivery.service.ts`), com o crachá
  (`SchoolLessonDeliveryService`, admite antes da cópia) e a casa (`SchoolOriginLessonDeliveryService`,
  só a origem da escola já admitida, nunca admite).
  - Ordem: autoriza a aula sem gravar (a vaga ou a licença, a trava e a parte final), confere que o
    bloco é uma galeria na revisão pedida, que cada escolha é um trabalho desta aula e lê o objeto
    canônico confirmado de cada uma (a revisão escolhida, a impressão e o endereço derivado). Só então
    admite (o crachá) ou confere a admissão (a casa) e reserva a cópia.
  - O plano traz as cópias (das origens canônicas para a pasta da entrega, a mesma régua da galeria
    da conta), a fonte privada e a impressão de cada trabalho.
  - Confirmar: o BFF manda só o que conferiu nos bytes copiados (o trabalho, a revisão e a impressão).
    Tem de ser igual ao plano. A entrega vai pelo gravador canônico (`LearningExecutionService.submit`,
    com a galeria), e a conclusão segue a regra real da aula.
  - SQL: `assertLearningSubmissionSource` escolhe pelo contexto de quem entrega (o crachá ou a casa do
    perfil da escola). Cada item tem de ser um editor desta aula da ferramenta da galeria (o bloco fica
    travado em `share`) e a fonte tem de ser a linha de `learning_creations` do próprio perfil, viva, na
    revisão, com a impressão e o endereço derivado. A V1 e a ferramenta livre nunca entram.
  - Rotas privadas `POST /members/internal/school-student/lesson-deliveries/gallery/:lessonId/:blockId/{prepare,commit}`
    e `POST /members/internal/school-origin/lesson-deliveries/gallery/:lessonId/:blockId/{prepare,commit}`,
    com as guardas da entrega do Pinta (só HMAC do `member-shell`, sem `authorization` nem `x-auth-*`).
  - A galeria de sempre (as criações livres) segue recusando o crachá e o perfil da escola em casa. O
    perfil criado pela família segue na galeria V1, igual.
- **Borda.** Quatro rotas exatas (`members-internal-school-lesson-delivery-gallery-{prepare,commit}` e
  `members-internal-school-origin-lesson-delivery-gallery-{prepare,commit}`): só HMAC do
  `member-shell`, limite por perfil do corpo, 55 s no confirmar. Nenhuma sessão do Kids alcança.
- **member-shell: o BFF** (`server/school-gallery-delivery.ts`).
  - Prepara pelo transporte privado, confere o plano contra o pedido e o perfil (cada item é o bloco
    escolhido na revisão escolhida; em casa, a conta criadora nula), deriva ele mesmo as origens e os
    destinos e só copia o que bate.
  - Lê os bytes de cada CÓPIA: o documento completo da aula do Pinta (nome, tipo e impressão) ou o
    manifesto selado do Estúdio (as partes, os materiais, o programa e a impressão). Só então confirma.
  - Sem resposta do confirmar, 503 `GALLERY_DELIVERY_UNCERTAIN`: repetir o mesmo pedido devolve o
    recibo guardado. Nenhum endereço assinado sai do BFF, nem para o navegador nem para o Members.
  - Tablet: `POST /api/escola/membros/lessons/:aula/blocks/:bloco/gallery-delivery` (o 403 de antes
    saiu). Casa: `POST /api/aulas/:aula/entregas/galeria/:bloco` no Kids, só a sessão do perfil, com
    `x-sz-session` e `x-sz-viewer`.
- **O player.** O contexto ganhou `lessonGallery`. Com ele, o bloco da galeria é o
  `LessonGalleryWorks`: "Escolher nesta aula" abre "Meus trabalhos desta aula", com cada editor da
  aula, o nome guardado e a parte. Antes de listar, os editores abertos guardam o que está na tela. O
  que ainda não foi guardado aparece sem poder ser escolhido. Não há o recado da galeria de casa: na
  escola, a conversa com a professora é o "Chamar a professora" e os Recados.
- **Kids.** O tablet passa a galeria da aula. Com o perfil da família no tablet, a galeria diz "Com o
  seu perfil da família, os trabalhos desta aula ainda não ficam guardados no tablet. Faça esta
  entrega em casa ou chame a professora.". Em casa, o perfil da escola entrega pelo BFF de casa; o
  texto da galeria fica só enquanto o perfil é preparado.
- **Concluir no tablet.** `schoolTabletCompletion` (core): a galeria obrigatória só fecha quando a
  aula tem menos trabalhos da ferramenta do que o mínimo da galeria, ou quando os rascunhos da aula não
  guardam no tablet (o perfil da família). Vale para o cartão da professora e para a leitura da aula do
  crachá.
- **Quem vê a entrega.** A professora vê onde já vê a aula: a conclusão no P7 e no P8 (a entrega
  cumpre o critério e a aula conclui). O texto do P4 e do P7 diz "uma galeria sem trabalhos desta aula
  para escolher", não mais "a entrega pela galeria". A família vê no Progresso do Família ("Entregas
  enviadas", que conta as entregas do perfil). Nenhum caminho novo de publicação.
- Nenhuma migration. O perfil de validação do studio-runtime não muda (nada em `core/src/studio`).
- **Implantação.** O Members e a borda (as quatro rotas) antes do Kids. Sem eles, o BFF não acha a
  rota e a galeria mostra o erro em texto; o resto da aula segue.
- **Provas locais** (um arquivo por vez; Biome nos arquivos mexidos):
  - core: `institution-school-tablet-completion` (7);
  - members no Postgres local, cada um num banco novo: `tests/db/school-lesson-c2b.test.ts` (6 de 6,
    com os dois casos D3: o crachá entrega da galeria um desenho da própria aula, a conclusão aceita,
    repetir devolve o mesmo recibo, o desenho de outra aula e a revisão errada recusam sem reservar, a
    impressão que o BFF não conferiu recusa sem gravar, o SQL recusa sozinho um item de outra aula,
    outro aluno recusa sem cópia, e o crachá do perfil da família não conclui no tablet) e
    `tests/db/school-origin-lesson-delivery.test.ts` (6 de 6, com os dois casos D3: em casa o perfil da
    escola entrega da galeria o desenho que o tablet guardou e conclui; a galeria de sempre segue
    fechada para ele; o perfil criado pela família recusa o caminho da escola e entrega pela galeria
    V1 de sempre);
  - members: `school-lesson-deliveries-routes` (8), `school-origin-lesson-deliveries-routes` (6),
    `learning-submission-source` (5), `school-e6` (18), `school-lesson-sequence` (10) e
    `school-lesson-delivery.service` (3);
  - gateway: `school-lesson-creations-routes` (6), `school-origin-lesson-deliveries-routes` (3),
    `config` (64), `route-registry` (41), `assurance-config` (2), `protected-route-telemetry` (10),
    `kids-access-policy` (25) e `school-licenses-routes` (11);
  - member-shell: `school-gallery-delivery-bff` (8: o plano, a cópia da origem derivada, os bytes e a
    confirmação no Pinta e no Estúdio; o plano de outra origem, outro perfil, outro destino ou outro
    trabalho não copia; os bytes que não batem não confirmam; as recusas do Members; o pedido torto não
    sai; em casa, só a sessão do perfil e a conta criadora nula), `school-learning-c2b-bff` (15),
    `kids-bff-policy` (11), `school-learning-bff` (6), `school-lesson-draft-transport` (14),
    `school-origin-lesson-draft-transport` (4) e `school-origin-pinta-delivery-bff` (4);
  - Kids: `school-lesson-gallery` (4: a lista desta aula, a entrega do tablet e a de casa, a lista
    vazia), `school-lesson-player` (8), `school-origin-lesson-player` (4), `lesson-sections` (59),
    `school-activity` (6), `lesson-gallery-delivery` (1), `copy-sem-travessao` (3),
    `copy-vocabulario` (7) e `copy-sem-ia` (3); os fixtures `school-tablet-browser.tsx` e
    `school-origin-lesson-browser.tsx` empacotados com o mesmo `bun build` do executor; `node --check`
    nas provas;
  - Escola: `professor-telas-1` (15) e `professor-telas-2` (18).
- **No CI (não rodou aqui):** `typecheck`, `next build`, as suítes inteiras e as provas de navegador.
  `escola-casa-browser.mjs` (passo "Kids com escola no tablet") ganhou a galeria da aula: a lista com
  o desenho guardado no bloco do Pinta, a escolha e a entrega pelo BFF de casa com as duas provas da
  sessão, só com o bloco e a revisão, e nada na galeria de sempre. `escola-aula-browser.mjs` espera o
  "Escolher nesta aula" na aula com Python e a lista desta aula (sem editor do Pinta, "Ainda não há
  trabalho guardado nesta aula"), sem nada na galeria de casa.
- **Limites.**
  - O Members não relê os bytes da galeria: o BFF lê e confere cada cópia, e o Members confere que o
    conferido é o plano e prende a revisão e o endereço no SQL (a régua do mural do C4). Desde a
    revisão, o SQL também compara a impressão gravada em cada item com a linha canônica. A entrega do
    desenho do Pinta (C2b) continua relendo a cópia no Members.
  - A professora vê a situação e a conclusão no P7 e no P8, não os trabalhos escolhidos (como na
    entrega do Pinta). A aba Escola do Família continua mostrando a atividade, não o que o filho fez.
  - O visualizador de entregas da equipe no Admin abre as cópias da galeria de casa (o desenho ou o
    projeto) e, desde a revisão, a cópia de um trabalho da aula (o documento da aula do Pinta ou o
    manifesto selado do Estúdio). A galeria da escola não manda recado, então não abre conversa com
    a equipe.
  - A lista lê cada editor da aula na nuvem canônica (uma leitura por bloco) e mostra a última revisão
    confirmada. Se guardar o editor aberto falha, a lista mostra a revisão anterior.
  - O perfil da família no tablet segue sem a galeria (nenhum trabalho da aula guardado lá), até o
    corte global da fonte das criações.
  - A prova com o patch desfeito (a correção tirada por um momento) foi recusada pela permissão da
    sessão. Os casos positivos do D3 em banco real só passam com o ramo novo do SQL: o de antes
    recusava toda galeria desses contextos.
  - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.
- **Revisão** (correções da revisão de código do D3):
  - **A professora abre a cópia de um trabalho da aula.** O materializador das cópias da galeria
    (`materializeStudioGallerySnapshot`, core) lê também o manifesto selado do Estúdio (versão 2). Ele
    passa pelo mesmo esquema que o selou (`StudioSealedManifestSchema`), cada parte é conferida pelo
    hash e os materiais declarados são conferidos depois da leitura. A versão 1 segue igual.
  - A cópia do Pinta é o documento completo da aula (formato 8). `readGalleryPintaCopy` (member-shell,
    `lib/gallery-snapshot.ts`) abre com o codec nativo da entrega da aula (`readPintaLessonDocument`).
    O desenho de sempre segue pelo `assetFromJson`.
  - O visualizador da Sala do Professor (`GallerySubmissionViewer`, Admin) usa esses leitores: o
    documento da aula abre no Pinta embutido, e baixar leva o arquivo da galeria do Pinta. A revisão
    de Maestria e o ambiente Python (`StudioGallerySourceService`) passam pelo mesmo materializador.
  - **A lista só deixa escolher o que o Members aceita.** `lessonGalleryWorkDeliverable` (member-shell)
    pede a revisão confirmada com a impressão e, no Pinta, o documento selado da aula (formato 8 e
    `pintaLessonStorage`). O resto aparece com "Ainda não guardado". O rascunho de um editor de outra
    versão não derruba mais a lista: só aquele trabalho fica sem escolha. Com menos trabalhos guardados
    do que a galeria pede, a lista diz quantos faltam.
  - `schoolTabletCompletion` segue a estrutura da aula: o cartão da professora não sabe o que cada
    aluno guardou. Agora conta só a galeria que o Members aceita entregar (`isGalleryBlock`, os mesmos
    limites). A régua da configuração mudou para um módulo sem zod (`learning/gallery-config.ts`), e
    `gallery-delivery.ts` reexporta. O texto de cada aluno é o da lista.
  - **A impressão conferida fica na entrega, e o SQL compara.** Cada item da cópia grava
    `contentFingerprint`. O BFF confere que é a do trabalho e manda ao Members a impressão que calculou
    nos bytes de cada cópia. O Members confere que o conferido é o plano e a cópia.
    `assertLearningSubmissionSource` compara a impressão gravada com a linha canônica, sob a trava.
  - **A galeria de experimento recusa antes.** Preparar recusa antes de ler os trabalhos, de admitir e
    de reservar a cópia, como o Pinta de experimento.
  - **Leituras em paralelo.** Os objetos confirmados dos trabalhos são lidos de 4 em 4
    (`SCHOOL_GALLERY_DOWNLOADS_AT_ONCE`) e conferidos na ordem da escolha. A primeira falha para as
    outras. A autorização não é reaproveitada: a do serviço dos rascunhos é presa ao bloco e vale 2 s.
  - **A escolha guarda a revisão.** Se a lista mostra outra revisão depois de atualizar, a escolha sai
    e a criança confirma de novo. Só vai a revisão escolhida.
  - Provas locais da revisão, um arquivo por vez (cada prova nova falhou sem a correção):
    - core: `gallery-studio-source` (12: a versão 2 abre com as partes; requisitos, materiais, parte
      repetida e versão desconhecida recusam) e `institution-school-tablet-completion` (8: a galeria
      com limites tortos fecha). Os casos novos falharam com a correção desfeita (patch aplicado e
      revertido com `git apply -R`);
    - members no Postgres local, banco novo em cada arquivo: `tests/db/school-lesson-c2b.test.ts` (6 de
      6: a cópia reservada com outra impressão, ou sem nenhuma, recusa sem gravar; falhou antes da
      correção do SQL) e `tests/db/school-origin-lesson-delivery.test.ts` (6 de 6);
    - members: `school-lesson-gallery-delivery.service` (4, novo: a galeria de experimento só autoriza;
      12 trabalhos com leituras falsas de 200 ms, no máximo 4 ao mesmo tempo, abaixo de 1,2 s, contra
      2,47 s medidos em fila antes da correção; a impressão em cada item; a leitura que falha não admite
      nem reserva), `studio-gallery-source` (8: a cópia selada do Python Clássico e do Pro abre),
      `school-lesson-deliveries-routes` (8), `school-origin-lesson-deliveries-routes` (6),
      `learning-submission-source` (5), `school-lesson-delivery.service` (3), `school-e6` (18),
      `school-lesson-sequence` (10), `gallery-delivery` (11), `python-gallery-delivery` (14) e
      `gallery-commit-lifetime` (2);
    - member-shell: `gallery-snapshot` (4: a cópia do Estúdio da aula abre no
      `prepareEditableStudioProject`; o documento da aula do Pinta e o desenho de sempre abrem; o
      documento torto recusa), `school-gallery-delivery-bff` (8: a impressão gravada que não é a do
      trabalho, ou que falta, não copia) e `school-learning-c2b-bff` (15);
    - Kids: `school-lesson-gallery` (8: sem impressão ou sem o selo, nada a escolher; o editor de outra
      versão não derruba a lista; quantos faltam; a revisão que mudou sai da escolha),
      `school-lesson-player` (8), `school-origin-lesson-player` (4), `lesson-sections` (59),
      `lesson-gallery-delivery` (1), `copy-sem-travessao` (3), `copy-vocabulario` (7) e
      `copy-sem-ia` (3); os fixtures `school-origin-lesson-browser.tsx` e `school-tablet-browser.tsx`
      empacotados com o mesmo `bun build` do executor;
    - studio-runtime: `check:validation-profile` sem mudança (nada em `core/src/studio`);
    - Biome nos arquivos mexidos.
  - **Limites da revisão.**
    - O cartão da professora diz "Conclui no tablet" pela estrutura da aula. Para o aluno que não
      guardou os trabalhos, quem diz o que falta é a lista do player.
    - O ambiente Python da revisão de Maestria continua sem a admissão dos materiais regionais do Pinta
      (`refinePythonProjectDocument` sem `regionalMaterials`). Uma cópia selada com esses materiais
      abre no visualizador, mas não roda lá.
    - Cada leitura de um trabalho é uma autorização inteira. O confirmar prepara duas vezes (antes do
      gravador e dentro dele): com cerca de 1 s por leitura, 12 trabalhos ficam perto de 3 s em cada
      preparar.
    - `typecheck`, suítes inteiras, `next build` e as provas de navegador ficam com o CI.

### Virada, peça 1: apagar as criações de um sujeito (na staging)

- **O que é.** A função `eraseCanonicalSubjectCreationsOn(tx, subject, beforeSql)` do Members apaga
  todas as criações de UM sujeito (perfil ou conta adulta) nos dois armazenamentos. Ela roda dentro da
  transação de quem chama. O par da exclusão da criança (frente Família) vai chamar na mesma
  transação, depois de gravar a cerca do perfil.
- **A cerca vem antes.** Sem prova de que ninguém mais grava, a função recusa e não muda nada. O
  perfil com linha canônica precisa de `deleted_at`. O perfil só legado (sem linha canônica) precisa
  da cerca nova `learner_profile_erasure_fences`, que o par da Família grava antes de chamar; sem ela,
  a função recusa. O adulto precisa da cerca da conta ou da remoção adulta.
- **O que apaga.** As criações, os vínculos, os pisos, as cabeças e os objetos selados do Estúdio, as
  unidades e os objetos do Pinta, os objetos do Molda, as intenções numeradas e as da aula, os objetos
  da aula, as cópias da galeria e os trabalhos do construtor do Estúdio. Vale para o antigo (V1) e
  para o canônico.
- **O que fica.** As âncoras e os marcadores (`creation_subject_generations`,
  `subject_domain_origins`, `creation_profile_origins`), o livro da virada
  (`creation_source_cut_items`) e o Pensa. As cercas curtas do construtor do Estúdio também ficam até
  vencer: elas impedem que um pedido em voo traga de volta um projeto removido. O recibo conta essas
  cercas.
- **O construtor do Estúdio.** Um pedido novo de construção para um sujeito cercado é recusado. O
  pedido espera a trava do perfil, então um apagamento em andamento termina antes.
- **O que agenda.** A retirada no R2 da pasta antiga do sujeito (`creations/<perfil>/` ou
  `creations/adult/<conta>/`) e das duas pastas canônicas, com recibo durável. A retirada começa 20
  minutos depois, quando as URLs de envio já venceram. O trabalhador de limpeza do member-shell faz
  isso pelo escopo novo `subject-erasure`, depois das filas antigas, sem finalizar a conta.
- **A versão da lista.** O claim da retirada leva a versão da lista de prefixos, e o trabalhador
  devolve a versão ao confirmar ou falhar. Repetir o apagamento com outra lista sobe a versão. Assim,
  o aviso de um claim velho não fecha um registro cujos prefixos mudaram. Um novo claim depois do
  prazo não muda a versão: o primeiro trabalhador ainda fecha a mesma lista, e o segundo aviso não
  muda nada nem conta como falha. Uma falha sem versão ainda chega ao registro e grava o erro.
- **Perfil antigo com o UUID da conta.** A pasta `creations/<id>/` também tem coisas do adulto. Aí só
  saem as pastas das ferramentas Kids e as cópias exatas da galeria da criança. Estreitar é para
  sempre: se uma repetição descobre o UUID igual, a pasta inteira sai da lista guardada.
- **O que fica pendente.** Com a fonte das criações pausada (`frozen`) ou virada (`canonical`), o V1
  não pode ser apagado: as linhas são contadas e voltam como pendência, com o motivo, sem erro. A
  intenção que apaga o V1 pausado é um lote posterior. Uma cópia de galeria sem pasta conhecida
  também fica pendente. Quando a fonte volta ao legado, a nova tentativa termina o V1 sem erro e com
  a mesma lista.
- **Limites registrados.**
  - Com a fonte pausada, os arquivos V1 saem e as linhas V1 ficam pendentes. A importação da virada
    tem de pular o sujeito cercado.
  - No perfil antigo com o UUID da conta, o Pensa e a voz da criança em `creations/<id>/` ficam. As
    cópias de galeria anteriores a `gallery_copy_attempts` também ficam. Se o UUID igual só aparece
    numa repetição, as cópias das tentativas apagadas na primeira vez também ficam.
  - A conferência do UUID igual é cuidadosa demais de propósito: qualquer sinal de uma conta com esse
    UUID estreita a varredura.
  - Os gravadores do armazenamento antigo ainda não leem as cercas do perfil, só a da conta. Eles
    estão espalhados em vários módulos; o ponto único seria o gatilho da 0285. Fica para um lote
    posterior.
- **Migrations.** Members `0289_creation_subject_erasures` (gerada pelo drizzle-kit em cima da 0288 da
  Família: a tabela `creation_subject_erasures`, com autorização, prefixos com CHECK, recibo, fila e
  versão da lista, e a cerca `learner_profile_erasure_fences (profile_id, operation_id, fenced_at)`)
  e `0290_creation_subject_erasure_fences` (custom: as cinco cercas de permanência aceitam o DELETE do
  sujeito cujo apagamento a mesma transação gravou; o resto fica igual à 0220).
- **Testes.** `creation-subject-erasure` (26: prefixos tirados das funções de chave, as cercas
  exigidas, o perfil só legado com a cerca nova, o caso do UUID igual e o estreitamento numa
  repetição, a ordem das travas, o registro antes de apagar, o V1 pendente fora do `legacy` e a
  repetição depois, a versão da fila e a cerca do construtor), `creation-subject-erasure-fences` (8:
  cada cerca é a 0220 mais um bloco; as duas tabelas no esquema), `creation-cleanup.service`
  (2), `creation-cleanup-routes` do Members (8: a versão chega ao serviço), `learner-removal-coverage`
  (1) e, no member-shell, `creation-cleanup-routes` (23: só os prefixos do sujeito, a versão de volta,
  aviso velho sem falha, sem finalizar a conta).
- **No Postgres real** (as migrations reais, 0289 e 0290 incluídas): `tests/db/creation-subject-erasure`
  (5: o perfil com o UUID da conta perde só as linhas dele, e o adulto e o irmão ficam, com âncoras,
  marcador e varredura estreita; repetir não muda nada; sem a linha de apagamento as cercas recusam;
  perfil sem cerca, perfil só legado sem a cerca e adulto aberto são recusados; o perfil só legado
  com a cerca sai sem conta criadora e o construtor recusa; a fonte pausada deixa o V1 pendente e a
  repetição no legado termina; a fila fecha com a mesma versão depois de um novo claim e sobe a versão
  com lista nova). Também passaram `adult-removal-peer` (14), `adult-removal-native-inventory` (7),
  `user-data-purge` (4), `creation-cleanup.repository` (2), `journal-historical-lineage` (5),
  `creation-protocol-subjects` (4), `school-legacy-creation-fence` (3) e
  `canonical-object-retirement` (10).

### Virada, lote V1: gravadores obedecem a fonte (na staging, e83441a104)

- **O que muda.** Todo gravador do armazenamento antigo (V1) passa por um embrulho único no Members.
  Os gatilhos do banco continuam sendo a cerca. O embrulho só traduz a recusa depois do rollback,
  sem SQL e sem causa no erro.
- **Por modo da fonte.**
  - `legacy` (hoje, na staging): nada muda. Os gravadores gravam como antes.
  - `frozen` (a pausa da virada): toda escrita V1 recebe 503 `CREATION_SOURCE_MIGRATING`, com
    `retry-after: 30`. Nada é gravado. As leituras V1 seguem, com uma exceção: o gatilho da fonte
    vale por comando, e a consulta do estado de uma unidade do Pinta (`status`, que o cliente
    também usa para encerrar uma unidade em `settle`) vence as reservas antigas com um UPDATE antes
    de responder. Ela recebe o mesmo 503, e o cliente trata como a pausa: guarda e espera.
  - `canonical` (depois da virada): a escrita V1 recebe 409 `CREATION_REOPEN_REQUIRED`, o código que
    os clientes já conhecem.
  - O gatilho recusa os dois modos com o mesmo código. O Members relê o modo depois do rollback,
    num comando curto, e escolhe o erro.
- **Quem passa pelo embrulho.** O índice das criações (Estúdio, Pinta e Molda, a paleta, o Estúdio
  selado e os rascunhos da aula), o grafo causal do Pinta e a cópia e a restauração do Pensa. A
  compactação das lápides para quieta fora do `legacy` (`compacted: 0`), sem erro no cron.
- **O gravador canônico na pausa.** As ferramentas livres da família e do adulto não gravam no
  armazenamento novo com a fonte em `frozen`: recebem o 503 da pausa. Em `legacy` e em `canonical`
  esse gravador segue chamável, porque nada vivo o monta hoje. A recusa vale nos dois pontos de
  entrada dele: o índice canônico das ferramentas livres (o NativeFree, com as intenções numeradas,
  a paleta e o Estúdio selado canônicos) e o grafo canônico do Pinta. A importação do histórico da
  V4 grava pelo próprio repositório e não passa por esses pontos: a pausa não a bloqueia. O perfil
  da escola e os rascunhos da aula seguem as regras deles.
- **O que fica para depois.** A recusa em `legacy` volta junto com a V5, quando o NativeFree for
  montado. A ampliação da CHECK das operações e o leitor do registro V2 sobem para antes disso, para
  as provas desses gravadores rodarem com a fonte em `canonical`.
- **O disjuntor do gateway.** O 503 da pausa leva também o marcador
  `x-sz-planned-pause: creation-source`. O gateway não conta esse 503 como falha do Members (nem no
  disjuntor, nem na saúde) e não tenta de novo na hora. Só esse 503 leva o marcador: qualquer outro
  503 continua contando. O gateway tira o marcador da entrada do cliente.
- **A cerca do perfil removido.** Um perfil cercado (a cerca da exclusão ou o `deleted_at` canônico)
  não ganha mais nada no V1: inserir ou mudar uma linha dele recusa com 410
  `LEARNER_PROFILE_REMOVED`. Apagar continua liberado, para o apagamento do sujeito. Soltar a linha
  também continua (o arrendamento da limpeza, a reserva zerada, a unidade vencida), para a retirada
  dos arquivos seguir. Os irmãos e o adulto da mesma conta seguem gravando.
- **Os clientes.** No 503 da pausa, o BFF repassa o `retry-after`. A fila das criações guarda o
  trabalho neste aparelho e tenta de novo depois da espera, sem contar tentativa e sem tirar o item
  da fila. O selo segue em "Guardando…". A fila causal do Pinta faz o mesmo e volta sozinha depois
  da espera; editar no meio da espera só guarda a edição na fila local, sem bater na conta antes do
  `retry-after`, e a primeira tentativa depois da espera leva tudo junto. Nenhum texto novo de tela.
- **Revisão independente (06/12/2026).** O rascunho da aula do adulto no V1 recebia 503 genérico
  (`LEARNING_STORAGE_UNAVAILABLE`, sem `retry-after` nem marcador) na pausa e na virada: o embrulho
  privado do Members escondia a recusa antes da tradução. A tradução agora fica dentro dele. A fila
  causal do Pinta respeita a espera também nas edições. O gateway registra a pausa planejada em
  `warn`, e a devolução da cota do rate limit continua valendo para ela.
- **Migration.** Members 0291 `legacy_creation_profile_erasure_fence` (custom, em cima da 0290): a
  função `legacy_creation_profile_fence` da 0285 ganha só o bloco novo, com duas funções auxiliares.
  Os gatilhos não mudam: as seis tabelas V1 já tinham o gatilho da fonte (0219) e o do perfil (0285).
  Roda inteira na transação do migrador, sem travar tabela.
- **Riscos em aberto.**
  - A cerca do perfil vale para gravadores no isolamento padrão (todos os V1 hoje). Um gravador em
    REPEATABLE READ com a fotografia anterior à cerca não seria recusado.
  - Na pausa, o perfil da escola recebe `CREATION_HISTORY_UNAVAILABLE`, que sai como 400; a família
    e o adulto recebem o 503 da pausa. Alinhar na V5 ou na V6.
  - Na pausa, a confirmação das partes com "envio em dia" espera 15 s e falha, como em qualquer
    queda. Reenviar destrava quando o trabalho é igual ao envio.
  - `gallery_copy_attempts` não tem gatilho: é o registro dos dois caminhos, e a entrega da escola
    grava ali.
- **Para a V2.**
  - Os crons de retirada (`DrizzlePintaRetirementRepository.claim` e o claim e o fail do Estúdio
    selado) atualizam linhas V1 e, fora do `legacy`, recebem o PZ003 cru do gatilho 0219.
  - O BFF do Pensa não repassa o `retry-after` da pausa para a cópia e a restauração.
- **Testes.** Members: `creation-source-writer-guards` (10: o embrulho por modo, a releitura depois
  do rollback, o erro sem SQL, o 410, a compactação quieta, o gravador canônico da família e do
  adulto), `legacy-creation-profile-erasure-fence` (7: a 0291 é a 0285 mais um bloco, o SQLSTATE, a
  leitura sem trava, o inventário dos gatilhos) e `creation-source-migrating-routes` (3: o 503 com
  `retry-after`, o 409 e o 410 pelo servidor real, a compactação 200). Member-shell:
  `creation-source-migrating` (8: o cabeçalho só no 503 da pausa, a fila que espera além do teto de
  tentativas, a lixeira, a espera que um flush não interrompe, o erro causal com a espera),
  `pinta-local-authority` (a unidade causal pausada fica na fila e volta sozinha; editar no meio da
  espera não bate na conta antes do `retry-after`), e os casos novos em `creations-routes`,
  `studio-sealed-writes`, `pinta-palette-writes`, `pinta-causal-routes`,
  `current-owned-lesson-creations` e `gateway-hmac`. Gateway: `planned-pause-breaker` (5: 25
  respostas da pausa não abrem o disjuntor, 25 503 comuns abrem, marcador ausente ou estranho não
  vale, a pausa não se repete na hora, o marcador do cliente sai) e `finalize` (a pausa em `warn`,
  com a cota devolvida). Core: `planned-pause` (1).
- **No Postgres real** (todas as migrations, 0291 incluída): `creation-source-writer-guards` (4: em
  `legacy` os gravadores gravam como antes; em `frozen` cada um recebe o 503 sem gravar, inclusive
  o rascunho da aula do adulto pelo serviço de verdade, a compactação para quieta e o canônico da
  família e do adulto recusa; em `canonical`, simulado no banco descartável, o 409, também no
  rascunho do adulto; o perfil cercado recebe o 410, o irmão e o adulto seguem, a retirada do Pinta
  solta as linhas e o apagamento do sujeito apaga; as seis tabelas com os dois gatilhos).
  Também passaram `creation-subject-erasure` (5, com as criações gravadas antes da cerca),
  `school-legacy-creation-fence` (3), `creation-protocol-subjects` (4), `user-data-purge` (4),
  `journal-historical-lineage` (5), `creation-history` (8), `learner-removal-creations` (2),
  `pensa-native-learner-removal` (1), `adult-removal-peer` (14),
  `adult-removal-native-inventory` (7) e as provas dos gravadores canônicos preparados
  (`native-free-creations-application` 3, `canonical-creations-budget` 2,
  `canonical-retirement-promotion-fence` 1, `cross-domain-generation-anchor` 3,
  `learning-canonical-creations` 8, `learning-pinta-causal` 7, `numbered-creation-intent` 10).

### Virada, lote V0: inventário (na staging, d9f44a688a)

- **O que é.** Antes de qualquer freeze, o operador vê o que a virada vai converter e o que
  bloqueia. Só leitura: nenhuma migration, nenhuma escrita, nenhuma rota, nada no R2.
- **Como rodar** (de `packages/members`):
  `CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory [--json <arquivo>] [--lista <arquivo>]`.
  Sem a URL explícita, recusa. A tela recebe um resumo curto, só com contagens. `--json` grava o
  objeto inteiro. `--lista` grava a lista por sujeito (ids e estado), nunca na tela. Os dois só
  gravam arquivo novo, nunca sobrescrevem.
- **Uma fotografia.** Tudo roda numa transação `READ ONLY` em REPEATABLE READ
  (`readCreationCutInventory`, em `creation-cut-inventory.ts` da persistência do Members). Os
  números saem do mesmo instante. Nenhuma trava é tomada.
- **O que conta.**
  - A fonte: modo, versão, operação e os cortes por estado (aberto é capturando, capturado ou
    manifesto selado).
  - O V1 por tabela e público (kids e adulto): as seis tabelas do histórico, os vínculos
    (`creation_subject_bindings`) e as cópias da galeria (`gallery_copy_attempts`). Com lápides,
    reservas em voo (`pending_revision`, a unidade do Pinta em coleta ou reservada, a cópia ainda
    aberta), reservado à frente (`last_reserved_revision > revision`) e bytes guardados (a régua da
    cota). Também as chaves do histórico, que são as unidades da conversão.
  - Os sujeitos V1 (os donos das seis tabelas): com âncora, com origem `creations`, sem âncora com
    histórico (a mesma condição do qualify), sem âncora e sem histórico, perfil da escola, com ou
    sem linha canônica, cercado (exclusão do perfil ou conta adulta encerrada), com apagamento
    registrado, com o mesmo UUID de um adulto e em conflito.
  - Os conflitos vêm só do banco: mais de uma conta de origem, adulto com outra conta, âncora,
    linha canônica ou Jornada com outro criador. A classificação final ainda usa os fatos do Auth.
  - O canônico por tabela e classe (adulto, família, escola). Família e adulto deviam ser zero
    hoje; a escola é o canário.
  - Os livros: planos, itens, decisões por tipo (e os motivos da revisão), cabeças, vínculos, itens
    do corte por classificação e motivo, objetos da importação.
- **Bloqueios** (cada um com contagem e rótulo): fonte fora do legado, corte aberto, reservas V1 em
  voo, sujeitos em conflito, sujeitos sem âncora com histórico e linhas canônicas de família ou
  adulto. Os dois de sujeitos não contam quem a importação pula (cercado ou com apagamento).
- **Avisos:** sujeitos cercados, sujeitos com apagamento registrado, perfis com o UUID de um adulto
  e perfis sem linha canônica.
- **Perfis arquivados.** O Members não sabe quem está arquivado (fica no Auth). A decisão de 06/12 é
  converter todos; o inventário diz isso, sem contar.
- **Depois.** Os próximos subcomandos (qualify, precopy, freeze, capture, classify, import, seal e
  activate) chegam com os lotes V3, V4 e V7 e passam pelo serviço administrativo do Members, nunca
  pelo banco direto.
- **Testes.** Members: `creation-cut-inventory` (3: a condição por linha lê as mesmas tabelas de
  `hasUnanchoredSubjectHistoryOn`, a transação é só leitura em REPEATABLE READ, os rótulos) e
  `criacoes-corte-cli` (7: argumentos, recusas, os subcomandos futuros e o resumo sem ids).
- **No Postgres real** (todas as migrations): `tests/db/creation-cut-inventory` (2: um conjunto
  descartável com adulto e perfis, lápide, reserva em voo, perfil com âncora, perfil sem âncora com
  histórico, perfil da escola com criação canônica, perfil cercado, apagamento registrado, conflito
  de origem e UUID igual; cada contagem confere; a condição por linha bate com a função do qualify
  sujeito a sujeito; uma escrita dentro da transação falha; nada muda; o CLI resume sem ids, grava
  os arquivos e não sobrescreve; com a fonte pausada e um corte aberto, os dois bloqueios aparecem).

### Virada, lote V2: apagar nos dois armazenamentos, em qualquer modo (na staging, d9f44a688a)

- **O que muda.** A purga da conta e o apagamento de um sujeito apagam as criações no
  armazenamento antigo (V1) também com a fonte em `frozen` ou `canonical`. Antes, o gatilho da
  fonte recusava o DELETE (PZ003): a purga quebrava, e o apagamento de um sujeito deixava o V1
  pendente.
- **A remoção adulta não muda.** Ela nunca grava no V1: só conta as criações do adulto como
  retidas, então funciona em qualquer modo da fonte, como antes. O recibo dela segue igual (política
  `members-adult-namespace-v5`, da frente Família), e a revisão da equipe segue quando há criações.
  Apagar as criações do adulto sozinho seria uma mudança no contrato da Família: fica oferecido
  para depois.
- **Na staging, com a fonte em `legacy`.** Nada muda nos gravadores. A purga passa a apagar também
  as criações canônicas (as tabelas `learning_*`, as intenções e as filas) e agenda a retirada das
  pastas canônicas no R2, com recibo. Ela também passa a apagar os vínculos de sujeito
  (`creation_subject_bindings`) da conta, inclusive em `legacy`: é novo, dentro do escopo combinado
  e a favor da LGPD.
- **A intenção de apagamento.** A transação que apaga grava antes uma intenção com o número dela.
  A purga grava uma linha em `legacy_creation_erasure_intents` (a conta e os perfis da purga). O
  apagamento de um sujeito usa a linha de `creation_subject_erasures` da peça 1, sem estado
  repetido; a purga apaga cada sujeito por ele.
- **Os gatilhos.** O gatilho por comando da fonte ganha um bloco: fora do `legacy`, o DELETE com
  intenção passa. O resto é igual, com a mesma trava. INSERT, UPDATE, TRUNCATE e o DELETE sem
  intenção seguem recusados. Um gatilho novo, por linha, nas seis tabelas V1, só aceita a linha
  coberta pela intenção: o sujeito apagado ou a conta purgada. Linha de outro dono: PZ003. As
  cercas do Estúdio selado, da paleta e do grafo do Pinta e a do perfil removido não mudam.
- **A purga da conta.** Junta os donos: a conta, os perfis que o Auth listou e todo dono de linha V1
  da conta (as seis tabelas e as cópias da galeria, por `account_id`), inclusive o perfil que o
  Auth não listou. Trava conta, perfis e quotas nessa ordem, confere de novo e grava a intenção e a
  cerca de cada perfil. Depois apaga cada sujeito: cada perfil (inclusive o perfil-padrão com o id
  da conta) e o adulto, cada um com recibo e com a retirada das pastas V1 e canônicas, a da aula
  incluída. Os DELETEs V1 de sempre passam pela intenção. O job da conta leva as pastas canônicas,
  e o worker do member-shell as soma também ao job enfileirado antes. Perfil canônico continua
  recusado: sai pela exclusão da criança.
- **Os crons de retirada.** A retirada do Pinta causal e a do Estúdio selado param quietas fora do
  `legacy`: nada arrendado, um aviso estruturado por passada, sem erro no cron.
- **O Pensa na pausa.** A restauração do jogo grava no V1 (a reserva da revisão no
  `restore_prepare` e o jogo no `restore_commit`) e recebe o 503 da pausa com o `retry-after`, como
  as outras rotas das criações. O cliente espera e manda o mesmo pedido de novo, até duas vezes.
  Nenhum texto novo de tela.
  - A pausa no `restore_prepare`: nada foi gravado, e a repetição termina a restauração.
  - A pausa entre o `restore_prepare` e o `restore_commit`: o BFF aborta a operação em espera (o
    abort não grava no V1, então passa na pausa). A operação fica cancelada e não vence sozinha. A
    repetição com o mesmo pedido recebe 409 ("Este pedido já foi usado."), e o Pensa começa outro
    pedido. A cópia de proteção já feita fica guardada.
  - A cópia (`POST /checkpoints`) não grava no V1 (só lê o jogo com `FOR UPDATE`) e nunca recebe o
    503 da pausa: a espera para ela é só defensiva.
- **Migrations (em cima da 0291 do lote V1).** A gerada `0292_legacy_creation_erasure_intents` (a
  tabela da intenção) e a custom `0293_legacy_creation_erasure_guard` (o bloco na função da fonte,
  as funções da intenção e os seis gatilhos por linha). A custom trava as seis tabelas sem esperar:
  um pre-deploy ocupado falha e é repetido, como a 0285.
- **A exclusão da criança (Família).** Com a fonte pausada, o par não recebe mais pendência e
  termina, apagando o V1 também. O teste dela mudou para isso. A nota "Pendência da função" da
  seção da exclusão da criança no `packages/members/CLAUDE.md` fica para a Família atualizar.
- **Custos e riscos em aberto.**
  - A intenção vale pelo número da transação. Um banco restaurado em outro cluster pode repetir um
    número antigo (o mesmo risco da peça 1).
  - O gatilho por linha relê a linha de controle da fonte com `FOR SHARE` a cada linha V1 apagada,
    também em `legacy` (custo conhecido, deixado como está).
  - Um perfil novo cuja primeira criação entra no instante entre a conferência dos donos e os
    DELETEs da purga sai sem apagamento próprio; a segunda purga, 20 minutos depois, acha os donos
    de novo. Mais de 64 donos numa conta recusam a purga (o teto da intenção).
  - O aviso da pausa dos crons sai uma vez por passada do claim (até 25 por rodada do worker).
- **Testes.** Members: `legacy-creation-erasure-guard` (9: a 0293 é a 0219 mais um bloco, o
  gatilho por linha nas seis tabelas e antes das cercas, a 0292 igual ao esquema),
  `legacy-creation-erasure` (8: a ordem da purga, as pastas do job, a retirada quieta) e
  `creation-subject-erasure` (27, com o V1 apagado em `frozen` e `canonical`). Member-shell:
  `creation-cleanup-routes` (26), `pensa-protection` (10, com o abort da pausa no
  `restore_commit`), `pensa-routes` (7) e `pensa-source-pause` (4).
- **No Postgres real** (todas as migrations, 0293 incluída): `legacy-creation-erasure` (10: em
  `legacy` o apagamento de um sujeito segue igual; em `frozen` e em `canonical`, simulado no banco
  descartável, o apagamento de um sujeito e a purga apagam o V1 e o canônico deles e agendam as
  pastas com o recibo, o perfil que o Auth não listou incluído, o irmão, o adulto e a outra família
  ficam, as cercas deixam passar, outro dono, sem intenção, INSERT, UPDATE e TRUNCATE seguem com
  PZ003; a remoção adulta não muda em nenhum dos três modos; os crons param quietos; o inventário
  dos gatilhos), `adult-removal-native-inventory` (7, igual ao de antes da V2),
  `learner-removal-creations` (2, com a pausa terminando), `creation-subject-erasure` (5),
  `creation-source-writer-guards` (4), `adult-removal-peer` (14), `user-data-purge` (4),
  `creation-cleanup.repository` (2), `pensa-native-learner-removal` (1),
  `journal-historical-lineage` (5) e `school-legacy-creation-fence` (3).

### Virada, lote V3: ancoragem qualificada dos sujeitos (na staging, 173b6f427c)

- **O que é.** Cada dono V1 das criações que ainda não tem a origem `creations` ganha, numa
  transação só, a âncora (`creation_subject_generations`, se faltar), o recibo da revisão
  (`subject_domain_review_receipts`) e a origem `historical_review` (`subject_domain_origins`). Isso
  prepara a importação (V4) e a virada (V7). Nada é importado, copiado, congelado ou ativado, e
  nenhuma linha V1 muda.
- **Por que mais de um domínio.** O qualify tem uma regra entre domínios: quando o sujeito tem um
  recibo de revisão, cada leitor exige a origem do próprio domínio. Revisar só `creations` tirava a
  gamificação e a persona de quem hoje funciona (a criança materializada pela V2, o adulto só com
  criações V1). Por isso a mesma transação revisa `creations` e cada domínio da Jornada
  (`gamification`, `curriculum`, `persona`) que ainda não tem origem. Domínio que já tem origem não
  é revisado de novo. A regra do qualify não mudou.
- **O caminho reaproveitado.** A revisão da Jornada (`DrizzleJourneyHistoryReviewRepository`), com
  opções novas que só o lote V3 usa. Sem as opções, a revisão da Jornada é a mesma:
  - um contexto feito de UMA inspeção do Auth para vários sujeitos
    (`JourneyHistoryReviewContext.captureFromChunk`);
  - a política dos arquivados (abaixo);
  - a linha canônica do perfil só é travada e conferida, nunca criada (`lock_if_present`);
  - a espera curta por trava, a regra do modo dentro da transação e a medida do tempo em SHARE.
- **A linha canônica não nasce.** A revisão da Jornada cria `canonical_learner_profiles`. Com essa
  linha, a purga legada da conta recusa a família (`ACCOUNT_REMOVAL_REQUIRED`). O lote V3 não cria
  a linha: nenhuma âncora, recibo ou origem de família precisa dela (as chaves estrangeiras só valem
  para a escola). Nenhum sujeito foi pulado por falta da linha.
- **Seleção (só banco, uma fotografia).** Os donos das seis tabelas V1, como no inventário do lote
  V0 (público `adult` é a conta, o resto é perfil), sem a origem `creations`. Pulados, nesta ordem:
  cercado (a cerca da exclusão, `deleted_at` ou a conta encerrada), apagamento registrado, origem
  escola, conflito de origem no banco (outra conta nas linhas, na âncora, na linha canônica ou na
  Jornada) e o mesmo UUID de conta e perfil. O perfil da escola com linhas V1 não existe: a 0285
  recusa nas duas ordens e abortou a própria migration se houvesse um. O pulo é só defesa.
- **O mesmo UUID de conta e perfil.** Fica de fora e vai para "resolver à parte": o perfil-padrão
  antigo com o UUID da conta não tem dono separável pelos fatos do Auth. A seleção pula os dois
  lados quando o banco já mostra o par; o Auth recusa também quando só ele mostra.
- **Os fatos do Auth.** A inspeção do histórico aceita até 200 ids e vale 2 segundos. O recibo exige
  o ciclo de vida de um sujeito só, com a operação da revisão. Então:
  - cada lote tem até 200 sujeitos;
  - a inspeção vai em pedaços do tamanho que cabe na janela, pelo tempo medido de cada sujeito, e
    os restantes são inspecionados de novo quando a janela acaba;
  - cada sujeito tem a sua leitura do ciclo de vida;
  - os perfis da escola saem antes de chamar o Auth;
  - uma inspeção que falha inteira é dividida até um id, e o id que falha sozinho sai com o motivo.
    Cinco seguidos param a rodada.
- **Perfis arquivados (decisão de 06/12).** São convertidos. A política do lote V3 aceita o perfil
  que o Auth diz arquivado nas duas fontes, com a admissão pronta. Ela só relaxa o registro: o Auth
  dá `legacy_private` só a perfil ativo, então o arquivado sai `unproven`. O dono, o nascimento e a
  intenção de criação continuam exatos, e nada vem da audiência. O perfil ativo continua exigindo o
  registro comprovado.
- **Não ancorados (só relatório).** Fatos do Auth ausentes, conta e perfil com o mesmo UUID, conta
  inativa ou em remoção, fatos em conflito, linhas de outro dono, âncora com outro dono e mais de 10
  mil linhas numa fonte. Nenhum recibo `requires_resolution` é gravado: a chave do recibo exige a
  identidade e o nascimento do Auth, e o registro exige o ciclo de vida igual a eles.
- **Limite do inventário e corrupção.** Uma fonte com mais de 10 mil linhas deixa só aquele sujeito
  de fora (`inventory_limit`), na prévia e na aplicação, e a rodada segue. Antes, o erro virava
  indisponível dentro do embrulho e parava a rodada inteira. Âncora, recibo ou origem que não
  confere o próprio hash é corrupção (`integrity_failure`): a rodada para, com o parcial no arquivo.
  Gravar mais recibos num registro que não confere esconderia o problema.
- **A transação de cada sujeito.** As travas da revisão (conta, perfil, cota, gamificação), depois a
  trava compartilhada da fonte e a regra do modo, depois as tabelas dos domínios em SHARE.
  - Espera curta por trava (`lock_timeout`, padrão 300 ms, como a materialização V2), desde o
    começo da transação: as travas das contas também esperam pouco. O LOCK TABLE das tabelas (até
    39) tem também um prazo para o comando inteiro, porque a espera vale por tabela e as já
    concedidas ficam presas. A trava que vence, o prazo do LOCK TABLE e o impasse (40P01) voltam
    como "ocupado", sem gravar nada.
  - A espera fica abaixo do `deadlock_timeout` do banco (o CLI aceita até 900 ms e a aplicação
    confere o valor do banco, com 100 ms de folga). Assim, num ciclo como o da verificação do Pinta
    (unidade e depois `creations`, enquanto o LOCK TABLE pega `creations` primeiro), quem desiste é
    a ancoragem, nunca o salvamento da criança.
  - Pausa entre sujeitos (padrão 200 ms), para os salvamentos e o XP passarem.
  - Medido no Postgres local: com só `creations`, cerca de 95 a 180 ms de transação e 55 a 110 ms
    com as tabelas em SHARE. Com os quatro domínios, cerca de 190 ms e 150 ms (medianas).
  - A espera real de um gravador V1 concorrente (um salvamento a cada 5 ms durante 70 sujeitos):
    p95 de 140 a 160 ms e no máximo cerca de 235 ms, com e sem pausa. O teto por sujeito é a espera
    por trava mais o tempo em SHARE.
  - Vazão local: cerca de 300 sujeitos por minuto sem pausa e 145 com a pausa padrão.
- **Modo da fonte.** Roda em `legacy` e em `frozen` antes de qualquer corte começar. Recusa
  `canonical` e a falta da linha de controle, com a mensagem em português. A conferência é feita
  antes de começar e de novo dentro de cada transação, sob a trava da fonte.
- **O mesmo dado antes e depois** (provado no Postgres real):
  - a criança materializada pela V2: XP, moedas, insígnias, missões, avatar, quarto, casa e o
    relatório dos pais iguais;
  - o adulto e a criança só com criações V1: iguais;
  - o rascunho da aula do adulto: a mesma lista;
  - quem a Jornada já revisou em gamification e curriculum: a gamificação igual.
- **Correções (hoje erro, depois o dado do próprio sujeito).** Nenhum leitor tem um caminho legado
  de reserva: a recusa de hoje vira a tela de "jornada indisponível" no Kids ou some o widget.
  - O Bloqueio B (gamificação antiga sem âncora): `/gamification/me`, missões, avatar, quarto e
    casa recusavam com 409 e passam a mostrar o histórico.
  - Quem a Jornada revisou sem persona: a persona recusava e passa a responder.
  - O perfil com linha canônica e sem âncora: o relatório dos pais recusava (o BFF mostra como
    pendente) e passa a trazer as contas.
- **O que segue recusado.** O rascunho da aula do adulto com linhas V1 antigas sem vínculo segue
  com 409. Só o código muda, de `CREATION_SUBJECT_GENERATION_CONFLICT` para
  `LEARNING_SUBJECT_CLASSIFICATION_REQUIRED`. A posse dessas linhas é da classificação do histórico
  (V4).
- **A purga da conta.** Segue como hoje para a família só com V1: apaga as mesmas linhas e nenhuma
  linha canônica nasce. A única diferença é a da âncora: a lista de retirada ganha a pasta canônica
  da aula do sujeito (vazia), como em todo sujeito ancorado.
- **Como rodar.** De `packages/members`, com as fontes explícitas: `DATABASE_URL`, `AUTH_BASE_URL`,
  `AUTH_INTERNAL_TOKEN` e a sessão atual do operador em `CRIACOES_CORTE_SESSAO`.
  - A prévia só lê e grava a seleção, os pulados e os hashes esperados:
    `bun scripts/criacoes-corte.ts qualify --previa <arquivo> --operacao <uuid> --actor <uuid> --expect-environment <staging|local>`.
  - A aplicação lê a prévia e grava o resultado, sujeito a sujeito:
    `bun scripts/criacoes-corte.ts qualify --aplicar <prévia> --resultado <arquivo> --operacao <uuid> --actor <uuid> --expect-environment <staging|local> --confirmar ANCORAR [--pausa-ms 200] [--espera-trava-ms 300]`.
  - `--expect-environment local` exige o banco e o Auth em localhost, fora do Railway.
    `staging` exige `RAILWAY_ENVIRONMENT_NAME=staging`, que o Railway põe em todo serviço.
  - A prévia guarda o ambiente e a impressão do banco: o identificador do cluster
    (`pg_control_system`, liberado a todos por padrão), o oid e o nome do banco. Todo banco do
    Railway se chama `railway`, então o nome sozinho não basta. A aplicação recusa outro ambiente
    ou outra impressão.
  - O arquivo do resultado é reservado antes de conectar. Depois que a aplicação começa, a tela
    nunca diz "Nada foi feito": mostra as contagens e lembra que repetir a mesma prévia com a mesma
    operação devolve os aplicados como repetidos.
  - A tela recebe só contagens. Os ids ficam nos arquivos, sempre novos.
  - Repetir a mesma prévia com a mesma operação devolve os aplicados como repetidos e continua o
    resto. "Mudou desde a prévia" e "ocupado" pedem uma prévia nova depois.
- **Na staging (passo não testado daqui).** A imagem do Members não leva `scripts/`. O caminho é
  empacotar o CLI num arquivo só
  (`bun build packages/members/scripts/criacoes-corte.ts --target bun --outfile criacoes-corte.mjs`),
  enviar pelo `railway ssh` do serviço `members` da staging (como `scripts/cursos/lib/railway.ts`)
  e rodar lá dentro, onde as três variáveis já existem. A sessão do operador vai na variável, nunca
  no argumento. Rode a prévia primeiro e traga o arquivo de volta.
- **Limites.**
  - A linha canônica do perfil e o caminho de exclusão ficam para a V7 e para a Família. Depois do
    V3, o primeiro salvamento nativo de uma criança do Bloqueio B (missão, avatar) cria a linha pelo
    caminho vivo, como já acontece com toda criança que grava hoje.
  - **A família legada não termina a exclusão da conta (achado com a frente Família).** É a família
    sem `family_accounts`, sem responsáveis e com `custodyKind` nulo, com uma criança que tem linha
    canônica. Hoje:
    - o Auth bloqueia a conta;
    - a purga do Members recusa com `ACCOUNT_REMOVAL_REQUIRED`;
    - a remoção adulta V2 está desligada;
    - a exclusão da criança exige custódia.

    O problema já existe. O V3 o aumenta: as crianças do Bloqueio B passam a gravar no caminho
    nativo e ganham a linha. Precisa de solução antes da V7 e antes de qualquer produção da virada.
    A decisão é da Helena.
  - A vazão é limitada pela janela de 2 segundos do Auth e pela leitura do ciclo de vida de cada
    sujeito.
  - Enquanto a transação de um sujeito segura as tabelas em SHARE, os salvamentos V1 e o XP de
    todos esperam (até cerca de 150 ms por sujeito com quatro domínios).
  - Uma criança do Bloqueio B sem a linha da Jornada Kids passa de 409 para 503
    `KIDS_JOURNEY_UNAVAILABLE` na gamificação. As crianças antigas têm a linha (a captura da semente
    da Jornada).
  - No Windows local, o primeiro caso de `tests/db/journey-history-review` trava (já travava antes
    do lote, conferido com `git apply -R`). Os outros quatro passam.
- **Testes.** Members: `creation-subject-anchoring` (17: lotes de 200, operação determinística,
  domínios, modo, a política dos arquivados e o perfil ativo sem registro comprovado recusado, os
  motivos do Auth, as janelas e a divisão até um id, a janela vencida duas vezes, o tempo reservado
  que decai, o limite do inventário, a corrupção que para a rodada, outro ambiente e a espera acima
  do `deadlock_timeout`), `criacoes-corte-cli` (12: argumentos, recusas, o teto da espera, o
  ambiente e os resumos sem ids) e `journey-history-review` (5, sem mudança).
- **No Postgres real** (todas as migrations): `creation-subject-anchoring` (4: a prévia e a
  aplicação com âncoras, recibos e origens por domínio, os pulados e os não ancorados, a repetição,
  as linhas V1 iguais byte a byte, o qualify das criações passando, o mesmo dado antes e depois, as
  correções e a purga igual; ocupado pela tabela e pela trava da conta, e mudou desde a prévia, sem
  gravar, e a repetição; o limite do inventário na prévia e na aplicação com os outros aplicados e
  a espera de um gravador concorrente; a fonte virada recusando antes e dentro da transação) e `cross-domain-generation-anchor` (4, com a prova
  negativa: a revisão de `creations` não qualifica gamification, curriculum nem persona, e a da
  Jornada de gamification não qualifica `creations`). Também passaram `creation-cut-inventory` (2) e
  quatro dos cinco de `journey-history-review`.

### Virada, lote V3b: exclusão sem trava (na staging, 173b6f427c)

- **O problema.** A exclusão da conta pelo Admin bloqueava a conta no Auth e apagava os arquivos das
  criações antes de a purga do Members rodar. Numa família legada (sem `family_accounts`, sem
  responsáveis e com `custodyKind` nulo) com uma criança que tem linha canônica, a purga recusava
  com `ACCOUNT_REMOVAL_REQUIRED`. A conta ficava bloqueada, os arquivos sumiam, as linhas do Members
  ficavam e não havia como terminar.
- **O que mudou.** Antes de qualquer efeito, duas conferências só de leitura, na ordem em que os
  efeitos viriam:
  1. **Auth:** `GET /auth/admin/users/:id/deletion/eligibility` (gateway
     `auth-admin-user-deletion-eligibility`, só superadmin, como o `prepare`). Responde o que o
     `prepare` responderia, sem bloquear a conta nem gravar nada: a mesma recusa
     (`assertLegacyAccountCascadeAllowed`, com o mesmo status e código), o mesmo `completed` (a
     exclusão já concluída) e a mesma lista de perfis (`readDeletionProfileIds`: a lista já
     gravada ou todo perfil da conta, arquivados e o perfil assumido de uma escola inclusive). O
     `prepare` usa as mesmas funções e segue igual. A recusa volta intacta (a tela leva
     `ACCOUNT_REMOVAL_REQUIRED` à remoção adulta, como antes), e `completed` dá 200, como antes.
  2. **Members:** `GET /members/admin/users/:id/data/deletion-preflight?profileIds=…`, com a lista do
     Auth (gateway `members-admin-user-purge-preflight`, só superadmin). Se a purga recusaria, a
     resposta volta igual, com o mesmo status e código.

  Só então o `prepare` bloqueia a conta, e o resto segue como antes. Falha de qualquer conferência
  (5xx ou rede) para tudo, sem bloquear nem apagar.
- **As recusas do Members,** na ordem da purga:
  - perfil canônico na conta: `assertLegacyPurgeHasNoCanonicalLearners`, com os donos da purga
    (`readLegacyPurgeOwnersOn`: a conta, os perfis do Auth e os donos V1 da conta), 409
    `ACCOUNT_REMOVAL_REQUIRED`. As duas usam as mesmas funções;
  - donos demais para a intenção das criações: `assertLegacyCreationErasureOwnerLimit` (mais de 64),
    a mesma função da purga, o mesmo erro sem código, 500;
  - a fonte de recados fora do `legacy`: a purga apaga `teacher_threads`, e o gatilho SQL
    `guard_legacy_conversation_source` recusa. A conferência espelha esse gatilho: lê o modo e
    aplica a mesma regra (`legacyConversationPurgeRefused`), 503 `CONVERSATION_SOURCE_UNAVAILABLE`.
    A paridade com a purga de verdade em `frozen`, `canonical` e sem a linha está em
    `tests/db/user-data-purge-preflight.test.ts`.
- **A purga não mudou.** Ela chama as mesmas funções de antes, agora extraídas para as duas
  usarem. O gatilho da fonte de recados segue sendo a recusa dela.
- **A corrida que sobra.** Entre as conferências e o `prepare`, algo pode mudar: uma criança grava
  no caminho nativo e ganha a linha canônica, ou um perfil novo entra na conta. Aí a recusa da
  própria purga segue sendo a última defesa, e a conta ainda pode ficar bloqueada, como antes.
- **A ordem do deploy na staging.** O `deploy-staging` sobe o Members e o Auth primeiro (a barreira
  do `kids-journey-rollout`) e só depois o resto. O gateway e o Admin sobem juntos, na última onda.
  Por alguns minutos, o Admin novo pode chamar as rotas novas antes de o gateway conhecê-las: a
  exclusão responde 404 e fica indisponível nesse intervalo, sem bloquear nem apagar nada.
- **O que fica para depois.**
  - O caso preso continua sem saída: a família legada com criança canônica não termina a exclusão.
    Precisa do item 2 (as famílias legadas passando ao modelo com responsáveis), da frente Família
    por decisão da Helena, pronto antes da V7.
  - A remoção adulta V2 fica fora deste lote.
  - As contas que já ficaram presas antes deste lote seguem presas.
- **Testes.** Auth: `delete-user` (9, com a conferência: os perfis do `prepare` sem bloquear, o
  `completed` e os mesmos guards). Admin: `user-deletion` (7: a recusa do Auth volta intacta sem
  chamar o Members; `completed` dá 200 sem chamar o Members; a recusa do Members, com os perfis do
  Auth, volta intacta sem chamar o `prepare`; falhas param tudo; a sequência de antes; o `prepare`
  que ainda recusa). Members: `user-data-purge-preflight-routes` (3). Gateway: `route-registry` (as
  duas rotas novas são GET só do superadmin e não colidem com o `prepare` nem com a purga).
- **No Postgres real.**
  - Auth: `user-deletion-eligibility` (3: os perfis do `prepare`, arquivado inclusive, sem bloquear
    nem gravar, e o `prepare` igual depois; a recusa do guard igual nos dois, sem mudar nada; a
    exclusão concluída com o recibo). Também passou `repositories` (14).
  - Members: `user-data-purge-preflight` (9: a família legada segue; a criança canônica é recusada,
    sem gravar, e a purga recusa igual; a conferência não espera as travas da purga; donos demais
    nos dois, também quando só os perfis do Auth passam do teto; o perfil assumido de uma escola,
    com linha canônica sem criador, só aparece com a lista do Auth e é recusado; a paridade da fonte
    de recados em `frozen`, `canonical` e sem a linha). A purga de antes: `user-data-purge` (4),
    `legacy-creation-erasure` (10) e, de unidade, `legacy-creation-erasure` (8).

### Virada, lote V4: motor de importação (escuro) (commit local)

- **O que é.** Tudo o que copia o histórico V1 das criações para o armazenamento canônico, com
  recibos, para a V7 ensaiar e virar na staging. Nada vivo chama o motor. Nada é ativado. As
  linhas e os arquivos V1 nunca mudam nem saem.
- **A unidade.** A chave do histórico (`CreationHistoryKey`: conta ou perfil, público, escopo,
  ferramenta e item). Cada chave tem uma admissão e um commit, cada um na sua transação.
- **Quem entra.** Só o sujeito ancorado pelo lote V3 (com a origem `creations`). Ficam de fora,
  com o motivo, na seleção, na pré-cópia, na admissão e no commit (a mesma conferência):
  - cercado: a exclusão do perfil, o `deleted_at` canônico, a conta adulta encerrada e, no perfil,
    a purga legada da conta criadora (`account_deletion_fences`: a conta inteira sai, os perfis
    junto). A remoção adulta (V2) do criador NÃO pula a criança: ela segue com outro responsável e
    leva a galeria. O classificador lê só o registro do perfil no Auth (o criador é retrato:
    `profiles.account_user_id`, que a remoção adulta não muda), então não precisa da conta do
    criador;
  - apagamento registrado, perfil da escola, conta e perfil com o mesmo UUID;
  - origem em conflito: outra conta nas linhas V1, na âncora, na linha canônica ou na Jornada;
  - `native_canonical`: o sujeito já grava no canônico (linha nativa de família ou adulto, como o
    perfil ligado à escola);
  - sem âncora.
- **A classificação.** Automática, só pelos fatos exatos do Auth para o UUID da chave: conta ativa
  sem remoção marcada no público adulto, ou perfil ativo ou arquivado (decisão de 06/12) com o
  mesmo criador em todas as origens. A audiência só confere a compatibilidade. Qualquer dúvida
  fica em revisão, com o motivo (`orphan`, `missing_current_identity`, `conflicting_namespace`,
  `insufficient_provenance`). O atestado é o próprio classificador, com hash. O vínculo de uma
  reserva nativa do mesmo sujeito (o rascunho da aula do adulto do FAM115) também prova a chave.
  O classificador do operador segue sem o perfil arquivado.
- **O reconcile.** O classify recalcula, só lendo, o retrato de cada chave ainda não ancorada e
  reconcilia só quando ele mudaria: a decisão gravada agora, ou uma decisão, um vínculo ou uma
  âncora que apareceram depois da captura (um reconcile que caiu no meio, por exemplo). Repetir sem
  mudança não grava nada no manifesto.
- **A conversão.** A linha canônica é a própria linha V1, copiada pelo SQL (as datas com os
  microssegundos): o mesmo id, item, revisão, `last_reserved_revision`, formato, nome, tipo,
  impressão digital, miniatura, partes e bytes. As lápides ficam como estão. O dono é o sujeito.
  - A chave do R2 vira a canônica pelas funções fixas do core (`canonicalCreationObjectKey` e,
    na aula, `canonicalLessonCreationObjectKey` com o nascimento do sujeito).
  - O JSON das linhas é copiado como está. Nenhuma coluna copiada guarda chave do R2 (o manifesto
    causal tem ids e o nome do desenho; os recibos da paleta e do Estúdio selado e o resultado da
    unidade do Pinta têm nonces e hashes). A reescrita de todo texto que começa com `creations/`
    podia mudar um nome escrito pela criança, então saiu na revisão.
  - A reserva em voo não entra (`pending_*` e o bilhete de backfill nulos no canônico; são as
    colunas que têm chaves). A unidade do Pinta em voo entra como expirada, sem intenção nem
    páginas. O livro registra a disposição.
  - Pisos e cabeças mantêm `graph_epoch`, `requires_causal_read`, `palette_generation` e a geração
    selada. As cercas da 0220 reconhecem o gravador verificado pelos mesmos marcadores locais, só
    no comando que precisa deles.
- **A proveniência.** `provenance` (`native_intent`, o padrão, ou `history_import`) e
  `import_admission_id` nas seis tabelas canônicas espelho e na fila dos objetos da aula.
- **O hash de cada linha.** Uma projeção fixa e versionada: as colunas que existiam na importação
  (`creation-history-import-digest.ts`), nunca a linha inteira. O livro guarda `digest_version` e
  quem confere (a volta, a adoção, a prova) recalcula com a mesma versão. Uma versão nova acrescenta
  outra lista; a 1 não muda.
- **O rascunho da aula na fila da aula.** O commit registra cada objeto de um rascunho da aula
  importado (o principal e as partes) em `learning_lesson_creation_objects`, na mesma transação:
  `history_import`, a admissão da linha canônica, sem bilhete (não há intenção nativa), os bytes e
  o hash do gzip do recibo medido. Sem o `ticket_hash`, a FK da intenção não vale para essa linha
  (MATCH SIMPLE). Assim, depois da ativação, o caminho canônico da aula retira a revisão anterior
  de um rascunho importado (era o LEARNING_CONFLICT achado pela V5), e uma revisão nova que
  reaproveita uma parte importada passa na conferência da reserva
  (`assertLessonCreationObjectsPromotable` aceita a parte `history_import` sem intenção). Um
  trabalhador de retirada dessa fila precisa pular a linha `history_import` antes da ativação
  (`canonicalRowIsLive`), como os outros.
- **A cópia no escuro não age antes da ativação.** A linha `history_import` só vale para quem é
  vivo com a fonte em `canonical` (`canonicalRowIsLive`, em `canonical-provenance.ts`):
  - a casa ao vivo (`live/live-home-projects.ts`, "o canônico manda") lê o V1 na pausa;
  - o trabalhador de retirada canônica não pega a fila importada;
  - a limpeza das unidades do Pinta (`reapCanonicalPintaUnits`) não vence nem apaga a unidade
    importada;
  - o uso administrativo não marca o canônico preparado por causa dela.
  As contagens da exclusão (a criança e o adulto) contam a cópia: ela é dado da pessoa e sai junto.
- **Os bytes.** A pré-cópia planeja, com o legado vivo, os objetos imutáveis de cada criação viva
  (o principal e as partes; a revisão está na chave). O plano de cada objeto leva a linha V1 (id,
  revisão, bytes e, quando a linha guarda, o hash do gzip: o recibo do Estúdio selado, a prova da
  paleta da mesma revisão e a parte selada). Uma chave reaproveitada depois de uma compactação
  ganha uma entrada nova; nada é sobrescrito. O trabalhador do member-shell
  (`server/creation-history-import-files.ts`) grava os bytes do V1 com `r2CreateObjectUgc`
  (`If-None-Match: *`: o R2 recusa com 412 e nunca sobrescreve, nem numa corrida entre dois
  trabalhadores), lê o destino, abre o gzip, confere o JSON e manda a medida. Um destino que já
  existe com bytes diferentes fica sem recibo. O objeto novo leva `application/gzip` e
  `private, no-store`, como toda criação. O Members só aceita bytes idênticos. Depois do freeze, a
  mesma pré-cópia pega só o delta. A admissão confere cada recibo com a linha V1 (tamanho e hash)
  e bloqueia a chave na divergência (`object_mismatch`); os recibos vão para
  `creation_source_import_objects`. A cota é a mesma: os bytes canônicos são os do V1.
- **A rota dos bytes.** `/members/internal/creation-source-cut/objects/{claim,measure}`, só com o
  token interno e o member-shell. Não está no gateway público nem montada no composition root.
  Claim e medida pulam o sujeito cercado ou apagado.
- **A ordem no apagamento.** Uma cópia nova não começa depois do registro de apagamento (claim e
  medida pulam o sujeito). O apagamento lista as pastas V1 antes das canônicas, e a retirada no R2
  começa 20 minutos depois: uma cópia em voo naquele instante termina antes, e a varredura das
  pastas canônicas leva o que ela gravou.
- **Idempotência e retomada.** Cada passo tem nonce determinístico pela rodada (`--operacao`) e
  o hash do pedido. Repetir devolve o já feito como repetido e continua o resto. Uma queda no
  meio retoma pelo estado (admitida sem commit vai para o commit). Uma chave que falha (o Auth
  indisponível depois da repetição, um conflito só dela, um erro de integridade ou do banco) vai
  para `failed`, com o motivo, e a rodada segue; só um corte que deixou de estar capturado ou uma
  fonte que mudou param tudo. Para saber isso, a falha lê só o controle da fonte e o corte. As travas seguem a ordem conta, perfil, cota, fonte e item.
- **Repetir no mesmo freeze.** Depois do abort, um corte novo do mesmo freeze adota a linha
  canônica do corte abortado só se ela está igual ao livro e o V1 dela não mudou. Senão a chave fica
  bloqueada, com o motivo.
- **Abort, volta e desativação.** O abort é o do corte. A volta ao legado (`unfreeze`) exige todo
  corte do freeze abortado e restaura o canônico: na mesma transação e sob a trava exclusiva da
  fonte, apaga as linhas que os cortes abortados importaram (pela admissão), com os pisos, as
  cabeças, as unidades e os objetos da fila da aula, e grava as contagens e o hash delas no livro
  da volta (`creation_source_unfreezes`). Recusa se alguma linha mudou depois da importação.
  - A saída da volta recusada: `unfreeze --previa` lista as linhas mudadas só por contagem e por
    hash (o sujeito e a chave da linha), nunca o conteúdo. `unfreeze --aplicar --confirmar VOLTAR
    --forcar FORCAR-VOLTA` apaga também essas linhas, se o conjunto mudado é o da prévia (o hash).
    O livro da volta grava `forced` com as contagens e o hash. O V1 nunca é tocado. As cercas da
  cabeça selada e da geração da paleta aceitam esse DELETE só na transação da volta (0306). A
  desativação exige a prova SQL de nenhuma escrita nativa: nenhuma linha canônica de família ou
  adulto com `native_intent`, toda linha importada igual ao livro e nenhuma linha do livro sumida
  (um trabalhador que apagou a cópia). A linha que sumiu por um apagamento legítimo (sujeito com
  registro de apagamento ou cercado) conta à parte, em `erasedDuringFreeze`. A transição só existe com a migration de ativação da V7: no
  V4 ela sempre recusa, mostrando a prova.
- **O CLI.** De `packages/members`, com as fontes do qualify (`DATABASE_URL`, `AUTH_BASE_URL`,
  `AUTH_INTERNAL_TOKEN`, `CRIACOES_CORTE_SESSAO`):
  `bun scripts/criacoes-corte.ts <precopy|freeze|capture|classify|import|abort|unfreeze> --previa <arquivo> --operacao <uuid> --actor <uuid> --expect-environment <staging|local>`
  e `... --aplicar <prévia> --resultado <arquivo> --confirmar <PRECOPIAR|CONGELAR|CAPTURAR|CLASSIFICAR|IMPORTAR|ABORTAR|VOLTAR> [--forcar FORCAR-VOLTA]`.
  A prévia guarda a impressão do banco; a aplicação recusa outro passo, rodada, ambiente ou
  banco. A tela só recebe contagens; os ids ficam nos arquivos novos. `seal` e `activate` seguem
  recusados como subcomandos futuros.
- **A ordem para a V7.** inventory, qualify (V3), precopy com o legado vivo, o trabalhador dos
  bytes, freeze, capture, classify, precopy de novo (o delta) e o trabalhador, import (repetir até
  não sobrar `objects_pending` nem `failed`), conferir o status e a prova, depois seal e activate
  (V7). Para desistir antes da ativação: `abort` e `unfreeze` (com `--forcar` só depois de ler
  a prévia).
- **Migrations nas seis tabelas durante um freeze: só aditivas.** Uma coluna nova não muda o hash
  da projeção fixa, então a volta, a adoção e a prova seguem valendo. Remover, renomear ou mudar o
  tipo de uma coluna muda o hash de toda linha importada: a volta recusa (e só sai forçada) e a
  adoção bloqueia. Nas tabelas V1, até uma coluna nova muda o retrato do corte do lote V3
  (`creation-history-source-sql.ts` usa a linha inteira): todas as chaves ficam `source_changed`
  até um abort e uma captura nova (ou a volta).
- **A janela no COMMIT (o teste instável).** O `creation-source-cut.test.ts:451` terminou uma vez
  sem erro depois da janela de 2 s. Os gatilhos adiados dos recibos (0233) rodam no COMMIT, e o
  Postgres desliga o `statement_timeout` antes desse trabalho; nada conferia a janela depois. Um
  COMMIT que começava dentro da janela podia esperar uma trava e terminar depois do prazo com
  sucesso. `withCreationHistoryAuthority` agora roda os gatilhos adiados num comando próprio
  (`set constraints all immediate`), com o que sobra da janela, e confere a janela depois deles. O
  teste antigo não mudou; o novo (`creation-history-window`) falha sem a correção.
- **Migrations.** Members `0305_creation_history_import` (gerada: os três livros, a pré-cópia com
  a chave pelo plano, `digest_version` no livro das linhas, a proveniência com o padrão, os objetos
  da importação únicos por corte e, na fila da aula, a proveniência, o `ticket_hash` opcional e o
  CHECK de metadados aceitando o bilhete nulo; esse CHECK é validado na hora, numa tabela pequena:
  só as linhas da aula canônica de hoje) e
  `0306_creation_history_import_guards` (custom: as doze constraints da proveniência NOT VALID, os
  gatilhos do corte aceitando `import_admission` e `import_commit`, a ativação ainda recusada, os
  livros só crescendo, a pré-cópia nascendo planejada, a volta junto com o controle, o bloco da
  volta nas duas cercas e o CHECK e a FK da proveniência da fila da aula NOT VALID). Foram geradas
  de novo em cima da staging local com as trilhas (a 0304 é a última delas), pelo gerador oficial:
  a 0305 saiu byte a byte igual à antiga 0296, e a 0306 tem o corpo exato da antiga 0297 (o rótulo
  do bloco da volta nas cercas segue `-- 0297 creation_history_unfreeze`). Nenhuma migration das
  trilhas mexe nas funções nem nas tabelas que elas tocam.
- **O VALIDATE fica para um lote posterior.** O drizzle-kit roda as migrations pendentes numa
  transação só: um VALIDATE junto da 0306 seguraria as travas dela durante a varredura. Depois da
  0305 e da 0306 no ar, uma custom própria roda, para cada uma das seis tabelas
  (`learning_creations`, `learning_creation_inventory_floors`, `learning_studio_sealed_heads`,
  `learning_studio_sealed_objects`, `learning_pinta_causal_units`, `learning_pinta_causal_objects`):
  `ALTER TABLE "members"."<tabela>" VALIDATE CONSTRAINT "<tabela>_provenance_ck";` e
  `ALTER TABLE "members"."<tabela>" VALIDATE CONSTRAINT "<tabela>_import_admission_fk";`. E, na
  fila da aula, as mesmas duas: `learning_lesson_creation_objects_provenance_ck` e
  `learning_lesson_creation_objects_import_admission_fk`.
- **Limites e riscos.**
  - Sujeito pulado e chave em revisão ficam `needs_resolution` no manifesto. O selo de hoje exige
    zero pendências: a V7 precisa contar só os sujeitos ativos (decisão).
  - Depois de um unfreeze, uma chave cujo V1 mudou não ganha decisão nova: o vínculo revisado é
    imutável e guarda o hash antigo. Ela fica bloqueada. A V7 precisa de uma regra para renovar o
    vínculo ou evitar escrita V1 entre o unfreeze e o novo freeze (decisão).
  - Uma chave reaproveitada depois de uma compactação, cujo destino canônico já tem a cópia da
    linha antiga, fica bloqueada (`objects_pending`): o trabalhador não sobrescreve. A V7 decide
    como retirar a cópia antiga.
  - As colunas novas mudam o `to_jsonb` das seis tabelas canônicas e da fila da aula, então o hash do inventário dos
    domínios (`subject-domain-inventory.ts`) muda para quem tem linha canônica. Uma prévia da
    revisão da Jornada feita antes do deploy da 0305 é recusada na aplicação ("mudou desde a
    prévia"); basta uma prévia nova depois do deploy. Escolhido documentar em vez de tirar as
    colunas do hash.
  - O caminho completo do repositório da aula com a fonte em `canonical` só roda com o registro de
    ativação da V7: hoje o registro da operação da fonte só aceita o freeze, e
    `readCreationSourceState` recusa uma ativação simulada. O teste do rascunho importado roda as
    mesmas funções SQL que esse caminho chama dentro da transação dele (a reserva, a conferência e
    a retirada).
  - Objetos pré-copiados de uma revisão que mudou antes do freeze ficam como cópia órfã no R2
    canônico. A limpeza fica para a V8 (feita: "Virada, lote V8", a limpeza dos órfãos da
    pré-cópia).
  - Uma inspeção do Auth por sujeito e por janela: a vazão é limitada pelo Auth, como no V3.
  - O hash da prova do Estúdio selado (`studio_seal_proof_sha256`) é copiado como está; o leitor
    selado canônico precisa aceitar a proveniência da importação na V5.
  - O hash do gzip da paleta (`palette_write_receipt.sha256`) e do Estúdio selado entram na
    conferência; o `causal_sha256` do Pinta causal não (o significado dele não foi confirmado).
- **Testes.** Members: `creation-history-import` (14: as chaves pelas funções fixas, a chave de
  outro sujeito bloqueada, o plano com os fatos da linha, a reserva em voo, o JSON sem reescrita, a
  chave reaproveitada com outro plano, o Estúdio selado, a unidade expirada, as filas, o
  classificador e os motivos, o atestado, os nonces, os recibos só de bytes idênticos e iguais à
  linha), `creation-history-import-migrations` (7: as migrations achadas pelo nome, as cercas
  comparadas com o corpo mais novo das anteriores, a fila da aula, a projeção do hash igual ao
  esquema da importação), `creation-source-cut-objects-routes` (2), `criacoes-corte-cli` (16, com
  `abort`, `unfreeze` e `--forcar`) e `learner-removal-coverage` (1). Member-shell:
  `creation-history-import-files` (4, com a gravação condicional).
- **No Postgres real** (as migrations reais): `creation-history-import` (5):
  - a importação completa de adulto e criança (o Estúdio selado, a lápide, a reserva em voo, os
    rascunhos da aula na fila da aula, o grafo causal do Pinta com a paleta e as unidades, o Molda
    numerado e o delta), com contagens e bytes iguais e o V1 igual byte a byte; a prova com um
    apagamento legítimo; um ADD COLUMN nas tabelas canônicas sem travar a volta; o abort e a volta
    apagando a cabeça selada, o piso com a paleta, o objeto selado, as unidades, as filas e a fila
    da aula (as cercas da 0306);
  - a chave que falha sem parar a rodada, a retomada, a adoção no mesmo freeze e a volta;
  - o CLI de cada passo, com o abort, a volta recusada pela linha mudada, a prévia só com contagens
    e hashes e a volta forçada;
  - a chave reaproveitada, o recibo que diverge da linha, a origem em conflito, a purga legada da
    conta criadora, a criança do criador removido (importada), o reconcile só do que muda, a casa
    ao vivo, a retirada canônica e a limpeza das unidades paradas na pausa para a cópia e andando
    para as linhas nativas, a prova com a linha apagada, a volta recusada e os guardas;
  - o rascunho da aula importado: a fila registra o principal e a parte; a reserva de uma revisão
    que reaproveita a parte importada, a retirada da revisão anterior e a do apagamento passam; sem
    o registro, a mesma retirada recusa.
  Também passaram `creation-history-window` (1), `creation-source-cut` (2), `creation-history`
  (8), `admin-subject-tool-usage` (6), `canonical-object-retirement` (10),
  `canonical-retirement-promotion-fence` (1), `learning-canonical-creations` (8),
  `review-canonical-retirement-live-parts` (1), `school-profile-provenance` (6),
  `learning-lesson-creations` (3), `creation-subject-erasure` (5), `creation-cut-inventory` (2),
  `legacy-creation-erasure` (10), `school-lesson-creations` (5),
  `school-origin-lesson-creations` (8) e `current-owned-lesson` (4).

### Virada, lote V5: transportes canônicos (escuro) (commit local)

- **O que é.** Todo sujeito ganha o caminho canônico das criações: a criança da família, o adulto e o
  perfil da escola. Nada vivo muda. O V1 segue servindo todo mundo até a V7. O caminho canônico da
  família e do adulto só responde com a fonte global em `canonical`, e nenhum ambiente tem esse modo
  antes da V7. O perfil da escola é o canário: o caminho dele segue igual.
- **A regra da fonte (uma só).** `canonicalCreationSourceRefusal` (domínio) e
  `assertCanonicalCreationSource` (persistência):
  - `legacy`: 409 `CREATION_REOPEN_REQUIRED`. O V1 é quem serve; o cliente reabre pelo V1. É o mesmo
    código que o gravador V1 dá com a fonte em `canonical`.
  - `frozen`: 503 `CREATION_SOURCE_MIGRATING` com `retry-after` (a pausa da virada).
  - `canonical`: passa.
  - Na escrita, a mesma trava compartilhada e a mesma linha de controle do gatilho 0219
    (`FOR SHARE`). Na leitura (transação só de leitura), só a linha de controle da fotografia, sem a
    trava: a fotografia nasce antes de qualquer trava, então ela não daria segurança, e leituras
    contínuas atrasariam o freeze e a desativação. A conferência lê a linha de controle, não o
    registro da operação (ver "Bloqueante para a V7", abaixo).
- **Bloqueio A fechado.** O gravador canônico das ferramentas livres da família e do adulto recusava
  só na pausa. Agora recusa também em `legacy`, na escrita e na leitura, nos três pontos de entrada do
  store canônico (`read`, `inspect` e `write`) e no grafo canônico do Pinta. Assim nunca há dois
  gravadores do mesmo sujeito. O perfil da escola segue a regra dele (`assertLessonCreationSource`).
  O teste de banco achou o ponto `read` sem a régua (a listagem passava em `legacy`); sem a correção,
  ele falha.
- **Os transportes montados (escuros).**
  - **Ferramentas livres (NativeFree):** Estúdio, Pinta, Molda, as intenções numeradas, a paleta e o
    Estúdio selado, em `/members/internal/free-creations/{learner,adult}/*`. Toda rota recusa fora de
    `canonical`, para todo sujeito. As ferramentas livres do perfil da escola estão fechadas hoje e
    continuam fechadas.
  - **Grafo causal do Pinta:** `CanonicalPintaCausalService`, em
    `/members/internal/free-creations/{learner,adult}/pinta/*`, com a mesma régua.
  - **Rascunhos da aula:** `CanonicalLessonCreationAccess` generaliza a da casa da escola (C3b), em
    `/members/internal/lesson-creations/:tool/:blockId/{read,download,reserve,intent,confirm,remove}`.
    O perfil da escola segue a regra do C3b em qualquer modo. A família e o adulto ganham a marca
    `requireCanonicalSource` no contexto e só passam com `canonical` (conferido de novo na transação).
    O corpo leva `subjectId` (o sujeito do ator, conferido) para a borda limitar por sujeito. O
    crachá e a casa da escola seguem nos caminhos deles.
  - **`lessonDraftSource`:** a família e o adulto recebem só `migrating`, na pausa (`frozen`); o
    player de hoje trata como a nuvem de sempre, e o V1 responde 503 com `retry-after`. Em `legacy`
    e em `canonical`, nada, como antes: o player de hoje leva `canonical` ao transporte da casa da
    escola, o que quebraria os rascunhos e as entregas de toda criança da família num ensaio da V7
    antes da V6. A V6 traz um valor distinto (`canonical_subject`) junto com o cliente. O perfil da
    escola segue o C3b.
  - **Gateway:** `canonical-creations-routes.ts`, importado no `gateway.config.ts`. Só `POST`, só o
    HMAC do member-shell, o teto igual ao do Members. Nenhuma rota aceita JWT, então não há papel a
    conferir.
  - **BFF:** member-shell `routes/native-creations.ts` e os atalhos `src/app/api/criacoes/**` no
    Kids, no Família e no Escola. Os rascunhos da aula (ler, baixar, reservar, confirmar e apagar) e
    as ferramentas livres (listar, baixar, apagar e o envio numerado de Pinta e Molda). A sessão de
    agora com a prova da página; as recusas voltam com o código, a pausa com o `retry-after`.
- **Leitores pela fonte.** Em `legacy` e `frozen`, o V1 como hoje. Em `canonical`, o canônico da
  família e do adulto (`subjectCreationReadSelection`, na mesma fotografia):
  - o "envio em dia" e a verificação de projeto (os rascunhos da aula);
  - a posse das obras (`DrizzleWorkOwnership.owns`), com o mesmo `id` que a V4 manteve;
  - a lista da casa da oficina: em `legacy` e `frozen`, o canônico só do perfil da escola e o V1,
    como hoje (antes ela lia o canônico sem a régua, e uma cópia importada no escuro de um corte
    abortado apareceria). Em `canonical`, só o canônico, sem o V1: uma obra apagada no canônico não
    volta pelo V1, e o que ficou fora da importação (em revisão) não é oferecido, a mesma régua da
    posse.
  - O uso (`admin-subject-tool-usage`) já seguia a fonte. O Arquipélago lê pelo cliente (V6).
- **Não feito no V5 (com o motivo).**
  - A galeria da aula e a entrega do Pinta da família e do adulto em `canonical`: precisam do leitor,
    das chaves das partes e da conferência SQL (`assertLearningSubmissionSource`) juntos, e do
    seletor da galeria no cliente. Ficam para a V6, na mesma troca.
  - O Pensa: lê e grava o V1 (a cópia e a restauração). O canônico precisa de um gravador próprio e
    de uma autoridade sem o contexto do Auth das criações. É decisão.
  - O BFF do Estúdio selado, da paleta e do Pinta causal canônicos: o Members e a borda já existem;
    o BFF vem com o cliente da V6.
  - O perfil da escola continua lendo o V1 (vazio) no "envio em dia". Passar a ler o canônico
    mudaria o "Enviar de novo" dele: é decisão.
- **Correção achada pelo teste de banco:** o `NativeFreeCreationsService` mandava o
  `catalogAudience` ao repositório na paleta (`paletteTicket`) e nas cabeças do Estúdio selado
  (`studioHead`, `studioTicket`), e o esquema estrito do repositório recusava (ZodError). Agora o
  catálogo só escolhe a autorização.
- **Bloqueante para a V7.**
  - Trocar pelo leitor do registro da ativação (V2, `readVersionedCreationSourceOperation`) dentro
    desta régua (`assertCanonicalCreationSource`), em `readCreationSourceState` e no
    `DrizzleCreationSourceModeReader`. Hoje eles só leem o registro do freeze (V1): com a fonte em
    `canonical`, o gravador da aula do perfil da escola (o canário) e a régua do tablet recusam com
    `CREATION_HISTORY_CONFLICT`. O teste de banco do C3b prova isso com a fonte simulada (o
    transporte novo e o C3b recusam igual).
  - O valor distinto de `lessonDraftSource` e o cliente da V6, antes de qualquer ensaio da V7.
- **Rascunho da aula importado (resolvido no V4).** A segunda revisão do V4 passou a registrar os
  objetos importados na fila dos objetos da aula (`learning_lesson_creation_objects`, proveniência
  `history_import`). Apagar ou substituir esse rascunho pelo caminho canônico retira o objeto
  anterior.
- **Sem migration.**
- **Depois da junção com o V4 revisado (CI 47926141046).** O teste de banco do V5 semeia as linhas V1
  com os fatos dos arquivos (os bytes do principal e das partes), que a importação agora confere com
  cada recibo; o rascunho da aula importado agora sai pelo caminho canônico (a prova mudou de recusa
  para apagado). No teste da revisão do V4, a linha nativa da família na pausa segue a régua da lista
  da casa: não aparece na pausa e aparece com a fonte virada (simulada, voltando à pausa do corte);
  a retirada segue igual. Os tipos que só o CI confere foram acertados (o NativeFree do Pinta, a
  posse, os testes do V4 e o gateway do teste do BFF).
- **Revisão independente (07/12):** os pontos acima (a lista da casa só canônica em `canonical`,
  `lessonDraftSource` sem o valor da família, a leitura sem a trava, o bloqueante da V7) e os testes:
  as trocas de modo dos testes de banco voltam ao modo de antes mesmo se a prova falha
  (`withCreationSourceMode`); o perfil da escola pelo transporte novo no banco real; as escritas
  (apagar, confirmar, a paleta, as cabeças do Estúdio selado e o grafo) recusadas em `legacy`; a obra
  apagada no canônico some da lista da casa.
- **Testes.** Members: `creation-source-writer-guards` (16), `canonical-creation-transports` (15:
  as réguas pelas bordas reais, a autorização da aula de todo sujeito, o canário,
  `lessonDraftSource`), `native-free-creations-routes` (7), `school-origin-lesson-creations` (8).
  Gateway: `canonical-creations-routes` (5), `native-free-creations-routes-config` (4),
  `route-registry` (43), `config` (64). Member-shell: `native-creations-routes` (7),
  `school-origin-lesson-creations-bff` (7), `school-lesson-creations-bff` (13),
  `native-free-creations-client` (7), `native-numbered-creation-files` (17),
  `native-creation-download` (5), `creation-source-migrating` (8), `school-tablet-bff` (13).
- **No Postgres real** (as migrations reais): `canonical-creation-transports` (1 cenário, 58
  conferências: em `legacy` toda rota nova recusa, leituras e escritas, e o V1 serve e grava; na
  pausa da importação da V4, a pausa; em `canonical`, simulado no banco descartável, a criança e o
  adulto leem, listam, baixam, gravam, gravam por cima da obra importada e apagam, com os ids da
  importação; a paleta e a cabeça do Estúdio selado leem; a posse e a lista da casa seguem a fonte,
  e a obra apagada no canônico some da lista; o V1 não muda) e `school-origin-lesson-creations` (9,
  com o caso novo do perfil da escola pelo transporte de todo sujeito em `legacy` e em `canonical`). As provas dos gravadores preparados agora rodam com a
  fonte em `canonical` (`native-free-creations-application` 3, `canonical-creations-budget` 2,
  `canonical-retirement-promotion-fence` 1, `numbered-creation-intent` 10,
  `learning-canonical-creations` 8, `learning-pinta-causal` 7, `cross-domain-generation-anchor` 4).
  O canário igual: `school-origin-lesson-creations` (8), `school-lesson-creations` (5),
  `school-origin-lesson-delivery` (6), `school-acceptance` (7), `school-lesson-c2b` (6),
  `school-lesson-player` (5), `school-wall-source` (5), `school-origin-free-creations` (4). Também
  `creation-source-writer-guards` (4), `access-rights-p103` (20), `learning-storage-context` (295) e
  o boot do composition root (`pinta-causal-http`, 1).

### Virada, lote V6: a porta dos clientes (commit local)

#### Nota de desenho (antes do código)

- **O que é.** Todo cliente das criações nos apps (Kids, Família e Escola) aprende a usar os
  transportes canônicos da V5, pelo contrato `CreationsCloud`. Em `legacy` nada muda: o cliente é o
  mesmo objeto V1 de hoje. Nada vira em nenhum ambiente antes da V7.
- **Os clientes e o transporte de hoje.**

  | Cliente | Hoje (V1) | O gêmeo canônico |
  | --- | --- | --- |
  | Estúdio selado (livre) | `/api/creations/studio/:id/seal/:op` | `/api/criacoes/livres/studio/:id/seal/:op` (novo, sobre o NativeFree `studio-head`, `reserve`, `studio-ticket`, `confirm`, `remove`) |
  | Pinta causal | `/api/pinta/causal/*` | `/api/criacoes/livres/pinta/causal/*` (novo, sobre `/members/internal/free-creations/*/pinta/*`) |
  | Paleta do Pinta | `/api/creations/pinta/<paleta>/{upload,commit,download}` | `/api/criacoes/livres/pinta/<paleta>/{reservar,confirmar,baixar}` e o DELETE (novo, sobre `palette-head`, `palette-ticket`, `reserve` e `confirm`) |
  | Pinta sem causal e Molda | `/api/creations/:tool/:id/{upload,commit}` | o envio numerado da V5 (`reservar`, `confirmar`) |
  | Listar, baixar, apagar (todos) | `/api/creations/:tool...` | `/api/criacoes/livres/:tool...` (V5) |
  | Cenários (lê os moldes do Molda) | a lista e a baixa do Molda | as mesmas do Molda canônico (Cenários não guarda criações por este caminho) |
  | Arquipélago (lê a aparência) | a lista e a baixa de cada ferramenta | as mesmas, canônicas |
  | Rascunhos da aula (Kids e Família) | `/api/creations/lesson-*` (V1) e a fachada atual do adulto | `/api/criacoes/aulas/:aula/rascunhos/:tool/:bloco/*` (V5) |
  | Galeria da aula e entrega do Pinta da aula | o V1 (`gallery-prepare`, `pinta-document-delivery`) | o mesmo pedido; o Members lê o canônico em `canonical` |

- **Uma fila, dois fios.** `createCreationsCloud` ganha um "fio" (os endereços e os corpos de cada
  operação). A fila, o estado, a base vencida, a lista por páginas e a descida são os mesmos. O fio
  V1 é o de hoje, byte a byte. O fio canônico fica em `lib/canonical-creations-cloud.ts`. A fábrica
  `creationsCloudFor(source, opções)`:
  - `canonical`: a nuvem no fio canônico;
  - `migrating`: a nuvem no fio V1 (as leituras V1 seguem na pausa), com o texto "migrando" e a fila
    esperando o `retry-after`;
  - ausente ou `legacy`: a nuvem V1 de hoje, que só troca de fio quando o servidor manda (abaixo).
- **Como o cliente aprende a fonte do sujeito.** Sempre pelo servidor, nunca pelo navegador, e sem
  pedido novo em `legacy`:
  - na aula, pela leitura da aula (`lessonDraftSource`): `canonical_subject` (família e adulto, só
    em `canonical`), `migrating` (na pausa) e nada em `legacy`. O perfil da escola segue com
    `canonical` e `school_origin_preparing` (C3b), nos transportes dele;
  - nas ferramentas livres, nas leituras que já acontecem: a lista e a baixa V1 levam
    `creationSource` (`migrating` ou `canonical_subject`) só fora do `legacy`. O Members lê a linha de
    controle junto (uma leitura curta, sem trava). Em `legacy` a resposta é igual à de hoje;
  - nas escritas: a recusa `CREATION_REOPEN_REQUIRED` diz de onde veio em `details.creationSource`.
    Do gravador V1 em `canonical`: `canonical_subject` (a nuvem passa para o fio canônico e repete o
    trabalho, sem perder a fila). Do transporte canônico em `legacy`: `legacy` (volta ao fio V1). A
    mesma recusa sem o campo (o Estúdio do plano restaurado, por exemplo) segue como hoje.
- **As marcas `sz:creations-synced:*` valem dos dois lados.** A V4 copia cada linha com o mesmo
  `id`, `item_id`, revisão e `last_reserved_revision`. Então a revisão que este aparelho conhece
  segue sendo a base certa no canônico, e as marcas não são zeradas: as mesmas chaves de hoje
  (`sz:creations-synced:<ferramenta>:<perfil>` e `sz:creations-synced:lesson-<ferramenta>:[adult:]<perfil>`).
  As filas locais (o IndexedDB do Pinta causal, o rascunho no disco) também não mudam. Só o perfil
  da escola segue com as marcas próprias do C3b.
- **O estado "migrando".** Na pausa, a fila guarda o trabalho neste aparelho e tenta de novo
  depois do `retry-after`, sem contar tentativa. O selo diz, curto e calmo, que o trabalho está
  guardado neste aparelho (o texto de cada app abaixo). Depois da pausa, a fila esvazia no lado que
  o servidor indicar: no V1 se a virada voltou atrás, no canônico se ela foi ativada.
- **Entregas.** A galeria da aula e a entrega do desenho do Pinta da aula, da família e do adulto,
  em `canonical`: o Members lê o canônico (o leitor, as chaves das partes e o gêmeo de
  `assertLearningSubmissionSource`), e o seletor da galeria lista pelo fio do sujeito. Em `legacy` e
  `frozen`, o V1 como hoje.
- **"Envio em dia" do perfil da escola (decisão).** O perfil da escola passa a ler os rascunhos
  canônicos no "envio em dia" e na verificação de projeto, porque os rascunhos dele são canônicos.
  Isso vale também em `legacy`, só para esse perfil (a lista exata das mudanças em `legacy` está em
  "Por que `legacy` não muda", abaixo).
- **O que não muda em `legacy`.** As rotas V1, os corpos, as marcas, as filas e os textos. A nuvem
  de toda ferramenta em `legacy` é o mesmo objeto V1 de hoje. As leituras de fonte novas só respondem
  algo fora do `legacy`. O custo novo em `legacy` é a leitura curta da linha de controle na lista e
  na baixa V1 do Members, sem efeito na resposta.

#### O que foi feito

- **O valor distinto (Members).** `lessonDraftSource: 'canonical_subject'` para a família e o adulto,
  só com a fonte em `canonical`. Em `legacy`, nada; na pausa, `migrating`. O perfil da escola segue
  com `canonical` e `school_origin_preparing` (C3b). O tipo do member-shell aceita o valor novo.
- **A fonte nas leituras (Members).** A lista e a baixa V1 (`/members/creations/...`) e a leitura de
  acesso das ferramentas (`/members/access`) levam `creationSource` (`migrating` ou
  `canonical_subject`) só fora do `legacy`, com a leitura curta da linha de controle
  (`DrizzleCreationSourceGateReader`). Em `legacy`, a resposta é igual, byte a byte (provado).
- **A recusa que diz a fonte (Members).** `CreationReopenRequiredError` ganha `creationSource`: o
  gravador V1 em `canonical` diz `canonical_subject`; o transporte canônico em `legacy` diz
  `legacy`. Vai em `details.creationSource`. A recusa de sempre (sem o campo) não muda.
- **A nuvem (member-shell).** `createCreationsCloud` ganhou o fio (`CreationsWire`): a base, o fim
  dos endereços, o corpo do DELETE, o envio de documento único e o endereço causal. O fio V1 é o de
  sempre. `lib/canonical-creations-cloud.ts` tem o fio canônico (o envio numerado da V5 com a
  miniatura declarada pelo hash, o Estúdio selado, a paleta e a fila causal nos endereços
  canônicos), a fábrica `creationsCloudFor(source, opções)`, `creationSourceFromServer` e a fábrica
  dos rascunhos da aula (`lessonDraftCloudForSource`).
- **O BFF que faltava (member-shell e os três apps).**
  - `/api/criacoes/livres/studio/:id/seal/:op`: o Estúdio selado sobre o NativeFree, com as respostas
    do V1 (`signNativeStudioUpload`, `proveNativeStudioWrite`; o conflito vira a base vencida ou o
    pedido de reabrir, como no V1).
  - A paleta do Pinta nos endereços do item reservado (`baixar?paletteWrite=`, `reservar`,
    `confirmar` e o DELETE), com os endereços projetados pelo sujeito do recibo.
  - `/api/criacoes/livres/pinta/causal/*`: as rotas causais ganharam a porta. A V1 é a de sempre; a
    canônica (`server/canonical-pinta-causal-door.ts`) fala com o grafo canônico, confere o recibo
    e projeta os endereços. As regras do protocolo são as mesmas.
  - O envio numerado aceita `{ request, thumb }` (o hash da miniatura confere antes de reservar).
  - A lista e a baixa V1 do BFF repassam `creationSource`; a recusa repassa a indicação.
- **Os clientes portados.**
  - Estúdio (o livre e o Pro), Pinta, Molda e Cenários: pela fábrica, com a fonte que a página
    recebe de `/members/access` (Kids e Família). O Cenários e o Arquipélago não recebem a fonte da
    página e seguem a indicação da lista e da baixa V1 (eles só leem).
  - Os rascunhos da aula: o player do Kids (curso e oficina), do Família e do Escola escolhem pela
    leitura da aula. `canonical_subject` usa o transporte de todo sujeito da V5
    (`createCanonicalSubjectLessonDraftCloud`, o mesmo protocolo do C3b, com as marcas da nuvem V1 e
    os desenhos do Pinta de antes do formato completo). `migrating` usa a nuvem da pausa
    (`createMigratingLessonDraftCloud`).
- **Entregas (Members e member-shell).** Com a fonte em `canonical`, a família e o adulto entregam
  do canônico: o leitor das criações (`DrizzleLearningCreationReader`, pela
  `subjectCreationReadSelection`), as partes da galeria no mesmo prefixo do arquivo principal, o
  gêmeo de `assertLearningSubmissionSource` (as linhas e as travas do canônico) e o objeto canônico do
  desenho da aula (`pintaLessonSourceKey`, no domínio). O seletor da galeria lista pela fonte da
  leitura da aula (o player passa `creationSource`). O pedido do navegador não muda.
- **"Envio em dia" do perfil da escola.** `subjectCreationReadSelection` lê o canônico para o perfil
  sem criador só quando o leitor pede (`schoolProfile: 'canonical'`): os fatos da seção (o "envio em
  dia") e a verificação de projeto. A galeria e a entrega do desenho pela rota de sempre e a guarda do
  envio antigo do Pinta seguem a régua antiga: o perfil da escola entrega só pela rota própria dele,
  com a admissão (revisão).
- **O texto "migrando".**
  - O selo das ferramentas: rótulo "Guardado no aparelho" e texto "Estamos organizando as criações.
    Seu trabalho está guardado neste aparelho e vai para a conta daqui a pouco."
  - A pílula do rascunho da aula: "Estamos organizando as criações. Está guardado neste aparelho"
    (`rascunho.migrando`, o mesmo tom do "Sem internet").
  - Sem aviso de erro e sem anúncio ao leitor de tela; sem travessão.
- **Correção achada no caminho.** A fila do rascunho da aula do C1 e do C3b ficava presa quando um
  `confirm` chegava no meio de uma espera (`running` guardava uma promessa já resolvida e a nova
  tentativa agendada nunca rodava). O laço agora começa depois de `running` guardado.

#### Por que `legacy` não muda (e o que muda, exatamente)

- **O que muda em `legacy`:**
  - o perfil da escola (sem criador) lê os rascunhos canônicos dele nos fatos da seção (o "envio em
    dia") e na verificação de projeto; antes lia o V1, sempre vazio para ele. A família e o adulto
    não mudam;
  - a fila do rascunho da aula do tablet e da casa do perfil da escola (C1 e C3b) não fica mais presa
    quando um `confirm` chega no meio de uma espera (a correção do laço);
  - por dentro, o Members lê a linha de controle na lista e na baixa V1 e em `/members/access`, sem
    efeito na resposta.
- A nuvem de toda ferramenta em `legacy` usa o fio V1 de sempre; a troca de fio só acontece quando
  o servidor indica, e as indicações só existem fora do `legacy`.
- A prova direta: `canonical-creations-cloud` compara a nuvem da fábrica (`legacy` e sem fonte) com a
  nuvem V1 de antes, chamada por chamada e corpo por corpo; as integrações do Members comparam a
  lista, a baixa e a leitura de acesso byte a byte com e sem a porta da fonte; o player do Kids sem
  o campo só fala com `/api/creations/*`.
- Os testes de antes seguem verdes sem mudança: `creations-cloud` (62), `creations-routes` (72),
  `pinta-causal-routes` (23), `pinta-palette-writes` (5), `studio-sealed-cloud` (9),
  `school-lesson-draft-transport` (14), `lesson-draft-cloud` do Kids (12), `studio-cloud` do Kids
  (48), `gallery-delivery` (11), `pinta-lesson-delivery` (9).

#### Testes

- Member-shell: `canonical-creations-cloud` (14), `canonical-pinta-causal-door` (5),
  `canonical-lesson-drafts` (7), `native-creations-routes` (11, 4 novos), `adult-lesson-draft-scope`
  (7, 1 novo), `lesson-draft-status` (5, 1 novo), `gallery-choices` (8, 2 novos).
- Kids: `canonical-subject-lesson-player` (2), `cloud-status` (8, o rótulo cabe na barra).
- Members: `creation-source-migrating-routes` (5, 2 novos), `canonical-creation-transports` (15),
  `creation-source-writer-guards` (16), `learning-submission-source` (6, 1 novo).
- **No Postgres real (escritos, rodam no CI):** `creation-source-client-door` (3: o valor do
  servidor pela linha de controle de verdade, a fonte na lista e na leitura de acesso, o envio em
  dia da escola) e os casos novos em `canonical-creation-transports` (a linha importada lida pela
  régua da galeria, a parte no prefixo canônico, o gêmeo da conferência da entrega).
- **Navegador (escritos, rodam no CI, no job próprio `virada-browser`):** `community-kids/tests/virada-v6-aula-browser.mjs`
  e `familia/tests/virada-v6-aula-browser.mjs`: `legacy` como hoje (a nuvem V1, a entrega de
  sempre), a pausa com o texto calmo e a fila que esvazia no V1 depois do descongelamento, e o
  canônico com o mesmo bloco e a base das marcas. A entrega com a fonte canônica não é simulada
  ali: a rota de verdade é provada no member-shell (`pinta-lesson-delivery`).
- **Revisão independente (07/12):** a entrega canônica do desenho da aula passava no Members e
  parava no BFF (a régua do endereço agora mora no core, `pintaLessonSourceKey`); o rascunho do
  Estúdio importado como projeto inteiro abre pela régua da nuvem V1; a fachada do adulto repassa
  `details.creationSource`; as nuvens da aula pela fonte ficam numa coleção por sujeito e nunca
  descartam trabalho por guardar; as leituras também voltam ao V1 pela recusa que diz a fonte; o
  suporte lê o grafo canônico do Pinta só para ler; o canônico do perfil da escola vale só no
  "envio em dia" e na verificação de projeto.

#### Não feito no V6 (com o motivo)

- O Pensa segue no V1 (a cópia e a restauração): o canônico precisa de um gravador próprio (decisão
  da V5).
- Uma aba aberta antes da ativação nas ferramentas livres troca de fio na primeira recusa com a
  indicação, mas o Estúdio selado com uma reserva V1 em voo (o ACK perdido) refaz a reserva no
  canônico. O caso raro fica com o recado de reabrir.
- O Cenários guarda os cenários no armazenamento próprio dele, fora deste caminho; só os moldes do
  Molda seguem a fonte.
- As provas de navegador cobrem a aula (o rascunho do Pinta). As ferramentas livres no navegador
  ficam com as provas de unidade do fio e do BFF; a V7 faz a fumaça no navegador de verdade.

#### Riscos em aberto para a V7

- **Lista da V7:** a ativação precisa recarregar à força as abas abertas antes da V6 (elas não têm a
  porta dos clientes). As abertas depois da V6 seguem a fonte sozinhas, mas o Pinta causal precisa
  da fonte da página: recarregar também as abas abertas antes da ativação.

- O bloqueante da V5 continua: `readCreationSourceState` e o `DrizzleCreationSourceModeReader` só
  leem o registro do freeze. A régua da V6 lê só a linha de controle (`DrizzleCreationSourceGateReader`).
- A troca de fio nas ferramentas livres depende da página receber `creationSource` (Estúdio, Pinta e
  Molda) ou de uma leitura V1 antes de usar o que veio dela. O Pinta causal precisa da página: a
  leitura causal V1 não diz a fonte. A V7 deve recarregar as páginas abertas depois de ativar.
- O rascunho da aula importado do V1 em formato 8 é lido pelo transporte de todo sujeito como gzip
  do documento (o mesmo do C3b). A V7 confere um rascunho selado importado no navegador.
- A galeria da família deriva a chave canônica das partes pelo prefixo do arquivo principal (a
  projeção fixa do core). Uma linha canônica com o principal fora do prefixo recusa a cópia.
- Sem migration.

### Virada, lote V6b: o Pensa no armazenamento canônico (na staging)

Publicado na staging em `02c8d813c4` (junto do lote V7a e das migrations 0307 e 0308).

#### Nota de desenho (antes do código)

- **O problema.** As tabelas do Pensa (`pensa_*`) ficam fora da fonte das criações. Mas o jogo do
  Pensa é uma criação do Estúdio (`tool = studio`, `item_id = pensa-<projeto>`, `pensaGameId`), e o
  Pensa lia e gravava a linha V1 dele direto. Depois da ativação, o Estúdio da V6 guarda o jogo no
  canônico (o mesmo `id`, item e revisão da V4) e a linha V1 congela:
  - a cópia e as missões veriam uma revisão velha (`REVISION_CONFLICT`);
  - o jogo guardado só depois da ativação não existiria no V1 (`CREATION_NOT_SAVED`);
  - a restauração seria recusada pelo gatilho 0219.
- **Os caminhos e o que cada modo faz.**

  | Caminho | `legacy` | `frozen` | `canonical` |
  | --- | --- | --- | --- |
  | Carga do projeto (programador, `codeLocked`, `gameCreation`) | V1 | V1 | canônico |
  | Cópia protegida (`prepare` e `commit`) | V1 | V1 (não grava criação) | canônico |
  | Missões (entregas) e artes do plano | V1 | V1 | canônico |
  | Restauração (`restore_prepare` e `restore_commit`) | V1 | 503 da pausa | gravador canônico |
  | `abort` | não toca a criação | igual | igual |
  | Contexto da equipe (a IA, as listas de arte, a baixa da arte entregue) | V1 | V1 | canônico |
  | Limpezas do Pensa (`pensa_deletion_jobs`) | iguais | iguais | sem destinos canônicos |
  | Histórico do Pensa (`pensa-history-*`) | só `pensa_*` | igual | igual |

- **Como a linha é achada.** Pelo sujeito (o perfil, com a conta dele no Pensa, ou a conta adulta)
  e pelo `item_id`, com a regra de `subjectCreationReadSelection`: o V1 em `legacy` e `frozen`, o
  canônico em `canonical`.
- **O modo, num leitor só.** `readPensaCreationSourceMode` (`pensa-creation-source.ts`):
  - a carga do projeto lê a linha de controle na fotografia, sem trava;
  - quem grava (a cópia, a restauração, as missões e as artes) toma a trava compartilhada
    `creation-source:creations` e lê a linha de controle `FOR SHARE`, como os gravadores;
  - se a fotografia e a trava discordam, a fonte mudou no meio do pedido: 503 da pausa, com o
    `retry-after`.
  Feito na junção com a V7a: em `canonical`, os dois acessos conferem o registro da ativação com a
  mesma função da régua dos transportes (`assertCreationSourceActivation`, exportada do
  `creation-source-gate.ts`): o V2 íntegro pelo leitor versionado, com o vínculo ao corte ativado,
  e `after.mode`, `version` e `operationId` iguais aos da linha de controle; senão, conflito. Em
  `legacy` e `frozen` nenhum registro é lido. Na fotografia, um conflito relê a linha de controle
  uma vez, como a régua: igual, o conflito fica; mudou, vale o estado novo (`legacy` e `frozen` são
  o V1; `canonical` confere de novo). Sem a linha, ou com ela inválida, a fotografia segue no V1.
- **As travas (o que vale de fato; corrigido na revisão).** O Pensa toma `ai-usage` da conta de
  quem pede → a linha do projeto (`FOR UPDATE`, na carga) → `creation-quota` do perfil → a fonte
  (compartilhada) → o item (só no canônico, como a reserva nativa) → a linha da criação
  (`FOR UPDATE`). O lote só acrescentou a fonte e o item, os dois depois de `creation-quota`, como
  nos gravadores. Não acrescentou `members-account` nem `learner-profile`. Com quem apaga:
  - a purga da conta toma `members-account` e `ai-usage` da conta e dos pagadores do Pensa antes de
    tudo. Ela encontra o Pensa em `ai-usage`, sem ciclo;
  - a exclusão da criança, em cada etapa, toma `members-account` e `ai-usage` só da conta criadora
    do registro canônico e das contas que pagam operações abertas do Pensa; depois
    `learner-profile` e `creation-quota`; e, na etapa do Pensa, as linhas dos projetos
    (`FOR UPDATE`). Quando a conta de quem pede está nessa lista (com uma restauração em espera,
    por exemplo), as duas se encontram em `ai-usage`, sem ciclo. Quando não está (uma cópia sem
    operação aberta e sem registro canônico), o Pensa segura a linha do projeto e espera
    `creation-quota`, e a etapa do Pensa da exclusão segura `creation-quota` e espera a linha do
    projeto. É um ciclo antigo, de antes deste lote: a carga trava o projeto antes da cota desde
    sempre. O PostgreSQL desfaz um dos dois (40P01). A correção é na exclusão da criança
    (`learner-removal-peer.repository.ts`, frente Família), por exemplo travando `ai-usage` da
    conta dona de cada projeto do perfil antes de `creation-quota`.
- **O gravador canônico** (`canonical-pensa-game-writer.ts`). Roda dentro da transação do Pensa.
  O caminho do store (`CreationSqlStore`, NativeFree) não serve, por três motivos:
  1. no canônico, o Estúdio não tem caminho de revisão sem selo: o commit exige objetos
     registrados, e só o selado e o numerado registram. A cópia do Pensa é sem selo;
  2. o escopo do sujeito exige o contexto do Auth (o ator da sessão, a janela de 2 s e a licença
     para reservar). O Pensa não recebe esse contexto, e a licença mudaria o legado;
  3. o store abre a própria transação e toma `members-account` primeiro: partiria a restauração
     atômica (revisão, progresso e jogo) e inverteria as travas.
  O resto vem das funções do store: `trackCanonicalNumberedReservation` (os objetos novos),
  `assertCanonicalCreationObjectsPromotable`, a cota por `usageWith` com a seleção canônica e
  `retireCanonicalCreationReferences` (os objetos substituídos). Só duas escritas em
  `learning_creations` são à mão, com o motivo no código: a reserva (só
  `last_reserved_revision`, como o V1) e a publicação (as colunas da restauração do V1).
  Revisão do lote:
  - a revisão da restauração no canônico é `max(reservada, viva, pendente) + 1` (a V4 copia os
    contadores como estão, e `reservada + 1` poderia ser a chave da revisão viva). A reserva repete
    essa régua na condição do `UPDATE`;
  - a publicação só grava com a reserva ainda valendo (`last_reserved_revision >= R`), nada pendente
    e a revisão viva igual à base (defesa em profundidade); fora disso, o conflito de sempre;
  - os destinos canônicos nunca entram em `pensa_deletion_jobs` (o abort, os conflitos, o
    cancelamento e a exclusão do projeto). A reserva já os registrou para a retirada canônica, que
    confere as referências vivas antes de apagar.
- **A autoridade.** A mesma do V1: o `PensaActor` assinado pelo BFF (HMAC). Mais os fatos do banco,
  sob `creation-quota`: a cerca da conta, o namespace adulto aberto, o registro canônico da criança
  vivo e do mesmo criador (ou, sem registro, sem `learner_profile_erasure_fences`) e
  `assertCanonicalCreationProvenance`. Sem licença nova e sem piso de formato novo.
- **As cópias guardadas.** Ficam na pasta do Pensa (`creations/<perfil>/pensa/<projeto>/checkpoints/`),
  fora do índice das criações, em qualquer modo. A cópia de antes da ativação é restaurada copiando
  da pasta do Pensa para os endereços canônicos da revisão reservada. Os bytes do V1 e da pasta do
  Pensa nunca mudam. Uma restauração preparada de um lado da ativação e confirmada do outro falha
  como "o projeto mudou durante a cópia", e o Pensa começa outra.
- **Apagamento (conferido).** A exclusão da criança e a purga da conta (V2) apagam as linhas
  canônicas e agendam as pastas canônicas (`eraseCanonicalSubjectCreationsOn`). `erasePensaOn`,
  `deleteData` e a purga apagam as cópias guardadas e agendam a pasta do Pensa; a varredura de
  `creations/<perfil>/` leva os bytes delas. Os destinos de uma restauração canônica moram na pasta
  canônica do sujeito.

#### O que foi feito

- `pensa-creation-source.ts`: o leitor do modo, a conferência sob a trava, o armazenamento do jogo
  (`pensaCreationStore`), o sujeito (`pensaCreationIdentity`) e a leitura de uma criação viva.
- `pensa-project.repository.ts`: a carga lê o jogo pela fonte e guarda o modo da fotografia
  (`creationSourceMode`); as missões e as artes conferem o modo sob a trava antes da primeira
  leitura travada.
- `pensa-checkpoints.repository.ts`: a cópia e a restauração pela fonte. Em `frozen`, o 503 no ponto
  em que o gatilho 0219 recusaria. Em `canonical`, o gravador canônico.
- `canonical-pensa-game-writer.ts`: os endereços canônicos, a trava do item, a autoridade, a reserva,
  a conferência antes de publicar, a cota e a publicação com a retirada.
- `pensa-canonical-creations.reader.ts` e `pensa-team.repository.ts`: em `canonical`, o contexto da
  IA, as listas de Pinta e Molda, o jogo (`projectCreationDownload` com os endereços canônicos) e a
  baixa da arte entregue. Revisão: com o criador no filtro
  (`creator_account_snapshot_id` = a conta do sujeito, a mesma condição de `pensaCreationWhere`);
  um perfil de origem escolar assumido em casa (criador nulo) não mostra nada, como no V1.
- Sem migration. Nada mudou no member-shell, no gateway nem no Pensa (o app).

#### Por que `legacy` não muda (e a única mudança, do errado para o certo)

- As consultas do V1 são as mesmas, com as mesmas condições e a mesma ordem. As escritas do V1
  também (o `UPDATE` da reserva e o da publicação).
- **A mudança (decisão da revisão):** as chaves do jogo no V1 levam o público. Para a criança nada
  muda. Para o adulto, a cópia e a restauração usam `creations/adult/<conta>/...` (o arquivo
  principal e as partes) em vez de `creations/<conta>/...`. Os leitores do V1 seguem o
  `storage_ref`, então as linhas novas funcionam.
- O que entra em `legacy`, sem efeito na resposta:
  - a carga lê a linha de controle (uma leitura curta, sem trava);
  - a cópia, a restauração, as missões e as artes tomam a trava compartilhada da fonte e leem a
    linha de controle `FOR SHARE` (o gatilho 0219 já tomava a mesma trava na escrita);
  - as leituras travadas do jogo ganham `limit 1` (a chave é única);
  - a restauração recusa um destino canônico (só acontece se ela foi preparada em `canonical`).
- As suítes `pensa-native-*` de antes não mudaram e seguem no CI.

#### Limites legados conhecidos (para uma correção à parte)

- **O adulto (corrigido na revisão, com uma pendência).** A cópia e a restauração do V1 montavam
  as chaves do jogo sem o `adult/`: as partes (a cópia falhava com `COPY_NOT_CONFIRMED`) e também o
  arquivo principal da restauração, gravado fora de `creations/adult/<conta>/`. Agora as duas levam
  o público. **Pendência (bloqueia a V7b):** as linhas V1 de jogos adultos do Pensa já restauradas
  antes desta correção têm o `storage_ref` fora do prefixo do adulto. A importação da V4 não as
  mapeia (`key_unmappable`), então o jogo do adulto sumiria depois da ativação. Elas precisam de um
  mapeamento na importação (a frente da importação) antes da V7b.
- **O jogo selado não ganha cópia.** O Estúdio grava selado sempre que o navegador sabe calcular o
  hash, e o Pensa recusa copiar um jogo selado ("O Pensa ainda não pode copiar esta revisão do
  Estúdio."). Na prática, a cópia e a restauração só servem aos jogos sem selo, nos dois modos. A
  carga e as missões servem aos dois tipos.
- **O jogo selado no contexto da equipe.** O contexto pede o bilhete do jogo sem a opção de leitor
  selado (`studioRead`), e a projeção recusa um jogo selado (`STUDIO_STORAGE_PROTOCOL_REQUIRED`): o
  contexto falha, nos dois modos. Passar a opção não basta: o BFF (`inspectPensaGame`) lê só o
  documento inteiro do projeto e não monta o envelope selado com as partes. A correção precisa do
  leitor selado no BFF; fica para um lote próprio.

#### Testes

- Members: `pensa-canonical-game` (24, unidade, com a transação falsa: o leitor do modo nos dois
  acessos, o registro da ativação em `canonical` (o íntegro passa; o ausente, o adulterado, o de
  outra ativação e o corte desativado recusam), a releitura da fotografia, o 503 quando a fonte
  muda, o V1 e o canônico pela fonte, os endereços com o público (o
  adulto corrigido no V1), a trava do item, a autoridade, a revisão nova acima da viva, a limpeza
  sem destinos canônicos, a reserva e a publicação com as condições da troca, a conferência antes
  de publicar, a retirada, a cota e o contexto canônico filtrando o criador). Também passaram
  `pensa-team-staff-preview` (7), `pensa-immutable-records` (3) e `learner-removal-coverage` (1).
- **No Postgres real (escritos, rodam no CI):** `pensa-native-canonical-game` (11; as 7 primeiras
  passaram no CI focado):
  - `frozen` pelo freeze de verdade: a restauração em espera e a nova recebem a pausa sem gravar, o
    abort segue, e a carga, a missão e a cópia leem o V1;
  - `canonical` pela `withCreationSourceMode`: a restauração preparada antes da ativação falha como
    conflito; a carga, as missões e a cópia leem o canônico; a cópia de antes e a de depois da
    ativação restauram com a revisão, a reserva, a impressão digital, o registro dos objetos novos
    e a retirada dos substituídos, e o trabalhador canônico de verdade retira as revisões velhas e
    nunca a viva; o V1 e a cópia de antes ficam iguais;
  - o jogo guardado pela primeira vez depois da ativação: a carga, o contexto da equipe (as listas,
    o bilhete do jogo nos endereços canônicos), a missão, a cópia e a restauração;
  - a restauração disputando com a exclusão da criança e com a purga da conta, nas duas ordens: sem
    deadlock; com a restauração primeiro, ela confirma e é apagada junto; com o apagamento
    primeiro, ela é recusada (`PROJECT_GONE` na purga; na exclusão, `CREATION_NOT_SAVED` ou
    `PROJECT_GONE`, conforme a etapa);
  - revisão: os contadores copiados como estão (a revisão nova nunca é a viva, o abort não põe nada
    canônico na limpeza do Pensa), e o leitor e o gravador nativos de verdade aceitam a linha
    restaurada (uma escrita selada por cima);
  - revisão: uma escrita nativa selada entre a reserva e a confirmação da restauração nunca se perde;
  - revisão: a fonte que muda entre a carga e a trava dá a pausa (desde a junção com a V7a, a
    mudança é o freeze de verdade, uma transação só, enquanto a cópia espera a cota; a fixture só
    tira a fonte de `canonical` pela desativação); o registro canônico da criança apagado ou de
    outro criador recusa a restauração, e o vivo passa pelo ramo principal;
  - revisão: o adulto, com a cópia e a restauração com partes no V1 em `creations/adult/`, o
    prefixo do adulto no canônico e o namespace encerrado recusando o gravador.

#### Riscos em aberto para a V7b

- **Bloqueante:** os jogos adultos do Pensa restaurados no V1 antes da correção das chaves precisam
  de um mapeamento na importação da V4 (ver "Limites legados conhecidos").
- O ciclo antigo de travas entre o Pensa (a cópia sem operação aberta) e a exclusão da criança
  segue até a correção na frente Família (ver "As travas").
- Resolvido na junção com a V7a: o leitor do modo do Pensa confere o registro da ativação, e as
  provas de banco entram em `canonical` pela ativação de verdade da fixture (o freeze, o corte, o
  selo e a ativação, com os pulos aceitos pela raiz da prévia). Como a fotografia da carga do
  projeto também confere o registro, um registro da ativação adulterado agora recusa a carga, e
  com ela a exclusão da criança e as purgas que carregam projetos do Pensa (o mesmo conflito da
  régua dos transportes).
- O Pensa grava num item importado com proveniência `history_import`. A prova da desativação conta
  isso como escrita nativa, como qualquer gravação do NativeFree depois da ativação.
- A restauração canônica não confere o piso de formato nem a licença (paridade com o V1). Uma versão
  antiga restaurada pode ter formato menor que o atual, como no V1.
- Uma restauração parada mais de 30 minutos entre a reserva e a confirmação perde os objetos para a
  retirada canônica e falha como conflito; o Pensa começa outra.
- O BFF do Pensa copia para o destino que o Members devolve, sem conferir o formato da chave. Os
  endereços canônicos dependem só do Members (as funções fixas do core).

### Virada, lote V7a: ativação (código) (na staging)

Publicado na staging em `02c8d813c4` (as migrations 0307 e 0308 aplicadas). Nada foi ativado: a
fonte segue em `legacy` até a V7b.

#### Nota de desenho

- **O que é.** O código que a virada da staging (V7b, uma operação) precisa antes de alguém
  ativar a fonte canônica. Depois do V7a, a sequência inteira roda num banco descartável, com o
  código de verdade: inventory, qualify (V3), precopy, freeze, capture, classify, import (V4),
  seal e activate. A volta antes de qualquer escrita nativa também: deactivate, abort e unfreeze.
  Nada ativa em nenhum ambiente real no V7a.
- **O registro da ativação (V2).** `creation-source-operation-v2`, numa operação `canonical/2` de
  `creation_source_operations`. Leva o comando (`activate`), a auditoria, o manifesto ativado e a
  prova que a transação conferiu no SQL: o recibo da drenagem, as raízes das importações, dos
  objetos e da retirada (sempre vazia), os pulados do selo, a aceitação dos pulados ativos (só a
  raiz da lista aceita, ou nada), as linhas importadas, as apagadas por um apagamento legítimo e a
  linha de base nativa (a projeção, os totais e o hash). A lista da linha de base, por sujeito,
  fica na coluna `native_baseline` da mesma operação, fora do registro. O freeze segue no registro
  V1, byte a byte.
- **O leitor versionado.** `readVersionedCreationSourceOperation` lê a linha uma vez (sem a coluna
  da linha de base). `frozen/1`: o registro V1 do freeze. `canonical/2`: o hash, o esquema e a
  correlação com a linha, e num comando só o corte `activated` com a mesma visão e o recibo
  `activate` do corte. Outro modo ou versão: conflito. Ele vale em `readCreationSourceState` (e
  assim no `DrizzleCreationSourceModeReader`, no gravador da aula da escola e na régua do tablet) e
  em `assertCanonicalCreationSource`. A dica adiantada (`DrizzleCreationSourceGateReader`) segue só
  com a linha de controle: quem grava confere de novo sob a trava. O leitor do modo lê a linha de
  controle, o registro e o elo do corte numa só foto (REPEATABLE READ). A régua em snapshot dentro
  de uma transação READ COMMITTED relê a linha de controle uma vez quando o elo falta: se ela
  mudou (uma desativação cometeu no meio), vale o estado novo, e a pausa recusa como pausa.
- **A CHECK e as guardas (0307 e 0308).** A CHECK das operações aceita `canonical/2` (com a linha
  de base) e segue com `frozen/1` (sem ela). O livro das operações só cresce. Uma operação
  `canonical/2` só nasce na transação que grava o recibo `activate` do corte, ativa o corte e vira
  a linha de controle. A linha de controle só fica em `canonical` numa ativação cujo corte segue
  `activated` e cujo recibo `activate` é a transição mais recente do corte. Sair de `canonical`
  (para a pausa ou para o legado) só com a desativação daquela ativação na mesma transação: um
  UPDATE direto recusa. A renovação do vínculo não muda e só sai na cascata do vínculo.
- **O CAS da ativação.** Trava exclusiva da fonte, sem esperar na fila e sem trava de conta ou
  cota depois dela. Confere de novo: a fonte pausada pelo freeze do corte; o corte selado na
  revisão e no manifesto do comando; a folga da drenagem (20 min desde o freeze, acima do prazo de
  600 s das URLs de envio); toda chave de sujeito ativo com commit, pelo hash do item atual;
  nenhuma admissão sem commit; os objetos medidos e iguais (gzip, JSON e bytes); as linhas
  importadas iguais ao livro e nenhuma fora deste corte; o V1 igual desde o selo; nenhum sujeito
  pulado ativo com histórico V1 sem a aceitação expressa; as raízes da prévia. A chave do livro do
  selo e a do sujeito fechado (apagado ou cercado) ficam fora das contas de admissão, commit e
  objetos. Qualquer diferença recusa sem gravar nada.
- **Os pulados ativos com histórico (revisão).** Um sujeito pulado que não está cercado nem
  apagado e tem linhas V1 perderia o V1 na tela e não salvaria mais (o qualify recusa sujeito com
  histórico). A ativação recusa enquanto houver algum (`active_skipped_subjects`). Só passa com
  `acceptedSkipsRoot` no comando, igual à raiz da lista da prévia, e a prova guarda a aceitação.
  Na staging, o operador aceita pelo CLI com a segunda palavra. **Em produção cada um é resolvido
  antes (ancorado, juntado ou fechado); nunca aceito.**
- **A desativação.** De `canonical` de volta à pausa do mesmo freeze, só com a prova SQL de
  nenhuma escrita nativa desde a ativação. A impressão nativa de cada sujeito de família e adulto
  cobre todas as tabelas canônicas nativas: as seis da importação (a projeção fixa versionada), os
  objetos do Molda e da aula e as intenções numeradas e da aula, por colunas fixas (uma coluna
  acrescentada depois não muda o hash). Ela precisa ser igual à linha de base da ativação, sujeito
  a sujeito, sem sujeito novo. Toda linha importada igual ao livro e nada sumido fora de um
  apagamento legítimo (`erasedDuringFreeze` conta à parte). O sujeito fechado agora (apagado ou
  cercado) fica fora dos dois lados, e o que sumiu da linha de base só passa se estiver fechado.
  Não há comparação por horário. O corte volta de `activated` para `manifest_sealed`, e o livro
  `creation_source_deactivations` guarda a prova. Senão: "depois de escrita nativa, só para
  frente". O perfil da escola (criador nulo) grava nativo em qualquer modo e fica fora. A fila de
  retirada do Molda e as intenções entram na impressão: uma linha anterior à ativação que a fila
  ou a limpeza tire depois dela recusa a volta (o lado seguro: só para frente).
- **O selo (decisão).** Exige zero chave pendente só entre os sujeitos ativos. O item de sujeito
  pulado entra no livro `creation_source_cut_skips` com o motivo da régua da importação (cercado,
  apagado, escola, origem em conflito, o mesmo UUID, nativo canônico ou sem a origem `creations`;
  este cobre os não ancorados do lote V3: os fatos do Auth ausentes ou em conflito, o limite do
  inventário e o arquivado quando a política manda). A raiz dos pulados entra no hash do
  manifesto. Uma chave pendente de sujeito ativo recusa o selo. A chave que sumiu ou mudou de um
  sujeito fechado durante a pausa (um apagamento legítimo) fica como pulada, não como conflito. O
  motivo fino do lote V3 fica no arquivo do resultado do qualify.
- **A renovação (decisão).** Num freeze novo depois de uma volta ao legado, a chave cujo V1 mudou
  ganha uma decisão nova. O vínculo antigo fica imutável; `creation_subject_binding_renewals`
  registra a decisão e o hash novos, o vínculo anterior, a volta e o freeze. Mesmo sujeito e
  criador sempre. O vínculo efetivo é a renovação mais nova. Sai em cascata com o vínculo (o
  apagamento e a purga apagam o vínculo); o DELETE direto recusa.
- **O CLI fica no processo, pelo serviço (desvio do plano).** O plano previa rotas de admin para
  os passos. O CLI roda dentro do contêiner do `members`, pelo `CreationSourceCutService`, com a
  autoridade da janela do Auth (o operador e a sessão dele) e as mesmas transações e travas do
  serviço. Rotas de admin abririam uma superfície nova no gateway para um conjunto de passos que
  rodam poucas vezes, por uma pessoa, com arquivos de prévia que levam ids e não podem ir para a
  tela; e o selo e a ativação precisam da trava exclusiva da fonte sem o salto de rede no meio da
  janela de 2 s. O caminho do CLI é o único que muda a fonte.

#### O que foi feito

- **Core.** O manifesto selado aceita `skipped` (os pulados, com a raiz); o selo leva os pulados
  da prévia (`expectedSkips`); o comando `deactivate` entra nos recibos do corte; o comando
  `activate` aceita `acceptedSkipsRoot`.
- **Members.** O registro V2 com a prova, o leitor versionado nos três lugares, o selo com os
  pulados (`creation-source-cut-skips.ts`, a régua em `creation-history-import-skips.ts`), a
  renovação (`bindReviewedLearningCreation` e o retrato do corte pelo vínculo efetivo; a
  classificação decide de novo a chave cuja cabeça é de outro hash), o repositório da ativação
  (`creation-source-activation.repository.ts`) e o serviço do corte com `seal`, `activate` e
  `deactivate`.
- **CLI.** `seal` (`SELAR`), `activate` (`ATIVAR`) e `deactivate` (`DESATIVAR`), no molde dos passos
  do lote V4: prévia e aplicação, as fontes explícitas, `--expect-environment`, `--actor`,
  `--operacao`, a palavra digitada e os ids só nos arquivos. A aplicação manda o que a prévia
  guardou (os pulados do selo com a revisão e a cadeia do corte, o comando da ativação) e o Members
  confere de novo. A tela do `activate` mostra os pulados ativos por motivo; aceitar exige
  `--aceitar-pulados ACEITAR-PULADOS` no `--aplicar`, e manda a raiz da lista da prévia.
- **O suporte lê o grafo canônico do Pinta.** A sessão de suporte é de impersonação, e o Auth não
  a aceita como sessão própria do aluno. Como a porta V1, o BFF manda `support: true` só nas
  leituras e só para a sessão de suporte; o Members aceita a marca só no inventário, no item e no
  estado da unidade, lê a identidade canônica pela âncora do sujeito e lê numa transação só de
  leitura, com a fonte em `canonical`. O perfil da escola (âncora sem conta criadora) e o sujeito
  cercado ou excluído recusam. Escrita com a marca recusa (400); sem o leitor montado, 403.
- **A ancoragem (lote V3) conta só os cortes do freeze atual.** Numa virada de verdade nada muda
  (a volta exige todo corte do freeze abortado); um corte de outro freeze não fecha a ancoragem.
- **O inventário** ganha o aviso dos sujeitos ativos com histórico V1 que a importação pula: sem a
  origem `creations`, em conflito, com o mesmo UUID ou já nativos no canônico.
- **O trabalhador dos bytes.** O Members monta a rota privada
  `/members/internal/creation-source-cut/objects/{claim,measure}` (só o token interno e o
  consumidor member-shell; o gateway público não a tem, e um teste da borda prova). A entrada do
  trabalhador fica no member-shell (`creation-history-copy-run.ts`): uma passada de
  `copyCreationHistoryImportObjects`. Ela roda no contêiner do community-kids (ou do community),
  que já tem o R2 das criações e o código do member-shell. O Members não tem o R2 e os apps não
  têm o token interno do Members: o operador (`scripts/criacoes/copiar-bytes.ts`) lê o endereço
  privado e o token pela CLI do Railway e os passa pela entrada do `railway ssh`. Nenhuma variável
  nova; o trabalhador aceita só `http://<serviço>.railway.internal:<porta>` e devolve contagens.
- **O Pensa.** O jogo do Pensa é uma criação V1 do Estúdio (`pensa-<id>`). A restauração grava no
  V1 (recusada em `canonical`) e a cópia, a carga do projeto e as missões leem o V1 (velho em
  `canonical`). A frente V6b (outra frente, em paralelo) leva o Pensa ao canônico, com a
  restauração. O V7a não mexe no Pensa. A V7b exige a V6b publicada.

#### Migrations

- Members `0307_creation_source_activation` (gerada pelo drizzle-kit, de novo na revisão): a CHECK
  das operações (`frozen/1` sem a linha de base ou `canonical/2` com ela), a coluna
  `native_baseline`, o `deactivate` no recibo do corte e os três livros
  (`creation_source_cut_skips`, `creation_source_deactivations` e
  `creation_subject_binding_renewals`, este com a chave do vínculo em cascata).
- Members `0308_creation_source_activation_guards` (custom, recriada pelo `--custom` e editada na
  revisão): as três funções do corte (o resto é a 0233/0306 byte a byte), os livros só crescendo,
  a guarda da operação `canonical/2`, a da linha de controle (em `canonical` e ao sair dele), a dos
  pulados, a da desativação, a da renovação e o DELETE da renovação só na cascata.
- Nenhuma das duas foi publicada; a `origin/staging` segue na 0306.

#### Testes

- Core: `creation-source-cut` (9).
- Members: `creation-source-activation-records` (4), `creation-source-activation-migrations` (5),
  `creation-source-writer-guards` (17), `criacoes-corte-cli` (17), `criacoes-corte-activation-steps`
  (4), `canonical-pinta-support-read` (3: as escritas com a marca recusam com corpos válidos, que
  sem a marca chegam ao serviço), `creation-source-cut-objects-routes` (3: a rota montada no
  servidor), `learner-removal-coverage` (1), `creation-cut-inventory` (3), `migrations-journal` (3),
  `creation-history-import-migrations` (7).
- Member-shell: `canonical-pinta-causal-door` (7: a sessão própria nunca manda a marca),
  `creation-history-copy-run` (3), `creation-history-import-files` (4), `canonical-lesson-drafts`
  (13: o teste da pausa espera pelo estado, não por 30 ms fixos).
- API gateway: `creation-source-cut-objects-config` (1). Raiz: `scripts/criacoes/copiar-bytes`
  (2; o CI passa a rodar `scripts/criacoes`).
- **No Postgres real (escritos, rodam no CI):** `creation-source-activation` (8): a sequência
  inteira (a recusa sem aceitar os pulados ativos e com uma raiz errada, a aceitação gravada na
  prova, os leitores em `canonical`, a leitura de suporte, a desativação e a volta); a régua com a
  desativação cometendo no meio de uma leitura READ COMMITTED; a leitura de suporte do perfil
  cercado; a recusa da desativação depois de uma escrita nativa com o criador explícito e depois de
  uma intenção nativa; as recusas da ativação (V1 mudado depois do selo, linha importada mudada e
  sumida, arquivo diferente e sem recibo, chave sem commit, linha fora do corte); um apagamento
  entre a captura e o selo e outro entre a admissão e o commit; a renovação (com os UPDATEs diretos
  da linha de controle, o DELETE da renovação recusados e a cascata do vínculo).
- **A fixture `creation-source-mode-fixture.ts`** entra em `canonical` pela ativação de verdade e
  sai pela desativação, o abort e a volta; depois de escrita nativa, a fonte fica em `canonical`.
  Reorganizadas por isso: três provas do U1b em `learning-canonical-creations` e a última de
  `cross-domain-generation-anchor` e de `creation-subject-anchoring` rodam num banco próprio; a
  volta depois da escrita nativa de `canonical-creation-transports` virou a prova do "só para
  frente"; a janela canônica no meio do corte de `creation-history-import` virou a conferência da
  linha canônica; os crons de `legacy-creation-erasure` saem de `canonical` pela desativação.
- O perfil da escola não tem linha V1 (a 0285 recusa), então não entra em corte nenhum; o canário
  em `canonical` é a prova de `school-origin-lesson-creations`.

#### Roteiro do operador para a V7b (staging)

- **Antes de tudo (portões, cada um bloqueia a V7b):**
  1. ~~A frente V6b (o Pensa no canônico, com a restauração) publicada na staging.~~ Feito: na
     staging em `02c8d813c4`.
  2. A migração das famílias legadas da frente Família (item 2): a família sem `family_accounts`,
     sem responsáveis e com `custodyKind` nulo, com criança canônica, não termina a exclusão.
  3. O recarregamento forçado das abas (portão a). As abertas antes da V6 não têm a porta dos
     clientes, e o Pinta causal precisa da fonte da página. Não há mecanismo no member-shell, no
     Kids nem no Família. Na staging: avisar a equipe e recarregar as abas à mão depois da
     ativação. Em produção é bloqueio: um mecanismo de verdade (sinal do servidor que pede o
     recarregamento) antes de qualquer virada.
  4. Os sujeitos pulados com histórico (portão b). Antes da V7b, o `inventory` conta "Sujeitos
     ativos com histórico V1 que a importação pula"; cada um é ancorado (qualify), juntado ou
     fechado. A prévia do `seal` lista todos com o motivo, e a prévia do `activate` conta os que
     ainda bloqueiam. Na staging, o que sobrar pode ser aceito por escrito
     (`--aceitar-pulados ACEITAR-PULADOS`). Em produção, nunca: cada um resolvido antes.
  5. Medir o selo e a ativação dentro da janela da autoridade (portão c): os dois varrem a fonte
     inteira em 2 s. Rodar a prévia do `seal` e do `activate` na staging e anotar o tempo. Se não
     cabe, o desenho precisa mudar antes de produção.
  6. O trabalhador dos bytes, até não sobrar objeto planejado (abaixo).
  7. As linhas V1 de jogos adultos do Pensa restauradas fora de `creations/adult/<conta>/` (antes
     da correção do V6b) ganham um mapeamento na importação. Sem ele, a importação as pula como
     `key_unmappable` e o jogo do adulto some do canônico (ver o lote V6b). Código no lote V7a2
     (abaixo); fecha quando o lote V7a2 estiver na staging.
- **Deploy do members durante a virada.** O `db:migrate` do preDeploy roda sem `lock_timeout`.
  A 0307 pede ACCESS EXCLUSIVE em `creation_source_operations` e `creation_source_cut_operations`,
  e enquanto ela espera, toda inserção nas tabelas canônicas espera junto. Não publicar o members
  com um comando do corte ou o `inventory` rodando (revisão das migrations da V7a).
- **O trabalhador dos bytes, passo a passo.** Pré-requisitos: Bun, a CLI do Railway logada e a
  chave SSH cadastrada (os mesmos de `scripts/cursos`).
  1. Depois de cada `precopy` aplicado:
     `bun scripts/criacoes/copiar-bytes.ts --ambiente staging --confirmar COPIAR-BYTES`
     (opcional `--servico community`, `--lote 50`, `--paginas 200`).
  2. O operador lê `RAILWAY_PRIVATE_DOMAIN`, `PORT` e `INTERNAL_API_TOKEN` do `members` pela CLI
     (só na memória), empacota a entrada do member-shell e a roda no community-kids. Lá dentro, a
     entrada confere o ambiente, o serviço e o R2 das criações, e fala com o Members só pelo
     endereço privado.
  3. A saída são contagens: `measured`, `replayed`, `missing`, `conflicts`, `failed` e
     `unavailable`. Repetir até `measured` e `failed` voltarem zero. `missing` (o objeto V1 não
     existe) e `conflicts` (o destino já tem outros bytes) ficam sem recibo e bloqueiam a chave:
     investigar antes do selo. `unavailable` é o Members fora do alcance: conferir a rede privada.
  4. O `status` do corte e a prévia do `activate` (`objects_unmeasured` e `objects_unequal` em zero)
     confirmam.
- **O caminho principal: a página "Virada das criações" do Admin (lote V7b-admin).** Configuração,
  Transição, aba "Virada das criações" (`/admin/virada-das-criacoes`), só superadmin e admin. A
  sessão da administradora vai sozinha pelo Gateway (o Members confere a sessão viva no Auth em
  cada passo), sem colar id de sessão. A página mostra o estado, o inventário e um cartão por passo,
  na ordem abaixo: "Ver prévia" (só contagens), a palavra do passo e "Aplicar". Os passos que mudam
  a fonte (pausar, ativar, desativar, abortar e voltar) pedem login recente: se a página pedir,
  confirme a identidade (senha ou código por e-mail) e aplique de novo. Um passo longo que não
  terminou (ancorar, pré-copiar, classificar, importar) pede para aplicar de novo: continua de onde
  parou. Todos os passos da página usam a mesma rodada; depois de uma desativação, "Começar uma
  rodada nova". O trabalhador dos bytes segue fora da página (o passo a passo acima), e a página
  mostra os arquivos planejados e medidos.
- **O CLI fica como reserva.** Se a página não estiver disponível, os mesmos passos rodam pelo CLI
  (o mesmo executor e as mesmas palavras), como abaixo.
- **Como rodar cada passo no serviço `members` da staging (reserva).** A imagem não leva `scripts/`.
  Empacotar o CLI num arquivo só:
  `bun build packages/members/scripts/criacoes-corte.ts --target bun --outfile criacoes-corte.mjs`.
  Mandar pelo `railway ssh` do serviço `members` (o padrão de `scripts/cursos/lib/railway.ts`: o
  arquivo em base64 pela entrada padrão, gravado num diretório temporário com `0600`) e rodar lá
  dentro com `bun`. `DATABASE_URL`, `AUTH_BASE_URL` e `AUTH_INTERNAL_TOKEN` já existem no serviço;
  a sessão do operador vai em `CRIACOES_CORTE_SESSAO`, nunca no argumento. Toda chamada com
  `--expect-environment staging` (confere `RAILWAY_ENVIRONMENT_NAME`). Os arquivos de prévia e de
  resultado ficam no contêiner: trazer de volta por um `railway ssh ... cat <arquivo>` redirecionado
  para um arquivo local (os ids nunca vão para a tela).
- **A ordem** (a mesma na página e no CLI). No CLI, uma `--operacao` (UUID) por rodada; cada passo
  com `--previa` e depois `--aplicar` com a palavra:
  1. `inventory` (sem bloqueio; os avisos lidos e resolvidos);
  2. `qualify` (`ANCORAR`);
  3. `precopy` (`PRECOPIAR`) com o legado vivo, e o trabalhador dos bytes;
  4. `freeze` (`CONGELAR`): a partir daqui o V1 só lê; os clientes guardam na fila local;
  5. `capture` (`CAPTURAR`), `classify` (`CLASSIFICAR`);
  6. `precopy` de novo (o delta) e o trabalhador; `import` (`IMPORTAR`) até não sobrar
     `objects_pending` nem `failed`;
  7. `seal` (`SELAR`): ler a lista dos pulados no arquivo da prévia antes de aplicar; a aplicação
     sela o estado do corte que a prévia viu (se o corte andou, refazer a prévia);
  8. esperar a folga da drenagem (20 min desde o freeze; a prévia do `activate` mostra
     `drain_pending` e a hora);
  9. `activate` (`ATIVAR`): a prévia mostra os bloqueios; aplicar só com zero (na staging, os
     pulados ativos podem ser aceitos com a segunda palavra; em produção, nunca).
- **A fumaça (logo depois da ativação).**
  - Contagens e bytes iguais: `status` do corte e o `inventory` (as linhas importadas por tabela, os
    objetos medidos) contra o V1.
  - sha256 por amostra: para algumas chaves de cada ferramenta, baixar o V1 e o canônico do R2 e
    comparar o sha256 do gzip com o recibo.
  - Navegador: uma criança e um adulto abrem Estúdio, Pinta (o grafo causal), Molda e um rascunho
    da aula, veem as obras de antes com o mesmo nome e revisão, salvam e reabrem. O suporte abre o
    Pinta de uma criança e só lê. Um rascunho selado importado abre.
  - O recarregamento das abas (portão 3), anunciado à equipe.
- **A volta (rollback).** Só antes de qualquer escrita nativa: `deactivate` (`DESATIVAR`; a prévia
  mostra a prova), depois `abort` (`ABORTAR`) e `unfreeze` (`VOLTAR`), que apaga a cópia importada;
  o V1 nunca muda. Depois de escrita nativa, só para frente: corrigir no canônico. Para ativar
  de novo depois de uma desativação, use uma `--operacao` nova. Nenhum UPDATE direto tira a fonte
  de `canonical`: a 0308 recusa sem a desativação na mesma transação.

#### A V7b feita na staging (08/12/2026)

- **Resultado.** A fonte das criações da staging está em `canonical` desde 21:23:49 UTC (18:23 de
  Brasília). O corte foi ativado na revisão 1100, com 546 chaves admitidas e confirmadas
  (`import_admission` e `import_commit`) e 1.708 arquivos medidos. O V1 ficou intacto, como prova.
- **Operação.** A usuária operou pela página "Virada das criações" (Admin › Transição › aba), na
  ordem: ancorar, pré-copiar, pausar (20:45:48 UTC), capturar, classificar, pré-copiar o que mudou,
  importar, selar e ativar. A cópia dos bytes rodou pelo `scripts/criacoes/copiar-bytes.ts` em
  passadas de `--lote 50 --paginas 2` (a passada padrão estoura os 8 minutos do contêiner).
- **O que deu errado e foi corrigido.**
  - O pausar voltou 403 duas vezes: o passo pede login de menos de 15 minutos, e o painel
    "Confirme a sua identidade" abria acima dos passos, fora da vista. Correção: o painel rola até
    ficar visível (2a4e81af15). Na prática, sair e entrar de novo antes de pausar e de ativar.
  - O aplicar da classificação voltou 413: o Members usava o teto padrão de 64 KB no aplicar da
    virada, e o selo da prévia leva o arquivo inteiro do passo. Correção: o aplicar ganhou o teto de
    4 MiB da rota e do gateway (2a4e81af15), publicado na staging por deploy manual
    (`railway redeploy --from-source`) com a fonte pausada.
- **Portões, na staging.** O portão 2 (famílias legadas) ficou com 18 de 20 perfis convertidos; as 2
  contas bloqueadas esperam a decisão da usuária e não mudam com a virada. O portão 7 não teve
  linha (nenhum jogo adulto do Pensa fora do lugar). O recarregamento das abas foi pedido à mão.
- **Depois.** A junção (lote M) foi ligada na staging em 09/12 (`PROFILE_MERGE_ENABLED=true` no
  Auth, com `INSTITUTIONS_BASE_URL` e `INSTITUTIONS_INTERNAL_TOKEN` como referências ao serviço
  institutions). Produção: nada; a virada da produção exige antes o recarregamento automático das
  abas abertas (portão a).

### Virada, lote V7a2: portões da V7b (na staging)

#### O jogo do Pensa do adulto fora do lugar (portão 7)

- **O problema.** Antes da correção do lote V6b (`pensaGameObjectKeys`), a restauração do Pensa do
  adulto no V1 gravava o arquivo principal e as partes em `creations/<conta>/studio/<jogo>/...`, sem
  o `adult/`, e publicava a linha com esse `storage_ref` (as partes na revisão da própria linha). A
  régua da importação recusava a chave (`key_unmappable`): a chave pulava, e depois da ativação o
  jogo sumiria do canônico.
- **O mapeamento (importação).** `misplacedPensaAdultGame`, em
  `creation-history-import-conversion.ts`, aceita só a forma exata: a linha do adulto
  (`audience='adult'`) da mesma conta do sujeito, o Estúdio, o item do jogo do Pensa
  (`pensa-<projeto sem hífens>`, o `pensaGameId`), sem recibo do Estúdio selado, o `storage_ref`
  igual à chave Kids da própria revisão (`creations/<conta>/studio/<jogo>/<revisão>.json.gz`) e toda
  parte `{hash, bytes, rev}` nessa revisão. A origem dos bytes é a chave fora do lugar; o destino é
  a chave canônica de sempre do adulto, pelas mesmas funções do core (a chave V1 que devia ter sido),
  e o `storage_ref` da linha canônica é esse destino. O trabalhador dos bytes copia da origem fora
  do lugar, como qualquer objeto. O nome do mapeamento (`pensa-adult-misplaced-v1`) entra no fecho
  do plano, que a pré-cópia, a admissão e o commit guardam; os outros fechos seguem byte a byte
  iguais. Qualquer outra forma segue `key_unmappable`.
- **A retirada.** A purga da conta já levava `creations/<conta>/` inteira. O apagamento das
  criações do adulto (a remoção adulta) agendava só
  `creations/adult/<conta>/`. Agora, antes de apagar as linhas V1, ele agenda a pasta exata de cada
  jogo fora do lugar (`creations/<conta>/studio/<jogo>/`) na limpeza do Pensa
  (`pensa_deletion_jobs`, escopo `pensa` do trabalhador, que apaga os prefixos dados), com um id
  determinístico por conta e jogo. Com uma linha Kids do mesmo UUID e do mesmo item (o perfil-padrão
  legado), nada é agendado: a pasta é dele também. O recibo do apagamento não muda (a política
  segue a mesma).
- **O que fica de fora.** Uma linha do adulto editada no Estúdio depois da restauração antiga (o
  principal já em `creations/adult/`) que reaproveite uma parte gravada fora do lugar: a chave da
  parte, derivada da linha, aponta para `creations/adult/` e os bytes não estão lá. O V1 de hoje
  também não abre essa parte; na importação, o trabalhador conta o objeto em `missing` e a chave
  fica bloqueada. Investigar caso a caso, se aparecer.

- **Correção do CI.** A pré-cópia gravava a coluna `tool` lendo o terceiro pedaço da chave quando o
  sujeito é adulto; a chave fora do lugar tem a forma Kids, então o banco recusava o enum. Agora a
  ferramenta sai da forma da própria chave (`creationHistoryImportSourceTool`).
- **Observabilidade.** `withPrivateLearningStorage` e `withCreationHistoryAuthority` guardam a falha
  original em `cause` ao trocá-la por "indisponível" (só no processo: a resposta HTTP leva o código
  e a mensagem de sempre). O Bun mostra a cadeia na falha de um teste.

#### O impasse (40P01) como falha de tente de novo

- A frente Família notou que `transientSqlFailure` não tinha o 40P01: um impasse virava
  `LEARNING_STORAGE_UNAVAILABLE`. No impasse o Postgres desfaz a transação inteira, e os pontos que
  chamam `transientSqlFailure` só convertem depois de a transação rejeitar e relançam um erro de
  indisponível (503): repetir é refazer o pedido do zero, como já acontece com o 55P03 e o 57014.
  Nenhum continua a transação nem repete no lugar. Entrou o 40P01.

#### Migrations

- Nenhuma.

#### Testes

- Members: `creation-history-import` (16: a forma aceita e cada recusa do mapeamento),
  `transient-sql-failure` (3), `creation-subject-erasure` (27), `legacy-creation-erasure` (8).
- **No Postgres real (escritos, rodam no CI):** `creation-history-import` (o jogo fora do lugar:
  a pré-cópia com a origem fora do lugar e o destino canônico do adulto, os bytes copiados, a
  admissão com os recibos e a linha canônica na chave do adulto) e `creation-subject-erasure` (a
  limpeza do Pensa agendada para o jogo fora do lugar; nada para o bem guardado nem para o item com
  linha Kids do mesmo UUID; repetir não agenda de novo).

### Virada, lote V7b-admin: a página "Virada das criações" (na staging)

A decisão (08/12/2026): a V7b é conduzida por uma página do Admin, não pelo CLI. A autoridade do
corte pede a sessão VIVA da administradora (`readCurrentStaffSession` no Auth); pelo CLI seria
preciso colar o id da sessão. Pela página, a sessão vai sozinha pelo Gateway. Era o plano original
("rotas de administração, nunca o banco direto").

#### O que foi feito

- **Members.** O executor dos passos saiu dos scripts para
  `src/application/creations/creation-cut-steps.ts` (o CLI e as rotas usam o mesmo, com as mesmas
  conferências e palavras). Rotas em `/members/admin/creation-source-cut`
  (`creation-source-cut-admin.routes.ts` e `CreationCutAdminService`): o inventário, o estado e
  a prévia e a aplicação de qualify, precopy, freeze, capture, classify, import, seal, activate,
  deactivate, abort e unfreeze.
  - O ator (usuário e sessão) sai só dos cabeçalhos do Gateway: a sessão própria e regular de
    superadmin ou admin. O corpo é estrito; um ator no corpo recusa.
  - A prévia volta como um selo opaco: o arquivo inteiro da prévia, com os ids, cifrado e
    autenticado (AES-256-GCM) com uma chave derivada do token interno do Members, preso ao passo, à
    administradora, ao ambiente e a 6 horas. A tela recebe só contagens. A aplicação abre o selo e o
    executor confere a prévia de novo contra o banco de agora (o passo, a rodada, o ambiente e a
    impressão do banco; o selo pelos pulados, a revisão e a cadeia; a ativação pelo comando).
  - A palavra de cada passo; a segunda palavra da ativação com pulados (`ACEITAR-PULADOS`, só na
    staging) e a da volta forçada (`FORCAR-VOLTA`). Pausar, ativar, desativar, abortar e voltar
    pedem login recente: 15 minutos pela hora do login que o Gateway repassa
    (`x-auth-session-auth-time`), a mesma régua do Auth para o responsável.
  - Os passos longos (pré-cópia, classificação, importação e ancoragem) têm 60 s por chamada; o
    relatório volta com `partial` e aplicar de novo continua (a mesma rodada é idempotente; a
    ancoragem retoma pelos lotes já aplicados, no selo).
  - Só na staging e no banco local (pelo `RAILWAY_ENVIRONMENT_NAME`); em produção a rota recusa até
    um lote próprio.
- **Gateway.** `creation-source-cut-admin-routes.ts`, importado no `gateway.config.ts`: só
  `TEAM_ADMIN_ROLES`, sessão ativa, limite por pessoa, auditoria nas escritas, 120 s de prazo e
  4 MiB no corpo da aplicação. A sessão do Kids não alcança (a política fecha `/admin/`). A rota
  privada dos bytes segue fora da borda.
- **Admin.** A aba "Virada das criações" em Configuração, Transição (só a administração, no menu e no
  gate do proxy): o estado e o inventário em texto, um cartão por passo com a prévia, a palavra, o
  resultado e o que vem depois, o cartão do trabalhador dos bytes com os arquivos planejados e
  medidos, e "Confirme a sua identidade" (senha ou código) pelo mesmo `POST /auth/session/step-up` do
  Família, com os tokens novos nos cookies do painel. O BFF refaz cada corpo por um esquema estrito.

#### Migrations

- Nenhuma.

#### Testes

- Members: `creation-cut-admin` (9: o ator só dos cabeçalhos, o ator forjado no corpo, o selo
  preso ao passo, à pessoa, ao ambiente e ao prazo, as palavras, o login recente, o ambiente),
  `criacoes-corte-cli` (17), `criacoes-corte-activation-steps` (4), `creation-subject-anchoring`
  (17), `creation-source-cut-objects-routes` (3).
- Gateway: `creation-source-cut-admin-routes-config` (2: só a administração, ausente do Kids, a rota
  dos bytes fora da borda), `creation-source-cut-objects-config` (1).
- Admin: `creation-cut-bff` (4), `creation-cut-ui` (3, happy-dom), `nav` (23).
- **No Postgres real (escrito, roda no CI):** `creation-cut-admin`: do legado à fonte virada só
  pelas rotas, com a prévia e a palavra em cada passo.

### Virada, lote V8: selar o V1 e tirar as travas (na staging)

Linha do plano: "Selar o V1 e tirar as travas: rotas V1 `CREATION_REOPEN_REQUIRED`; sai
`assertLegacyCreationProfileOrigin`, `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED` em casa,
`CREATION_HISTORY_UNAVAILABLE` do perfil da família no tablet; compactação canônica."

#### A regra deste lote

A produção fica em `legacy` por semanas depois da virada da staging, e este código chega lá na
próxima promoção. Então toda mudança vale só com a fonte em `canonical`, lida como os portões que
já existem. Em `legacy` e em `frozen` as respostas são as de hoje, byte a byte. As travas existiam
porque, antes da virada, o perfil que veio da escola e o perfil da família moravam em dois
armazenamentos que não podiam ser gravados juntos. Depois da ativação há um armazenamento por
sujeito, e as travas não fazem mais falta. Sem migration.

| O quê | `legacy` e `frozen` | `canonical` |
| --- | --- | --- |
| Escrita V1 (reservar, confirmar, apagar, o Estúdio selado, a paleta, o grafo do Pinta, os rascunhos da aula V1, o rascunho do adulto) | como hoje: grava em `legacy`; o 503 da pausa só na escrita de verdade em `frozen` | 409 `CREATION_REOPEN_REQUIRED` com `creationSource: 'canonical_subject'` antes de qualquer trabalho, também nos caminhos que respondiam sem gravar (base vencida, cota, partes, formato, conta encerrada) |
| Leitura V1 (lista, baixa, cabeças, grafo do Pinta) | como hoje | como hoje (as tabelas V1 ficam só de leitura); a lista e a baixa seguem dizendo a fonte (V6) |
| Perfil de origem da escola no V1 (`assertLegacyCreationProfileOrigin`) | `CREATION_PROFILE_SCHOOL_ORIGIN` (409), como hoje | a recusa tipada sai: a escrita recebe o 409 de reabrir de todo perfil e a leitura V1 segue (vazia) |
| As ferramentas livres desse perfil no canônico (NativeFree, grafo canônico do Pinta) | fechadas (a rota recusa fora de `canonical`, como na V5) | abertas como para qualquer perfil, sem nunca admitir o perfil por esse caminho |
| A galeria de sempre desse perfil em casa (`SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`) | 403, como hoje | abre, com as criações livres dele no canônico |
| O perfil criado pela família no tablet (`CREATION_HISTORY_UNAVAILABLE`) | o C1 recusa, como hoje | o C1 lê e grava os rascunhos canônicos dele; o tablet abre os editores (já era assim desde a revisão do C3; este lote prova) |
| Compactação das lápides | a do V1 em `legacy`; quieta em `frozen` | a do V1 para quieta; a canônica roda, um dia depois da ativação |

#### O V1 selado

- **O inventário (o que grava no V1).**
  - Members: `/members/creations/:tool/:itemId/{upload,commit}`, o `DELETE /members/creations/:tool/:itemId`
    e `/members/creations/tombstones/compact` (`creations.routes.ts`, também com `?audience=adult`
    e os rascunhos da aula V1 `lesson-*`); `/members/internal/creations/studio/seal/{reserve,commit,delete}`;
    `/members/internal/creations/pinta/palette/{reserve,commit,delete}`;
    `/members/internal/creations/pinta/{units/*,backfill/*}`; o selo do desenho da aula
    `/members/creations/lesson-pinta/:blockId/lesson-seal-prepare` e
    `/members/internal/creations/lesson-pinta/:blockId/lesson-seal-commit`; a fachada do rascunho
    do adulto (`CURRENT_OWNED_LESSON_BASE_PATH`). Todos chegam a dois pontos: `CreationSqlStore.write`
    com o store antigo (o escopo legado e o escopo de sujeito no V1) e o ramo legado de
    `withPintaSqlStore`. O Pensa grava no canônico desde a V6b; a purga e o apagamento de um
    sujeito apagam o V1 pela intenção da V2; os crons de retirada param quietos (V2).
  - Borda: as rotas acima no `gateway.config.ts` e em `pinta-causal-routes.ts` (só HMAC do
    member-shell nas internas). Nada mudou na borda.
  - Member-shell: o BFF `routes/creations.ts`, `studio-sealed-writes.ts`, `pinta-palette-writes.ts`,
    `pinta-causal.ts`, `pinta-lesson-draft.ts` e o cliente da fachada do adulto
    (`server/current-owned-lesson-creations-client.ts`). Todos repassam o corpo da recusa com
    `details.creationSource` (o causal traduz para `source-canonical`).
- **O que mudou.** `refuseLegacyCreationWriteWhenCanonical` (`creation-source-control.ts`) no começo
  da transação dos dois pontos (só na escrita do grafo do Pinta). Lê só a linha de controle, sem
  trava: é a dica adiantada, a mesma régua do gatilho 0219, que segue a cerca de toda escrita. Em
  `canonical` recusa com o 409 que diz a fonte; em `legacy` e `frozen` não muda nada.
- **O gatilho 0219 confere.** Ele já recusava INSERT, UPDATE, DELETE sem intenção e TRUNCATE fora do
  `legacy` (V1 e V2). Nenhuma migration nova.
- **Os clientes.** A porta da V6 já trata o 409 com a fonte: `creationsCloudFor` (a fila troca para o
  fio canônico e repete o trabalho), o Estúdio (o livre, o Pro e o selado), o Pinta (a fila causal
  muda de endereço com `source-canonical`), o Molda, o Cenários e o Arquipélago (seguem a lista e a
  baixa). O Pensa não grava no V1 em `canonical`. Nada mudou no member-shell. A aba aberta antes da
  V6 segue sem a porta (o recarregamento forçado da lista da V7).

#### A trava do perfil de origem da escola em casa

- `assertLegacyCreationProfileOrigin` (`legacy-creation-profile-origin.ts`, chamada na reserva e na
  confirmação do índice e na trava do grafo V1 do Pinta) lê o modo só para o perfil de origem
  institucional: em `canonical` não recusa. A escrita V1 dele nem chega lá (o 409 vem antes) e a
  leitura V1 segue, vazia. Em `legacy` e `frozen`, a recusa de antes.
- As ferramentas livres desse perfil no canônico usam `nativeFreeToolCreationContext`
  (`authorized-free-tool-context.ts`, no NativeFree e no grafo canônico do Pinta): o contexto do
  perfil de origem institucional sai com `requirePriorAdmission()`, como a casa do C3b. Sem a âncora
  da admissão, `CREATION_PROFILE_NOT_ADMITTED`, nunca uma âncora criada por esse caminho. Esses
  transportes só respondem em `canonical`.

#### A galeria de sempre em casa

- `LearnerGalleryDeliveryService` recusa `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED` só fora de
  `canonical` (o leitor com o registro da ativação, `DrizzleCreationSourceModeReader`, lido só para
  esse perfil; sem a porta ou com a leitura falhando, a recusa de antes).
- `subjectCreationReadSelection` (decisão): a régua antiga do perfil da escola (sem a opção, ou
  `schoolProfile: 'legacy'`) passa a ser a de todo perfil, o V1 em `legacy` e `frozen` e o canônico
  em `canonical`. Isso vale para a galeria, a entrega do desenho pela rota de sempre e a guarda do
  envio antigo do Pinta. Em `legacy` o perfil da escola passa a ler a linha de controle (sem efeito
  na resposta). `schoolProfile: 'canonical'` (o envio em dia da V6) segue igual.
- `assertLearningSubmissionSource`: em casa, a galeria desse perfil sem a impressão dos trabalhos (a
  galeria de sempre) vai à conferência de todo perfil, que exige a fonte em `canonical` e lê as
  linhas canônicas dele. A galeria da aula do D3 (sempre com a impressão) e o desenho do Pinta da
  aula seguem os caminhos do C3b e do D3, em qualquer modo.
- O player do Kids segue mostrando a galeria da aula (D3) para esse perfil, a decisão de 06/12.
  Trocar pela galeria de sempre em `canonical` é decisão de produto e não entrou. O envio do desenho
  do Pinta em casa já estava aberto pelo caminho do C3b. Atualização (09/12): a Helena decidiu a
  troca; ver "Galeria da aula em casa", logo depois deste lote.

#### O perfil criado pela família no tablet

Nada a tirar no código: desde a revisão do C3, `assertLessonCreationSource` passa em `canonical`
para todo contexto, a admissão do crachá diz `canonical` e `schoolTabletLessonDrafts` diz
`available`. A recusa `CREATION_HISTORY_UNAVAILABLE` fica em `legacy` (e, na pausa, a da admissão).
Este lote prova os dois lados no banco real e corrige o comentário de `school-lesson.ts`.

#### A compactação canônica

- `DrizzleCanonicalCreationTombstonesRepository` (`canonical-creation-tombstones.repository.ts`,
  porta `CanonicalCreationTombstonesRepository`), chamada por `CompactCreationTombstonesService`
  quando a compactação V1 recusa com o 409 de reabrir (só em `canonical`). Em `legacy` a canônica nem
  é chamada; em `frozen` as duas ficam quietas. A rota e a resposta são as de sempre
  (`/members/creations/tombstones/compact`, `{ compacted }`), e o cron do member-shell não mudou.
- **A fonte:** a régua dos transportes (`assertCanonicalCreationSource` em `share`, com o registro da
  ativação conferido). Fora de `canonical`, a recusa tipada e o serviço para quieto.
- **A mesma retenção e o mesmo lote:** 90 dias, 500 por passada, `FOR UPDATE SKIP LOCKED` numa
  transação (com 5 s de prazo de comando e de trava). As condições do V1 (sem unidade do Pinta em
  voo, sem reserva da paleta ou do Estúdio selado válida) e mais: sem reserva em voo, sem endereço,
  sem partes e sem o recibo do selo, que são as condições em que as cercas da 0220/0290 deixam apagar
  a linha invisível. A linha importada só conta com a fonte virada (`canonicalRowIsLive`).
- **A folga da ativação (decisão):** nada sai nas primeiras 24 h depois da ativação
  (`CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS`). A desativação da V7b exige nenhuma escrita nativa, e
  apagar uma lápide conta como escrita: o cron sozinho não fecha a volta no dia da virada.
- **A retirada dos objetos:** a compactação não apaga objeto. O apagar canônico já manda o endereço
  e as partes da última revisão para a fila de retirada canônica, e a reserva em voo tem a fila
  dela; a fila confere as referências vivas antes de apagar no R2. A lápide compactada não aponta
  para objeto nenhum.
- **Todo sujeito:** a família, o adulto e o perfil da escola (os rascunhos da aula apagados também).

#### Por que `legacy` não muda (e o que muda por dentro)

- As respostas de `legacy` e `frozen` são as mesmas. Por dentro, em `legacy`:
  - a escrita V1 lê a linha de controle no começo da transação (uma leitura curta, sem trava; o
    gatilho 0219 já lia a mesma linha em toda escrita);
  - o perfil de origem institucional lê o modo antes da recusa tipada;
  - o perfil da escola lê a linha de controle na régua antiga de `subjectCreationReadSelection`;
  - a galeria de sempre desse perfil lê o modo antes da recusa.
- Prova: as suítes de antes (`creation-source-writer-guards`, `learning-submission-source`,
  `school-origin-free-creations`, `school-origin-lesson-delivery`) e os casos `legacy`/`frozen` das
  provas novas. Um teste de unidade mudou de entrada: a galeria do D3 em
  `learning-submission-source` agora leva a impressão de cada trabalho, como o plano do Members
  sempre leva (sem ela, a conferência do D3 recusava de qualquer jeito).

#### Testes

- Members, unidade: `virada-v8` (a recusa adiantada por modo; a trava do perfil da escola por modo;
  o contexto das ferramentas livres que nunca admite; a galeria de sempre por modo; a régua do
  leitor do perfil da escola; o caminho da conferência SQL da galeria; a compactação no serviço por
  modo e no repositório, com a régua da fonte, a folga, as condições e o lote) e
  `learning-submission-source` (a entrada do D3).
- **No Postgres real (escrito, roda no CI):** `tests/db/virada-v8.test.ts` (4: o V1 selado com a base
  vencida e a cota em `legacy`, na pausa e em `canonical`, sem mudar o V1 e com a leitura V1
  seguindo; o perfil de origem da escola nos dois modos; o perfil da família no tablet nos dois
  modos; a compactação canônica com a recusa em `legacy`, a folga, a retenção, o cron, a lápide V1
  que fica e a fila de retirada intacta). `canonical-creation-transports` mudou uma conferência: o
  perfil da escola em `canonical` lê o canônico pela régua antiga.

#### O que a produção precisa antes da virada dela

- Nada deste lote liga sozinho: a produção segue em `legacy` e todas as respostas ficam iguais.
- Os portões da V7b valem para a produção, com os de produção: o mecanismo de recarregamento forçado
  das abas (sem ele, a aba aberta antes da V6 não troca de fio e recebe o recado de reabrir), cada
  sujeito pulado com histórico resolvido antes (nunca aceito), a V6b publicada e o mapeamento dos
  jogos adultos do Pensa.
- Depois da ativação de produção, conferir no primeiro dia: o cron responde `compacted: 0` (a folga)
  e a primeira passada depois de 24 h compacta as lápides canônicas antigas (as importadas do V1
  podem ser muitas: 500 por passada).
- A volta (desativação) segue possível só antes de qualquer escrita nativa; a compactação e a limpeza
  dos órfãos da pré-cópia não contam nas primeiras 24 h.
- Depois das 24 h, a limpeza dos órfãos da pré-cópia manda até 500 destinos por passada para a fila
  de retirada; conferir `orphanedPrecopies` na resposta do cron e os recibos da fila.

#### Riscos e limites

- A recusa adiantada lê a linha de controle sem conferir o registro da ativação (a mesma régua do
  gatilho). Uma linha de controle em `canonical` com o registro adulterado já trava os transportes
  canônicos (conflito); o V1 também recusa: nenhum dos dois grava.
- A galeria de sempre do perfil da escola em `canonical` não foi provada de ponta a ponta no banco
  (a composição da entrega com bytes do BFF); está provada a recusa por modo, o leitor e o caminho
  da conferência SQL. Desde 09/12 o player de casa oferece essa galeria em `canonical` ("Galeria da
  aula em casa", abaixo); a prova de ponta a ponta no banco segue faltando.
- As ferramentas livres desse perfil no canônico dependem dos fatos de licença da sessão de casa (a
  alocação do perfil): é o mesmo caminho da família, não provado no banco para esse perfil.
- Os órfãos da pré-cópia do rascunho da aula (`subject-lesson-creations/...`) ficam no R2 canônico:
  a fila da aula ainda não tem trabalhador (limite do C1). Os das ferramentas livres saem (abaixo).

#### A limpeza dos órfãos da pré-cópia (o que a V4 deixou para a V8)

- **O que é.** A pré-cópia da V4 copia para o canônico, com o legado vivo, os objetos de cada criação
  viva. Uma revisão que mudou antes do freeze, uma chave nunca admitida, um sujeito pulado ou um
  corte abortado deixam cópias que nenhuma linha canônica usa. Agora elas vão para a fila de
  retirada canônica, que confere as referências vivas antes de apagar no R2 e grava o recibo.
- **Onde roda (decisão): no cron das lápides, em `canonical`, depois da folga da ativação.**
  `DrizzleCanonicalPrecopyOrphansRepository` (`canonical-precopy-orphans.repository.ts`, porta
  `CanonicalPrecopyOrphansRepository`), chamada por `CompactCreationTombstonesService` depois da
  compactação canônica, uma vez por passada (até 500 destinos). A resposta ganha
  `orphanedPrecopies` só em `canonical`; em `legacy` e `frozen` é a de sempre.
  - Depois do `abort`, não: no mesmo freeze, um corte novo reaproveita as pré-cópias medidas e adota
    a cópia do corte abortado; depois da volta ao legado, o próximo freeze também. O recibo da
    pré-cópia é imutável (a tabela só cresce, sem um estado de "retirado"): apagar o objeto e deixar
    o recibo faria um corte futuro importar uma linha que aponta para um objeto que não existe.
    Marcar o recibo pediria uma migration.
  - Depois do selo, não: um corte selado ainda pode ser abortado, e a chave pulada pode entrar num
    corte novo (o sujeito ancorado depois).
  - Depois da ativação, sim: a pré-cópia não planeja nem copia mais em `canonical`, nenhum corte pode
    admitir, e a primeira escrita nativa (a própria limpeza é uma) fecha a desativação. O recibo de
    uma pré-cópia nunca mais serve a um corte. A folga de 24 h é a da compactação: a limpeza sozinha
    não fecha a volta no dia da virada.
- **O órfão.** O destino de uma pré-cópia (planejada ou medida) das ferramentas livres
  (`subject-creations/v1/...`, Estúdio, Pinta e Molda) que:
  - não está entre os objetos da importação do corte ativado;
  - nenhuma linha canônica aponta (`storage_ref`; as partes, a fila confere de novo);
  - não está em fila nenhuma e não tem recibo de retirada;
  - é de um sujeito aberto (o cercado ou apagado já tem as pastas retiradas pelo apagamento).
- **As regras de segurança.**
  - Nunca toca o V1: a pré-cópia só guarda destinos canônicos (o CHECK da tabela) e cada destino é
    conferido de novo pela régua do endereço (`canonicalCreationObjectKey`) e pela da fila.
  - Nunca roda com um corte capaz de admitir (`capturing`, `captured` ou `manifest_sealed`) nem fora
    de `canonical` (a régua dos transportes, com o registro da ativação).
  - Uma transação curta por sujeito, com as travas na ordem única (`lockCanonicalSubject`) antes da
    trava compartilhada da fonte, e o sujeito conferido de novo sob elas.
  - Idempotente: o que já está na fila ou tem recibo não entra de novo. Os recibos são os da fila
    (`canonical_creation_retirement_receipts`), gravados quando o trabalhador do member-shell apaga.
  - A escrita nativa que ainda reservar a mesma chave tem a cerca da promoção da fila, como sempre.
- **A pré-cópia para em `canonical`.** `claimPrecopies` não devolve nada com a fonte virada (o
  trabalhador dos bytes não copia mais), para um destino retirado nunca voltar ao R2. Em `legacy` e
  `frozen`, a mesma lista.
- **Testes.** Unidade: `precopy-orphans` (12: a régua do item, o cron por modo, o repositório por
  modo, a folga, o corte aberto, as travas, só destinos canônicos das ferramentas livres, o sujeito
  cercado e o claim parado em `canonical`). **No Postgres real (escrito, roda no CI):**
  `tests/db/precopy-orphans.test.ts` (1 cenário com a sequência inteira: a revisão mudada antes do
  freeze e a obra apagada com a cópia planejada; a recusa em `legacy` e na pausa; nada na folga e a
  desativação possível; os dois órfãos na fila do Molda e as cópias importadas fora; repetir sem
  mudança; a desativação fechada; o trabalhador da fila retira e grava o recibo; o órfão retirado não
  volta; o V1 igual).
- **Sem migration.**

### Galeria da aula em casa (09/12/2026, na staging)

Decisão da Helena (09/12): com a fonte das criações em `canonical`, o perfil que a família assumiu
da escola vê **em casa** a galeria de sempre da aula, igual a todo perfil da família (as criações
livres guardadas na conta). **No tablet** (a sessão do crachá), segue a galeria da aula do D3 (os
trabalhos desta aula). A produção fica em `legacy` por semanas, e lá a galeria de sempre segue
fechada para esse perfil (a regra da V8): em `legacy` e `frozen` nada muda.

| Sessão e fonte | Galeria do bloco | Quem entrega |
| --- | --- | --- |
| Casa, perfil da escola, `canonical` | a de sempre, listando do canônico (`/api/criacoes/livres/<ferramenta>`) | `/api/members/lessons/:aula/blocks/:bloco/gallery-delivery` (o Members abre desde a V8) |
| Casa, perfil da escola, `legacy` ou `frozen` | a da aula (D3), como antes | `/api/aulas/:aula/entregas/galeria/:bloco` |
| Casa, perfil da escola ainda em preparo | o texto do preparo, como antes (sem a admissão ele não guarda criação nenhuma) | ninguém |
| Tablet (crachá), qualquer fonte | a da aula (D3), como antes | o BFF do crachá |

- **Onde a decisão mora: no Members, na leitura da aula.** `LearningExecutionService.open` diz
  `creationSource: 'canonical_subject'` (o valor da porta da V6) só na sessão de casa do perfil de
  origem da escola (conta criadora nula) e só com a fonte em `canonical`
  (`schoolOriginCreationSource`). O leitor é o mesmo `DrizzleCreationSourceModeReader` (com o
  registro da ativação) que abre a galeria de sempre desse perfil em `LearnerGalleryDeliveryService`:
  o player oferece a galeria exatamente quando o Members a aceita. Sem a porta ou com a leitura
  falhando, sem o campo (a galeria do D3, o mais restritivo). O crachá nunca recebe o campo, e a
  família e o adulto também não (para eles, `lessonDraftSource` já diz a fonte).
- **Por que no servidor.** O cliente não tinha como saber o modo para esse perfil: a leitura da aula
  diz `lessonDraftSource: 'canonical'` em todo modo (o escritor do C3b), e a página da aula não lê
  `/members/access`. O Members já lê a admissão e a fonte na mesma janela da leitura da aula; nenhum
  pedido novo sai do navegador nem do servidor do Kids.
- **O player de casa** (`schoolOriginLessonPlayer(lessonDraftSource, creationSource)`, no Kids, para
  a aula gravada e a oficina ao vivo): com `canonical` e `canonical_subject`, sem `lessonGallery` e
  com `creationSource: 'canonical'` (o seletor lista do canônico). O envio do desenho do Pinta e os
  rascunhos da aula seguem pelo C3b. O tablet (`school-lesson-player.tsx`) não mudou.
- **Por que `legacy` não muda.** A resposta de `legacy` e `frozen` é a mesma. Por dentro, a leitura
  da aula do perfil de origem da escola em casa passa a ler o modo (uma transação curta só de
  leitura, a mesma da galeria de sempre).
- **Testes (locais, um arquivo por vez):** Members `school-origin-home-gallery` (6: o campo em
  `canonical`; nada em `legacy`, `frozen`, sem a porta e com a leitura falhando; o perfil em preparo;
  a família; o crachá em todo modo), `canonical-creation-transports` (15),
  `school-origin-lesson-creations` (8) e `school-lesson-sequence` (10); Kids
  `school-origin-lesson-player` (7: os três casos das opções do player, a galeria de sempre do
  canônico entregando pela rota de sempre e a galeria do D3 sem o campo) e `school-lesson-player`
  (9: o tablet no D3 mesmo com o campo).
- **No CI (não rodou aqui):** `tests/db/creation-source-client-door.test.ts` ganhou o caso no
  Postgres real (o campo só para o perfil da escola em `canonical`, com a ativação de verdade);
  `escola-casa-browser.mjs` ganhou a fase em `canonical` (a mesma aula com `?fonte=canonical_subject`
  lista `Meu dino` de `/api/criacoes/livres/pinta` e entrega pela rota de sempre, sem o BFF da galeria
  da aula); `typecheck` e as suítes inteiras.
- **Limites.** A galeria de sempre desse perfil em `canonical` segue sem a prova de ponta a ponta no
  banco (a composição da entrega com bytes do BFF), o mesmo limite da V8. Sem migration; a borda e o
  member-shell (fora o tipo da leitura da aula) não mudaram.

### Ancoragem depois da virada: quem tem histórico e nenhuma criação V1 (09/12/2026)

- **O defeito (achado por outra frente na staging, com a fonte em `canonical` desde 08/12).** O
  perfil convertido que tem, no Members, só a linha `kids_journey_earned` (nenhuma criação V1, nenhum
  XP, nenhuma âncora, nenhuma origem, nenhuma linha canônica) recusava toda leitura que qualifica o
  sujeito, em qualquer sessão: `/gamification/me` e `/missions/me` com 409
  `LEARNING_SUBJECT_CLASSIFICATION_REQUIRED`; `/avatar`, `/room` e `/house` com 409
  `CREATION_SUBJECT_GENERATION_CONFLICT`. Contagem só leitura na staging: 21 perfis com histórico;
  15 sem âncora, todos sem nenhuma linha V1; 12 desses só com `kids_journey_earned`.
- **A causa.** `hasUnanchoredSubjectHistoryOn` conta `kids_journey_earned` (e controles dos pais,
  uso, gamificação, Jornada adulta...) como histórico sem âncora, então a âncora do primeiro acesso
  (`qualifyCreationSubjectGeneration`) recusa. A ancoragem revisada do lote V3 só selecionava os donos
  V1 (o inventário do corte) e recusava `canonical`. Antes da virada, o avatar e o quarto iam pelos
  caminhos V1, que não pediam a âncora; depois da V8, os caminhos canônicos pedem.
- **O que não mudou (de propósito).** `hasUnanchoredSubjectHistoryOn` e a recusa do primeiro acesso
  ficam iguais: elas impedem adotar o histórico de outro sujeito (o adulto e o perfil com o mesmo
  UUID). A correção é o caminho revisado (fatos do Auth, recibo e origem por domínio).

#### O que foi feito

- **A seleção do qualify** (`creation-subject-anchoring.ts`, `creationAnchoringHistoryOnlySql`). Além
  dos donos V1 (a mesma `creationAnchoringSelectionSql`, que a importação também usa e que não mudou),
  os sujeitos com histórico sem âncora e sem nenhuma linha V1 no próprio público
  (`unanchoredHistoryWithoutV1Sql`, em `creation-cut-inventory.ts`): os candidatos saem das mesmas
  fontes de `hasUnanchoredSubjectHistoryOn` (os perfis com as fontes do perfil, os adultos com as da
  Jornada adulta) e a condição final é a mesma por linha (`unanchoredSubjectHistoryByRowSql`). O teste
  de unidade compara as tabelas com o SQL do guarda. A revisão é a de sempre: a inspeção do Auth (o
  criador e o nascimento), os quatro domínios (`creations` e os da Jornada sem origem), os recibos e
  a origem `historical_review`; nunca cria a linha canônica do perfil. Os pulos pelo banco, na mesma
  ordem: cercado, apagado, origem escola (o marcador institucional, a linha canônica sem criador ou a
  Jornada e a gamificação sem conta), conflito (mais de uma conta entre a Jornada Kids, o perfil de
  gamificação e a linha canônica; o adulto com outra conta) e o mesmo UUID (o outro tipo com
  histórico sem âncora, com âncora ou com linhas V1). Quem a revisão recusa fica em "não ancorados",
  com o motivo, como antes. A prévia ganhou a contagem `historyOnly` (perfis e adultos).
- **Em `canonical`, só quem não tem nenhuma linha V1.**
  - `creationAnchoringModeRefusal` deixa `canonical` começar a rodada (o corte ativado é de outro
    freeze e não fecha nada); `frozen` com corte começado e a falta da linha de controle seguem
    recusando a rodada inteira.
  - A seleção pula o dono V1 sem a origem creations com o motivo `canonical_v1_history`: a importação
    já passou, e a âncora agora deixaria o V1 dele de fora do canônico para sempre.
  - A transação de cada sujeito confere de novo, sob as mesmas travas da ancoragem
    (`assertSourceOn`, que agora recebe o sujeito): depois das travas de conta, perfil, cota e
    gamificação, da trava compartilhada da fonte e da linha de controle em FOR SHARE, lê as seis
    tabelas V1 do sujeito no público dele. Com alguma linha, recusa só ele com
    `CreationAnchoringSubjectRefusedError` (código `CREATION_ANCHORING_SUBJECT_REFUSED`, motivo tipado
    `canonical_v1_history`): o resultado diz `needs_review` com o motivo, e a rodada segue. A fonte não
    sai de `canonical` sem a trava exclusiva (a desativação) e o gatilho 0219 recusa gravar no V1 fora
    do legado, então nenhuma linha V1 aparece até o fim da transação; depois vêm as tabelas em SHARE e
    o snapshot de `creations` (que conta as seis tabelas V1) ainda tem de ser o da prévia.
  - A âncora, os recibos e as origens não entram na impressão nativa da desativação (só as tabelas
    canônicas das criações): ancorar depois da ativação não fecha a volta.
- **A página e o CLI.** O mesmo cartão "Ancorar os sujeitos" (Admin, Transição, "Virada das
  criações") e o mesmo `criacoes-corte.ts qualify`: prévia, a palavra `ANCORAR` e a aplicação, sem
  login recente (como antes da virada), com o prazo de 60 s por chamada e a retomada pelo selo. Com
  a fonte virada, o cartão explica que agora liga as crianças e os adultos com histórico e nenhuma
  criação antiga (`afterVirada` em `lib/creation-cut.ts`); a prévia mostra "Com histórico e sem âncora,
  sem criações antigas, por tipo" e os pulados por motivo.
- **Antes de uma virada de produção (nada some calado).**
  - O inventário ganha o aviso `unanchored_history_without_v1` ("Sujeitos com histórico e sem âncora
    (sem V1)"): os ativos (nem cercados nem apagados, a régua do selo) fora da origem escola.
  - A ativação conta cada um deles em `active_skipped_subjects`, com o motivo `unanchored_history`
    (`activeUnanchoredHistoryWithoutV1Sql`), na mesma lista da raiz `acceptedSkipsRoot`. Sem a
    aceitação, recusa. Em produção: ancorar antes (o qualify de agora os seleciona); nunca aceitar.
    O motivo fica fora do livro do selo (`creation_source_cut_skips` segue com os mesmos motivos e a
    mesma CHECK): `CreationActiveSkipReason` é o tipo da lista da ativação.
  - A staging já está virada: isso só vale para uma ativação nova.

#### Por que `legacy` não muda (e o que muda)

- As respostas dos leitores e dos gravadores são as mesmas em todo modo. Muda só o que o operador vê:
  a prévia do qualify também planeja quem tem histórico sem âncora e sem V1 (em `legacy` e `frozen`
  antes da captura), o inventário tem um aviso a mais e a prévia da ativação pode contar mais pulados
  ativos.

#### Na staging (o passo do operador)

- Na página "Virada das criações", cartão "Ancorar os sujeitos": "Ver prévia" (a fonte virada; o
  número "Com histórico e sem âncora" deve mostrar os 15 perfis, menos os cercados, apagados e da
  escola, que aparecem nos pulados), digitar `ANCORAR` e "Aplicar" até não ficar "Ainda falta".
- Conferir: o aviso `unanchored_history_without_v1` do inventário cai para os que ficaram de fora
  (com o motivo no resultado); a criança abre a área dela e vê o avatar, o quarto, a casa e as missões.

#### Migrations

- Nenhuma.

#### Testes

- **Locais, um arquivo por vez:** Members `creation-subject-anchoring` (18: o modo e a régua por
  sujeito; a prévia em `canonical` planejando os sem V1, a transação recusando só o sujeito com V1
  como `needs_review` e a rodada seguindo; o sujeito chegando à régua da fonte),
  `creation-cut-inventory` (5: as fontes do histórico sem âncora iguais às do guarda, sem a âncora e
  sem as seis tabelas V1; os ativos; a seleção dos donos V1 sem mudança), `creation-cut-admin` (11: a
  ancoragem em `canonical` pela página, com a prévia, `ANCORAR`, sem login recente e sem ids na tela),
  `criacoes-corte-cli` (18) e `criacoes-corte-activation-steps` (4); Admin `creation-cut-ui` (6: o
  cartão com o texto de depois da virada, a prévia, `ANCORAR` e a aplicação; no legado, o texto de
  antes).
- **No Postgres real (escritos, rodam no CI; não rodaram aqui):**
  `tests/db/creation-anchoring-after-virada.test.ts` (2: em `canonical`, o perfil só com a Jornada Kids
  e o adulto só com a Jornada adulta recusam como na staging, o qualify os ancora com os quatro
  domínios e a gamificação, as missões e a persona respondem, a repetição e o V1 igual; o dono V1
  pulado na prévia e recusado na transação, sem âncora nem recibo; a ativação contando o ativo com
  histórico sem âncora e sem V1, sem o cercado, o da escola e o ancorado antes, recusando sem a
  aceitação e gravando a aceitação; o qualify em `canonical` zerando o aviso do inventário).
  Mudaram: `creation-subject-anchoring` (a fonte virada: o dono V1 pulado na prévia e recusado na
  transação com o motivo novo), `creation-cut-inventory` (o aviso novo, zero no conjunto) e
  `creation-cut-admin` (depois da ativação, a criança só com a Jornada Kids ancorada pela página).
  `typecheck` e as suítes inteiras também só no CI.

#### Limites e riscos

- Enquanto a transação de um sujeito segura as tabelas dos domínios em SHARE (até cerca de 150 ms
  por sujeito, como no lote V3), os salvamentos canônicos, as preferências e o XP de todos esperam.
  A espera curta (300 ms) e a pausa entre sujeitos (200 ms) seguem: quem desiste é a ancoragem.
- A prévia da ativação agora lê as fontes do histórico inteiras (uma união por tabela) dentro da
  janela de 2 s da autoridade. Na staging é pouco; em produção, medir com a prévia do `activate`
  (portão c da V7b) antes da virada.
- **Correção do CI (72badc4a6e, ci-banco).** A primeira versão estourava a janela de 2 s da
  ativação: 8 provas de outras suítes caíram na ativação da fixture (`enterCanonicalCreationSource`,
  `CreationHistoryUnavailableError` da autoridade), e a primeira prova do C3b venceu os 5 s no meio da
  virada e deixou o banco do arquivo pausado para as seguintes. Cada suíte já tem o próprio banco; a
  causa era a medida da ativação: a consulta nova tinha um OR de 27 EXISTS por linha (o Postgres não
  vira junção) e a função da cerca por linha, e em banco novo, sem estatística, o custo estimado
  disparava o JIT, que compilava por segundos o que executa em milissegundos. Agora a consulta é a
  união das fontes (estar nela já é a condição por linha) com a âncora e as seis tabelas V1 em
  NOT EXISTS no AND de cima (anti-junções), e a medida da ativação roda com `set local jit = off`
  (só naquela transação). ⚠️ Consulta nova dentro de uma janela da autoridade: sem OR de EXISTS por
  linha.
- O perfil da escola sem âncora com histórico fica fora da contagem da ativação e do inventário (a
  âncora dele só vem pela admissão, e a casa dele recusa sem ela em qualquer modo). A admissão desse
  perfil recusa com histórico sem âncora (`LearnerProfileConflictError`), um limite de antes, à parte.
- O sujeito já ancorado com recibo de outra revisão e sem a origem `creations` (com histórico e sem
  V1) não entra na seleção nova (ela é de quem não tem âncora); se aparecer, a leitura de criações
  dele recusa por falta da origem, como antes.

### Lote M. A junção do perfil da escola no perfil da família (na staging)

#### Nota de desenho (antes do código)

- **O que é.** A família junta o perfil que a escola criou (S) no perfil que ela já tem (F), quando
  os dois são a mesma criança. Quem começa é o responsável, no Família, com a prévia e o
  consentimento expresso. O Auth coordena; o Members, o Hub e o serviço das escolas movem o que
  guardam, cada um com recibos. Nada é apagado: o que não vai para F fica em S, arquivado. A volta
  existe e preserva o que F ganhou depois. Decisões da Helena: a guarda começa no Família, com
  prévia e consentimento; a vaga de S na família se solta sozinha; as colisões são escolhidas item
  por item na prévia; os perfis arquivados entram; "Ligar o perfil que já temos" com trabalho da
  escola passa a juntar, com a prévia, em vez de recusar com `SCHOOL_PROVISIONAL_HAS_WORK`. A faixa
  não muda neste lote (Guia de Perfis Pedagógicos): F fica com a faixa dele.
- **As três coortes e quem pode juntar.**
  - (a) `linked_archived`: o vínculo da matrícula (`institution_learner_profiles`) já está em
    `link_existing` com F, e S ficou arquivado com trabalho (o ligar de antes da `78d09c7c11`). S
    não tem guarda: a autoridade vem de F (`organize_activities` na guarda de agora) e do vínculo
    que prova que S é o provisório daquela matrícula. A página do filho só oferece quando S tem
    trabalho (a mesma leitura do Members de hoje, `school-provisional-work`).
  - (b) `taken_provisional`: o vínculo está em `take_provisional` (S virou filho da conta) e a
    família tem F, outro perfil da mesma criança. A autoridade: `organize_activities` em S e em F,
    S e F da mesma conta (e da mesma família quando os dois têm) e quem junta é o dono de S (a conta
    dona no perfil legado, a guarda principal no da família), no começo e no consentimento (revisão
    do lote M, H1: um responsável companheiro nunca leva o perfil para outra família).
  - (c) `school_ticket`: o bilhete aberto, "Ligar o perfil que já temos" com F e S com trabalho. O
    resgate confere o código e o nascimento como hoje e, em vez de recusar, abre a junção já com a
    prévia. A autoridade: o bilhete conferido e `organize_activities` em F. O bilhete só é
    resgatado no passo `auth_link`; até lá, outro adulto que tente o bilhete recebe "já usado".
  - Para as três: S e F diferentes; F ativo, pronto, filho de família (nunca provisório); o mesmo
    nascimento quando os dois têm (senão `PROFILE_MERGE_NOT_ALLOWED`, e a tela pede para corrigir a
    data no perfil da família); F ainda não ligado a outra matrícula da mesma escola; nenhuma
    exclusão viva de F; uma junção que prende o perfil por vez, nos dois papéis (os índices únicos
    parciais e o gatilho `profile_merge_runs_one_live`); S já juntado não junta de novo.
- **Os estados (`profile_merge_runs`, Auth).** `previewing` → `preview` (ou `unavailable`, com o
  motivo) → `consented` → `running` → `done`. Um passo que falha leva a `reverting` (a volta
  sozinha, do passo mais novo para o mais antigo) e a `reverted`; `failed` só quando a volta também
  não termina (a equipe confere; `failed` prende o par até ela pedir a volta de novo pela mesma
  rota). A prévia vence em 30 minutos (`expired`); a `previewing` parada há mais de 2 minutos fecha
  como `unavailable` (`peer_unavailable`). A equipe pode desfazer uma junção `done` (`reverting` →
  `reverted`) pela rota do superadmin; o Família não oferece desfazer.
- **Os passos, nesta ordem.** `auth_fence` (S arquivado e as sessões dele encerradas: a cerca,
  ninguém grava mais em S), `members`, `hub`, `auth_link` (o vínculo em `link_existing` com F, o
  crachá vai para F, o bilhete resgatado na coorte c) e `institutions` (as matrículas, as
  atividades recebidas e os resultados). O serviço das escolas vem depois do vínculo porque a
  correção da matrícula dele (`syncProfileLinks`) lê o vínculo do Auth: qualquer correção no meio
  já aponta F. Cada passo guarda o recibo e o "antes" na junção; a volta usa a ordem inversa, só
  dos passos feitos.
- **O consentimento.** O registro guarda quem (o adulto e a sessão), quando, o hash da prévia que
  ele viu e a escolha de cada item; o hash do consentimento vai para os pares. Pede login de até 15
  minutos (`PARENT_REAUTH_REQUIRED` abre a confirmação na própria tela, como no bilhete).
- **A prévia (só leitura).** Cada serviço diz o que vai de S para F (contagens por tipo), o que fica
  em S sem escolha porque F já tem o mesmo fato (sem recompensa dupla) e os itens que colidem, para
  escolher: a aula feita nos dois (`members:lesson:<aula>`, com o rascunho da aula junto), o jogo no
  mural da escola no mesmo bloco (`hub:wall_post:<escola>.<bloco>`) e a atividade da escola recebida
  pelos dois (`institutions:activity:<atividade>`). Até 200 itens; mais que isso é
  `too_many_items`. Cada serviço devolve o hash do inventário que leu; na aplicação ele recalcula
  sob as travas e recusa se mudou (`PROFILE_MERGE_CHANGED`), e a junção volta sozinha com o motivo
  `changed` ("veja de novo").
- **O propósito relido.** Antes de prever, aplicar ou desfazer, cada par relê a junção no Auth
  (`POST /auth/internal/profile-merge-purpose`, janela de 2 s, o molde da exclusão da criança): o
  par de perfis, o estado, a ação que a junção autoriza agora, o hash do consentimento, o
  inventário daquele par e o hash das escolhas dele, mais os fatos de F que os pares gravam (a conta
  criadora, a família e o nascimento no Auth). O pedido sozinho não basta. O Members e o Hub chamam
  o Auth direto (`AUTH_INTERNAL_TOKEN`); o serviço das escolas pela borda (HMAC do `institutions`).
- **M2, Members (o motor, no molde da J5).**
  - Só com a fonte das criações em `canonical`. Em `legacy` ou `frozen` a prévia já recusa com o
    erro tipado `ProfileMergeCreationSourceRequiredError` (409
    `PROFILE_MERGE_CREATION_SOURCE_REQUIRED`), a junção fica `unavailable`
    (`creation_source_not_canonical`) e o Família diz que juntar ainda não está disponível (na
    coorte c, oferece usar o perfil da escola, como hoje). F também precisa estar pronto no
    canônico: a âncora (`creation_subject_generations`) e a linha canônica com a conta criadora
    (senão `target_not_ready`).
  - Uma transação por par, com as travas na ordem do Members (conta criadora de F, os dois perfis
    e as duas cotas em ordem de id, a fonte compartilhada, a gamificação dos dois). Ids, datas e
    autoria ficam. O livro (`profile_merge_runs` e `profile_merge_rows`) guarda, por linha, a
    tabela, a chave de antes, a de depois e a linha original (`to_jsonb`), como a J5.
  - Fatos com a proveniência da escola (`institution_origin_sha256`, conta nula) passam para F com
    a conta criadora de F e sem o hash da escola (a CHECK e a FK da 0273 exigem os dois juntos); a
    linha original no livro guarda a origem da escola. A origem da atividade
    (`institution_assignment`) e as datas não mudam.
  - Fatos de aula (as dez tabelas com `lesson_id`, mais o vínculo `learning_lesson_subjects`): vão
    para F. A aula que existe nos dois vira um item. "Família": tudo de S naquela aula fica em S.
    "Escola": o de S vai para F e o de F vai para S (as tabelas de chave natural trocam por
    "guardar, apagar e devolver" na mesma transação, com a linha inteira no livro; as de id só mudam
    o dono).
  - Recompensas sem duplicar: XP, moedas, insígnias, missões, liberações do Estúdio e da Jornada,
    maestrias e certificados vão pela chave de origem; o que F já tem fica em S. O total de XP e o
    saldo de moedas de F somam exatamente o que foi (o de S diminui igual), com o valor aplicado no
    livro para a volta; o saldo nunca fica negativo. O que é um por perfil (avatar, quarto, casa,
    Jornada ganha, preferências, chaves dos pais, tempo de uso) fica o de F quando F tem; senão vai.
    Inventários do avatar e do quarto vão pelo item.
  - Ficam em S, só contados: conversas com a equipe e com o Zappy (guardam o contexto em que
    nasceram), ajuda, oficinas ao vivo, acessos comerciais (nunca se transferem), a faixa e as
    execuções da trilha (a faixa não muda), a liga da semana e as âncoras imutáveis.
  - Criações canônicas: cada criação viva de S que F não tem é COPIADA para as chaves de F (linha
    nova com id derivado da junção, `provenance = 'profile_merge'` e `profile_merge_run_id`), com as
    linhas que dependem do item (cabeça e objetos do Estúdio selado, unidades e objetos do Pinta
    causal, objetos do Molda, a fila dos objetos da aula). Os bytes são copiados de S para F pelo
    próprio Members no R2 das criações (`If-None-Match: *`, nunca sobrescreve; destino que já
    existe só vale com os mesmos bytes), ANTES da transação; a transação confere que o conjunto
    copiado é o que as linhas pedem. A linha de F nunca aponta para uma chave de S. S fica com as
    dele. O rascunho da aula que existe nos dois é parte do item da aula: "Escola" grava em F uma
    revisão nova com o conteúdo de S (a versão de F fica no livro e no R2, nas chaves imutáveis dela,
    e a volta a restaura); "Família" deixa o de S em S. A cota de F (1 GiB, 2000 itens por
    ferramenta) é conferida com o que chega; acima, `quota_exceeded`.
  - A volta: pelo livro, da última linha para a primeira. Linha movida volta para S se ainda está
    onde a junção deixou; a que F mudou depois fica em F (contada em `preserved`). Cópia de criação
    que F não mudou vira lápide; a que F mudou fica. Os totais de XP e moedas voltam pelo valor do
    livro.
- **M3, Hub.** `school_wall_posts.profile_id` de S para F, com a revisão, a impressão digital, a
  situação e a decisão da professora como estão. O jogo vivo no mesmo bloco nos dois é um item: a
  escolha "Escola" troca os dois de dono (o de F vai para S), "Família" deixa o de S em S. A autoria
  no mural comum (tópicos, comentários, anexos e as tabelas de sujeito) passa para F com o sujeito
  de F (conta criadora, nascimento, hash do sujeito recalculado). Correção da revisão: só os tópicos
  e os comentários (com as linhas de sujeito `thread` e `comment`) passam para F; anexos,
  denúncias, recursos e as reservas de publicação ficam em S com o sujeito deles (o dono do anexo
  segue S, e a leitura do anexo confere o dono). Reações, leitura, silêncios, participação no mural
  e moderação vista ficam em S, só contados na prévia (`kept`).
- **M4, serviço das escolas.** As matrículas da turma (abertas, pela régua das vagas do E6, e as
  encerradas), os destinatários e os resultados das atividades, as mensagens do aluno, os rascunhos
  e o plano das atividades e as intenções de identidade vão para F. As decisões de autorização da
  família ficam em S, só contadas na prévia (`kept`): a tabela é append-only e nominal (a 0013 tira
  UPDATE e DELETE da equipe; correção depois do CI, que caía com 42501 em toda aplicação). A
  atividade recebida pelos dois é um item ("Escola" troca; "Família" deixa a de S em S). O livro
  é uma tabela só da equipe (`profile_merge_receipts`, com a RLS, a bateria de isolamento e o teste
  do journal).
- **M5, Auth.** `auth_fence`: S arquivado (o estado de antes no livro) e as sessões do crachá dele
  encerradas (`perfil_ligado`); a sessão de perfil em casa já cai porque o perfil não está ativo.
  `auth_link`: o vínculo da matrícula passa de `take_provisional` (ou de nenhum, na coorte c) para
  `link_existing` com F, o crachá em uso vai para F e, na coorte c, o bilhete é resgatado. A vaga de
  S na família se solta sozinha: o arquivado não conta no teto (`createWithinLimit` conta os
  ativos). A vaga da escola (E6) acompanha a matrícula no passo `institutions`.
- **Família.** A tela da junção (prévia, a escolha de cada item, a confirmação com "entendi", o
  andamento e o resultado), com as frases no tom do canvas do Família, sem travessão nem jargão. Duas
  entradas: o bilhete ("Ligar o perfil que já temos" com trabalho abre a prévia ali mesmo) e a
  página do filho (o cartão "Juntar com o perfil da escola", coortes a e b, só para quem organiza as
  atividades).
- **Borda.** As rotas novas ficam em `profile-merge-routes.ts` (JWT do responsável, nenhuma
  alcançada pelo Kids; a volta só do superadmin; o propósito só do HMAC do `institutions`).
- **A chave.** `PROFILE_MERGE_ENABLED` no Auth, desligada por padrão. Ligada, o Auth exige a URL e o
  token de cada par (Members, Hub e o serviço das escolas). Desligada, tudo fica como hoje:
  `SCHOOL_PROVISIONAL_HAS_WORK` no bilhete e nenhum cartão na página do filho.

#### O que foi feito

- **Core.** `@sistemazero/core/profile-merge`: os pares, os passos, as origens, os estados, a prévia
  e o hash dela, as escolhas, o consentimento e o hash dele, o pedido aos pares, o propósito (com os
  fatos de F) e o recibo.
- **Auth (M1 e M5).** `profile_merge_runs`, o repositório das coortes, da prévia, do consentimento,
  do propósito e dos passos do Auth (`auth_fence` e `auth_link`, com a volta), o
  `ProfileMergeService` (a prévia dos três pares ao mesmo tempo, o trabalhador e a volta), as rotas
  e o resgate do bilhete que começa a junção (`useProfileMerges`). `PROFILE_MERGE_ENABLED` e as duas
  variáveis do serviço das escolas na lista do staging (`.railway/variables.ts`).
- **Members (M2).** O motor (fatos, recompensas, singulares, criações com a cópia dos bytes, o livro
  e a volta), as rotas privadas e a recusa tipada fora de `canonical`.
- **Hub (M3).** `school_wall_posts` e a autoria no mural comum, com o livro e a volta.
- **Serviço das escolas (M4).** As matrículas pela régua das vagas, as atividades e o resto, com o
  livro só da equipe e a volta.
- **Borda e BFF.** `profile-merge-routes.ts` e as quatro rotas do Família.
- **Família.** A tela da junção, o cartão na página do filho e o bilhete que abre a tela.

#### Refinamentos da nota de desenho (feitos no código)

- O rascunho da aula que existe nos dois é um item próprio (`members:creation:<ferramenta>.<bloco>`),
  não parte do item da aula: o rascunho e o progresso da aula podem ter escolhas diferentes.
- Na escolha "Escola" do rascunho, a versão de F não vai para S (S continua com a dele, que foi
  copiada): ela fica no livro (a linha inteira) e no R2, nas chaves imutáveis da revisão dela, e a
  volta a restaura. Nos fatos de aula, no mural e nas atividades, a versão que não fica vai para S.
- O Pinta livre (o grafo causal) e o Estúdio selado de S também vão para F (decisão da Helena,
  08/12/2026), na régua da importação da V4: o piso (o de S quando F não tem; senão o de F recebe a
  versão exigida e a leitura causal de S e o Pinta ganha uma época nova do grafo), a cabeça selada
  (a mesma geração), a linha inteira com a chave de F, os objetos da fila do Estúdio selado e do
  Pinta causal pelas chaves vivas (com a chave de F) e as unidades do grafo (a em voo entra vencida,
  sem intenção nem páginas), cada comando com o marcador do gravador verificado da 0220 (Estúdio,
  paleta, grafo). Os bytes vão antes da transação, como os das outras criações. A paleta de cores
  do Pinta é uma por perfil, presa à geração do piso: vai só quando F ainda não tem o Pinta; senão
  fica a de F e a de S fica guardada em S (contada na prévia). Uma criação livre com o mesmo id nos
  dois perfis (os ids são sorteados; na prática não acontece) fica em S, contada.
- A volta põe lápide nas cópias pelo gravador da ferramenta; o piso de F volta à versão exigida e à
  leitura causal de antes, e a época do grafo do Pinta anda mais uma (nunca volta).
- A cópia da junção conta como escrita nativa de F: a impressão nativa da desativação (V7a), a prova
  SQL de nenhuma escrita nativa, o inventário do corte, a régua dos pulados e o uso administrativo
  passam a ler `provenance in ('native_intent','profile_merge')`. O apagamento de F (a exclusão e a
  purga) já pega as linhas pelo sujeito, qualquer que seja a proveniência.
- As intenções de identidade (`identity_intents`) não têm id e ficam fora do serviço das escolas.

#### Migrations

- Auth `0058_profile_merge_runs` (gerada de novo na revisão: `lease_token`, `failed` nos índices
  únicos, `consented` no índice da fila) e `0059_profile_merge_runs_one_live` (custom: o gatilho de
  uma junção que prende o perfil nos dois papéis, com as travas do código).
- Members `0309_profile_merge` (gerada: o livro e a coluna `profile_merge_run_id` nas seis tabelas
  canônicas e na fila da aula) e `0310_profile_merge_provenance` (custom: as CHECKs da proveniência
  com `profile_merge`, NOT VALID, `lock_timeout` de 5 s). ⚠️ Outra frente (V8) pode gerar uma do
  Members em paralelo: a que publicar depois gera de novo em cima.
- Hub `0041_profile_merge_receipts` (gerada).
- Serviço das escolas `0038_m_juncao_recibos` (gerada) e `0039_m_juncao_recibos_rls` (custom).
- Nenhuma foi publicada. Ordem de deploy: Members, Hub e o serviço das escolas antes do Auth (o Auth
  só chama os pares com a chave ligada); a chave por último, depois da V7b (a fonte em `canonical`).

#### Testes

- M-11 (um arquivo por vez): members `profile-merge-plan` (59), `profile-merge-peer.service` (5),
  `creation-source-activation-records` (4), `creation-history-import` (14), `creation-cut-inventory`
  (3), `creation-source-activation-migrations` (5) e `subject-tool-usage` (5); Família
  `profile-merge-screens` (7). Os arquivos de banco carregam e se pulam sem a URL (members, hub,
  auth e o isolamento do serviço das escolas); o caso novo do Pinta livre e do Estúdio selado está em
  members `tests/db/profile-merge.test.ts`, para o CI.
- Rodados aqui (um arquivo por vez; Biome nos arquivos mexidos): core `profile-merge` (10); auth `profile-merge.service` (10),
  `profile-merge-peer-gateway` (6), `school-access` (16), `migration-safety` (3), `env` (15); members
  `profile-merge-plan` (53), `profile-merge-peer.service` (5), `migrations-journal` (3),
  `creation-history-import-migrations` (7), `creation-source-activation-migrations` (5),
  `learner-removal-coverage` (1), `creation-source-cut-schema` (8); hub `profile-merge-peer.service`
  (3), `migration-safety` (3), `migrations-journal` (2); institutions `profile-merge-peer.service`
  (3), `gateway-client` (24), `migrations-journal` (9); gateway `profile-merge-config` (3),
  `institutions-config` (43), `family-identity-config` (5), `route-registry` (43),
  `kids-access-policy` (21), `school-session` (9); raiz `scripts/ci/railway-config` (62). Também
  auth `tests/integration/http-server` (155) e `migration-archive` (1); members
  `kids-profile-admission` (15); hub `learner-removal-peer-routes` (2); institutions
  `school-student-routes` (8); Família `profile-merge-bff` (7), `profile-merge-ticket` (1),
  `profile-merge-screens` (7), `school-ticket` (13), `school-screens` (13), `guarded-parent-area`
  (9), `parents-area` (14) e `copy-sem-ia` (3; a primeira rodada passou do prazo de 5 s na
  varredura do Windows, como no lote F, e a segunda passou).
- Escritos para o CI (Postgres real; pulam sem a URL): auth `tests/db/profile-merge.test.ts`, members
  `tests/db/profile-merge.test.ts`, hub `tests/db/profile-merge.test.ts` e o caso do lote M em
  institutions `tests/db/isolation.test.ts`. O `typecheck`, as suítes inteiras e o navegador ficam
  com o CI.

#### Limites e riscos

- Tudo fica escuro até a V7b: a prévia recusa com a fonte das criações fora de `canonical`, e a chave
  do Auth nasce desligada.
- A prévia lê S antes da cerca: se a criança grava em S entre a prévia e a aplicação, o inventário
  muda e a junção volta com "veja de novo".
- A cópia dos bytes confere o destino antes de gravar (o `Bun.S3Client` não manda o
  `If-None-Match`): uma escrita de outra coisa na mesma chave de F no meio seria pega na releitura,
  como conflito.
- O rascunho copiado e a revisão nova da escolha "Escola" passam pela fila da aula com
  `profile_merge`; salvar de novo esse rascunho depois da junção precisa da conferência no navegador
  (o caminho da retirada da revisão anterior com a proveniência nova).
- Moedas (revisão do lote M): só passam até o saldo de S; o débito de uma compra (avatar, quarto) só
  vai junto com o item, e fica em S quando F já tem o item. O livro guarda o que foi aplicado de cada
  lado, e a volta devolve a S só o que F ainda tem: nenhuma moeda nasce do nada.
- `activity_attempts.family_id` não muda quando a tentativa vai para F (na coorte b é a mesma família;
  nas coortes a e c a tentativa da escola não tem família).
- A exclusão da criança com uma junção feita vai para a revisão da equipe (o histórico escolar no
  Auth), e o livro da junção fica com a equipe.
- O hash do inventário dos domínios (`subject-domain-inventory.ts`) muda com a coluna nova nas
  tabelas canônicas, como na V4: uma prévia da revisão da Jornada feita antes do deploy da 0309 é
  recusada; basta outra depois.
- A desativação da fonte (V7a) conta a cópia da junção como escrita nativa (a impressão e a prova
  leem `profile_merge`), mas a prova no Postgres real com uma linha `profile_merge` fica com o CI e
  com a staging antes de ligar a chave em produção.
- A cópia do Pinta livre e do Estúdio selado foi feita na régua da V4 (a mesma linha, as chaves de
  F, os marcadores); o leitor e o gravador de F com essas linhas precisam da conferência no
  navegador (abrir, desenhar e salvar de novo) antes de ligar a chave.

#### Decisões depois da entrega (Helena, 08/12/2026)

- A versão de F que perde na escolha "Escola" do rascunho fica só no livro e no R2.
- O nascimento diferente recusa a junção.
- Só a equipe desfaz uma junção pronta.
- O Pinta livre e o Estúdio selado de S vão para F (feito no sublote M-11, abaixo).

#### Revisão (08/12/2026, pacotes auth, hub, institutions, familia e a borda)

A revisão do intervalo `b868240077..da254dd9cf` (H1 a H8 e os médios e baixos). O Members foi
corrigido em outra frente. O que mudou aqui:

- **H1 (segurança), Auth.** Na coorte b, S e F da mesma conta (e da mesma família quando os dois
  têm) e quem junta é o dono de S, no começo e de novo no consentimento; a guarda de agora em S é
  conferida também no consentimento. As coortes a e c já amarram o par pelo vínculo ou pelo bilhete
  (S sem conta). Os candidatos só mostram o par da coorte b ao dono de S.
- **H2.** Nenhum `Date` cru no SQL: `${d.toISOString()}::timestamptz` no Hub e no serviço das
  escolas; no Auth, a espera da falha é calculada no serviço.
- **H4, Auth.** A cerca e o vínculo (e as voltas deles) gravam o passo na mesma transação da
  mudança, lendo o "antes" do banco.
- **H5.** O Auth sorteia um token a cada pegada; o arrendamento (5 min) é renovado a cada passo, e o
  registro do passo, o fim, o começo da volta e a falha só gravam com o token e o estado. A volta
  relê os passos do banco. O empurrão do consentimento entra na fila da volta periódica. O Hub e o
  serviço das escolas travam a junção e releem o recibo dentro da transação: a repetição devolve o
  recibo gravado (nunca "mudou").
- **H6, Auth.** A exclusão da criança vai à revisão com uma junção que prende o perfil e apaga as
  terminadas antes do perfil; a cascata da conta legada recusa com junção que prende e apaga as
  terminadas. O Hub apaga o livro da junção na exclusão da criança e na purga da conta. O serviço
  das escolas não tem caminho de exclusão (o Auth leva à revisão quem tem histórico escolar): a
  volta deixa o livro enxuto (só o que a régua das vagas precisa); a junção pronta guarda o livro
  inteiro para a volta da equipe.
- **H8, Hub.** Só tópicos e comentários passam para F (ver M3).
- **Médios.** A prévia abandonada solta o par e o bilhete; `failed` prende; a volta do Hub por
  entidade, comparando e restaurando só as colunas de dono; a troca "Escola" do mural volta inteira
  ou fica (ponto de salvamento); a troca dos resultados do serviço das escolas só volta com o recibo
  travado e conferido. Família: a frase do bilhete com a chave desligada é a de antes (a conferência
  diz `profileMergeAvailable` só com a junção ligada), a tela consulta a `previewing`, o começo e o
  resgate respondem em até cerca de 8 s (o Auth espera a prévia e segue sozinho; a borda dá 30 s ao
  resgate), o motivo real do nascimento diferente e do conflito, "Voltar" e a conferência limpam a
  junção e o `unavailable` do bilhete oferece usar o perfil da escola.
- **Baixos.** O gatilho de uma junção que prende o perfil nos dois papéis; a cerca toma as travas do
  par antes da linha; a volta da cerca só reativa S com lugar no teto de perfis da conta; o Hub e o
  serviço das escolas recusam com `too_many_items` em vez de cortar em 200; as vagas do E6 na
  repetição; o texto do passo pendente, os erros do andamento, a volta depois do consentimento que
  não conferiu, a frase do rascunho e o cartão sem saída do responsável companheiro.
- **Fica aberto.** O access JWT do Kids de S (até 900 s) continua assinado depois da cerca: o Auth
  não tem lista de revogação; fechar essa janela cabe ao Members (recusar o perfil arquivado). O
  `typecheck`, as suítes inteiras e os testes de banco ficam com o CI.

#### Registro dos sublotes

| Sublote | O quê | Commit |
|---|---|---|
| M-1 | Esta nota de desenho | `46080cf267` |
| M-2 | Contrato no core (`@sistemazero/core/profile-merge`) | `5e7b6450ae` |
| M-3 | Auth: o coordenador (M1) e os passos do Auth (M5), migration auth `0058_profile_merge_runs` | `7352618b72` |
| M-4 | Members: o motor (M2), migrations members `0309_profile_merge` e `0310_profile_merge_provenance` | `fefb496bec` |
| M-5 | Hub (M3), migration hub `0041_profile_merge_receipts` | `15c40bcd6c` |
| M-6 | Serviço das escolas (M4), migrations institutions `0038_m_juncao_recibos` e `0039_m_juncao_recibos_rls` | `c7ff8d84e7` |
| M-6b | Serviço das escolas: a aplicação e a volta numa transação só | `183bcb4340` |
| M-7 | Borda e BFF do Família | `481991c89f` |
| M-8 | Família: a tela da junção e o cartão na página do filho | `583f586b94` |
| M-9 | O bilhete: "Ligar o perfil que já temos" com trabalho abre a junção | `db0ec189d9` |
| M-10 | Esta documentação (o README e os `CLAUDE.md` dos pacotes) | `da254dd9cf` |
| M-11 | Members: o Pinta livre e o Estúdio selado de S vão para F; a cópia conta como escrita nativa; a importação certa do `CREATION_LIMITS` | `108c917617` |
| M-R1 | Revisão, Família: a frase de antes com a chave desligada, a prévia em `previewing`, os erros do andamento, o motivo real, a volta do `unavailable`, o rascunho, o cartão do responsável companheiro | `bdb35dbd64` |
| M-R2 | Revisão, Hub: Date no SQL, a repetição dentro da transação, só tópicos e comentários, a volta por entidade nas colunas de dono, a troca do mural atômica, o livro na exclusão, sem cortar em 200 | `dc4ac0fa2a` |
| M-R3 | Revisão, serviço das escolas: Date no SQL, a repetição dentro da transação, a troca dos resultados travada, as vagas do E6 na repetição, o livro enxuto na volta, sem cortar em 200 | `50e6abc4e2` |
| M-R4 | Revisão, Auth: H1, H2, H4, H5, H6, `failed` prende, a prévia abandonada, a espera da prévia, a ordem das travas, o teto na volta da cerca, migrations `0058` (de novo) e `0059` | `686b4b6730` |
| M-R5 | Revisão, borda: o resgate do bilhete com 30 s | `e5e619be37` |
| M-R6 | Esta seção da revisão | (este commit) |
