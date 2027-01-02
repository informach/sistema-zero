# CLAUDE.md — @sistemazero/admin


## Conteúdo › Multiplayer (MP-48, 23/12/2026)

Proposta `docs/propostas/multiplayer-mp45-48-2026-12-23` (pranchas Admin-Salas, Admin-Denuncias e
Admin-Uso). Três abas em rotas: `/admin/conteudo/multiplayer` (Salas), `/denuncias` e `/uso`.
- **BFF só com o cadastrado:** `/api/admin/multiplayer/[...path]` passa só as cinco operações de
  `lib/multiplayer-admin-route-policy.ts` (`rooms`, `reports`, `usage` por GET; `rooms/:id/close` e
  `reports/:id/decision` por POST). O resto é 404 aqui. Ler é `isTeamRole`; agir é `canWriteRole`
  (a borda e o serviço conferem de novo). As respostas saem conferidas pelo contrato
  `@sistemazero/core/multiplayer/admin-rooms` e com os nomes reais em `people` (Auth em lote).
- **Motivo obrigatório** (3 a 500): o serviço de salas guarda o motivo, quem e quando
  (`moderation_decisions`); a borda registra a ação na Auditoria (`multiplayer-admin-room-close`,
  `multiplayer-admin-report-decision`).
- **Sem o Multiplayer no ambiente** (a borda responde 404), a tela diz que o serviço não está
  ligado e o chip do menu (denúncias abertas) não aparece.
- **Capacidade e custo (MP-54):** a operação `capacity` (GET, equipe) alimenta o bloco "Capacidade
  das salas" da aba Uso (`conteudo/multiplayer/capacidade.tsx`) e o cartão "Quanto custou o
  Multiplayer" em Negócio › Custos de uso (`ia/multiplayer-cost-card.tsx`). Contrato
  `AdminCapacitySchema`; sem contas de teste tiradas (capacidade é física). Os avisos de 70/85/95%
  dizem a ação; nenhum fecha sala.
- O nome do jogo não viaja até o Admin (a sala guarda só o id do projeto): a coluna mostra
  "Jogo de <autor>" e o motor. A busca filtra a página carregada (até 100 salas, "Carregar mais").
- **28/12/2026 (fechamento MP-47/48):** abas **Encerradas** (`/encerradas`: as salas fechadas nos
  últimos 30 dias, com a causa do fim escrita pelo código gravado, `CLOSE_REASON_LABELS` em
  `lib/multiplayer-admin.ts`, um `Record` sobre `ROOM_CLOSE_REASONS`: código novo no Core sem frase
  reprova o typecheck) e **Publicações** (`/publicacoes`: as salas de jogos publicados com o estado
  da revisão do post no Mural, lido no Hub, e as ações Aprovar e Retirar do Mural, com motivo e
  `operationId`), e a janela **Direito** (o gravado na sala e o que o Members resolve agora). O BFF
  ganhou `rooms/:id/rights` (GET), `publications` (GET, `origin=publication` sempre) e
  `publications/:postId/approve|withdraw` (POST, só para `/hub/admin/threads/:id/approve|hide`,
  rotas explícitas da borda com `audit`). O Axe dessas telas roda no ensaio do Família
  (`familia/e2e-multiplayer/acessibilidade-admin.spec.ts`, três navegadores) com a folha de
  estilos de verdade do Admin (`globals.css` compilado pelo Tailwind do Admin no ensaio).

## "Para quem cria" e o trabalho da faixa nas entregas (18/12/2026, Visionário)

Plano "Pinta e Molda do Visionário", seções 5 e 6 (decisões dela: campos novos no Admin agora; a
leitura do trabalho junto).
- **Formulário dos blocos do Pinta e do Molda** (`lib/lesson-block-form.ts`): `briefPublico`,
  `briefCriterios` (texto, um critério por linha) e `briefPedirTeste`. `briefFromForm` grava pelo
  `lessonBriefFromForm` do core (nada preenchido = o bloco sai SEM a chave `brief`);
  `briefFormFromContent` lê de volta (o Pinta na hidratação do `lesson-editor-client.tsx`, o Molda
  pelo `moldaFormFromContent`). `briefFormIssue` recusa antes de salvar o que o core cortaria em
  silêncio (mais de 6 critérios, critério ou público acima de 120, critério repetido) e termina no
  `lessonBriefIssue`. Na galeria do Pinta o campo não vai (ela não abre o editor). Tela:
  `components/editor/lesson-brief-fields.tsx` (seção "Para quem cria": Público, Critérios com 6
  linhas e "Pedir teste com pessoas"). O objetivo da Proposta é o título da parte (sem campo).
  ⚠️ **Deploy:** os esquemas do members são estritos; o members com o leitor do `brief` sobe ANTES
  de o Admin gravar o campo (na staging sobe tudo junto). O manifesto da aula não leva o `brief`
  (os blocos do Pinta e do Molda viajam como referência).
- **Trabalho da faixa na entrega** (`components/professor/faixa-work-panel.tsx`, só leitura, Card
  do admin): as seções do `faixaWorkSummary` do core (Proposta, critérios com estado, testes com
  pessoas, decisões, créditos com licença e "o que mudei", limites, marcos). Vale para o Arquiteto e
  o Visionário; sem trabalho, não aparece. Montado no `MoldaSubmissionCard` (com o documento
  entregue, também quando o resumo do modelo não abre) e no `PintaSubmissionDocument` (com o
  `root` já lido pelo `loadPintaReviewDocumentURL`).
- Testes: `tests/lesson-brief-form.test.tsx`, `tests/faixa-work-panel.test.tsx` (Molda) e
  `tests/pinta-submission-faixa-work.test.ts` (Pinta, processo à parte com dublês do editor).

## Quem apresenta o curso (16/12/2026, Mesa da família, lote 4)

- Formulário do curso (`cursos/course-form-dialog.tsx`), logo depois da capa e só nos cursos que
  o adulto lê (público adulto ou curso para pais): "Quem apresenta" (`#presenterName`, até 80,
  `MAX_COURSE_PRESENTER_NAME_LENGTH` do core) e "Foto de quem apresenta" (`ImageUploader`
  `scope="course"` com URL manual, `#presenterPhoto`, como a capa). O PATCH leva `presenterName` e
  `presenterPhotoUrl` (vazio = `null`, apaga); no curso da criança os campos não aparecem e não vão
  no corpo (o Members guarda o que tinha). `CourseView.presenterName?`/`presenterPhotoUrl?`.
- Teste: `tests/course-presenter.test.tsx`.

## Dificuldade dentro da faixa (09/12/2026)

- `PedagogicalClassificationsEditor` é compartilhado pela ficha da atividade e pela aba Faixa e
  marcações do curso. A inclusão exige faixa, tema e dificuldade escolhidos explicitamente;
  ausência é **a revisar**, sem inferência de básico a partir de idade, ano ou nível legado.
- `pedagogicalClassifications` conserva objetivo, justificativa, conhecimentos necessários e
  apoios. Proposta e revisão editorial são estados distintos; revisão editorial não declara
  validação com estudantes. Cursos admitem intervalo de dificuldade. Um intervalo já cadastrado
  é preservado ao editar uma atividade.
- Os campos `levels` da ficha continuam sendo referências curriculares (0–12), com esse rótulo.
  Os nomes e os números históricos do contrato não são convertidos em dificuldade pedagógica.
- No formulário geral do curso, o seletor legado `level + track` diz Configuração das ferramentas
  e tipo de jogo. As opções e os valores continuam iguais; a orientação leva a dificuldade
  pedagógica à aba Faixa e marcações, sem alterar os contratos do Estúdio.
- O formulário do curso preserva o campo opcional e permite limpeza explícita por lista vazia;
  uma resposta antiga sem o campo não acrescenta classificação nem a remove silenciosamente.
- Provas dirigidas: `pedagogical-classifications-editor.test.tsx`,
  `course-band-panel-ui.test.tsx` e regressões da ficha. A validação do contrato é do Core/Members.

## Manifestos de bibliotecas e atividades (08/12/2026)

- `ActivityManifestImport` aparece na lista de bibliotecas e dentro de cada biblioteca. A lista
  recebe uma biblioteca inteira; o detalhe aceita biblioteca ou atividade avulsa no destino aberto.
  Arquivo JSON e colagem usam o contrato `@sistemazero/core/activity-manifests`: V1 interativo,
  orientações inline, até 50 atividades e 2 MiB. Projetos e anexos não são exportados parcialmente.
- A prévia é do servidor (`POST /api/activity-library/manifests/preview`), com os estados nova,
  atualizar, sem mudança e conflito. `ActivityManifestComparison` mostra as seções diferentes;
  o conteúdo detalhado só monta ao expandir. Conflitos exigem **manter** ou **usar arquivo**, sem
  escolha destrutiva prévia. Impedimentos sem ações disponíveis bloqueiam a aplicação. O aviso
  `library.reason` também aparece em atualização: metadados de biblioteca já publicada podem
  mudar no catálogo; as revisões publicadas das atividades permanecem iguais.
  `currentContent: null` em item existente também pode indicar limite de tamanho da comparação:
  mostre o recado do servidor e comparação indisponível, nunca um rascunho aparentemente vazio.
- Aplicar (`POST .../manifests/apply`) manda `expectedFingerprint` e conserva o mesmo corpo e
  `operationId` quando a resposta não chega. Edição de fonte invalida a prévia; recusa de prévia
  vencida pede outra conferência. Mudança de destino, permissão ou sessão descarta respostas
  atrasadas. O servidor mantém as identidades portáteis e detecta edição manual; a UI não deriva
  identidade de título, posição ou slug. Reimportar não remove atividades ausentes do arquivo.
- Importar grava rascunhos e dados de biblioteca, sem aprovar, publicar ou conceder acesso.
  Atividade avulsa abre o editor normal; biblioteca abre seu detalhe, com acesso aos rascunhos.
  Pontos importados atualizam a lista em grupos de cinco sem perder as páginas carregadas.
- `ActivityManifestExport` lê o conteúdo **salvo** pelos GETs `libraries/:id/manifest` e
  `activities/:id/manifest`. Edição local pendente desabilita o download. A equipe de leitura
  pode conferir arquivos e exportar; só a administração aplica. O JSON editorial
  contém respostas de referência e nunca é enviado ao catálogo infantil.
  O download usa JSON indentado quando cabe em 2 MiB; acima disso usa a forma compacta,
  sem acrescentar bytes ao teto. O arquivo baixado precisa ser aceito pelo próprio importador.
- Preserve fontes, componentes, cores e alvos de toque do Admin. Testes DOM isolados em
  `tests/activity-manifests-ui.test.ts`; prova de navegador em
  `tests/activity-manifests-browser.mjs` (UI real, fontes canônicas, API simulada). A prova SQL
  real e as verificações de acesso ficam nas suítes Members/BFF; esta UI não as substitui.

## Missões do computador: escolher, testar, conferir e levar para a aula (28/12/2026)

- A página é `membros/cursos/[courseId]/aulas/[lessonId]/missoes`, aberta pelo "Ver missões" do editor de atividades
  de curso kids (`missoesHref` no `LearningBuilder`). Faixa, missão e aba moram no endereço, por `history.pushState`:
  o Voltar do navegador anda pelas abas e os filtros ficam. A faixa e a matéria começam pelas marcações do curso.
- O catálogo é gerado (`src/lib/missoes-do-computador/<faixa>.json`, por
  `docs/aulas-interativas-tecnico/computador/gerar.ts`) e cada faixa só é baixada quando escolhida. Não edite à mão.
- `conferir.ts` roda o exemplo da missão no motor do core e diz qual regra ele não cumpre; `em-palavras.ts` escreve
  regra e ação em frases. `ConferirMissao` serve à página e à missão que já está na aula.
- `testar-missao.tsx` (carregada sob demanda) mostra a tela da criança com "O que já foi feito" ao lado. Ela depende das
  cores do Kids: o `globals.css` importa `@sistemazero/ui/palettes.css`. Sem ela, balão, cartões e bordas somem.
- Testes: `tests/missoes-do-computador.test.ts` (todas as missões, em palavras) e `tests/missoes-browser.mjs` (joga a
  página num navegador em três tamanhos e grava as fotos em `.cache/missoes-do-admin`).

## Bibliotecas: autoria e importação de desafios interativos (08/12/2026)

- A variante `modality: 'interactive'` usa `format: 'solve'` e desafios `ordering`, `grid_path`
  ou `pattern`. `ActivityInteractionEditor` (`bibliotecas/activity-interaction-editor.tsx`) edita
  enunciado, pistas, cartões/dependências, mapa e padrões por campos visuais, sem JSON livre.
  `DraftContentEditor` oferece guias inline; `EditorialReviewPanel` preserva a revisão normal.
- `MissaoSaberImport` prepara um modelo por vez na biblioteca escolhida: **9 modelos, 3 por faixa**
  Explorador (7–8), Construtor (9–10) e Inventor (11–12). POST cria o rascunho; PUT grava o conteúdo.
  A mesma preparação conserva requestIds e rascunho ao repetir uma falha. Não gera aprovação,
  revisão publicada, licença ou venda. O módulo `/activity-interactions/pilot` contém soluções:
  seu uso é editorial, nunca no bundle da criança. Idade, faixa e nível são marcações separadas.
- Bibliotecas com política curricular continuam exigindo referências; os modelos não inventam
  códigos BNCC. Outra pessoa da equipe revisa a prévia antes de publicar. Esta entrega não
  publicou bibliotecas/atividades remotamente. Preserve componentes e tokens visuais do Admin;
  o conteúdo aproveitado do Missão Saber não traz o CSS nem a interface daquele aplicativo.
- Testes: `activity-interaction-editor.test.tsx`, `missao-saber-import.test.tsx` (fixture isolada),
  `activity-libraries-ui.test.ts` e regressões de autoria. Os typechecks focais verificados estão
  verdes; a checagem completa continua pendente no CI. Evidências e limites em
  `docs/bibliotecas-de-atividades/atividades-interativas-2026-12-08.md`.

## A virada das criações (08/12/2026, lote V7b-admin)

- **Aba "Virada das criações"** em Configuração, Transição (`/admin/virada-das-criacoes`, só
  superadmin e admin, `TRANSICAO_TABS` e `RESTRICTED_PATHS` em `components/admin/nav.ts`). Cliente
  `app/admin/virada-das-criacoes/creation-cut-client.tsx`, textos em `lib/creation-cut.ts`, BFF
  `server/creation-cut.ts` e `app/api/creation-cut/*` (só repassa ao Gateway, com o corpo refeito
  por um esquema estrito). ⚠️ O navegador nunca monta a prévia: ela volta como um selo opaco do
  Members e vai de volta igual.
- **Confirmar a identidade** (`server/session-step-up.ts`, `app/api/session/step-up`): o mesmo
  `POST /auth/session/step-up` do Família. Use para outra ação que peça login recente.
  - O Auth devolve só o access novo (sem `refreshToken`): `setAccessCookie` regrava só ele, e o
    cookie do refresh fica.
  - ⚠️ A prova vai por `gatewayFetchWithoutRetry`, nunca pelo `gatewayFetch`: o refresh-on-401
    mandaria a mesma senha ou código de novo e contaria o erro duas vezes. O access vencido é
    renovado antes, sem a prova.
  - ⚠️ A senha ou o código errado é 401 do Auth com a sessão viva. O BFF devolve 401 com o código
    da recusa (`STEP_UP_PROOF_REFUSAL_CODES`, `lib/session-step-up.ts`), e qualquer outro 401 como
    `UNAUTHENTICATED`. O painel chama `apiSend(..., { refusalCodesOn401 })` e mostra o recado; sem a
    lista, todo 401 vai ao login. Outra tela de confirmação declara os mesmos códigos.
- **Depois da virada (09/12/2026):** o cartão "Ancorar os sujeitos" roda também com a fonte em
  `canonical` (a mesma prévia, `ANCORAR` e sem login recente) e liga quem tem histórico e nenhuma
  criação antiga. O texto do cartão troca pelo `afterVirada` de `CREATION_CUT_FLOW` quando o estado
  diz `canonical` (`StepCard` recebe `sourceMode`). A prévia traz `historyOnly`. Detalhes:
  `docs/implantacao/escola/README.md`, "Ancoragem depois da virada".
- Testes: `tests/creation-cut-bff.test.ts`, `tests/creation-cut-ui.test.tsx`, `tests/nav.test.ts`,
  `tests/session-step-up-no-retry.test.ts`, `tests/api-step-up-refusal.test.ts`.
  Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V7b-admin".

## O padrão do ranking pela idade no placar e na ficha (07/12/2026)

- O placar da faixa (`lib/band-scoreboard.ts`) recebe `rankingDefault` POR CRIANÇA em cada item (saiu
  o da página: na faixa da turma cabem idades diferentes). "Desligado pelo padrão da idade" e, na
  ficha, "Ranking ligado/desligado pelo padrão da idade" (`bandDefault` agora é pela faixa da idade).


## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- Saiu `lib/course-legacy-journey.ts`: o formulário do curso não manda mais `careerSlot` nem
  `journeyRole` (o members ignora os campos e ele mesmo tira a posição antiga ao salvar).
- `CourseView` (`lib/types.ts`) sem `careerSlot`, `journeyRole`, `hasShowcaseBlock` e
  `creatorPlanning`; saiu o aviso das "aulas planejadas" do formulário (a regra saiu do members).
- `lib/course-errors.ts`: os 409 `CAREER_SLOT_CONFLICT` e `NO_SHOWCASE_BLOCK` não existem mais no
  members; código desconhecido mostra o recado do servidor.

## A faixa no lugar do posto (07/12/2026, trilhas por faixa, lote FK)

- Alunos (`membros/children-client.tsx`): a coluna "Nível" virou "Faixa" (`overview.ageBand`, o
  retrato da faixa que o members manda; nome pela autoria com `bandName`, "Sem faixa" sem retrato).
- Ficha (`membros/[userId]/member-detail-client.tsx`, aba de XP do adulto): "Faixa: Realizador" no
  lugar do posto (a criança vê a faixa na aba "Trilhas e conquistas").
- Ranking da comunidade adulta (`membros/ranking`): saiu a coluna "Nível". Saiu `lib/student-rank.ts`.
- Saiu o teste órfão `tests/mastery-evidence.test.tsx` (as fixtures já tinham saído no U4).

## A tela antiga das trilhas saiu (07/12/2026, trilhas por faixa, lote FE)

- **Saiu:** "Cursos e trilhas › Trilhas" (`app/admin/membros/trilhas`, Lote 9), o BFF
  `app/api/editorial/tracks/**` e `app/api/editorial/track-order`, as funções de trilha de
  `server/editorial.ts`, a aba de `CURSOS_TABS` e o `alsoMatch`. `/admin/membros/trilhas` leva à
  Matriz (`/admin/faixas/matriz`, 308, `redirects()` do `next.config.ts`; teste em
  `tests/retired-journey-redirects.test.ts`). Toda trilha (livre, dos pais, "outras") é da Matriz.
- **"Quem já começou"** veio para o editor da trilha (`faixas/trilhas/track-editor.tsx`, só na trilha
  salva, relido depois de cada gravação): `GET /api/members/faixas/trilhas/[id]/quem-comecou` →
  `getBandTrackStartStats` (`server/band-authoring.ts`: id não UUID = 404 sem chamar o gateway;
  contrato estrito `BandTrackStartStatsSchema` do core, trilha errada = 502; sem cache). O texto é o
  `trackStatsLine` (agora em `lib/band-tracks-admin.ts`). Só os cursos contam; atividade não entra.
- `lib/editorial-tracks.ts` virou `lib/track-course-options.ts` (só `loadTrackCourseOptions`, usado
  pelo seletor de cursos do editor; teste `tests/track-course-options.test.ts`).
- Testes: `tests/band-track-stats-bff.test.ts`, `tests/faixas-ui.test.tsx` (Editar trilha),
  `tests/band-tracks-admin.test.ts`, `tests/nav.test.ts`.

## Faixas e trilhas no lugar da Jornada (07/12/2026, trilhas por faixa, lote U4)

As seções mais abaixo sobre a Jornada do Criador (editores Kids e adulto, `creator-curriculum-editor`,
`course-curriculum-placement`, "Lugar na Jornada", Revisar Maestrias) são histórico: tudo saiu.
Hoje:

- **Menu "Faixas e trilhas"** (`/admin/faixas`, abas `FAIXAS_TABS` em `components/admin/nav.ts`):
  Faixas (nome, cor, frase, anos e guia de cada faixa), Matriz de trilhas (área × faixa), Editar
  trilha (`faixas/trilhas/[id]` e `nova`, itens em ordem com a marca de desafio e a trilha
  seguinte), Recursos das ferramentas (a política de cada faixa) e Cobertura da BNCC. BFF em
  `app/api/members/faixas/**`, servidor em `server/band-authoring.ts`, desafios pela `nextTrackId`
  em `lib/band-tracks-admin.ts`.
- **Curso:** a aba "Faixa e marcações" (`membros/cursos/[courseId]/course-band-panel.tsx`: faixa ou
  todas as idades, área principal, curso de apoio, BNCC e competências; rota
  `api/members/courses/[id]/band-markings`). O formulário e a lista de cursos não mostram mais a
  posição na Jornada. ⚠️ Até o lote final tirar `careerSlot`/`journeyRole` do contrato do members,
  o curso antigo que ainda guarda a Jornada manda o neutro (`careerSlot: null`, `journeyRole:
  'reward'`) ao salvar, para o servidor não recusar a edição (`lib/course-legacy-journey.ts`).
- **Ficha da atividade** (`bibliotecas/activity-record-editor.tsx`): faixa (sem Realizador), área
  da trilha e competências socioemocionais.
- **XP e liga** (`membros/ranking`, aba Kids): o placar da faixa no mês ou na semana, com quem está
  fora e o motivo (`band-scoreboard-content.tsx`, BFF `api/admin/ranking/faixa`, que acrescenta o
  nome da criança e do responsável). A comunidade adulta segue com a lista de XP.
- **Ficha da criança:** a aba "Trilhas e conquistas" (`membros/[userId]/scorecard-tab.tsx`, BFF
  `api/members/[userId]/scorecard`; `?aba=trilhas` abre direto). O adulto segue com a aba antiga.
- **Indicadores:** "Em que faixa estão as crianças?" (`lib/indicators.ts`, `orderedBandCounts`).
- O `toCsv` (`lib/referral-origin.ts`, usado pelos CSVs do Admin) neutraliza fórmula: texto que começa com `= + - @`, tabulação ou retorno ganha `'`.
- Divergências registradas no README da frente (`docs/implantacao/trilhas-faixas/README.md`, U4).

## A cópia da galeria da aula da escola (revisão do D3, 06/12/2026)

`components/professor/gallery-submission-viewer.tsx` abre as cópias pelos leitores do member-shell
(`lib/gallery-snapshot.ts`): o Estúdio pelo materializador do core, que lê o manifesto v1 e o selado
v2 (a cópia de um trabalho da aula do tablet ou da casa do perfil da escola), e o Pinta por
`readGalleryPintaCopy` (o desenho de sempre ou o documento completo da aula, formato 8, aberto com
`initialDocument`; baixar leva o arquivo da galeria do Pinta). Detalhes na seção D3 de
`docs/implantacao/escola/README.md`.

## Escolas (Sistema Zero Escola, lote G, 05/12/2026)

`/admin/escolas` (Pessoas, ícone `School`, `roles: TEAM_ROLES` do core): a equipe lê, Admin muda
(a borda confere com `TEAM_ADMIN_ROLES`). Lista com o resumo de cada escola: o serviço manda o
resumo (`school`) na própria lista `kind=escola` e o BFF corta a página de 20, com UM pedido à borda
por página (nunca ler o bloco `/school` de cada escola: esgota o teto de leituras da equipe); sem
resumo, `summary: null`, "Não carregou". Página da escola em
`app/admin/escolas/[id]/` com as abas Contrato, Bibliotecas, Cobranças, Implantação, Gestão e
Encerramento (`?aba=`). O preço do mês sai de `schoolMonthlyPrice` (`@sistemazero/core/school-pricing`)
com as faixas do contrato; o valor da cobrança é sempre do serviço. A nota fiscal sobe pelo
`FileUploader` (presign privado) e o serviço guarda a chave sem `r2priv:` (`invoiceKeyFromReference`).
Só PDF: a tela confere o tipo, e o BFF e o serviço a chave (`schoolInvoiceKeyRefusal` do core).
Quem só lê vê os botões e os formulários das abas apagados (nunca sumidos), com `ReadOnlyNotice`.
O convite é sempre da gestão (o BFF força `role: 'gestao'`). BFF `src/server/schools.ts` + 18 rotas
em `src/app/api/admin/schools/**` (corpos remontados por campo, id torto = 404 sem gateway). Réguas
puras em `src/lib/schools.ts`. Testes: `tests/schools-bff.test.ts`, `tests/schools-ui.test.tsx` e
`tests/nav.test.ts`. Detalhes e limites: `docs/implantacao/escola/README.md`, seção G.

## Referências da BNCC no editor de aula (05/12/2026, Sistema Zero Escola E6)

`components/editor/lesson-curriculum-refs.tsx`, no painel Dados do editor de aula: o código e o texto
de cada habilidade, até 20, com a régua do core (`@sistemazero/core/learning/curriculum-refs`) antes
do servidor. BFF `app/api/members/lessons/[id]/curriculum-refs` (GET e PUT, a lista inteira). Só
`superadmin`/`admin` gravam. Teste: `tests/lesson-curriculum-refs.test.tsx`.

## Oficinas: gravação dos encontros online (proposta Família, Etapa 4, 05/12/2026)

"Nova turma" e "Editar turma" (`oficinas/workshops-admin.tsx`, `RecordingPolicyFields`) ganharam
"Gravar os encontros", DESLIGADO por padrão e escondido no presencial. Ligado: a finalidade ("Rever
o encontro, só a turma") e os dias guardados (1 a 90, padrão 30), conferidos por
`liveRecordingPolicyIssue` antes de sair. A criação só manda `recordingPolicy` quando ligado; a
edição passa a política (ou `null`) a `cohortPatch` (`lib/live-teachers.ts`), que só põe o campo no
PATCH quando ele muda. Editar avisa que mudar pede de novo a autorização de todas as famílias.
Testes: os três casos de gravação em `tests/live-workshops-admin.test.tsx` e
`tests/live-teachers.test.ts`.

## Oficinas: venda às famílias (proposta Família, Etapa 4, 05/12/2026)

`app/admin/oficinas/sale-fields.tsx` (`SaleFields`, `saleOf`), na criação e nas configurações da
turma: "Vender ingressos desta turma no Família" com o preço de cada encontro e, opcional, "Turma
inteira, preço de cada encontro" (turma exclusiva: uma família compra a turma toda e convida as
outras; em branco = só por vaga). A régua é do Core (`liveCohortSaleIssue`); o toggle tem
`data-sale-toggle`. Testes: `tests/workshop-sale-fields.test.ts`.

## Oficinas: turma online ou presencial (proposta Família, Etapa 4, 05/12/2026)

"Nova turma" (`oficinas/workshops-admin.tsx`, `CohortCreateDialog`) ganhou "Formato" (Online ao
vivo / Presencial, `LIVE_DELIVERY_MODES` do Core) antes das vagas; as vagas vão até o teto da
modalidade (`LIVE_CAPACITY_LIMITS`: 8 e 20; o campo remonta com o teto ao trocar). O pedido leva
`deliveryMode`. O cartão da turma diz o formato. O members confere tudo de novo. Teste: "turma
presencial" em `tests/live-workshops-admin.test.tsx`.

## Medição do Jogo de Treino na autoria (Etapa 3, 05/12/2026)

`MeasurementsPanel` (`app/admin/bibliotecas/measurements-panel.tsx`), embaixo das revisões no
`draft-workspace.tsx` quando há revisão publicada: lê `GET /api/activity-library/activities/
:activityId/measurements` (`getActivityMeasurements` em `server/activity-library.ts`) e mostra por
revisão, variante, etapa e "Fazendo/Depois de concluir": rodadas, acertos, de primeira, tempo visível
registrado e dias com registro. Nomes de variante e etapa vêm do rascunho (`measurementLabels`); etapa
que mudou de id numa revisão antiga aparece como "Etapa de outra versão". Sem perfil na tela.
Fatias de tempo não são visitas; não calcular média por passagem ou criança. A fase é
observada na coleta do player, sem inferir eficácia.
Teste: `tests/activity-measurements-panel.test.tsx`.

`AssessmentResultsPanel` (`app/admin/bibliotecas/assessment-results-panel.tsx`, card "Resultado do
simulado"), logo abaixo da medição quando há revisão publicada e alguma variante do rascunho é
`interactionPolicy.mode = 'assessment'`: lê `GET /api/activity-library/activities/:activityId/
assessment-results` (`getActivityAssessmentResults`) e mostra, por revisão (seletor quando há mais
de uma; a mais nova por padrão), entregas, média de acertos, tempo médio por trecho e, por questão,
acerto, branco, erro típico, tempo médio e quantos pediram a leitura. Agregado do Members, sem
perfil. Teste: `tests/activity-assessment-results-panel.test.tsx`.

## Bibliotecas: frases do Contar (Jogo de Treino, 05/12/2026)

Etapa "Reflete" no `variant-editor.tsx`: campo "Frases para a criança escolher" (`LinesField`, uma
por linha, até 6). Esvaziar tira a chave `statements` (nunca lista vazia, que o core recusa). Teste:
`tests/activity-reflection-statements-editor.test.tsx`.

## Bibliotecas: Estúdio desta variante (Jogo de Treino, 05/12/2026)

`VariantStudioFields` (`app/admin/bibliotecas/variant-studio-fields.tsx`), no editor da variante
depois dos objetivos e só sem projeto base ou com base do Estúdio: "Paleta" ("Paleta inteira" + os
6 degraus de `ACTIVITY_STUDIO_LEVEL_LABELS`), "Montador por cartões", "Blocos sempre à vista" e
"Extensões que a criança pode usar" (uma por linha, `LinesField`). Cada mudança passa por
`changeVariantStudio` (`lib/activity-library.ts`), que tira listas vazias e devolve `undefined`
quando nada foi escolhido (o campo some do conteúdo). ⚠️ A dica do campo avisa: `allowExtensions`
precisa trazer todas as extensões do projeto de partida, senão o Estúdio não o abre. Teste:
`tests/activity-variant-studio-fields.test.tsx`.

## Bibliotecas: ficha da atividade (Etapa 3, 05/12/2026)

`ActivityRecordEditor` (`app/admin/bibliotecas/activity-record-editor.tsx`), o cartão "Ficha" do
editor do rascunho, logo depois de "Geral": "Esta atividade tem ficha" liga/desliga
(`newActivityRecord` em `lib/activity-library.ts`: nível 0, sem idade, sem área); nível inicial e
final (0–9 com a referência BNCC, o final nunca antes do inicial), idade sugerida opcional (3–17),
área principal (agrupada por disciplina) e até 2 secundárias (a principal sai da lista). Cada
referência curricular ganhou "Onde se pratica" (`PRACTICE_LABELS`). Os caminhos das faltas da
prévia têm rótulo (`PATH_LABELS`: ficha, níveis, área principal...). Teste:
`tests/activity-record-editor.test.tsx`.


## Bibliotecas: objetivos do Estúdio da variante (P1-11 F3, 05/12/2026)

No editor da variante (`bibliotecas/variant-editor.tsx`), "Objetivos do Estúdio (conferência
automática)" reaproveita o editor JavaScript dos desafios (`ActivityStudioObjectivesEditor`, em
`components/editor/game-objectives-editor.tsx`): identificação editável (sem espaços; novas
nascem `objetivo-N`) e sem "desafio extra". O critério "Conferência automática" escreve
`studio-objective:<identificação>`; as variantes que conferem o mesmo critério repetem a
identificação. A prévia acusa `RULE_REF_UNRESOLVED` ("Conferência automática sem objetivo").
Teste: `tests/activity-studio-objectives-editor.test.tsx`.

## Jornada única: diretriz confirmada, corte ainda pendente (04/12/2026)

Jornada do Criador tem uma autoria e os mesmos IDs de cursos/aulas/vídeos para Kids,
Família (adulto aprendiz) e Escola (formação dos docentes). Outros cursos são exclusivos
do seu destino. O editor deverá ser único, com prévias dos aplicativos. Não gerar três
cópias nem usar `learner=parents` para representar o adulto aprendendo criação.
Fonte, leitores, persistência e direitos precisam ser cortados em conjunto; a estrutura atual
ainda tem duas políticas e seed duplicado. Ler
`docs/implantacao/admin-melhoria/jornada-compartilhada.md` antes de alterar essas fronteiras.
Escola não ganha licença pela existência do papel Professor de autoria no Admin.

## Melhoria do admin (03 e 04/12/2026)

Lotes, provas e limites ficam em `docs/implantacao/admin-melhoria/README.md`. Leia esse
documento antes de mexer no menu, nas abas, no filtro de público, na Caixa ou nos papéis.

**Menu** (`components/admin/nav.ts`, fonte única). São cinco partes:
- dia a dia, sem título: Hoje, Caixa, Revisão da semana, Indicadores;
- Pessoas: Famílias;
- Conteúdo: Publicação, Faixas e trilhas, Cursos, Bibliotecas, Oficinas, Comunidade, Como fazer,
  Jogo (07/12/2026: a Jornada saiu e as trilhas ficam em Faixas e trilhas);
- Negócio: Vendas, Ofertas e preços, Origem das vendas, Custos de uso;
- Configuração: Equipe e filas, Políticas, Auditoria, Transição.

As telas que saíram do menu viraram abas (`*_TABS`) e continuam no mesmo endereço. O `alsoMatch`
liga cada uma ao item dono. O público (Família, Kids) é um filtro no `AdminHeader`, no mesmo
`platform-store`.

**Caixa** (`server/caixa.ts` + `lib/caixa.ts`). Junta as filas que já existem numa lista só:
- projetos, recados, dúvidas das aulas, Atendimento e comunidade;
- casos protegidos, só para superadmin e admin (`canReadProtected`);
- o dono, o substituto e o prazo de cada fila vêm de Equipe e filas, no Helpdesk.

Cada fonte falha sozinha e aparece como "Não carregou", nunca como lista vazia. O chip do menu lê
`?resumo=1`. O navegador deduplica e limita as leituras; o BFF sempre revalida as fontes,
sem reutilizar contagens após mudanças de papel ou afastamento de um caso protegido.

**Leituras novas:**
- Indicadores (`/admin/indicadores`), em três abas, com contas de teste fora;
- Revisão da semana (`/admin/revisao`), com sinais lidos pelo BFF e congelados ao fechar;
- horas da equipe ("Semana em horas" no Hoje);
- Publicação, trilhas, Dúvidas das aulas e a aba Saúde do curso.

**Papéis:**
- `ADMIN_ROLES` (quem entra) inclui o `professor`;
- `isTeamRole` (superadmin, admin, staff) é a régua das rotas e telas da equipe;
- `canWriteRole` (superadmin, admin) continua para quem muda configuração.

**Professor** (Lote 16). Entra com o menu reduzido: Hoje (o Hoje da professora), Caixa (só as
dúvidas das aulas dele), Indicadores (só Aprendizagem), Publicação e Meus cursos.
- O resto do painel fica fechado por lista de permitidos (`teachingMayOpen`, no `proxy.ts`).
- Toda rota nova do BFF que não seja do professor confere `isTeamRole`, ou deixa a borda
  recusar.
- Nunca use `isAdminRole` como régua de rota da equipe.

Na revisão de 04/12, Professor cadastrado ganha somente `Minhas horas` no Hoje, pelas folhas
`/api/team/hours/mine`. Equipe e filas, capacidade agregada e horas de outras pessoas continuam
fechadas. A capacidade semanal é histórica e imutável; ausência de prova ou de submissões não
significa carga baixa. Sinais da revisão semanal são calculados e assinados no BFF, preservando
o JWT humano. Custo informado é o custo observado do Estúdio; Pensa/Mural sem custo registrado
não são tratados como gratuitos. Trilhas da Família incluem também cursos parentais existentes,
sempre por referência. Detalhes em `docs/implantacao/admin-melhoria/revisao-2026-12-04.md`.

## Mensalidade da família (proposta Família, 04/12/2026)

Vendas › "Mensalidade da família" (`/admin/pagamentos/mensalidade-familia`,
`monthly-review-client.tsx`): duas filas. **Valor da mensalidade na Efí** (Payments): a mudança
que não se confirmou sozinha; "Ler a Efí agora" abre o detalhe (valor que a Efí cobra, próxima
cobrança, cobranças novas desde o pedido) e só então aparecem "Fica o valor novo" e "Fica o valor
anterior", habilitados por `canConfirm`/`canRestore` e com a nota de 10+ caracteres; `consumerId` e
`key` vêm do item. Fechar só registra (nada muda na Efí). **Crianças extras em conferência**
(funil): "Conferir de novo" manda a mesma chave e fica apagado enquanto a mesma chave está na
revisão da Efí acima ("Feche lá primeiro"); "Encerrar a extra" só para a que nunca entrou na
mensalidade, com a nota. A equipe lê; só a administração muda (`canWrite` + `ReadOnlyNotice`; a
borda e os serviços recusam de novo). Fila que não carrega diz o motivo, nunca "vazia". BFF:
`server/family-monthly-reviews.ts` + `server/family-monthly-review-endpoints.ts` e cinco rotas
finas em `app/api/payments/mensalidade-familia/{payments,payments/[id],payments/[id]/resolve,
extras,extras/[action]}` (leitura `allowStaff`, escrita só admin; corpo JSON até 2 KiB conferido
pelos schemas do Core; `private, no-store`). Testes: `tests/family-monthly-review-boundaries.test.ts`
(fixtures `family-monthly-review-bff.ts` e `family-monthly-review-ui.tsx` em processo isolado).

## Saída antecipada do plano de 12 meses (proposta Família, 04/12/2026)

Na ficha da família (`familias/[familyId]/early-exit-panel.tsx`): o que pode ser encerrado hoje
(plano de 12 meses e crianças extras anuais, com a prévia "se sair agora") e as saídas pedidas,
com a memória e o estado de cada devolução. BFF: `GET /api/familias/:id/saidas`,
`POST /api/familias/saidas` (corpo estrito do core) e `POST /api/familias/saidas/retomar`, todos
pela borda com o JWT de quem está na tela. A equipe lê; só a administração encerra (o botão fica
apagado para quem só lê, e a borda e o funil recusam de novo). Uma operação por confirmação:
repetir o clique retoma a mesma saída. A resposta é conferida pelo contrato do core antes de
mostrar valores. "Devolvido" só aparece com a liquidação confirmada pelo provedor.

## Estorno de curso cujo crédito já foi usado (proposta Família, 04/12/2026)

"Se já houve uso, vincular os pedidos para conciliação e tratamento dos direitos aplicáveis, sem
criar cobrança automática de surpresa." Em Vendas (`pagamentos/transacoes/transactions-client.tsx`)
a venda de um curso avulso mostra "Crédito do curso" (`PaymentRow.courseCredit`, opcional: Payments
antigo não manda). Com o crédito APLICADO, a confirmação do estorno mostra o pedido da família que
usou o crédito e a caixa "Conferi o pedido ligado e quero estornar o curso."; "Sim, estornar" fica
apagado até marcar, e o POST leva `{courseCreditAcknowledgment: {claimId, orderId}}` da tela. O
Payments confere a reserva e o pedido de novo (tela velha → 409 `COURSE_CREDIT_CONFLICT`) e grava
quem conferiu (`x-auth-user-id` da sessão; nada de ator no corpo). Recusas comprovadas antes de
efeito (`REFUSED_BEFORE_EFFECT`: crédito da troca ou do curso em uso, conferência exigida, tela
velha) fecham a confirmação sem deixar "pedido pendente". O BFF
(`api/payments/transactions/[id]/refund`) aceita o corpo vazio (estorno de sempre) ou só essa
conferência (`lib/refund-request.ts`, estrito; o resto 400 antes do gateway). Testes:
`tests/refund-confirmation.test.tsx` e `tests/refund-request.test.ts`.

## Sem console de instituições (proposta Família, 03/12/2026)

A proposta `docs/propostas/sistema-zero-familia-2026-12-03` não tem produto de instituições. O grupo
"Instituições" do menu, as telas `/admin/instituicoes`, o BFF `api/admin/institutions` e os testes
deles saíram. Não recrie a clínica, a parceira, o código nem a cortesia: a parte das escolas voltou
como "Escolas" (lote G, seção acima), só para escola.

## Hold do histórico de denúncias (03/12/2026)

`readLegacyReports` reconhece somente503 com código `HUB_LEGACY_REPORT_HISTORY_HELD`. A aba mostra situação de encaminhamento protegido, sem contador ou falso vazio; pendências e recursos continuam carregando. Falha genérica não é convertida em hold. Não atribuir autorização protegida ao papel Admin da fila comum.


## Preços familiares e bibliotecas livres (03/12/2026)

`/admin/catalogo/familias` conserva4ofertas gerais ("Assinatura familiar" e "Criança extra", proposta Família) e prepara2condições por biblioteca escolhida.
`family-library-prices.tsx` pesquisa nomes/slugs publicados pelo Catalog (`libraries/search`),
percorre páginas e pede `source/library` pelo UUID antes da confirmação. Nome/versão/fingerprint
vêm do Members; o navegador não classifica assunto, capacidade ou preço. Preparar envia somente
operação, hash da tabela e seleção/fingerprint conferidos. Resposta perdida reaproveita operação;
recibo precisa corresponder à seleção e foca o produto na gestão. Não ativa oferta nem venda.

`family-price-revisions.tsx` navega ofertas e aceites independentemente; `productId` filtra ambos.
Snapshot da tela fica vinculado ao produto consultado: trocar seleção retira as ações antigas,
resposta divergente é recusada, carga bloqueia ações, página vazia conserva o retorno. A palavra
"página" é explícita; não tratar100itens como inventário completo. `family-price-history.tsx`
navega revisões/eventos além20 com head atual intacto; cursor de evento conserva UTC6casas,
tipo e operação. Fonte2condições/valores/capacidade vem do Core, sem enum de bibliotecas.

BFF `src/server/family-catalog.ts` + `api/catalog/family-prices/{source/library,libraries/search,state}`
confere seleção/cursor pelo Core, mantém no-store e não envia ator no corpo. Fonte atual é
consultada novamente no servidor antes de preparar; a pesquisa não qualifica uma venda.
Provas: `tests/family-catalog-bff.test.ts`, `tests/family-library-prices-ui.test.ts` (5cenáriosReact
em processo isolado, transporte explicitamente simulado) e `tests/family-catalog-browser.mjs`
(5larguras, execução somente no CI). Não usar a prova de UI como aceite da fonte/checkout;
SQL/TCP Members→Catalog e gates remotos são separados. Sem mudança no MemberShell.

## Origem e destino dos recados (P1-14, 02/12/2026)

O diálogo do recado mostra "Origem e destino" (`help-route-panel.tsx`, BFF
`/api/members/teacher-threads/[id]/roteamento`) e Recados mostra o resumo da fila só com
contagens (`help-queue-summary.tsx`). O painel de atendimento aceita solicitante sem e-mail
(relato protegido da criança).
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Bibliotecas de atividades (P1-10 B4, 02/12/2026)

`/admin/bibliotecas` (Conteúdo, ícone `Library`): a equipe lê (`ReadOnlyNotice`); Admin cria
bibliotecas livres (slug imutável, currículo opcional), escreve rascunhos, revisa e publica.
BFF `src/server/activity-library.ts` + 15 rotas finas em `src/app/api/activity-library/*`
(private, no-store; corpo validado pelo Zod do Core, campo a mais = 400; id do caminho igual
ao do corpo). Modelo puro em `src/lib/activity-library.ts` (recados, rótulos (os de ferramenta,
aparelho e formato são reexportados do Core `ACTIVITY_*_LABELS` desde 05/12/2026), caminho das
faltas "variante 1 › etapa 2 › documento da criança", edições imutáveis do rascunho,
`pendingRequestIds`: o mesmo pedido sem resposta repete o mesmo `requestId`, que o Members
trata como replay). Telas em `app/admin/bibliotecas/`:
- Rascunho (`draft-workspace.tsx`): salvar manda `expectedVersion`; "Gerar a prévia" só com
  tudo salvo; prévia desatualizada quando `draftVersion` ≠ versão do rascunho; publicar só
  com aprovação (`approved`) da prévia atual com o mesmo `contentSha256`, e
  `expectedCurrentRevisionId` = a revisão `current` (ou null).
- Revisão (`editorial-review-panel.tsx`): uma linha por variante × critério (projeto base
  "Não cumpre" e solução "Cumpre" de partida). Quem salvou o rascunho é recusado pelo
  servidor (`SELF_REVIEW`); a tela não tenta adivinhar. Vale a revisão MAIS RECENTE da prévia:
  pedido de mudanças depois de uma aprovação segura o publicar. A prévia também vence quando a
  biblioteca muda (`libraryVersion` ≠ versão da biblioteca), como no Members.
- Materiais (`materials-panel.tsx`): SHA-256 no navegador → reserva → PUT direto no R2
  privado (`activity-materials/<sha256>`) → confirmação `{materialId, sha256}`. O PUT assina
  `x-amz-checksum-sha256` (R2 recusa outro corpo: a URL de 1 h não troca os bytes depois de
  confirmar); ⚠️ o CORS `admin-direct-upload` do bucket privado precisa liberar esse cabeçalho
  (`scripts/r2-cors-private.ts` acrescenta; aplicar com `--apply` por ambiente). A confirmação
  usa `requireLocalAdminSession` (token conferido, nunca `getSession`), relê o objeto e manda os
  fatos MEDIDOS assinados com `ADMIN_HMAC_SECRET` (`admin-bff`); o Members confere contra a
  reserva. Licença E nota da licença obrigatórias. Reserva de arquivo já confirmado devolve
  `upload: null`. O `requestId` da reserva é liberado assim que ela responde (o replay devolveria
  a reserva vencida). A lista de materiais do Members traz os 200 mais novos (limite conhecido).
- ⚠️ `fieldset` não encolhe sozinho: todos levam `min-w-0` (a 320px estourava a página).
Testes: `tests/activity-library-bff.test.ts`, `tests/activity-libraries-ui.test.ts`
(fixture em processo isolado), `tests/nav.test.ts` e o navegador
`tests/activity-library-browser.mjs` (no ci.yml). Sem `ADMIN_HMAC_SECRET` a confirmação
de material responde 503 `ADMIN_HMAC_NOT_CONFIGURED`; sem R2, 503 `MEDIA_NOT_CONFIGURED`.

## Histórico de aprendizagem (P1-02 A1+A2 etapa 1, 02/12/2026)

/admin/historico-aprendizagem (admin|superadmin) e BFF src/server/learning-history.ts
→ /api/learning-history/{cobertura,plans,plans/[planId],plans/[planId]/preview,decisions}
(⚠️ não usar o segmento `coverage`: o .gitignore da raiz ignora a pasta e o arquivo some do commit),
private no-store. Modelo puro em src/lib/learning-history.ts: seleção padrão só
classified sem decisão; confirmLearnerHistory só nos sujeitos com aula de criança;
replaces = currentDecisionId; lotes ≤50 itens e 1.000.000 bytes, enviados um por vez.
Crianças exigem um passo próprio (crianças e famílias bloqueadas + caixa). Componente
testado em processo isolado (tests/fixtures/learning-history-ui.tsx). Não aplica
nada na staging por si; quem executa é a coordenação (classificacao-aprendizagem.md).
Exceção à regra dos IDs: a tabela mostra o código curto de cada pessoa e o código da
captura, porque a página não busca nomes (privacidade) e o código é o que reabre a captura.
Lote recusado mantém o aviso e o motivo digitado e reabre a captura (heads novos).

## Remoção adulta V2: confirmação não equivale à execução

Preflight e acompanhamento usam Core/account-removal/admin; execução vem do
worker composto no Auth (paused/enabled), não de configuração do BFF. Explicar
bloqueio imediato antes de confirmar, sem prometer prazo de limpeza. BFF
correlaciona alvo/caso/operação e canonicaliza IDs com IdentityUuidSchema;
private,no-store também nos erros. AuthSQL4/30, HTTP143/592 e BFF5/31;
047002 corrigida,047001durabilidade e046 continuam abertas. Não habilitar
remoção automática por esta entrega nem presumir rollout.

## Direitos de acesso (P1-03, 01/12/2026)

`/admin/membros/direitos` (aba Direitos em Alunos, só no Kids): consulta do perfil, conferência da
cobertura (só licença), concessão manual com prazo e motivo e revogação (só administração; a
equipe lê), sombra e inventário dos direitos antigos. BFF em `src/app/api/access-rights/*` via
`src/server/access-rights.ts`. Prova: `tests/access-rights-browser.mjs`.
- ⚠️ Componente filho que pede dados no próprio efeito abre o próprio `useCommunityRequests`: o
  efeito do filho roda antes do efeito da página que abre o canal, e o pedido seria cancelado.

## Responsabilidade inicial (fase1,30/11/2026)

`/admin/responsabilidade-inicial` e menu homônimo: admin/superadmin, lenteKids;
lenteadulta não consulta essa API. Editor estruturado, revisão explícita, CAS,
retirada com aviso prévio, clonagem e retomada do comando original após resposta
ambígua. Texto sempre literal. Prazos de61/90segundos preservados ao clonar.
Core `/guardianship` compartilha a canonicalização; servidor/BFF encaminham somente
ao Gateway existente. Não há política operacional publicada nem criação canônica
ativada. UI12+BFF8=20/92; wrapper+navegação21/111; reviews-016. Navegador real adicionado
ao workflow de interfaces; qualificação remota/visual pendente. Runbook:
`docs/implantacao/fase-1/responsabilidade-inicial.md`.


## Certificado: carga horária do curso e papéis das assinaturas (30/11/2026)

- Formulário do curso (`cursos/course-form-dialog.tsx`): "Carga horária (horas)", padrão 1, inteiro de 1 a
  200 (`isWorkloadHours` do core), SEMPRE no payload (`workloadHours`). `CourseView.workloadHours?` opcional.
- Bloco de certificado (`lib/lesson-block-form.ts` + editor): cada assinatura ganhou "Assina como" (Só o
  nome / Pela empresa / Ministrante, `certSig{1,2}Role`) e, só no ministrante, "Formação e registro"
  (`certSig{1,2}Credentials`, até 2 linhas de até 60 caracteres). A razão social e o CNPJ não se digitam: vêm do core
  (`CERTIFICATE_ISSUER`). O nome ganhou rótulo de verdade (`cert-sig-<n>-name`).
- Ficha do membro, aba Certificados: coluna "Carga horária".
- Testes: `tests/certificate-block-form.test.ts` e o caso em `tests/course-form-default.test.tsx`.

## Conteúdo › Conjuntos (29/11/2026, Famílias e Escolas, lote 18)

Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seções 2.7, 10, 12.1, 12.2 e 15.6).
Todos os textos, réguas e tipos são do core (`@sistemazero/core/lesson-sets` e
`@sistemazero/core/institutions`, o `assignments.ts`); aqui fica só o que é da tela.
- **Menu:** "Conjuntos" (`/admin/conjuntos`, ícone `Layers`) em Conteúdo, logo antes do "Mapa de
  habilidades" (prancha A1). Da equipe inteira; não segue a lente (os conjuntos são sempre de cursos
  gravados para crianças: o selo diz "Comunidade dos Criadores").
- **Lista** (`conjuntos/lesson-sets-client.tsx`): filtro por estado ("Todos", `LESSON_SET_STATUS_LABELS`)
  e por curso (os cursos de `/api/members/lesson-sets/courses`), colunas Nome, Curso, Aulas, Estado,
  Avisos (`lessonSetIssueText`) e Resumo (`lessonSetSummary(..., 'turma')`). Só a resposta do pedido
  mais recente vale. Leitura da equipe; "Novo conjunto" e o formulário que muda são de Admin
  (`canWriteRole`, faixa `ReadOnlyNotice`); staff abre o conjunto com o `fieldset` desligado e só "Fechar".
- **Formulário** (`conjuntos/lesson-set-form.tsx`): o curso (só na criação; depois não muda), as aulas
  em caixas na ordem do curso (`lessonSetLessonLabel`: "Aula 3 · ... · fora do ar"; com 12
  marcadas, as outras se desligam), o nome sugerido (`lessonSetSuggestedTitle`, segue as aulas até
  a pessoa digitar; "Usar o nome sugerido" volta), a descrição e os encontros. A régua é a `parseLessonSetInput` do core, e cada
  recusa cai no campo dela (`lessonSetIssueField`). ⚠️ As aulas vão SEMPRE na ordem do curso
  (`lessonIdsInOrder`): não há reordenar. Editar manda só o que mudou (`lessonSetChanges`; "Salvar as
  mudanças" fica apagado sem mudança). As ações de estado (`lessonSetActions`: rascunho = "Publicar" e
  "Apagar o rascunho" com `useConfirm`; em uso = "Arquivar"; arquivado = "Voltar a usar") mandam
  `PATCH { ...mudanças, status }`: o que não foi salvo vai junto (a tela avisa). `LESSON_SET_STATE` mostra a
  frase do members e relê o conjunto (`GET /api/members/lesson-sets/:id`) sem perder o formulário. O
  aviso (`current.issues`) e a nota `LESSON_SET_EDIT_NOTE` (fora do rascunho) ficam no topo.
  ⚠️ A prévia das habilidades só aparece com as aulas GUARDADAS (`sameLessonsAsSaved`): elas saem da
  marcação das aulas, que o members lê, e `LessonSetCourseOption` não traz as partes. Antes de salvar a
  tela diz que aparecem depois de salvar.
- **BFF** `api/members/lesson-sets` (GET com `courseId` uuid e `status` do vocabulário, o resto cai;
  POST), `…/[id]` (GET, PATCH, DELETE; id fora do uuid = 404 `LESSON_SET_NOT_FOUND` sem ir ao gateway)
  e `…/courses` sobre `server/members.ts` (`listLessonSets`, `getLessonSet`, `listLessonSetCourses`,
  `createLessonSet` com só curso, nome, descrição, encontros e aulas; `updateLessonSet` com só nome,
  descrição, encontros, aulas e estado; `deleteLessonSet`). ⚠️ O DELETE devolve o 204 com
  `new NextResponse(null, {status: 204})`: `forwardUpstream` (`NextResponse.json`) LANÇA com 204. Os
  recados moram em `lib/lesson-sets.ts` (`lessonSetErrorMessage`: `LESSON_SET_INVALID`, `_STATE` e
  `_NOT_FOUND` com a frase do members; 424 e o 404 genérico da borda = "Os conjuntos ainda não estão
  ligados neste ambiente.").
- Testes: `tests/lesson-sets.test.tsx`, `tests/lesson-sets-bff.test.ts` e `tests/nav.test.ts`.

## Bloco de aula do Molda (29/11/2026)

O bloco `molda` (modelo 3D na aula; forma e régua no core, `moldaLessonBlockIssue`) espelha o
`pinta` no editor, sem documento autorado e sem galeria nem cadeia:
- **Tipos**: `MoldaBlock` (= `MoldaLessonBlock` do core) na união, `'molda'` no FIM de
  `LESSON_BLOCK_KINDS` (a ordem é a do members; `lesson-block-kind-conformance` confere),
  `molda_submission` em `MEMBER_ACTIVITY_KINDS` (ficha 360: "Enviou um modelo 3D do Molda").
- **Formulário** (`lib/lesson-block-form.ts`): `moldaStart` (vazio ou um dos
  `MOLDA_LESSON_TEMPLATE_IDS`, `MOLDA_START_OPTIONS`), `moldaModelName` (nasce `meu-modelo`),
  `moldaToolTier` (vazio = sem curadoria; faixas cumulativas, `MOLDA_TOOL_TIER_OPTIONS`),
  `moldaMaxTriangles` (texto; vazio sai do payload) e `moldaArtSlotName` (só fora da exploração).
  `moldaFormFromContent` é a hidratação (ida e volta testada); o `validateBlock` termina na régua do
  core. No editor, `MoldaArtSlotFields` ("Modelo para o jogo") sugere o nome do modelo para a vaga.
  O "Nome do modelo" é só o do arquivo no Molda: no jogo o modelo entra com o nome da VAGA.
- **Vagas** (`lib/art-slot-authoring.ts`): `lessonArtSlots` traz Pinta E Molda com `assetKind`
  (`image`/`model3d`), uma por nome (a mesma vaga em dois blocos vale pelo PRIMEIRO na ordem da
  aula; a repetição é a conferência do curso que acusa). No Estúdio a vaga de modelo não tem seletor
  de modo ("Nos materiais do jogo"); um `replace` antigo mostra o problema e o botão "Usar \"Nos
  materiais\"", e `studioArtSlotsFormIssue(slots, candidates)` recusa (o `replace-model:<jogo>:<vaga>`
  do core antes do "Conferir"; o editor junta isso ao `validateBlock` em `blockFormIssue`). Essa
  pré-checagem só conhece as vagas DESTA aula: a linha "de outra aula" mantém o seletor, e a dica do
  campo diz que o tipo dela é conferido no "Conferir" do curso (o `GET …/art-slots` do members, que
  devolve `assetKind`, não chega ao editor).
- **Colisão de nome** (`importingGameAssetClash`, nos campos de vaga do Pinta E do Molda): espelha o
  `add-collision` do core, que confere a vaga contra QUALQUER material (imagem ou modelo 3D) do jogo
  que a importa em `add`. Só avisa pelos jogos desta aula que importam a vaga "Nos materiais"; jogo
  de outra aula fica com o "Conferir".
- **Duplicar**: `copyLessonContent` tira a `artSlot` da cópia do Pinta e do Molda (cada vaga recebe
  uma criação só no curso), e o aviso do diálogo é por tipo (`DUPLICATE_MESSAGE`; o do Molda não
  fala de projeto inicial nem de cadeia).
- **Parte**: o Molda é espaço de trabalho ("Continuar um projeto da aula"), entra nos candidatos de
  conclusão e na estrutura inicial só como projeto NOVO (sem `externalTool` nem galeria).
- **Prévia, ensaio e sala ao vivo**: `components/editor/molda-activity-card.tsx` descreve a
  atividade (sem a oficina 3D: WebGL e banco por perfil são do app da criança); no ensaio o envio é
  a "Simular confirmação da ação externa".
- **Manifesto**: viaja como conteúdo (só a configuração).
- **Entrega** (`studio-submission-viewer.tsx`): payload com `kind: 'model'` e um `formatVersion`
  numérico, QUALQUER versão (`isMoldaSceneLike`, `lib/molda-submission.ts`), abre
  `MoldaSubmissionCard` (nome, peças, triângulos pela `sceneTriangleCount` e a miniatura, só data URL
  PNG/JPEG/WebP) e "Baixar modelo (.json)" (`.molda.json`, o JSON canônico guardado). Versão que o
  pacote não lê mostra "outra versão do Molda (N)" no cartão, e não abre como projeto do Estúdio.
  Única dependência nova: `@sistemazero/molda` (só o subpath puro `scene-document`), em
  `dependencies`, no `transpilePackages` e nos `watchPatterns` de `.railway/services/admin.json`.
- Testes: `tests/molda-block-authoring.test.ts`, `tests/molda-block-ui.test.tsx` e o cenário Molda
  de `tests/fixtures/studio-submission-viewer.fixture.tsx`.

## Moderação: pedidos de revisão e motivo (28/11/2026, Famílias e Escolas, lote 7)

Aba "Pedidos de revisão" (`?aba=recursos`) em `moderacao/moderation-client.tsx`: o pedido, o motivo da
remoção e o conteúdo; "Voltar ao ar" ou "Manter fora do ar", com recado opcional. Esconder e "Não
publicar" ganharam o motivo opcional (`moderacao/reason-field.tsx`, dentro da confirmação), que a pessoa
lê em Avisos da equipe. BFF `api/hub/admin/appeals` e `appeals/[id]/resolve`. Teste:
`tests/moderation-appeals.test.ts` (fixture em processo próprio).

## Mapa de habilidades (28/11/2026, Famílias e Escolas, lote 6)

`SectionSkillsField` ganhou `label` e marca também cada objetivo (JavaScript em
`section-completion-editor.tsx`, Python em `python-section-objectives.tsx`) e cada questão do quiz
(`quiz-builder.tsx`). Tela nova em Conteúdo, "Mapa de habilidades" (`/admin/mapa-de-habilidades`):
as seis habilidades (faces, BNCC, dica) e a marcação de cada curso da comunidade escolhida, por
`/api/members/skills/marcacao` (`getSkillsCoverage`). ⚠️ A pasta não pode se chamar `coverage`: o
`.gitignore` da raiz ignora toda pasta com esse nome. Testes: `tests/section-skills.test.tsx` e
`tests/nav.test.ts`.

## Habilidades que a parte pratica (28/11/2026, Famílias e Escolas, lote 5)

No editor da parte, `components/editor/section-skills-field.tsx` (seis botões com `aria-pressed`,
na ordem da lista do core; sem nenhuma, o campo sai da parte). O quiz em JSON aceita `skills` por
questão (`lib/lesson-block-import.ts`) e o tipo `QuizQuestion` tem o campo. Objetivos e questões
ainda não têm o seletor no editor (marcados pelo manifesto ou pelo quiz em JSON; o seletor deles
entra no lote 6). Teste: `tests/section-skills.test.tsx`.

## Campanhas, embaixadores e Origem das vendas (25/11/2026, Lote 7)

Extra do Lote 7 (25/11/2026): a campanha mostra "Começaram o curso do presente"
(`withGiftStarted` em `server/referrals.ts`, lotes de 500 ao members; members fora = recado no
lugar do número; as contas nunca vão ao navegador, nem no detalhe do embaixador); "Ver ficha" na
tabela de pessoas (`/admin/membros/<accountUserId>`, sem conta não há link); o painel das listas
mostra quanto cada oferta rendeu pelos embaixadores (`ambassadorCountLabel`); a Origem das vendas
filtra por produto (`originOfferGroups`: um grupo por produto e "Cursos para pais"); a aba "Compras
e origem" mostra o "Bônus da assinatura" (`bonusLine`, sem chave Pix).

Revisão do Lote 7: os resultados (lista e detalhe de embaixador e campanha) levam o `audience` da
lente até o referrals (números de UMA comunidade); "Veio por" casa pelo `ambassadorId` do bônus (o
nome só quando o referrals ainda não manda o id); as setas das listas de ofertas trocam com a
vizinha do MESMO grupo (`swapItems`); `pageEligible` exige `isAvailable !== false` (a régua do
member-shell); a Origem das vendas guarda o período de cada relatório (trocar o período limpa a
tela; a planilha leva o período que contém).

Canvas `admin-campanhas`, `admin-campanha-nova`, `admin-campanha-detalhe`, `admin-embaixadores`,
`admin-embaixador-detalhe`, `admin-ofertas`, `admin-origem` e `admin-ficha`. Tudo lê o referrals pelo
BFF (`server/referrals.ts` + `app/api/admin/referrals/{ambassador-offers,origins,acquisitions,
campaigns/[id]/results,ambassadors/[id]/results}`); números e listas vêm de lá, nada é calculado de
novo aqui além das somas da tela. As réguas puras moram em `lib/referral-origin.ts` (dinheiro em
string, períodos, nomes das origens e dos lugares, "Veio por", planilha CSV, `isOriginReport` e
`isOriginDetail`, que fazem uma resposta fora do formato virar "não carregou").

- **Abas** (`convites-client.tsx`): Campanhas, Embaixadores e Ofertas dos embaixadores, com
  `tabAfterKey` (setas giram pela posição, Home e End vão às pontas).
- **Campanhas:** a lista inteira é lida (`loadAllPages`) e o tipo e a situação filtram aqui (o
  referrals só busca por texto). Colunas Tipo, O que entrega, Cadastros, Compras, Assinaturas e
  Faturamento (só com `results.revenueCents`, admin+). Os cartões do período vêm da linha `campaign`
  da Origem das vendas (admin+); "Último ano" substitui o "Desde o início" do Canvas (o relatório
  aceita até 366 dias).
- **Formulário em passos** (`campaign-editor.tsx`): o que a campanha faz (`kind` gift/sale, trava
  fora do rascunho ou com cadastros), sobre a campanha (código, endereço antigo com `redirectPath` +
  `redirectUntil`, padrão 30 dias, normalizado por `normalizeRedirectPath`), o presente ou a oferta à
  venda (só ofertas com página: principal do produto ou `pageSellable`; `linkTarget` page/checkout),
  desconto, calendário, embaixador e bônus (prazo padrão 45 dias ao ligar) e situação, com o resumo
  ao lado. Duplicar zera o endereço antigo (é de uma campanha só). As peças comuns estão em
  `campaign-shared.tsx`.
- **Detalhe** (`campaign-detail.tsx`): números de `/campaigns/:id/results`, do cadastro à
  assinatura, o que foi vendido, presente/desconto/embaixador, divulgação (link, QR, cartões),
  pessoas (`PeopleTable` de `components/admin/origin-parts.tsx`, 25 por página do referrals, filtro e
  planilha da página aberta) e o histórico. Sem acesso aos resultados (staff), os contadores de
  cadastro de sempre.
- **Embaixadores** (`embaixadores-client.tsx`): a lista inteira com `results` (ordem por
  assinaturas, faturamento ou recentes), os cartões do período (linha `ambassador`) e o bônus por
  pessoa (`bonusTotalsByEmail`, das conversões, admin+). Detalhe com os números, vendas por oferta,
  links que mais trouxeram gente, página e pessoas. Bônus ganhou "Veio por" (`bonusCameBy`: a
  primeira aquisição ativa da pessoa com o embaixador do bônus, lida de `/acquisitions?email`, quatro
  por vez).
- **Ofertas dos embaixadores** (`ambassador-offers-panel.tsx` + `ambassador-offer-catalog.ts`):
  presentes e ofertas para indicar do público, ligar e desligar, ordem, adicionar e tirar; cada
  mudança grava a lista inteira (PUT). No Kids, "Para os filhos" e "Para os pais" pelo `learner` do
  curso que o produto entrega. Duas ligadas do mesmo produto dão o recado do referrals antes de
  gravar (`sameCourseProblem`).
- **Origem das vendas** (`/admin/origem-das-vendas`, Negócio, só admin no menu e no proxy, segue a
  lente): números, barras empilhadas por semana e origem (`origin-chart.tsx`, Recharts no molde do
  `sales-chart`), por origem, botões da plataforma, caminho até a assinatura, rankings, últimas
  aquisições e o aviso do `truncated`. Planilha com as origens e as aquisições.
- **Ficha da conta:** a aba Pagamentos virou "Compras e origem" (`purchases-origin-tab.tsx`): como
  chegou, tudo o que recebeu ou comprou com a origem (admin+) e a tabela de pagamentos embaixo.
- **Fora do Canvas, por falta de dado:** "Começaram o curso do presente", o contador de resgates por
  oferta na lista dos embaixadores, o filtro de oferta e "Primeira entrada" da Origem e o "Ver ficha"
  das pessoas (as aquisições não trazem o id da conta).
- Testes: `tests/referral-origin.test.ts`, `tests/campaigns-lote7.test.tsx`, os de sempre
  (`campaign-audience`, `campaigns-client`, `ambassador-copy`, `nav`) e o navegador
  `tests/campaign-browser.mjs`.

## Oferta de venda do curso para pais (25/11/2026, Lote 6)

Formulário do curso, só no curso para pais: "Oferta de venda" (`course-sale-offer-field.tsx`). Lê
TODAS as páginas de ofertas e produtos da plataforma e lista só as que a área dos pais consegue vender
(`saleOffersForCourse`, a régua do BFF do mini checkout mais a entrega do curso): avulsa e disponível,
de um produto ATIVO que entrega ESTE curso (`fulfillment.courseRef`), e principal do produto ou
marcada `pageSellable`. Com "Sem venda na plataforma". Vai SEMPRE no payload como `salesOfferRef`
(fora do curso para pais, `null`). A oferta guardada aparece sempre, mesmo fora da régua ou com o
catálogo fora do ar (revisão do Lote 6). Teste: `tests/course-sale-offer.test.tsx`.


## Oferta vendável na página do produto (25/11/2026)

Formulário da oferta (Catálogo › Ofertas): caixa "Pode ser vendida na página do produto"
(`content.pageSellable`, `mergeOfferContent` 5º argumento). Além da oferta principal do produto e da
irmã do alternador, o funil só abre e cobra pelo `?oferta=` as ofertas marcadas; ofertas de presente
ficam desmarcadas. Teste em `tests/catalog-offer-access-policy.test.tsx`.

## Oferta principal da página de venda (25/11/2026)

Formulário do produto (`/admin/catalogo/produtos/[id]`, `product-form-client.tsx`): cartão "Oferta
principal da página de venda" com as ofertas não arquivadas do PRÓPRIO produto
(`/api/catalog/offers?productId=`); "Sem página de venda" limpa. Vai no PATCH completo como
`primaryOfferId` (o catálogo recusa oferta de outro produto). Substitui as envs `FUNNEL_OFFER_*`
do funil: antes do deploy do funil, marcar a oferta principal de cada página em staging e em
produção. Teste: `tests/product-primary-offer.test.ts`.



## Prazo divulgado da oferta (25/11/2026)

Catálogo › Ofertas: no prazo fixo em DIAS aparece "Prazo divulgado (dias)" (`content.advertisedAccessDays`,
mesclado por `mergeOfferContent` sem apagar o resto do `content`; some fora do prazo fixo em dias).
Precisa ser menor que a duração (o catálogo confere de novo). Página e e-mails mostram o divulgado; os
dias extras chegam num e-mail de surpresa do members no fim do prazo divulgado.

## Cenários 3D: atalho para a oficina na plataforma (16/11/2026)

A oficina de cenários mora na plataforma (`/molda/cenarios` no Kids e na comunidade adulta) e
guarda tudo na conta. A página `/molda/cenarios` DESTE painel virou o atalho: dois botões que
abrem a oficina em outra aba (`KIDS_COMMUNITY_URL` e `COMMUNITY_URL`; sem as envs, a página diz
o caminho). O login da comunidade é separado do deste painel. O editor antigo do piloto, as rotas
`api/molda-cenarios`, `CENARIOS_RUNTIME_URL` e `r2ReadCenarioAsset` saíram no lote 10 da reforma
(20/11/2026); a conferência da arte do acervo foi para `scripts/molda-cenarios-arte.ts`.

## Campanhas ligadas a embaixadores (04/11/2026)

### Benefícios e validação sem dados de teste nas métricas (27/11/2026)

A aba Benefícios fica no editor do curso, ao lado de Estrutura e Projetos. Usar as áreas internas
do Card para manter 16 px de padding no celular e 24 px em telas maiores. Os textos visíveis devem
ser curtos, naturais e sem travessão. O teste de navegador `tests/course-benefits-browser.mjs`
valida o componente real com respostas locais simuladas, sem cadastrar pessoas em produção.

Por orientação da responsável, QA não pode deixar contas, cursos, resgates, leads ou eventos de
teste nas listas e métricas. Preferir validação local ou banco descartável. Se uma validação remota
for necessária e autorizada, registrar os IDs criados e concluir com exclusão verificada dos dados
sintéticos e de suas dependências. Arquivar curso, bloquear conta ou revogar acesso não substitui
essa limpeza. A exclusão normal de uma conta preserva histórico comercial; por isso, o teardown de
QA também precisa conferir os resgates e aquisições de teste no serviço de indicações. Preservar
clientes e cursos reais, inclusive quando o assunto do curso é testar regras. Backups com dados
pessoais ficam fora do Git. Ver `docs/reviews/2026-11-25-campanhas-embaixadores-origens/limpeza-qa-2026-11-27.md`.

`ConvitesClient` permite buscar um embaixador por nome/e-mail com paginação e vinculá-lo à
campanha sem comissão. Habilitar comissão exige valores por plano e prazo após cadastro; padrão desligado.
Desde 05/11/2026, novos acordos sugerem R$ 30 no mensal e R$ 80 no anual, bônus único sem renovação.
Editar outro campo de acordo legado conserva o anual nulo (valor fixo); separar o mensal preserva
o anual exibido. Ver `docs/operations/comissoes-planos-anual-970.md`.
Remover/trocar a pessoa desliga a comissão. Duplicar conserva o vínculo, mas exige habilitar o
acordo da nova edição. PATCH antigo omisso preserva a configuração no serviço.
Detalhe mostra beneficiário atual e assinaturas/comissões por participante, com o beneficiário
histórico. Não prometer que editar a campanha altere condições já aceitas. Instruções:
`docs/operations/campanha-com-embaixador.md` na raiz. Em 05/11, o operador autorizou cadastrar
Vivianne Lima e a campanha da palestra na clínica Laopa em produção, com comissões padrão.

Desativar uma pessoa mantém presentes de campanhas, mas impede comissão nos novos aceites;
reativar só afeta aceites futuros. A confirmação da ação explica a preservação dos acordos
anteriores. `superseded` rotula a compra sem bônus substituída por outra anterior elegível;
não conta nas métricas nem ocupa o resultado corrente do participante.

## Publicar cursos entre públicos e ambientes (01/11/2026)

A listagem Kids oferece copiar para adulto; staging também oferece promover para produção.
`course-publication-dialog.tsx` mostra prévia, andamento e comandos por versão. O BFF permite
somente operações explícitas e deriva a identidade da sessão. Nenhuma chave chega ao navegador.

`server/course-publication-media.ts` compartilha voz, vídeo e extração do tutor com a autoria.
`course-transfer.ts` copia R2 público e privado com condição de versão, preserva os cabeçalhos,
confere ediSVG e remapeia referências explícitas. Vimeo usa cópia nativa com reserva anterior
ao POST e fases imutáveis no R2 privado; uma resposta incerta exige reconciliação, nunca outra
cópia cega. Pasta, domínios, privacidade, conteúdo e transcrições são reconferidos.

Rotas `api/internal/course-publication` autenticam token próprio antes de ler o corpo. O relay
entre ambientes aceita somente caminhos/métodos previstos, sem redirecionamentos ou autoridade
enviada pelo cliente. A exclusão do proxy Next é exata e não dispensa a autenticação da rota.
Não usar busca textual Vimeo para localizar o marcador: a consulta paginada compara o nome
exato. O Vimeo normaliza o alias `www`; a comparação da whitelist usa a mesma normalização.
Runbook: `docs/operations/publicar-cursos.md`. Provas locais não equivalem a deploy.
**Passo a passo completo** (cadastro no Kids de staging, troca de vídeos com capa e Zappy, adulto e
produção): `docs/operations/cursos-passo-a-passo.md`; a troca de vídeos é `scripts/cursos/trocar-videos.ts`.
A base do Zappy sem navegador (`scripts/cursos/base-do-zappy.ts`) roda `extractZappySourceContent` deste
pacote fora do Next, com `--conditions=react-server`: mantenha essa função sem depender de sessão.

## Voz na cópia de curso entre públicos (01/11/2026)

`src/lib/voz-zappy-aula.ts` é a extração pura compartilhada pelo botão de voz e pelo operador
`scripts/course-audience-media.ts`. Preservar a projeção pública das experiências e os roteiros
efetivos de diálogos e quiz. O operador só roda no Admin do ambiente solicitado e reutiliza
`gerarVozes` e `getVideo`; não duplicar síntese, cache ou configuração de credenciais.
Guia: `docs/operations/sincronizar-curso-kids-adulto.md`.

## Requisitos dos desafios do jogo (C01e, 30/10/2026)

A orientação de `GameAdmin` distingue as regras comparadas entre inicial/gabarito dos
acréscimos manuais. Um requisito derivado não pode ser retirado; a API devolve o problema
na análise e impede publicar, inclusive por manifesto. Campos históricos permanecem
editáveis para a equipe corrigir retiradas antigas. Não limpar o rascunho automaticamente.

## O desenho da criança no jogo: os campos de vaga (29/10/2026, etapa 6)

Design em `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`. Os dois blocos do editor de
aula ganharam campos (`components/editor/art-slot-fields.tsx`, réguas puras em
`lib/art-slot-authoring.ts`):
- **Pinta, "Desenho para o jogo"** (`PintaArtSlotFields`, só fora da exploração): a caixa "Este
  desenho entra num jogo do curso" abre a imagem do jogo que a criança vai redesenhar (lista das
  imagens dos blocos de Estúdio DESTA aula, ou "Outra imagem" digitada) e o nome da vaga, sugerido
  da imagem (`chave-dourada` → `minha-chave`) e normalizado ao sair do campo. Sem molde por baixo
  (decisão dela). Grava `artSlot {name, replaces?}`.
- **Estúdio, "Desenhos da criança"** (`StudioArtSlotsFields`): as vagas dos blocos de Pinta desta
  aula com uma caixinha e o modo ("Nos materiais" ou "Trocando a imagem do jogo sozinho"), mais
  "Vaga de outra aula (nome)". Até 8; grava `artSlots [{name, mode}]`.
- As opções vêm só do rascunho desta aula: vaga e imagem de outra aula entram pelo nome. Quem
  confere o curso inteiro (repetida, fora de ordem, imagem que o jogo não tem) é o "Conferir" e a
  publicação, pela régua do members (etapa 2).
- Testes: `tests/art-slot-authoring.test.ts` e `tests/art-slot-fields.test.tsx`.

## Jogo: Medição (geral-06, 28/10/2026)

**A06, 30/10/2026:** separar três seções: fotografia atual das aparências de projetos recebidos
no período, mudanças confirmadas na data do servidor e primeiras aprovações. A fotografia não
mede produção histórica. `mudancasDeAparencia` ausente mostra fonte indisponível, nunca zero.
Origens declaradas não provam autoria ou compras. As duas comunidades usam a mesma regra.
Admin novo deve subir antes da API nova, pois o contrato antigo é estrito. QA local com
Postgres e componente reais em `docs/qa/2026-10-30-medicao-aparencias/`.

A aba `Medição` em `game-admin.tsx` monta `game-measurement.tsx`. Período inclusivo de até
90 dias e comunidade explícita, seguindo a lente global Kids/Adultos. O componente cancela a
consulta anterior e não exibe respostas de outra lente. Erro tem nova tentativa; falta de
fonte não vira zero. Cartões e tabela usam os tokens do console e cabem em 320 px.

O BFF permite apenas `GET medicao`, repassado para `/arquipelago/equipe/medicao`; filtros
individuais são recusados. O gateway exige equipe ativa e bloqueia contextos Kids.
`tests/game-measurement.test.ts` confere a lista explícita de rotas. O servidor de teste
`tests/e2e/game-measurement-server.ts` monta o componente real e o serviço com Postgres local
descartável; `game-measurement-browser.mjs` confere filtros, erro/recuperação e responsividade.
Não é um login de produção. Capturas e limites em `docs/qa/2026-10-28-arquipelago-medicao.md`.

## Jogo · Arquipélago: manifesto de desafios (28/10/2026)

`/admin/jogo` (`app/admin/jogo/game-admin.tsx`) ganhou o painel **Manifesto de desafios**
(`challenge-manifest-panel.tsx`), com o guia da dona em `docs/arquipelago-manifesto-de-desafios.md`.
O painel serve para subir o arquivo, conferir, aplicar, arquivar o que ficou de fora (opcional) e
baixar um desafio, a ilha ou o jogo da lente.

- **Regras puras:** ficam em `lib/challenge-manifest.ts`, com testes em
  `tests/challenge-manifest.test.ts`. São elas:
  - `parseChallengeManifest`: o erro diz o desafio e o campo em português.
  - `splitManifest`: lotes de até 4 desafios e 3,5 MB.
  - `mergeConferences`, `missingFromManifest` e `manifestFileName`.
- ⚠️ **Os do Quadro das Cores de uma mesma ilha e público vão SEMPRE no mesmo lote.** O serviço
  só vê a troca de quadro entre desafios do mesmo pedido. Num lote separado, o quadro apareceria
  ocupado.
- **Impressão por lote:** cada lote tem a própria impressão. O aplicar manda o lote com a
  impressão da conferência dele, pula o lote sem nada a fazer e para no primeiro erro. Num 409
  `MANIFESTO_DESATUALIZADO`, pede para conferir de novo; o que já foi aplicado volta como igual.
  Arquivar os ausentes só roda depois de todos os lotes aplicados e usa a `revisao` lida na
  conferência.
- **Chamadas ao BFF:** `app/admin/jogo/game-request.ts` (`gameRequest`, `GameRequestError` com
  status e código). Tolera corpo que não é JSON, como o 413 da borda. `editHint: false` tira o
  recado do editor no 409.
- **BFF:** `lib/arquipelago-admin.ts` aceita:
  - GET `desafios/:id/manifesto`
  - GET `manifestos/exportar` (público opcional)
  - POST `manifestos/conferir` e POST `manifestos/aplicar`

  A rota libera a equipe (staff) para `conferir`, como já fazia com `analisar`. Aplicar é só da
  administração. Testes em `tests/game-challenge-authoring.test.ts` e
  `tests/fixtures/game-admin-route.fixture.ts`.
- **Desafio aberto no editor:** se o manifesto mudou o desafio que está aberto, o editor relê
  sozinho. Com edição não salva, ele avisa em vez de descartar.

## Negócio por comunidade (26/10/2026)

A lente Kids/Adultos filtra catálogo, campanhas, vendas/assinaturas e resultados de
embaixadores; o progresso do Pensa também segue a lente. As contas e o cadastro do
embaixador são únicos, assim como custos/cotas de IA, fiscal, atendimento e auditoria.
Não transformar preferência de navegação em identidade ou permissão de acesso.

`CommunityPage` reinicia a página ao trocar a lente. `useCommunityRequests` envia a
comunidade explicitamente, cancela as requisições anteriores e recusa respostas tardias.
Os serviços filtram antes da contagem/paginação e conferem o escopo dos detalhes por ID.
Vendas históricas sem origem comprovada têm consulta própria, nunca classificação por
nome/e-mail. Ver `docs/runbooks/2026-10-26-admin-business-community.md` para migrações e rollout.

## A Jornada do Criador na sala da equipe (26/10/2026)

- **Cursos** (lentes Kids e Adultos, com currículo): `components/admin/creator-journey-grid.tsx`
  sobre a régua pura `lib/creator-journey-grid.ts` (`creatorJourneyGrid`, testada em
  `tests/creator-journey-grid.test.ts`). Um cartão por posto com "N de 7 postos prontos": Cursos da
  trilha (2D, 3D), Missão, Poderes ("N exigidos · M publicados"; uma versão publicada conta pelo
  Poder) e Extras ("não contam para subir"), cada um com Publicado, Falta publicar, Arquivado ou
  Vínculo indisponível, e os avisos ("Só 1 Poder publicado e 2 exigidos: ninguém consegue subir
  deste posto.", "Falta publicar o curso 3D da trilha e a missão: ninguém consegue subir deste
  posto."). Pronto = os três cursos fixos publicados e Poderes publicados ≥ exigidos. Falha ao
  carregar os cursos mostra `LoadError` com "Tentar de novo" (nunca a grade vazia como se nada
  estivesse vinculado), e as linhas de curso usam o mesmo nome de papel do editor
  (`creatorRoleLabel`).
  Clicar num curso abre a edição dele; "Adicionar Poder", "Adicionar extra", "Editar posto" e um
  vínculo sem curso levam ao editor com `?posto=<level>` (`creatorJourneyEditorHref`). **Nada aqui
  grava** (decisão dela: mostrar e levar ao editor). A lista de cursos agora carrega nas DUAS
  lentes (`?audience=<lente>&modality=recorded`).
- **Editor** (`creator-curriculum-editor.tsx`): a regra em quatro passos, os postos e as Maestrias
  em grade, o cartão do posto em seções ("Sobre o posto", "Cursos da trilha (2D e 3D)", "Missão",
  "Poderes · N exigidos", "Extras · não contam para subir", "Ferramentas conquistadas neste
  posto"), a situação do curso embaixo de cada seletor (`CourseSelect`: rótulo próprio e a
  situação ligada por `aria-describedby`; arquivado diz que some para quem ainda não tem o curso)
  e as ferramentas pelo NOME
  (`KIDS_TOOL_LABELS`, nunca o id cru). `?posto=` é lido depois de montar.
- **Editar dados do curso**: "Lugar na Jornada do Criador" em chips (posto e papel) com o que cada
  papel quer dizer. **Jornada adulta**: título "Jornada do Criador" e `LoadError` na falha de carga.
  **Revisar Maestrias**: sem o espaçamento dobrado, "Voltar à jornada" como botão, `Select` do ui.
- ⚠️ Teste com DOM: registre o happy-dom ANTES de importar o `react-dom` (import dinâmico depois do
  `GlobalRegistrator.register()`). Com o import estático, o React nasce sem DOM e nenhum `onChange`
  dispara: era por isso que o teste de edição do editor falhava desde 25/10.

## Autoria da nova jornada (25/10/2026)

`policy.curriculum` seleciona o currículo novo nas jornadas Kids e adulta. Regras históricas de
49 posições, extra por matrícula, Lenda como bônus e base slot1 com Mural só valem na ausência
desse campo. O formulário do curso consulta a política e não cria uma segunda fonte de vínculos.

- `components/admin/creator-curriculum-editor.tsx` edita postos, bases por UUID, missão,
  identidades de poderes e versões equivalentes, mínimo, extras, marcos de ferramentas e seis
  Maestrias com núcleo/oficinas/rubrica. Cursos rascunho aparecem como em preparação; referências
  ausentes permanecem visíveis, nunca são removidas silenciosamente.
- Kids usa o protocolo existente de preparação/preview/publicação; adulto conserva gravação
  versionada. O editor histórico fica disponível apenas quando não há currículo novo.
- `course-curriculum-placement.tsx` mostra o vínculo vigente na edição de curso; mudanças de
  papel são feitas no editor da jornada, preservando UUID/progresso. Nível e dimensão do curso
  são classificações, não permissões. Curso completo concede blocos sem precisar do Mural.
  A consulta distingue loading/error/ready, oferece nova tentativa e bloqueia salvar curso gravado
  até conhecer a política. Falha não significa currículo legado. `creatorPlanning` informa a
  prontidão editorial dos novos cursos: publicar todas as aulas planejadas, incluindo 2D e 3D
  nas missões; não é requisito adicional de conclusão do aluno.
- `/admin/professor/maestrias` é a revisão humana das versões imutáveis; o link está na seção
  Turma e no editor do currículo. A revisão registra todos os critérios, devolutiva e equivalências justificadas.
  Um selo depende também dos demais requisitos avaliados pelo servidor.
  Trocar comunidade/filtro cancela leituras pendentes; uma resposta antiga não reabre a entrega.
  `StudioEmbed.masteryReviewScope` executa o snapshot Python pelo endpoint de revisão próprio;
  nunca usa autorização de autoria para avaliar um projeto enviado.
  Entrega de galeria usa o visualizador existente e tickets de `/api/members/journey/masteries/submissions/[id]/gallery/[itemId]`.
  `masteryGalleryItem` só aceita chaves do proprietário, pedido, geração, item/revisão e partes
  preservados nessa entrega; não consulta a última versão da galeria. Pinta usa seu formato portátil;
  Estúdio materializa também os assets do Molda e valida JS/Python clássico/Pro.
  A revisão Python permite análise dos blocos vinculada ao digest do snapshot. Não altera o modo
  salvo nem concede autoria/LSP/REPL. `StudioReviewSource` mantém todos os arquivos legíveis e
  navegáveis fora do shell observer inerte. Experimentos locais não alteram a evidência enviada.
- Testes novos: `creator-curriculum-editor.test.tsx`; testes de formulário agora simulam a
  leitura da política para distinguir curso histórico, currículo novo e consulta indisponível.
  O harness comum `member-shell/qa/creator-journey-serve.ts` expõe `/admin-review` com formulário
  e CSS reais, rubrica editorial e desenho fictício local, sem gravações.
  `?evidence=gallery` exercita seleção e download das cópias locais. `mastery-evidence.test.tsx`
  cobre o viewer, corridas de leitura e a assinatura restrita no BFF.

## A sala da equipe: o admin redesenhado (23/10/2026)

Proposta aprovada pela dona (canvas "Sistema Zero, novo admin"): reorganização de fluxo, layout e
copy das funções que já existiam. Rotas, BFF e permissões não mudaram.

- **Menu em três áreas** (`components/admin/nav.ts`, ids `turma | conteudo | negocio`), nomeadas
  pelo que a pessoa faz: **Turma** (Hoje, Encontros, Projetos, Maestrias, Recados, Moderação, Alunos),
  **Conteúdo** (Cursos, Oficinas, Jornada, Desafio do mês, Como fazer, Clube e Comunidade) e
  **Negócio** (Visão geral, Contas, Vendas, Notas fiscais, Catálogo, Campanhas, Zappy e Pensa,
  Atendimento, Auditoria). Ranking e Análises são abas de Alunos (`ALUNOS_TABS`,
  `AlunosTabs`). As duas jornadas são UM item que segue a lente (`platformHref` +
  `alsoMatch`, `hrefForPlatform`); cada página da jornada faz `router.replace` para a outra quando
  a lente muda.
- **Todo mundo entra por Hoje** (`/admin/hoje`, melhoria do admin): o `/`, o `/admin`, o
  `/admin/professor`, o login, o proxy e o logo levam para lá. Hoje (`hoje-client.tsx`) junta:
  - o aviso de quem está fora e quem cobre;
  - o que vence hoje ou amanhã com a pessoa, lido da Caixa (`/api/admin/caixa`);
  - as filas da equipe com dono, já com ausência e cobertura;
  - os encontros do dia (`components/admin/today-meetings.tsx`);
  - como foi ontem, com Família e Kids juntos.

  A fila de cada item mora na Caixa (`/admin/caixa`, `lib/caixa.ts`, `server/caixa.ts`). Cada item
  abre onde se responde: `?abrir=` em Projetos e Recados, `?aba=` em Moderação, e o app do
  Atendimento em outra aba.
- **O filtro de público** (`community-chip.tsx`): fica ao lado do título.
  - Cores: Kids no amarelo do Zappy, Família no verde-água.
  - Aparece nas telas que seguem o filtro (`pathIsPlatformScoped`).
  - Nas telas que mostram as duas comunidades, um selo neutro diz "Família e Kids juntos".
  - A chave do topo da coluna saiu.
  - Como fazer segue o filtro.
- **Visual**: o chassi console continua a fonte dos três painéis; só o `globals.css` do admin
  veste a sala por cima (chão `#eef2fb`, menu `#121a30`, tokens `menu*`, `lens-*`, `sun`,
  `warning`), as letras da comunidade adulta (Atkinson Hyperlegible Next, Bricolage Grotesque nos
  títulos via `font-display`, Geist Mono nos rótulos) e o degrau de 3 px no botão primário.
- **Peças comuns**: `StatusBadge`/`statusLabel(status, kind)` (situações escritas para gente:
  Rascunho, Publicado, Aguardando, Pago...; nenhum `draft/PENDING` cru em filtro ou formulário),
  `ReadOnlyNotice` (a faixa "Só leitura" para quem não pode mudar; os botões ficam apagados, não
  somem), `EmptyState`/`LoadError` (o Zappy no lugar de emoji; erro de carga nunca vira lista
  vazia), `SectionTabs`, `OverviewCard href`, `roleLabel`/`canWriteRole` em `lib/types.ts`.
- **Voz e vocabulário**: os mesmos nomes das comunidades (curso, módulo, aula, parte, projeto,
  desenho, recado, a equipe, Passo a passo do projeto, Clube dos Criadores, Mural dos Criadores,
  sequência de dias, moedas Zappy, o Zappy e o Pensa). Sem travessão e sem emoji no texto visível.
  Quem conduz uma turma pode ser professora ou professor: o texto usa "quem conduz a turma", "a
  equipe" ou "professor ou professora", nunca "professora" como padrão. IDs, códigos do provedor e
  códigos HTTP ficam em "Detalhes técnicos", fechado.
- **Pendências que pedem backend** (não feitas): a faixa "A casa hoje" de Hoje; "Revisar
  gravação" na agenda (o `LiveSessionSummary` não diz se a gravação espera revisão); o nome de quem
  assina em Assinaturas; a busca por nome em Auditoria, Vendas e no silenciar da Moderação; o nome
  da pessoa no histórico da Jornada Kids.

## Jornada Kids canônica (implementação isolada, 19/10/2026)

`/admin/professor/jornada-kids` lê somente a política persistida. Os oito nomes/ordem são
metadata; requisitos, ferramentas e tierAccess vêm do registro. Postos e acesso às etapas
têm painéis separados. Initializing/erro não cria seed ou Faísca no cliente. A permissão visual
`permissions.canEdit` vem da mesma guarda de mutação do Members; getSession/papel isolado não
prova conta própria. Todas as escritas seguem passando pelo BFF/gateway e são reautorizadas.

Comparar chama o backend e identifica a simulação de novo aluno; não é relatório da coorte.
Preparar exige motivo; ID fica no URL para retomar. Retomada não faz advance/publish. Avanço
de lote é manual e publicação envia versão/três hashes da mesma preparação ready, sem ator
do navegador ou retry invisível. Histórico tem erro próprio. Editor tem DOM/API e tipos locais
qualificados; navegador real e integração JWT/banco ainda pendentes. Consulte os recibos em
`.compozy/tasks/kids-configurable-journey/` antes de declarar rollout pronto.

**Sala da equipe (23/10/2026):** a tela se chama "Jornada do Criador" e mostra os passos da
publicação à vista (Mudar no rascunho, Comparar com a versão no ar, Dizer o motivo, Conferir os
perfis, Publicar), só LENDO o estado do editor. ⚠️ Decisão da dona: **"Conferir o próximo grupo
de perfis" continua MANUAL, um grupo por clique** (o antigo "Verificar próximo lote"); nada de
laço automático nem nova tentativa sozinha. O ID da preparação e o da conta que publicou ficam em
"Detalhes técnicos" (o histórico não traz o nome: aparece "Alguém da equipe"). ~~O item "Jornada"
do menu segue a lente~~ (substituído pela J6 abaixo).

**Editor único da Jornada (J6, Jornada compartilhada, 04/12/2026):** `/admin/professor/jornada`
(`jornada/creator-journey-workspace.tsx`) é o único editor, nas duas lentes (está em
`BOTH_COMMUNITIES_PREFIXES`). Abas: "Editar e publicar" (o editor Kids com `embedded`, que não
segue a lente e guarda `?preparacao=` na página única), "Regras do Família" (o editor adulto com
`embedded`) e "Prévias" Kids/Família/Escola da mesma revisão publicada. As prévias só leem e
marcam cada curso como "Aparece", "Fora deste app" ou "Ainda não publicado" pela origem do curso.
O Escola aparece como "em preparação". `jornada-kids` e `jornada-adulta` redirecionam no servidor
(`lib/creator-journey-path.ts`), levando `preparacao` e `posto`. O modo de lente dos dois editores
continua só nos testes antigos. O cadastro do curso pede a origem
(`lib/course-distribution.ts`, regra do Core `@sistemazero/core/course/distribution`). O curso
da Jornada não tem mais "Publicar e atualizar no adulto".

## Autoria do Estúdio em duas linguagens (18/10/2026)

O projeto inicial e os exemplos privados por parte usam `EditableStudioProject`; JavaScript permanece o padrão. A escolha de ambiente, extensões e tipo vem das opções autorizadas, com troca explícita que preserva o projeto quando cancelada ou recusada. Python tem nível e paleta próprios; não traduzir a curadoria JavaScript por nome.

Cada editor de exemplo possui working copy com id e handle próprios, recebe o contexto de autoria vigente (autor/aula/revisão/bloco) e conserva essa identidade enquanto salva snapshots. O UUID do snapshot é independente de `Project.id` e nunca vira chave React do editor. Seu runtime Python é independente do inicial e perde autorização quando o contexto muda. Um campo `runtime` no documento sozinho não habilita execução. Objetivos ficam na seção; modelos, colagem e testes de execução JavaScript não aceitam regras Python. O editor Python usa sua inspeção autorizada.

Rascunhos podem guardar critérios incompletos; publicação os valida. "Testar agora" só mostra sucesso geral com resultados conclusivos: espera, falha do executor ou limite de análise não são aprovação. A publicação confere estrutura e exige gabarito para execução, mas ainda não exige uma evidência persistida de teste de execução aprovado.

## Gabarito e "Testar agora" dos objetivos (18/10/2026)

[`docs/plans/2026-10-18-objetivos-do-estudio.md`](../../docs/plans/2026-10-18-objetivos-do-estudio.md). A atividade/autocorreção foi centralizada nos objetivos da parte. Em **Para avançar**, `section-project-examples.tsx` edita entrada para ensaio e uma solução possível. O registro canônico `StudioBlock.projectExamples` associa UUIDs de snapshots aos IDs de partes; comando `studio-example` salva/reutiliza/remove associações sob o CAS normal. A estrutura não retransmite projetos. Normal writers recusam `solutionProject`; o formato antigo só entra pelo conversor explícito, sem fallback na avaliação. Os exemplos nunca chegam à criança.

`SectionCompletionEditor`: por objetivo, **dica** (até `PROJECT_CHECK_HINT_MAX`, vazia tira a
chave) e **Desafio extra** (`optional`), com o selo Obrigatório/Desafio extra; **"Testar agora"**
roda `lib/objectives-test.ts` (`testSectionObjectives`, puro) contra o inicial canônico e a solução da parte; entrada é diagnóstico da etapa, nunca substitui o baseline. Obrigatórios todos verdadeiros no inicial geram aviso explícito de checagem não discriminante, sem afirmar que vídeo/quiz/entrega já passaram. Obrigatório falso na solução recusa publicação; ausência, erro ou leitura inconclusiva não viram falso nem aprovação. O upload de projeto ficou como
"Testar com outro projeto (arquivo)". A nota 0–100 saiu do viewer, da aba Entregas do curso e da
fila de Entregas (e dos tipos/BFF). Testes: `tests/objectives-test.test.ts` e
`tests/section-completion-editor.test.tsx`.

**Objetivos que RODAM o jogo (etapa 3):** a regra ganhou "O jogo faz algo" e "A função responde
certo" (`components/editor/execution-rule-editor.tsx` + as réguas puras de `lib/execution-rule.ts`:
passos esperar/apertar/segurar/clicar, o que conferir no fim, casos da função digitados como no
código). O "Testar agora" confere a estrutura na hora e manda os de execução ao executor
(`runExecutionTest` → BFF `POST /api/members/project-checks/test` → members `POST
/members/admin/project-checks/test`, staff+, 160 s no gateway), um pedido para o inicial e outro para
o gabarito; a linha mostra "testando…", o motivo visto no gabarito e a tela final (captura). Mudou
um objetivo de execução ou um projeto depois do clique? A linha pede "aperte Testar agora".
`CallOpts.timeoutMs` no `server/gateway.ts`. Testes: `tests/execution-objectives.test.tsx`.

**Etapa 4 (regra em JavaScript, modelos, kits, copiar/colar):** a regra "Regra em JavaScript (para
quem programa)" (`script-rule-editor.tsx`: passos + o corpo de uma função que devolve `true`; `jogo`
são as variáveis no clássico e o estado do kit no Pro). `objective-tools.tsx` traz "Começar de um
modelo" (`lib/objective-templates.ts`: modelos filtrados pelo tipo do bloco, `templatesFor`, e as
SUGESTÕES do kit Pro, `kitSuggestions`, com a meta do `src/config.ts` como a mais firme, `game.goal`)
e "Copiar objetivos"/"Colar objetivos" (`lib/objectives-clipboard.ts`: JSON com marcador de formato;
colar confere cada um com o `isSectionCompletion` do core, dá ids NOVOS e respeita 20 por parte e 8
que rodam o jogo, dizendo o que ficou de fora). Sem permissão para a área de transferência, o texto
aparece para copiar à mão. Testes: `tests/objective-tools.test.tsx` (todo modelo e toda sugestão
nascem válidos e sem aviso de autoria no projeto em que aparecem).

## Atendimento no admin: painel somente leitura + links entre consoles (17/10/2026)

Decisão da dona: o app de atendimento (`helpdesk-app`) continua sendo onde se TRABALHA; o admin
só mostra o que pede ação e leva até lá, em outra aba.

- **Painel `/admin/atendimento`** (grupo Gestão, ícone `Headset`; `atendimento-client.tsx` +
  `volume-chart.tsx`). Cartões "Precisa de atenção" (SLA estourado, em risco, sem responsável —
  destacados quando > 0), "Fila" (novos, em aberto, aguardando cliente, resolvidos hoje/7 dias),
  lista "Precisa de você" (5 tickets mais urgentes) e volume de 14 dias. Cada cartão e cada
  ticket abre o app de atendimento JÁ no filtro (`HELPDESK_PATHS` em `lib/helpdesk-panel.ts`:
  `?queue=attention|unassigned`, `?status=new|open|waiting`, `/tickets/<id>`), em nova aba
  com `rel="noopener noreferrer"`. Botão "Abrir atendimento" no cabeçalho. NADA escreve no
  helpdesk daqui.
- **BFF**: `GET /api/helpdesk/stats` (pass-through de `/helpdesk/tickets/stats`) e
  `GET /api/helpdesk/attention` (`/helpdesk/tickets?sla=attention&limit=5`, reduzido por
  `toAttentionView` a id/assunto/solicitante/responsável/prazo: rascunho e resumo da IA NÃO
  saem do BFF). Adapter `server/helpdesk.ts`. As rotas `/helpdesk/*` do gateway são staff+, o
  mesmo público do admin: nenhuma rota nova no gateway. Tipos de `@sistemazero/helpdesk-contracts`
  (dependência nova do admin, só `import type`).
- Falha de carga NUNCA vira zero (traço + aviso, a mesma regra do painel do helpdesk-app); o
  último dado bom fica na tela quando um "Atualizar" falha.
- **Menu do avatar** = `ConsoleUserMenu` do `@sistemazero/ui` (os três consoles tinham cópias):
  ganhou o grupo "Apps" com os OUTROS consoles e, sempre, os Bastidores da Informach
  (`https://admin.informach.com.br/`, fixo) — `consoleAppLinks` de `@sistemazero/ui/console-apps`, montado no `app/admin/layout.tsx` a partir da env e passado
  por `AdminSidebar` → `UserMenu`.
- **Envs OPCIONAIS** `HELPDESK_APP_URL` e `MARKETING_APP_URL` (`optionalAppUrl` em `lib/env.ts`,
  igual nos três consoles): ausente, em branco, sem `https://` ou fora de http(s) → o link e os
  atalhos SOMEM (o painel avisa e segue mostrando os números). Não é fail-fast de propósito: é
  só um link, e o `getEnv` roda em toda página. Criadas no Railway (staging e produção) em
  17/10/2026 e registradas em `.railway/variables.ts` (as do helpdesk-app e do marketing-app
  também).
- ⚠️ Cada console tem login próprio (cookies `__Host-` presos à origem): abrir o atendimento
  pela primeira vez pede login lá. Login único entre consoles ficou para depois (o molde seria
  o handoff de uso único da impersonação).
- Testes: `tests/helpdesk-panel.test.ts` (puros) e `tests/atendimento-panel.test.tsx` (tela,
  falha vira traço, sem URL, menu do avatar).

## Cursos ao vivo: a oficina é um curso de modalidade "ao vivo" (14/10/2026)

Decisão da dona (`docs/plans/2026-10-14-cursos-ao-vivo-design.md`): o editor de roteiro das
oficinas (encontros com instruções, etapas, materiais e "Projeto inicial" que só listava JSON
importado) foi REPROVADO. Criar uma oficina agora é criar um CURSO, no editor de cursos e aulas de
sempre, com a modalidade "Ao vivo". Contrato no core: `core/course/modality` e `core/live/contracts`.

- **Modalidade no curso** (`cursos/course-form-dialog.tsx`): "Modalidade" (Gravado / Ao vivo),
  padrão Gravado, com a linha `LIVE_MODALITY_HINT` (`lib/course-modality.ts`). O payload SEMPRE
  leva `modality` (members antigo descarta). Ao vivo esconde a posição na Jornada, as ferramentas
  que o curso libera no Estúdio, a trava sequencial e o "vídeo antes da atividade", e manda
  `careerSlot: null` SEM `journeyRole` (o members recusa os dois no curso ao vivo). Trocar a
  modalidade na edição passa pelo aviso `modalityChangeWarning` e, com turma, o members responde
  409: o recado dele vai ao toast (cai no `default` do `courseSaveError`). `onSaved(saved?)`
  recebe o curso salvo. `CourseView.modality?` é opcional (ausente = gravado, `courseModalityOf`).
- **Lista de cursos**: selo "Ao vivo", filtro "Gravados e ao vivo / Só gravados / Só ao vivo"
  (`?modality=`, o BFF `GET /api/members/courses` repassa só `recorded|live` por
  `modalityFilterParam`). ⚠️ O painel da Jornada pede `modality=recorded` E filtra no cliente
  (`isLiveCourse`): members antigo ignora o parâmetro. O clone manda `modality` junto (o clone
  mantém a modalidade) e o diálogo diz que o clone também é ao vivo.
- **Aula de curso ao vivo** (`lesson-editor-client.tsx`, `courseInfo.modality`): cartão fixo
  `LiveBroadcastCard` ("Transmissão do encontro") no topo de todas as áreas; o catálogo de conteúdo
  (`catalogKinds(audience, live)`) não oferece vídeo; as estruturas prontas não semeiam vídeo; bloco
  de vídeo ANTIGO continua editável com aviso (no editor dele e no percurso); "Ver aula publicada"
  some (`studentLessonLink` devolve `null`: a aula ao vivo abre pela sala do encontro);
  `lessonEditorialWarnings(doc, { live })` não cobra vídeo. Em cada parte, "Anotações da
  professora" (`TeacherNotesField`, `LessonSection.teacherNotes`, até `TEACHER_NOTES_MAX` 4000,
  só ela vê na sala): o texto fica como digitado e vazio TIRA o campo (`teacherNotesValue`).
  O manifesto exporta `teacherNotes` (recusa o longo demais com o nome da parte); a importação
  avisa quando o arquivo traz `plannedVideo` numa aula ao vivo e mostra o recado do servidor.
- **Oficinas ao vivo (`/admin/oficinas`, `workshops-admin.tsx`)** virou a gestão das TURMAS dos
  cursos ao vivo da plataforma do seletor (`/admin/oficinas` entrou em
  `PLATFORM_SCOPED_PREFIXES`; `GET /api/admin/live/catalog?audience=`, trocar a plataforma recarrega
  e fecha os diálogos). Um cartão por curso de `catalog.courses` com as turmas dele
  (`cohortsByCourse`; turma sem curso listado vai para "Outras turmas"). "Criar curso ao vivo" abre
  o `CourseFormDialog` já em Ao vivo e na plataforma ativa (⚠️ o `prefill` é memorizado: objeto novo
  a cada render reiniciava o formulário). **Nova turma** (`CohortCreateDialog`): título, fuso
  (`LIVE_TIME_ZONES`; o do computador só vira padrão quando é do Brasil), vagas, dias de acesso,
  professoras (`teacher-picker`) e um início/fim por AULA PUBLICADA, convertidos do fuso da turma
  para UTC por `zonedLocalToUtcIso` (nunca `new Date(local)`, que lê o fuso do computador);
  `buildSchedule` recusa fim antes do início e encontro que começa antes do fim do anterior.
  `POST /api/admin/live/courses/:courseId/cohorts` com `LiveCreateCohort` SEM `courseId`. Curso sem
  aula publicada: o diálogo explica e leva ao editor. O formulário tem dois botões (23/10/2026):
  "Salvar como rascunho" e "Salvar e abrir inscrições", que encadeia o MESMO `PATCH` de status
  `open` depois do `POST`; se esse segundo passo falhar, o diálogo diz que a turma ficou rascunho e
  oferece tentar de novo. Ficaram como estavam: "Abrir inscrições" no cartão da turma, "Editar turma" (status e professoras, só admin; arquivar pede
  confirmação), Inscrições (com a família via `POST /api/admin/accounts/batch`), reposição e
  agenda. SAÍRAM: o editor de roteiro, `live-steps-editor`, `live-studio-editor`,
  `lib/live-studio-curation.ts`, a importação de projeto/templates e a rota
  `/api/media/live-materials` (a curadoria do Estúdio é a do bloco Estúdio da aula; os materiais
  são os da aula).
- ⚠️ **O BFF `/api/admin/live/[...path]` é DO PAINEL** (`lib/live-admin-route-policy.ts` +
  `server/live-admin-proxy.ts`), não mais o `createLiveRouteHandler` do member-shell com
  `scope: 'admin'` (que segue lá, sem uso). Lista explícita: GET `catalog` (`audience`, `cursor`,
  `limit` conferidos), `cohorts/:id/enrollments`, `lessons/:id/teacher-notes`; POST
  `courses/:id/cohorts`, inscrições, gravação (publicar/pausar/retomar/parar), reposição e ajuda no
  projeto; PATCH `cohorts/:id`. Corpo até 256 KB; 5xx vira "A oficina não respondeu", 4xx passa o
  recado normalizado. ⚠️ `occurrences/:id/recording/source|vimeo` NÃO entram na lista: a chave do
  arquivo e o registro do vídeo só passam pela rota dedicada abaixo.
- **Gravação → Vimeo** (`app/api/admin/live/occurrences/[id]/recording/vimeo/route.ts` +
  `server/live-recording-vimeo.ts`): POST pede ao members `GET …/recording/source`
  (`{storageKey, bucket, title?}`), confere o bucket (`resolveRecordingBucket`: o
  `LIVE_RECORDING_BUCKET` do Admin ou o `R2_PRIVATE_BUCKET`; bucket desconhecido = 503 dizendo a env
  que falta, nunca assinatura às cegas), lê o tamanho (HEAD, obrigatório no `pull`), assina um GET
  de 6 h no R2 e cria o vídeo por `upload.approach: 'pull'` com `view=disable, embed=whitelist`,
  domínios e pasta (`finishVimeoVideoSetup`, a mesma régua dos vídeos das aulas), e grava
  `PUT …/recording/vimeo` `{videoId, embedUrl, status: 'processing'}`; se o members não registrar,
  o vídeo órfão é apagado do Vimeo. Dois cliques dividem UM envio (`globalThis`). GET
  `?videoId=` reconcilia o status (`mapVimeoStatus`, agora com `uploading_error` do pull) e grava
  `ready`/`failed` no members. Sessão ESTRITA (`requireLocalAdminSession(..., { allowStaff: true })`:
  a professora pode ser staff; quem decide sobre a gravação é o members) com a mesma origem.
  No member-shell, `live-recording-review.tsx` envia ao publicar (falha não desfaz a publicação),
  mostra o passo do Vimeo (`vimeoStepView`), pergunta a cada 5 s e depois 15 s até 45 min
  ("Conferir agora" depois disso) e chama `onUpdated` quando fica pronto. ⚠️ O último envio fica
  num memo de módulo por encontro: a sala remonta ao publicar, e sem ele um envio ainda sem eco no
  servidor oferecia mandar um segundo vídeo.
- ⚠️⚠️ **A sala da professora (`/admin/professor/ao-vivo/<id>`) só se abre por navegação
  COMPLETA: `<a href={roomHref(id)}>`, nunca `<Link>`.** O navegador aplica os cabeçalhos do
  PRIMEIRO documento carregado e a navegação do Next mantém os dele (sem câmera, microfone e o
  frame do R2 da prévia). A `Permissions-Policy` geral libera `camera`, `microphone` e
  `display-capture` para `(self)`; o `frame-src` com o R2 é POR ROTA.
  `tests/live-room-navigation.test.ts` confere os cabeçalhos e varre `src/` atrás de `<Link>`.
- **Agenda** (`app/admin/professor/ao-vivo/agenda-client.tsx`): lê `/api/live/catalog` (as turmas
  da professora) e agrupa em Hoje, Próximos e Encerrados (`lib/live-agenda.ts`).
- Testes: `course-modality` (formulário, lista, Jornada, `studentLessonLink`),
  `live-course-authoring` (catálogo sem vídeo, revisão, anotações, manifesto, importação),
  `live-workshops-admin` (plataforma, turma nova no fuso, ordem das datas, curso sem aula, criar
  curso ao vivo), `live-schedule`, `live-admin-route-policy` (lista e handler),
  `live-recording-vimeo` (serviço com gateway, R2 e Vimeo falsos) e `live-recording-vimeo-review`
  (a tela da gravação), mais `live-agenda`, `live-teachers`, `live-room-navigation` e
  `live-teacher-room`. ⚠️ Nos testes de tela, asserção sobre ELEMENTO vira booleano
  (`querySelector(...) !== null`): um elemento do happy-dom impresso na mensagem de falha estourou a
  memória do bun (crash a 4,5 GB na prova por mutação).

## O selo "falado" (14/10/2026)

Quando a criança FALOU a mensagem (a voz vira texto no Kids e não é guardada), a equipe vê o selo
`SpokenChip` (`components/admin/spoken-chip.tsx`, ícone `Mic`, "falado" e "transcrito
automaticamente" para o leitor): numa palavra estranha, o erro é da transcrição, não da criança.
Aparece nas mensagens da criança no diálogo de Recados e no painel do curso
(`TeacherMessageView.spoken`), e no recado da entrega (visor, lista do curso, fila de Entregas e
linha do tempo da ficha do aluno, `messageSpoken`). Os dois campos são OPCIONAIS: members antigo
= sem selo. Não há áudio para ouvir. ⚠️ A rota da lista do curso
(`api/members/courses/[id]/studio-submissions`) monta cada linha CAMPO A CAMPO, pela função pura
`lib/course-submission-rows.ts`: campo novo do members precisa entrar ali, senão some (foi o que
aconteceu com o selo até o full review). Testes: `tests/studio-submission-viewer.test.tsx`
("recado falado") e `tests/course-submission-rows.test.ts`.

> **Contrato vigente das aulas (26/09/2026):** o editor de bloco interativo oferece
> **Jogo pronto para jogar**, **Experimentação** e **HTML personalizado**. Cena pronta é experimentação conduzida pela
> criança. O palpite e a pergunta final são partes opcionais da experiência; pergunta isolada
> pertence ao quiz. O roteiro e o editor de demonstração foram removidos. Os detalhes históricos
> sobre quatro tipos e demonstração abaixo não devem orientar novas edições.
> `ProjectPlayEditor` importa um snapshot clássico ou edita uma cópia no `StudioEmbed`;
> aplicar valida antes de substituir o jogo e cancelar preserva o anterior. Novos jogos usam
> conclusão por participação; alvos continuam configuráveis. A troca de tipo guarda o projeto
> e as perguntas em memória enquanto o editor permanece aberto. O limite é 1.500.000 caracteres;
> projetos Pro não são suportados. Manifestos e cadastro manual usam o mesmo contrato.
> A escolha “sem a pergunta do fim” também volta ao retornar à cena; uma pergunta escrita
> depois, no HTML, prevalece sobre essa dispensa guardada para evitar campos contraditórios.
>
> **Palpite seletivo (21/09/2026):** uma cena nova começa sem palpite. O catálogo oferece um modelo
> que o autor pode incluir explicitamente quando a hipótese combate uma concepção comum ou prepara
> um resultado contraintuitivo. A pergunta trata do conceito, nunca do botão ou controle.

## "Exigir envio em dia" na conclusão da parte (10/10/2026)

`section-completion-editor.tsx` mostra a caixa **Exigir envio em dia** (`allowSubmissionUpToDate`)
quando a parte trabalha num Estúdio ou Pinta incorporado; o resumo da parte diz "Envio em dia"
(`lib/lesson-authoring.ts`). A regra (de qual bloco, em que parte) é do core
(`submissionUpToDateWorkspace`, ver o CLAUDE.md de lá), e a publicação recusa o resto. Usar em UMA
parte por projeto, a última que muda o jogo antes de publicar (ESPEC-MANIFESTO §6): hoje Cadê aula
2 `personalizar` e Desafio Dia 3 `posicionar-chave`.

## Atividades interativas e cenas no editor

⭐⭐ **A atividade interativa tem QUATRO tipos, escolhidos em cartões**: **Experimentação**,
**Demonstração**, **Pergunta curta** e **Experiência em HTML**. Demonstração e experimentação são
irmãs, e trocar entre elas PRESERVA a cena. Os tipos antigos (`simulation`, `prediction`,
`comparison`, `sequence`, `experiment`) e os seletores de versão e de modo não voltam. ⚠️ `intent` da
SEÇÃO e `type` da ATIVIDADE são eixos diferentes com nomes parecidos
(`demonstration`/`exploration` × `demonstration`/`experimentation`); `lesson-editorial-warnings.ts`
cruza os dois.

### Escolher a cena e trocar sem perder trabalho

- **A cena sai de uma grade de cartões** (`editor/scene-picker.tsx`), agrupada por `SCENE_GROUPS` do
  core (rótulos em `GRUPOS`), com o que a criança pode MEXER e o que FECHA a cena à vista antes da
  escolha.
- ⭐ **As trocas de tipo e de cena são réguas PURAS** em `lib/scene-authoring-rules.ts` (`trocarCena`,
  `trocarTipo`), porque cada uma já apagou trabalho sem avisar. Trava:
  `tests/scene-authoring-rules.test.ts` e `tests/learning-builder.test.tsx`.
  - `textoAoTrocarCena`: o texto do modelo só entra onde o professor não escreveu nada, ou onde o
    escrito é, palavra por palavra, o do modelo anterior.
  - `roteiroAoTrocarCena`: o roteiro autoral sobrevive quando ainda vale na cena nova; senão sai COM
    aviso. ⚠️ Recebe o caso já APARADO: o domínio toca o roteiro a partir do caso
    (`isSceneScript(script, scene, setup)`), e conferir contra o mundo de fábrica guardava sem aviso um
    roteiro que a publicação recusava.
  - ⚠️⚠️ `casoAoTrocarCena`: as `actions` são da cena e as `goals` são ids do modelo DELA. Carregados
    para outra cena, o bloco ficava recusado com o recado genérico e sem caminho de volta (o editor do
    caso só desenha as metas da cena nova). A metade que vale sobrevive, com aviso; só a MISSÃO sai ao
    virar demonstração. O caso ACOMPANHA a troca de tipo entre as irmãs.
  - ⚠️⚠️ `previsaoNaCena`: o `revealOn` que não é meta da cena de chegada SAI, com aviso. A previsão
    própria nasce copiada da cena com o `revealOn` dela, e o editor não tem campo para ele.
  - `MemoriaDaAutoria`: os cartões e as cenas são grupos de rádio, e a seta seleciona ao passar. O
    editor lembra roteiro, caso, impulso, áudio e HTML enquanto está aberto, e voltar ao cartão de
    origem devolve tudo.
- ⚠️ `learning-builder.tsx` importa `lib/scene-authoring-rules` por CAMINHO RELATIVO, não pelo alias
  `@/`: o ensaio visual do kids (`community-kids/tests/visual/experience-preview.tsx`) compila este
  arquivo pelo caminho, e lá o alias do admin não existe.

### O caso da atividade (`editor/scene-setup-editor.tsx`)

⭐⭐ Um passo do fluxo, "O caso desta atividade", FORA de qualquer `<details>`: é a alavanca que faz
uma cena render dezenas de exercícios, e atrás de um triângulo fechado quase nenhum bloco o usava. Tem
(a) as ações que acontecem ANTES de a criança entrar, no mesmo editor de ações do roteiro, e (b) as
descobertas que ESTA atividade cobra (sem marcar nenhuma, valem as do modelo).
- ⚠️ Missão só na experimentação: a demonstração não cobra meta, e o core recusa.
- ⚠️ O editor de ações serve DOIS donos com réguas diferentes: o passo do roteiro (mínimo 1 ação,
  teto `SCRIPT_LIMITS`, com "Restaurar a cena") e o caso (pode ficar vazio, e aí some; teto
  `SETUP_LIMITS`; sem `reset`, que o domínio recusa no caso). Com a régua do roteiro, quem adicionasse
  uma ação por engano ficava com ela para sempre.
- O editor AVISA um caso que termina com um salto que não saiu do chão (`saltoParadoNoCaso`): o motor
  abre esse caso sem o salto. Trava: `tests/scene-authoring.test.tsx`.
- ⚠️⚠️ **Objetivo que a cena não tem é NOMEADO, nunca tolerado em silêncio** (`sceneUnknownSetupGoals`
  do core): o aviso lista cada id, diz que o rascunho guarda mas a aula não publica enquanto ele
  estiver ali, e oferece "Tirar do caso" — que só REMOVE, nunca escolhe outro objetivo no lugar. A
  publicação repete a mesma frase e NOMEIA os ids (`assertBlockCoherent` no members), porque é ela
  quem recusa. Quem autora é a dona: ela precisa ver o erro. Para a criança a leitura do core descarta o id, então a aula não some. Trava:
  `tests/scene-setup-metas-removidas.test.tsx`.

### O roteiro da demonstração (`editor/scene-authoring.tsx`)

- Lista de etapas com fala, destaque e ações escolhidas de lista. ⚠️ A caixa "Importar ou editar
  roteiro em JSON" **não volta**: era o único caminho para algumas edições e devolvia "JSON inválido",
  que não diz o que consertar. Editar o roteiro que vem com a cena cria o roteiro AUTORAL
  (`activity.script`); "Voltar ao roteiro da cena" desfaz.
- **Destaque "Comparação"** só nas cenas de `SCENE_COMPARISONS` (`sceneShowsComparison`, core
  `catalog.ts`), a MESMA lista que decide a comparação no player: duas listas já divergiram, e o
  professor escolhia uma comparação que a criança nunca via. Uma etapa antiga com `compare` noutra cena
  continua abrindo (o `isSceneScript` aceita) e o editor avisa "Esta cena não mostra comparação lado a
  lado".
- **Como a demonstração aparece** (só nela): "Guiada" (etapas à vista) × "Animação curta"
  (`presentation: 'inline'`, um ▶ e o roteiro inteiro, para ficar no meio da explicação).

### O editor de ações da cena (`editor/scene-action-editor.tsx`)

- **`TODAS`** é a lista de todas as ações com o nome da BANCADA (o professor lê no roteiro o que a
  criança lê no botão; os fios em `PORTAS`). `sceneActionChoices(cena)` filtra pelo `isSceneAction` do
  core: a legalidade é do domínio, nunca de uma lista daqui. É assim que `stage` aparece no caso da
  `coordinates` e `stride` ("Andar 1 segundo") só na `diagonal`. A ficha `panel` da
  `once-vs-always` também pertence a esta lista e ao `SceneActionSchema` do members; ela torna uma ação
  inicial visível sem misturar os conceitos de criar e desenhar.
- ⚠️⚠️ **A identidade de uma opção é uma TABELA** (`identidade` = o tipo + os campos de `DISTINGUE`),
  não uma escada de ternários. Duas opções com a mesma identidade é defeito silencioso: o `value` do
  `<select>` deixa de escolher uma delas (clicar em "Desligar a sombra" selecionava "Ligar a sombra") e
  o React avisa só no console. Par novo de irmãs entra no `DISTINGUE`; o teste "duas opções da mesma cena nunca têm a mesma
  identidade" varre TODAS as cenas (`SCENE_IDS`) desde 28/11/2026, quando as cenas dos Poderes do
  Faísca e do Construtor apareceram sem as linhas. O `inspect` fica sem `kind` de
  propósito: a lupa vale para as duas pedras e um roteiro antigo com a de vetor casa com a única opção.
- ⚠️⚠️ **Nomes por cena: `POR_CENA.<cena>.rotulos`**, onde a bancada da cena fala outra língua
  (`acceleration` "Passar 5 segundos", `restart` "Tocar na tela", `hitbox` "Mudar o tamanho da área do
  Dino", com o campo dizendo a porcentagem do Dino, como a bancada). ⚠️⚠️ **Não existe lista de ações
  escondidas**: ação que sai da bancada sai do CORE (a funcionalidade nasceu na primeira versão e não
  carrega gesto de antes), e quem filtra é o `isSceneAction`. Um passo que use uma ação que a cena não
  aceita aparece "<nome> · não vale nesta cena" (`rotuloDaAcaoIncompativel`) — o motor trata ilegal como
  no-op, então sem o rótulo o passo parecia certo e não fazia nada; "Ação incompatível · revisar" é para
  a que não está na lista `TODAS`. Trava: `tests/scene-action-fields.test.tsx`.
- ⚠️ **O nome não entrega a resposta**: na `mesh` o `see-points` é "A pele: inteira / transparente /
  sem pele" (o "Ver os pontos" respondia a previsão da cena).
- **Valor de fábrica que não quebra o roteiro**: o `approach` nasce em 0 (encostados), porque na
  `contact` o encosto é a distância 0 e com 20 escolher de novo a ação quebrava o `waitFor` (pego pelo
  `tests/scene-authoring.test.tsx`, que reescolhe a ação em todas as cenas); o `place3d` nasce em z
  −80 (z negativo é o fundo, como no Jogo 3D do Estúdio).
- ⚠️⚠️ **Ação com número precisa de CAMPO, de OPÇÕES, ou de o domínio travar o valor.** Sem nenhum dos
  três, ela fica cravada no valor de fábrica (aconteceu com dezessete tipos, e em `camera-3d`,
  `circle-collision` e `axis-z` o valor de fábrica era o próprio estado inicial, o que tornava o caso
  inútil). `campoNumerico` monta o número solto e `camposDoEndereco(acao, cena)` os grupos (endereço,
  tela, eixos; recebe a cena porque a altura do `orbit` não existe na `mesh`). A varredura de todas as
  cenas deriva a régua do `isSceneAction`: `tests/scene-action-fields.test.tsx`.
- ⚠️ **Os limites vêm de `SCENE_LIMITS`, nunca reescritos**: três cópias da regra (motor, editor e DTO)
  já divergiram, e campo que aceita o que o servidor recusa é aula que não salva sem dizer por quê. O
  `place` usa `addressX`/`addressY` (a maior tela de um caso). Exceção documentada: `direction` (−1..1
  é a forma da ação, não faixa). ⚠️ O `advance` tem dois tetos: `scriptAdvance` na etapa do roteiro e
  `advance` no CASO.
- ⚠️ **O campo ARREDONDA e prende na faixa** (`numeroNaFaixa`): o domínio exige inteiro em quase toda
  ação com número, e limpar o campo dava 0, que o `change` recusa.
- **O tempo fora do quadro** (`avisoDoTempo(cena, segundos, noCaso)`): o motor conta QUADROS no ritmo
  da cena (`sceneFrameRate`). Menos de um quadro não mostra nada; fora do quadro inteiro, o resto passa
  para a ação seguinte no roteiro e se perde no caso. O editor AVISA embaixo do campo com os dois tempos
  certos mais perto, e não recusa. Nenhum roteiro de modelo dispara o aviso (travado em
  `tests/scene-action-fields.test.tsx`, com a `entity-state`); o render está em
  `tests/scene-authoring.test.tsx`.

### O elenco e o CENÁRIO (`editor/scene-cast-editor.tsx`)

- ⭐⭐ **"Qual jogo esta cena mostra"** é a pergunta mais alta do painel (18/09/2026): ela grava
  `activity.cenario` e decide o FUNDO e o elenco de fábrica do palco — *Corre Dino*, *Nave*,
  *Gorilas* ou *O jogo do meu jeito*. Em branco, o core deriva do elenco (`sceneCenario` sem o 3º
  argumento), que é o que mantém de pé tudo o que já foi publicado. Voltar para "Pelo elenco" TIRA o
  campo, nunca grava o derivado: é o que deixa o manifesto igual ao publicado quando o professor só
  olhou o seletor.
- ⚠️⚠️ **O rótulo da opção em branco mostra o DERIVADO, não o cenário resolvido.** Lendo o
  resolvido, uma cena que declara `nave` anunciava "Pelo elenco (Nave)" e prometia que apagar a
  escolha não mudaria nada — quando o elenco de fábrica do Corre Dino a levaria de volta à floresta.
  Como os 38 blocos de cena dos três cursos v6 JÁ declaram o campo, esse é o estado NORMAL do
  seletor. Travado em `tests/scene-cast-editor.test.tsx` (a asserção é sobre `options[0]`, a opção em
  branco — `selectedOptions[0]` é outra coisa assim que algo é declarado).
- ⚠️ **Colisão de nome conhecida, e o rótulo do seletor existe para contorná-la:** o PAPEL `scenery`
  se chama **"Cenário"** no painel (a figura que entra na conta das camadas, de fábrica a floresta) e
  o campo novo se chama `cenario` no código. Por isso o seletor é rotulado **"Qual jogo esta cena
  mostra"**, nunca "Cenário". Quem mexer nos dois rótulos precisa manter essa separação — renomear o
  seletor para "Cenário" põe duas coisas diferentes com o mesmo nome a dois centímetros uma da outra.
- ⚠️⚠️ **O nome é guardado COMO DIGITADO e só é aparado ao SAIR do campo** (`aparar`, também no
  plural): aparar a cada tecla comia o espaço antes da letra seguinte e "nave espacial" virava
  "naveespacial", que não diz figura nenhuma. O `castText` do core também apara.
- ⭐ A prévia lista só os papéis que a cena DESENHA (`SCENE_ROLES`) e diz "Esta cena não desenha o
  elenco" nas abstratas. ⭐ **Aviso âmbar** quando o elenco leva a cena ao espaço e um papel desenhado
  ficou com figura da terra: o palco não resolve sozinho, porque o texto segue dizendo "cacto". A nota
  "de onde a figura sai" é montada de `SCENE_FIGURE_NAMES` do core; os rótulos das figuras em
  `NOME_DA_FIGURA` (um `Record`: figura nova do core reprova aqui). Trava:
  `tests/scene-cast-editor.test.tsx` (digitação letra a letra).

### A previsão e a pergunta

- ⭐⭐ **A pergunta final pode vir da cena; o palpite, não.** Toda experimentação pode usar a pergunta
  final de `SCENE_QUESTIONS`, salvo `semPerguntaFinal`. Já a experiência nova começa sem palpite.
  "Incluir um palpite antes da experiência" copia o modelo do catálogo para o bloco, para então ser
  editado. Desmarcar remove o palpite da experiência que a criança recebe.
- ⭐ **A previsão** só entra quando a hipótese ajuda a confrontar uma concepção comum ou um efeito
  contraintuitivo. Não vale nota e NÃO reusa a pergunta de verificação, que alimenta o `passed`.
  A retomada compara de modo neutro "Seu palpite: X. Ao testar: Y.", sem acerto ou erro. O campo da
  pergunta mostra o erro nele quando fica vazio.
- ⚠️ A demonstração `inline` não herda previsão (ela trava o palco até a escolha), e o editor diz por
  quê; escrever a sua continua valendo.
- ⚠️ `revealOn` e `shows` não têm campo no editor: chegam pelo manifesto ou pelo modelo copiado ao
  incluir explicitamente o palpite.
- ⭐ **A Cena Viva no quiz de previsão** (11/12/2026): no construtor de quiz, "Cena Viva: o palco
  parado antes de rodar" nasce com a praia e o gato na casa do começo e abre o
  `components/editor/cena-viva-previsao-editor.tsx` (cenário, personagens com coluna e linha, placar
  de estrelas e a prévia que a criança vê). Trocar de cena tira o palco. A importação JSON aceita
  `predictionStage`. Testes: `tests/quiz-builder-cena-viva.test.tsx` e `tests/lesson-block-import.test.ts`.
- ⚠️⚠️ **Aviso editorial** (`lesson-editorial-warnings.ts`): experimentação cuja missão cobra parte
  das descobertas da cena e usa a pergunta de FÁBRICA, escrita contra a história inteira. Avisa e não
  bloqueia: só quem escreveu o caso sabe se a ideia central sobreviveu ao recorte.

### A prévia e o painel do professor

- **"Experimentar a prévia" corrige de verdade** (`learning-builder.tsx`): o bloco monta dentro de um
  `LessonPreviewProvider` mínimo (`ENSAIO_DA_PREVIA`, constante de módulo, sem estado) cujo
  `onAttempt` é o `evaluateLearning`. Sem ensaio em volta, qualquer resposta concluía sem recado. O
  rodapé da cena diz "Prévia: nada é guardado.". As opções do palpite e da pergunta são BOTÕES, e
  `tests/lesson-rehearsal.test.tsx` passa pelo palpite antes de mexer (o `fieldset disabled` nunca
  travou o clique no happy-dom). Trava: `tests/learning-builder.test.tsx` ("CORRIGE de verdade").
- **O painel de evidências** (`components/professor/lesson-learning-panel.tsx`) fala a língua das
  cenas: metas descobertas e pendentes pelo nome, a montagem que ficou, e "ainda não abriu" separado
  de "registro não confere com esta cena" (informação sobre a criança × alarme sobre o sistema). O
  resumo de cada cena usa as réguas do core (`onionFireLength`, `scenePickLetter`) e o que o estado
  guarda (o espelho conta os gestos em `mirror.strokes` e `mirror.copies`). Na `contact` ele não fala
  de "pergunta contínua / por acontecimento": é uma regra que saiu da cena.
- ⚠️ **A frase escolhida na pergunta anexa aparece nos QUATRO tipos** (`conclusaoLines`, somada às
  linhas de cada ramo): os ramos de cena fazem `return` com as próprias linhas, e a conclusão ficava
  invisível justamente onde ela passou a decidir o `passed`.

## A voz do Zappy nas aulas (17/09/2026)

⭐⭐ As falas do Zappy e as instruções das cenas saem na voz DELE (ElevenLabs), e não na voz do
sistema operacional da criança. **O áudio é gerado AQUI, na autoria** — nunca no navegador de quem
assiste: o texto da aula é fixo, então uma frase gerada uma vez vale para todas as crianças, para
sempre. Gerar no cliente seria pagar por clique, expor a chave e trocar 50 ms de CDN por segundos de
síntese. Guia operacional (custo, licença, diagnóstico): **`docs/voz-do-zappy.md`**.

- **Botão "Gerar a voz do Zappy"** (`components/editor/voz-zappy-button.tsx`), ao lado de "Revisar
  para publicar": cuida da AULA INTEIRA num clique — reaproveita o que já tem voz, regera o que teve
  o texto alterado e gera o que falta. ⭐ Não precisa saber o que mudou: a key do MP3 no R2 é o HASH
  do texto falado (`keyDaVoz`), então frase intocada é achada por HEAD no bucket (zero crédito) e
  frase editada tem key nova. O rótulo diz o ESTADO ("Gerar a voz do Zappy (3)" × "Voz do Zappy: em
  dia"), que é o que responde "preciso clicar de novo?".
- ⚠⚠ **Os textos saem da PROJEÇÃO PÚBLICA do bloco** (`publicInteractiveBlock`), que é o que o
  navegador da criança recebe: é ela que resolve o palpite explicitamente gravado e a pergunta
  final do MODELO da cena. Gerar do rascunho cru ignoraria essa resolução e as trocas de elenco,
  deixando mudas falas que realmente chegam à criança.
- **Rota** `POST /api/media/voz-zappy` (`server/voz-zappy.ts` + `app/api/media/voz-zappy/route.ts`):
  recebe TEXTOS e devolve `{vozes, geradas, reaproveitadas, caracteres}`. Como as outras rotas de
  mídia, NÃO passa pelo gateway → `requireMediaSession()` obrigatório (é uma rota que gasta crédito
  de serviço pago; sem sessão seria torneira aberta). ⚠⚠ O cliente manda TEXTO, nunca a key: quem
  decide onde o arquivo mora é o servidor. Teto de 24 falas por pedido — o botão loteia sozinho.
- **Onde o dicionário é gravado**: na cena, em `activity.vozes`; no balão do Zappy, em
  `content.vozes` do próprio bloco. ⚠⚠ O `aplicarVozes` do `lesson-editor-client` SUBSTITUI o
  dicionário, nunca funde: a chave é o texto, então fundir guardaria para sempre a entrada da frase
  ANTIGA — lixo que conta no teto de 40 entradas do core.
- **Envs (só no admin)**: `ELEVENLABS_API_KEY` e `ELEVENLABS_VOICE_ID` (opcional; o padrão é a voz
  própria do Zappy, `uj19ZrP8mFHr1twXk7aq`, desde 08/10/2026). Reiniciar o Admin após trocar a env.
  Sem a chave → 503 amigável e a aula segue na voz do navegador. ⚠⚠ A chave NÃO vai para o
  community/kids: a criança recebe URL de MP3 público, como qualquer mídia de aula.
- ⚠ **Reimportar um manifesto apaga o dicionário daquela aula** (o manifesto não o carrega). Basta
  clicar no botão de novo: o áudio continua no R2 e é reaproveitado sem custo.

## Importar e substituir o rascunho (21/09/2026)

`LessonManifestImport` oferece dois modos explícitos. ⭐⭐ **O manifesto manda no que ele criou
(07/10/2026, decisão da dona):** nos DOIS modos, todo bloco que veio de uma importação (id gerado
por `importedLearningId`, versão 5) e não está mais no arquivo sai do rascunho, inclusive vídeo já
vinculado ao Vimeo. Relato que motivou: o Dia 2 do Desafio importado numa aula que já tinha
recebido o Dia 1 deixava o vídeo vinculado do Dia 1 grudado na última parte, duas mídias numa parte
só, e ela teria de limpar à mão a cada atualização do manifesto ("quero subir o manifesto e já
configurar tudo"). **Atualizar pelo manifesto** é o padrão e aplica sem confirmação extra; a
diferença entre os modos é só o que a autora CRIOU À MÃO no Admin (`crypto.randomUUID()`, versão
4): o padrão o mantém no fim da última seção, **Substituir o rascunho inteiro** o remove e exige a
caixa de confirmação. A prévia lista numa lista só ("Blocos que sairão do rascunho") tudo o que
sai, e o vídeo vinculado aparece como "Vídeo vinculado (Vimeo N) · Seção", para a autora escolher
de novo se precisar. Trocar o modo ou o JSON invalida a prévia e gera outro `operationId`.

A substituição continua sendo uma única escrita concorrente no rascunho. Blocos que reaparecem com
a mesma chave preservam ID e vídeo vinculado; o projeto inicial do Estúdio é atualizado pelo
manifesto nos dois modos, sem apagar entregas ou rascunhos dos alunos. Blocos omitidos saem
independentemente do tipo. A versão publicada não é alterada. Não existe botão separado para
“apagar tudo”, porque criaria um rascunho vazio entre duas operações e perderia a prévia do que sai.

## Exportar o manifesto da aula (19/09/2026)

⭐⭐ A metade que faltava do `LessonManifestImport`: **"Exportar roteiro com seções"**, o
`<details>` irmão na aba "Dados da aula". Nasceu do caso real — montar a aula no staging e levar
para produção sem remontar tudo à mão. É **puro e 100% no cliente** (`lib/lesson-manifest-export.ts`
+ `components/editor/lesson-manifest-export.tsx`): o editor já tem o `draft.document` em memória,
então não há rota nova, gateway nem migration. O download é o `lib/download-json.ts`, extraído do
`json-import-panel.tsx` para os dois usarem. ⚠️ Exportar é LEITURA: a tela não exige `canWrite`.

⚠️⚠️ **O formato não carrega a aula inteira — isso é do `LearningManifest`, não do exportador.**
Viajam com o conteúdo dentro: cenas `interactive`, `quiz` (como `ManifestQuiz`), `rich_text` (só
com `markdown`; bloco legado só com `html` vira referência) e `dialogue`. `video` vira
**`plannedVideo`** com as instruções de produção + o link de origem. Todo o resto — imagem, áudio,
HTML, e-book, Estúdio, Pinta, certificado, "Em breve" e materiais — sai como
**`{existing:{kind,index}}`**, e o serviço de importação RECUSA a importação inteira quando a
referência não existe no destino. Por isso a tela lista **"Cadastre estes blocos no destino antes
de importar"**, com o tipo e a posição: sem ela, a autora descobriria um bloco por vez, pela
mensagem de erro do outro ambiente.

⚠️⚠️ **A KEY SAI DO ID DE ORIGEM** (`<prefixo do tipo>-<8 hex do uuid>`), nunca da posição. O
serviço deriva o id do destino de `sha256('sz-learning-v1:<lessonId>:block:<key>')`, então
exportar de novo a MESMA aula de origem dá as mesmas keys e a reimportação no mesmo destino
ATUALIZA no lugar (`preserve`/`update`) em vez de duplicar. Uma key por posição (`cena-1`,
`cena-2`) seria mais bonita e mapearia ERRADO assim que a autora reordenasse ou apagasse blocos na
origem entre um export e o seguinte — o conteúdo de uma cena cairia sobre outra, levando junto o
progresso das crianças naquele id.
⚠️⚠️ **O limite disso: a origem tem que ser sempre a MESMA aula.** Não existe ponto fixo — no
destino os ids já são os derivados, então um export feito LÁ gera keys novas, e reimportar esse
arquivo no próprio destino criaria blocos novos ao lado dos antigos (que o serviço preserva e
empilha no fim do fechamento). O fluxo real é de mão única: o staging manda, a produção recebe.
`tests/lesson-manifest-export.test.ts` CONGELA esse limite, para ninguém prometer o contrário.

Outras regras load-bearing, todas travadas em `tests/lesson-manifest-export.test.ts` (que inclui
uma IDA E VOLTA com um manifesto v6 real do repositório):
- **Cada teto do manifesto tem mensagem que NOMEIA o bloco e o número.** O rascunho e a
  publicação aceitam mais que o formato em vários campos (markdown 200k × 50k, 60 × 59 seções,
  quiz sem limite de perguntas). Cair na frase genérica mandaria a autora para o "Revisar para
  publicar", que não conhece nenhum desses limites. A orientação de vídeo longa demais é cortada
  no fim, preservando o LINK — sem ele ninguém sabe qual vídeo reenviar.
- **`pendingMedia` da seção sai VAZIO**: os vídeos já vão como blocos `plannedVideo`, e o serviço
  converte cada `pendingMedia` num bloco novo — repetir criaria um vídeo a mais por importação.
- ⚠️⚠️ **Nenhum ENDEREÇO DE ÁUDIO viaja, nem no balão nem na cena.** O `dialogue` sai sem
  `vozes` e a cena sai sem `activity.vozes` **e sem `activity.instructionAudioUrl`** (`semAudioDoAmbiente`).
  O dicionário aponta para o bucket R2 deste ambiente, e levá-lo faz duas coisas ruins de uma vez:
  a produção passa a servir áudio do staging (que some quando ele for limpo, e que a CSP de lá
  pode recusar em silêncio) e o botão "Gerar a voz do Zappy" do destino diz **"em dia"** — ele
  considera pronta toda fala que já tem entrada no dicionário, então ninguém clica e o erro nunca
  aparece. No destino é um clique no botão; a chave é o hash do TEXTO, então nem custa crédito
  onde o áudio já existe. A narração escolhida à mão (`instructionAudioUrl`) é PERDA de autoria e
  por isso vira aviso na tela. O `zappySpeech` (pronúncia escrita pela autora) VIAJA: é texto.
- ⚠️⚠️ **Um TIPO não pode ficar partido entre conteúdo e referência, e o export RECUSA quando
  fica.** O destino resolve `existing` contando os blocos daquele tipo que já existem lá — e os
  que viajam por conteúdo ainda não existem (é o import que os cria). Com um quiz viajando e
  outro como referência, a referência sai com índice 1, o destino tem um quiz só e recusa tudo;
  numa reimportação, pior, resolve para o quiz ERRADO em silêncio. Os dois casos que criam a
  mistura são quiz sem nota de corte e texto legado guardado só em HTML, e a mensagem diz qual
  consertar. Por isso o índice conta **só entre as referências**.
- **A versão é 4, e cai para 2 quando alguma seção não tem `completion`** (v3/v4 o exigem) — e na
  v2 o quiz não cabe, então ele vira referência, com aviso.
- **`isLearningManifest` é a última rede, antes de baixar**: o mesmo validador que o import roda.
- Os rótulos de tipo de bloco viraram **`LESSON_BLOCK_KIND_LABELS`** em `lib/types.ts` (saíram do
  `lesson-editor-client.tsx`): a lista do que recadastrar nomeia pelos MESMOS rótulos do `<select>`
  do editor, e duas cópias divergiriam.

## Autoria de aulas — 12/09/2026

O cadastro prioriza criação do zero. `LessonSectionAuthoring` apresenta seções recolhíveis,
resumos de conteúdo/projeto/avanço e menus de organização. Preferências de abertura ficam no
localStorage por professor/aula; não pertencem ao documento publicado. As áreas Seções,
Materiais e anexos e Dados da aula compartilham a mesma `LessonDraftSession`.

O catálogo conserva os 13 tipos de bloco. O editor de conteúdo ocupa a largura da página,
com retorno ao ponto de origem; não usa mais `BLOCK_DIALOG_WIDTH`. Estruturas iniciais e cópias
são opcionais. Novo projeto, projeto existente e ferramenta externa exigem escolha explícita.
`appendLessonSection` mantém cada bloco existente associado exatamente uma vez em **cada**
operação salva, inclusive ao mover um projeto para a seção de entrega. Não altere vínculos ou
critérios silenciosamente para passar pela publicação; incompatibilidades aparecem na revisão.

Avanços usam os validadores compartilhados. Objetivos estruturais mantêm todos os detalhes e
a simulação.

As atividades interativas de cena (tipos, caso, roteiro, editor de ações, elenco, previsão, prévia e
painel do professor) estão em §"Atividades interativas e cenas no editor", no topo deste arquivo.

`Revisar para publicar` reúne bloqueios e sugestões separadamente, com atalhos aos editores.
Uma falha de publicação mantém o diálogo de revisão aberto; ele só fecha após confirmação do
servidor. Na árvore do curso há um único atalho `Conteúdo` por aula: título, slug e duração
ficam em `Dados da aula`, e publicar/despublicar fica no editor. O diálogo da árvore cria aulas
em rascunho; não existe status `arquivada` para aula (esse status pertence ao curso).

⭐ **O cabeçalho da aula é EMPILHADO (18/09/2026).** O `AdminHeader` é uma linha só a partir de
`sm:` e o bloco de ação tem `shrink-0` — quem encolhe é sempre o título. Na aula esse bloco
carrega até SEIS botões (ver aula publicada, comparar com a publicada, desfazer a restauração,
despublicar, voz do Zappy, revisar para publicar), então um título comum quebrava em várias linhas.
A prop nova **`acoesAbaixo`** põe título e slug na primeira linha e as ações na de baixo, na
largura toda (os chamadores já entregam os botões num `flex flex-wrap gap-2`, então nada muda do
lado deles). ⚠ Só o editor de aula passa a prop: as outras ~24 telas que usam o componente ficam
idênticas. De quebra o bloco do título ganhou `min-w-0` nos DOIS modos. Trava:
`tests/admin-header.test.tsx` (o modo padrão mantém o `shrink-0` NO LADO DAS AÇÕES e o empilhado
não o tem — é ele que espremia o título; a trava NOMEIA o elemento, porque um
`querySelector('.shrink-0')` solto ficaria verde se alguém movesse a classe para o bloco do
título e INVERTESSE o invariante). ⚠ A descrição ganhou `break-words` junto do `min-w-0`:
sozinho, o `min-w-0` só muda ONDE o estouro aparece, e uma descrição de token ÚNICO (o slug da
aula, o e-mail na ficha do aluno) passava a vazar por cima do bloco de ações em vez de empurrar
a linha.

⭐ **Comparar com a versão publicada (18/09/2026).** O botão do cabeçalho abre
`editor/lesson-published-compare.tsx`, que busca `GET /api/members/lessons/:id/draft/published` e
compara com o rascunho pela lib PURA `lib/lesson-published-diff.ts` (`compararComOPublicado`:
sumiram · mudaram · só no rascunho, com a seção de origem e o aviso de seção que não existe mais).
Dali a autora traz de volta uma peça, várias ou tudo. Restaurar e desfazer passam por
`beforePublish()` (flush da fila), ENCERRAM formulários e transferências abertos — a mesma limpeza
do aviso de conflito — e então recarregam. O "Desfazer a restauração" aparece no toast e no
cabeçalho enquanto `draft.canUndoRestore`; ⚠️ ele vale só até a próxima alteração do rascunho (o
members limpa o guardado). ⚠️ O painel diz, e é verdade, que ele mostra o que está publicado
AGORA: publicar o rascunho arquiva o que não estiver nele.

Vídeo tem um único editor com capa. `LessonVideoUploads` mantém os workers acima dos campos:
fechar um editor ou recolher uma seção não desmonta a transferência. Callbacks atualizam o ID
original e ignoram blocos removidos. Publicação aguarda vídeos em envio/processamento.
`/api/media/videos/[id]/thumbnail` mantém o guard de mídia: GET consulta capa atual/páginas;
POST aplica imagem e retorna `{ok:true,pictureId}`; PATCH seleciona uma capa ou gera o primeiro
quadro. Só apresentar confirmação quando a leitura devolver a imagem esperada. Capas Vimeo
são compartilhadas por todas as aulas que usam o vídeo. Vídeo legado mantém provider,
`posterUrl`, duração e legendas; arquivo direto oferece capa própria.

Registro de entrega e limites da verificação:
[implementação](../../docs/plans/2026-09-12-admin-autoria-aulas-implementacao.md).

Full review de 12/09: o estado do editor/upload é isolado por professor/curso/aula; restaurar a
versão do servidor encerra formulários e jobs locais antes de recarregar. Resultados de revisão
pertencem ao documento validado e não sobrevivem a alterações. Trocar uma ferramenta incorporada
para galeria captura o projeto atual antes de desmontar; dependências compartilhadas são
confirmadas. Aula de certificado oferece o fluxo próprio, com remoção explícita dos critérios
por seção. Vídeo processando conserva verificação manual. Compatibilidade: 54 manifestos válidos
e 16 testes de importação/reimportação passaram. [Review](../../docs/plans/2026-09-12-admin-autoria-aulas-full-review.md).

## Recados e critérios de seção — 11/09/2026

No Kids, `BroadcastPanel` oferece Novo recado para perfil, curso ou todos, prévia de destinatários
resolvidos no servidor e Enviados com entregas/leitura/retry. A prévia fixa o público e só a confirmação
inicia o processamento. BFF próprio `/api/members/teacher-broadcasts` usa o gateway. Cada destinatário
tem conversa privada; respostas entram na caixa. `workflowStatus` é da equipe, separado da leitura
pessoal. `read-all` deve receber o mesmo aluno/busca/contexto/curso/plataforma/status da listagem.
O editor de seção usa critérios explícitos, catálogo visual e simulação do avaliador compartilhado.
O acompanhamento consulta resumos de evidências e baixa o projeto completo apenas sob demanda.
Detalhes e validação: [plano](../../docs/plans/2026-09-11-kids-recados-progresso-implementacao.md).

Correções da revisão (12/09): o editor valida objetivos contra capacidades, conexões e parâmetros
do workspace pelo contrato server-safe do Studio; a simulação deriva do projeto carregado e dos
critérios atuais, com proteção contra leituras fora de ordem. Enviados revalida todas as páginas
de destinatários abertas, descartando respostas de detalhes fechados. `LessonEvidenceHistory`
lista evidências independentemente das seções atuais e permite paginar e baixar versões antigas.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Next.js, React, Tailwind,
> jose, Zod, etc.) — não confie só na memória; APIs mudam (ex.: `middleware`→`proxy` no Next 16). Para
> **pesquisa, exploração e entender padrões**, use o **MCP do Octocode** em repositórios GitHub
> relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional do **painel administrativo** (full-stack). Leia antes de editar.

> 📖 A explicação CONCEITUAL do catálogo (produto × oferta × matrícula, chave-mestra, as 3 formas
> de bônus — o que cada tela do painel significa para o negócio) está em
> [`docs/catalogo-e-entitlements.md`](../../docs/catalogo-e-entitlements.md). **Mudou o fluxo de
> cadastro/concessão aqui? Atualize o manual também.**

## O que é

Painel para o dono operar a plataforma: **usuários, pagamentos, produtos, ofertas, cupons e membros**.
Front-end **Next.js 16 (App Router) + React 19 + Tailwind v4**; o back-end é um **BFF agregador** que
**chama o API Gateway** (NUNCA os serviços direto). Espelha o design do projeto de referência
`comunidade-sistema-zero` (Base UI-like + lucide + sonner; **logo**
`public/logo_dark.svg` na sidebar/login e **favicon** completo: `src/app/favicon.ico` + PNGs
16/32/192/512 + apple-touch via `metadata.icons`, mesmos assets do community). Porta **3005**.

⭐ **Os tokens de cor NÃO moram mais aqui (17/09/2026).** O `globals.css` não tem bloco
`:root`/`.dark` próprio: ele importa **`@sistemazero/ui/console.css`**, o chassi das ferramentas
internas (admin, helpdesk-app e marketing-app carregavam as MESMAS ~330 linhas copiadas). Essa
folha é GERADA de `packages/ui/src/tokens/console.ts` a partir da paleta do Pen — token de console
novo nasce LÁ, e `bun run tokens:gen` no `packages/ui` reescreve o arquivo.
⚠️ **UM tema só: sem cor por pessoa** (o público é o time interno, não há seletor de paleta) **e
sem claro/escuro** — o modo escuro saiu junto com o das comunidades, e o `next-themes` foi
removido dos três apps. O `@custom-variant dark` FICA no `globals.css`: sem ele os `dark:` que o
`@sistemazero/ui` e o `member-shell` ainda trazem passariam a seguir o sistema operacional; com
ele, e sem `.dark` em lugar nenhum, eles não fazem nada.

**Navegação (reorganização 07/2026 — SIDEBAR em 3 áreas por natureza do trabalho):** a topbar
plana virou sidebar com grupos — **Sala do Professor** (dia a dia: Entregas `/admin/professor/
entregas` [fila GLOBAL cross-curso, pendentes primeiro], Recados `/admin/professor/recados`
[caixa de entrada das conversas com alunos], Moderação, Alunos, Análises), **Gestão**
(Painel/Usuários/Pagamentos/Notas fiscais/Catálogo) e **Configuração** (Cursos-autoria/
Comunidade-servidores/Auditoria). Fonte única em `components/admin/nav.ts` (`NAV_GROUPS` +
helpers PUROS testados `activeHref`/`sectionForPath`/`canAccessSection`/`pathIsRoleRestricted`/
`homeForRole` — item ativo e seção por **longest-prefix**, resolve `/admin/membros` [Alunos,
professor] × `/admin/membros/cursos` [autoria, config]); render em `admin-sidebar.tsx` (desktop
= coluna fixa; mobile = topbar fina + drawer com `useModalA11y`; `UserMenu` ganhou
`dropdownSide='up'`). **As rotas existentes NÃO mudaram de URL** — o agrupamento é do menu; as
abas `MEMBERS_TABS`/`COMMUNITY_TABS` foram REMOVIDAS (páginas standalone; `CATALOG_TABS`/
`PAYMENTS_TABS` ficam). **Terreno p/ o futuro papel `professor`:** grupos aceitam `roles`; o
`proxy.ts` aplica gate por seção (só paga verificação de JWT em path restrito —
`pathIsRoleRestricted`; negado → redirect p/ `homeForRole`; hoje só Auditoria restringe) e
`app/admin/professor/layout.tsx` re-checa em profundidade. Ligar o papel depois = adicionar
`'professor'` a `ADMIN_ROLES` (`lib/types.ts`) + preencher `roles` nos grupos gestao/config.
BFFs novos: `GET /api/members/teacher-threads` (lista hidratada) + `[id]/{,messages,read}`
(adapters em `server/teacher-threads.ts` — arquivo PRÓPRIO, não o members.ts) e
`GET /api/members/studio-submissions` (fila global; adapter em `server/studio-submissions.ts`).
A página Entregas REUSA o `StudioSubmissionViewer` da aba do curso (import cross-dir; mover p/
`components/professor/` é limpeza futura). Testes puros da nav em `tests/nav.test.ts`.

**Seletor GLOBAL de plataforma (Kids × Adultos — 08/2026, Etapa 0 da reestruturação
kids-first):** alternador fixo na sidebar (desktop + drawer), estado num cookie de PREFERÊNCIA
`sz_admin_platform` (1 ano, SameSite=Lax, SEM HttpOnly — o client grava; NÃO entra em
`lib/cookies.ts`, que é dos `__Host-*` de sessão). **Kids é o default.** Peças: `lib/platform.ts`
(puro: `Platform`/`parsePlatform`/`platformCookieString`, testado em `tests/platform.test.ts`) ·
`components/admin/platform-store.ts` (store imperativo exclusivo do navegador;
`setPlatform()`/`getPlatform()` continuam legíveis por código não-React) ·
`components/admin/platform-provider.tsx` (Context + `useSyncExternalStore`; `usePlatform()` usa o
snapshot SSR isolado da requisição) · `components/admin/platform-switcher.tsx` (segmented; numa rota NÃO-escopada mostra a
legenda "Esta tela mostra as duas plataformas"). O escopo vem de `pathIsPlatformScoped` no
`nav.ts` (escopados: `/admin/professor`, `/admin/comunidade/moderacao`, `/admin/membros`;
Gestão/servidores/auditoria = globais). Fluxo SSR: `app/admin/layout.tsx` lê o cookie e passa
`initialPlatform` ao `PlatformProvider`, cujo `getServerSnapshot` fecha sobre o valor DESTA
requisição. O singleton nunca é lido nem alterado no servidor; no navegador, a primeira
avaliação do módulo lê o mesmo cookie e depois o clique manda. Isso evita vazamento entre requests
concorrentes sem mismatch de hidratação.
**O seletor VALE nas telas de ensino (Etapa 3, 08/2026):** Entregas/Recados nascem com o filtro
"Plataforma" na plataforma ATIVA e re-sincronizam quando o global muda (o Select local segue como
override pontual — "Todas"/a outra); os badges da sidebar contam a plataforma ativa
(`professor-counts-store` manda `?platform=` ao `professor-overview`, guarda `platform` no
snapshot [mismatch = stale] e re-busca via `subscribePlatform` — assinatura módulo-a-módulo, sem
acoplar React); o BFF `professor-overview` repassa `audience` a entregas/recados/unread-count
(members ganhou `?audience=` no `GET /members/admin/teacher-threads/unread-count`) e o hub filtra
fila/denúncias por audiência **antes** de paginar; Cursos filtra a listagem por
`audience=<plataforma>` (a rota admin do members já aceitava) e o painel Jornada do Criador só
renderiza no modo Kids; Análises e Moderação reiniciam seleção, paginação e requests em voo ao
trocar de plataforma, sem publicar resposta obsoleta; Desafio do mês mostra um banner informativo
no modo Adultos (conteúdo visível). Rotas fixas do editor de curso são globais: exibem a audiência
canônica do curso e não mudam de contexto com o seletor.
**Listagem de CRIANÇAS + busca por nome (Etapa 4, 08/2026 — a criança vira entidade de 1ª
classe):** no modo Kids, "Alunos" (`/admin/membros`) vira a listagem de PERFIS
(`children-client.tsx`; a page é um switch client por `usePlatform` — Adultos mantém o
`MembersClient` de contas). Busca UNIFICADA (nome da criança OU nome/e-mail do responsável) via
BFF agregador `GET /api/admin/children` = página do auth (`searchProfiles` →
`GET /auth/admin/profiles`, rota NOVA do auth com LEFT JOIN na conta) + enriquecimento em LOTE
best-effort no members (`getProfilesOverview` → `GET /members/admin/profiles-overview`:
nível/XP/ofensiva de EXIBIÇÃO/última atividade/pendências — members fora → colunas "—").
Colunas: criança (avatar+nome+IDADE — `lib/age.ts`, dia civil SP; e-mail SÓ do responsável),
responsável, nível/XP (`lib/student-rank.ts`, movido da ficha), ofensiva, última atividade
(`relativeCivilDayLabel` em `lib/format.ts` — ⚠️ data CIVIL nunca passa pelo
`relativeDayLabel`: parse UTC mentiria um dia), pendências (badge → fila filtrada). A linha
abre a ficha da família com **`?learner=<profileId>`** (deep-link que o member-detail respeita
no default do aprendiz). Gateway: `auth-admin-profiles-list` + `members-admin-profiles-overview`
(leitura staff+). Pendências usam a MESMA régua da fila (fragmento `closedSql` extraído no repo
do members). Falta a Etapa 5 do plano (ficha dedicada da criança — o deep-link cobre a v1).
**Clonar curso p/ a outra plataforma (Etapa 6, 08/2026):** botão "Clonar" (ícone Copy) por linha
na listagem de cursos → `CloneCourseDialog` (destino = a OUTRA plataforma, título/slug sugeridos
com sufixo `-adulto`/`-kids`, aviso "edições depois do clone NÃO sincronizam") → BFF
`POST /api/members/courses/[id]/clone` → members `POST /members/admin/courses/:courseId/clone`
(fork independente: draft, careerSlot null, `metadata.clonedFrom`) → redirect ao editor do clone.
A listagem mostra o badge "Clone de <slug>" quando `CourseView.clonedFrom` vem (campo OPCIONAL —
members antigo sem ele = sem badge). Decisão da usuária: clone em vez de audiência "ambas".
⚠️ O BFF `GET /api/members/courses` REPASSA `audience` (valores válidos apenas; lixo → sem
filtro) — sem o repasse o filtro por plataforma da Etapa 3 era no-op silencioso (o client mandava
o param e o BFF o derrubava; pego no QA da Etapa 6).

**Ficha do aluno v2 — progresso por TIPO de produto (08/2026, Etapa 2 kids-first):** a Visão
geral virou FOCADA no aprendiz selecionado (o seletor de chips agora inclui a `overview`; no
modo Kids com perfis a ficha ABRE na 1ª criança — seleção derivada uma vez por carga — e o 1º
chip é "Conta (responsável)"). Seções: "Cursos de <criança>" com `CourseProgressCard`
(usa o `Progress` do @sistemazero/ui — ⚠️ ele recebe 0–1, o `percent` do members é 0–100 — +
`lastActivityAt` relativo + badge da plataforma; o members v2 só manda cursos REAIS: ferramenta
não vira mais "curso 0%") e "Ferramentas e comunidades de <criança>" com os cartões de USO
(`components/members/usage-cards.tsx`, PUROS — a futura ficha da criança reusa): Pensa
(projetos/projetos concluídos), Pinta (desenhos na nuvem/entregas), **Molda** (06/09/2026, sku
`molda`, entre Pinta e Estúdio na ordem da jornada: criações na nuvem, isto é, modelos, texturas e
céus, e as entregas do bloco de aula do Molda de 29/11/2026, como no Pinta. Os dois campos são
OPCIONAIS: members sem `LearnerToolUsageView.molda` → "Indisponível agora"; sem `molda.deliveries`
→ só as criações. Testado em `tests/usage-cards.test.tsx`), Estúdio (jogos na
nuvem/entregas), Clube (conversas/comentários) e Mural (jogos publicados/jogadas); Clube/Mural
`null` = hub indisponível → "Indisponível agora" (≠ zeros). Quais cartões aparecem = `ownedToolCards` em
`lib/tool-usage.ts` (matrículas `productKind` tool/community da família, identidade pelo `sku`
do snapshot, dedupe + ordem da jornada; puro/testado em `tests/tool-usage.test.ts` junto do
`relativeDayLabel` de `lib/format.ts` — dia civil SP). Dados: BFF novo
`GET /api/members/[userId]/tool-usage` (resolve os profileIds no auth server-side, NUNCA do
client) → `getMemberToolUsage` → gateway `members-admin-member-tool-usage`. A subcoluna da
tabela de matrículas usa `PRODUCT_KIND_LABELS[productKind]` quando o accessType é `community`
(Ferramenta/Comunidade — o resto preserva os rótulos de chave-mestra).
**Dia a dia do professor (full review 24/07):**
- **Home do Professor** `/admin/professor` (item "Início", 1º do grupo → `homeForRole` aponta
  pra cá): 4 cards de pendências (entregas pendentes/recados não-lidos/moderação/denúncias,
  cada um linka a fila) + "Últimos recebidos" (5 entregas + 5 recados). Dados da rota agregada
  **`GET /api/admin/professor-overview`** (fan-out paralelo BEST-EFFORT — fonte fora → count
  `null`/"—", nunca 502; identidade dos recentes hidratada com `resolveSubmissionIdentities`).
- **Badges na sidebar** (Entregas/Recados/Moderação): `NavItem.badgeKey` +
  `components/admin/professor-counts-store.ts` — store singleton de MÓDULO com TTL 60s +
  single-flight (a sidebar renderiza NavGroups 2×: desktop+drawer) + `useSyncExternalStore`;
  revalida no mount/navegação/`visibilitychange` (no-op no TTL) e **`refreshProfessorCounts()`
  é chamado nos pontos de MUTAÇÃO** (responder thread/panel, marcar lida, moderar, fechar o
  viewer, read-all) — sem isso o badge mente 60s após a própria ação. NUNCA polling/SSE.
  Essa regra é da SIDEBAR. A página `/admin/professor/entregas` é a exceção deliberada:
  enquanto visível e sem viewer aberto, atualiza a fila a cada 15s e em focus/visibilitychange;
  foreground (filtro/paginação) tem prioridade: polling não começa durante ação do operador e um
  foreground novo invalida polling em voo, nunca o inverso. Depois de "Carregar mais", polling
  pausa até voltar ao offset 0, pois substituir só a primeira página encolheria/reordenaria a lista.
  A regra pura vive em `lib/latest-wins.ts` (`createForegroundPriority`).
- **Members novos** (rotas estáticas ANTES de `/:id` no members): `GET /members/admin/
  teacher-threads/unread-count` (count POR STAFF — watermark individual) e `POST …/read-all`
  (escopo opcional = filtros da caixa; devolve `{updated}`); o gateway wildcard já cobria.
  Botão "Marcar todas como lidas" no recados-client (useConfirm, respeita filtros).
- ⭐ **"Marcar como conferida"** no `StudioSubmissionViewer` (08/2026): até aqui a ÚNICA forma de
  tirar uma entrega da fila era RESPONDER um recado — e a conversa só existe quando a criança
  escreveu algo no envio, então **a entrega sem recado ficava pendente para sempre**. O botão
  carimba (`POST /api/members/studio-submissions/[blockId]/[userId]/review` → adapter
  `reviewStudioSubmission` → members) e vira **"Desmarcar"** quando já conferida. Fica ao lado do
  "Próxima pendente" de propósito: conferir → próxima é o laço da correção em sequência.
  ⚠️ Chama `refreshProfessorCounts()` no sucesso (senão o badge da sidebar mente por 60s). O selo da
  fila virou 3 estados — `Pendente` · `Respondida` · `Conferida` — decididos pela função PURA
  `lib/submission-status.ts` (`submissionStatus`/`isSubmissionPending`/`SUBMISSION_STATUS_LABEL`,
  testada em `tests/submission-status.test.ts`; responder VENCE o carimbo no rótulo), que também
  alimenta o "Próxima pendente" e ganhou a opção `Conferida` no filtro de Situação. A criança vê
  "O professor já conferiu sua entrega" no bloco da aula — sem sino, sem recado novo.
- **"Próxima pendente"** no `StudioSubmissionViewer` (props opcionais `onNext`/`nextLabel` —
  a fila global circula sem fechar o dialog; `StudioEmbed` re-keya por `userId:blockId`);
  contador "N pendentes no total" nas Entregas (fetch paralelo `status=pending&limit=1` com o
  MESMO escopo curso/plataforma — independe do filtro de situação/página).
- ⭐ **"Versão anterior" no `StudioSubmissionViewer` (08/2026):** quando o detalhe traz
  `previousSubmittedAt` (members 0066 — o reenvio guarda a versão sobrescrita), o viewer mostra
  o card "Versão anterior de {data} disponível" com **Baixar** (BFF
  `GET /api/members/blocks/[id]/studio-submissions/[userId]/previous` → reusa
  `downloadPintaJson`/`downloadProjectJson` por `isPintaAssetLike`) e **Restaurar** (`useConfirm`
  destrutivo → `POST /api/members/studio-submissions/[blockId]/[userId]/restore-previous` →
  re-fetch do detail via `load()` extraído do effect + `refreshProfessorCounts()`). A troca é
  REVERSÍVEL (restaurar de novo desfaz) e zera a correção, preservando o `passed_at` sticky.
  ⚠️ `previousSubmittedAt` é OPCIONAL no tipo (`StudioSubmissionDetailView`) — members antigo sem
  o campo = sem botões. Adapters `getStudioSubmissionPrevious`/`restoreStudioSubmissionPrevious`
  em `server/members.ts`.
- ⭐ **Confirms de EXCLUSÃO avisam quantas entregas morrem (08/2026):** as FKs em cascata do
  members apagam `studio_submissions` junto do bloco/aula/módulo/curso, em silêncio. Os 4
  handlers de exclusão (bloco no `lesson-editor-client`, aula/módulo no `course-editor-client`,
  curso no `courses-client`) buscam `GET /api/members/courses/[id]/submission-counts`
  (`{total, byLesson, byBlock}`) ANTES de abrir o `useConfirm` e anexam o aviso destrutivo
  ("Existem N entregas de alunos aqui, e elas serão apagadas junto."). Helpers em
  `lib/submission-counts.ts` (`fetchSubmissionCountsSafe` — best-effort DE PROPÓSITO: members
  fora → `null` → confirm de sempre, a exclusão NUNCA bloqueia; `moduleSubmissionCount`;
  `submissionCountWarning` singular/plural). BFF `app/api/members/courses/[id]/submission-counts`
  (⚠️ segmento `[id]` — regra do Next de nome único de slug).
- **Modelos de resposta** (`components/professor/reply-templates.tsx`): dropdown "Modelos" nos
  DOIS editores de resposta (thread-dialog + teacher-thread-panel) — localStorage
  `sz:admin:reply-templates` (cap 20, por NAVEGADOR; padrão do studio-config-clipboard; members
  é v2 se precisar compartilhar).
- **Busca por aluno nas filas**: Entregas/Recados aceitam `?userId=` (links "Entregas do
  aluno"/"Recados do aluno" na ficha 360, usando o APRENDIZ selecionado — conta = família,
  perfil = só a criança; chip removível) e campo "Aluno" (busca livre com debounce 250ms →
  BFF resolve nome/e-mail DO RESPONSÁVEL no auth `listUsers` → `userIds` csv no members, que
  filtra `user_id OR account_id`; 0 contas → fila vazia sem ir ao members; >20 → hint "refine
  a busca"). Buscar pelo nome da CRIANÇA exigiria busca de perfis no auth — fora de escopo.
**Desafio do mês (07/2026):** `/admin/professor/desafio` (`desafio-client.tsx`) — janela de 12
meses com o tema RESOLVIDO (badge Sorteado/Definido, mês corrente destacado "No ar agora"),
dialog Alterar (fixos + custom ativos, aviso inline p/ o mês no ar: trocar tema NÃO afeta a
participação — a tag é o mês), Voltar ao sorteio via `useConfirm`, e biblioteca de temas custom
(criar/editar/arquivar/reativar). BFF `/api/members/challenge/{months,months/[month],themes,
themes/[id]}` (adapters em `server/challenge.ts`, arquivo próprio); `apiSend` ganhou `'PUT'`;
`monthLabelPt` em `lib/dates.ts` (testado). Views espelhadas em `lib/types.ts`.

> Estado: **Fatia 1 — Catálogo** (produtos/ofertas/cupons: listar/criar/editar) + **Fatia 2 —
> Usuários** (listar com busca/filtros — q/papel/status + **busca avançada 06/2026**: origem do
> cadastro + janela `createdFrom/createdTo` — + **criar via convite por e-mail** + editar
> status/papel/perfil, guards hierárquicos e concorrência otimista; **acesso/senha (07/2026)**:
> chip neutro "Entra só por código" quando `UserView.passwordSet===false` (a senha do cliente é
> opcional desde 15/11/2026; antes era o badge "Acesso pendente") + ação
> por linha **"Acesso"** (`LockKeyhole`, gated `canEdit && !self`) → dialog com **Reenviar link**
> (POST `/api/admin/users/:id/resend-invite?platform=`, link de 1º acesso 14 dias) e **Definir senha
> manual** (POST `/api/admin/users/:id/set-password`); ações por linha **Conceder
> acesso** — `GrantAccessDialog` compartilhado com pickers de oferta/curso + presets de validade —
> e **Matrículas**; **ações em LOTE 06/2026**: checkbox por linha + "selecionar todos da página" →
> barra com **Conceder acesso em lote** (`GrantAccessDialog` com `userIds[]`, itera o POST por
> usuário via `lib/pool.mapPool` conc. 5 — cada concessão idempotente e auditada individualmente)
> e **Suspender/Ativar em lote** (PATCH por usuário; pula self + contas que o operador não pode
> editar; resumo por item no toast)) + **Análises de aprendizado (06/2026)** (aba "Análises" sob
> Membros → `/admin/membros/analises`, `analises-client.tsx`: overview de conclusão por curso +
> funil por aula com destaque do GARGALO [maior queda]; BFF `GET /api/members/analytics/courses[/:courseId]`)
> + **Fatia Pagamentos** (transações + assinaturas: listar/filtrar/detalhe +
> **estornar**/**cancelar**, stats e saúde de webhooks/operações; detalhe exibe a **garantia** da
> oferta comprada — resolvida no BFF de `metadata.offerId` → `guaranteeDays` do catálogo — com
> aviso de estorno fora da garantia) + **Fatia Membros** (abas
> Alunos|Cursos — **Alunos**: listar + **ficha 360 do aluno** (`[userId]/member-detail-client.tsx`
> em abas: Visão geral [progresso+matrículas], Gamificação, Atividade, Certificados, Classificações,
> Pagamentos) com matrículas/progresso + conceder manual
> (oferta/curso) + revogar/expirar/estender + **"Entrar como"** (reusa `lib/impersonation`) +
> revogar certificado, identidade hidratada do auth via batch. A 360 tem **seletor de aprendiz**
> (conta=adult / cada perfil=kids); Gamificação/Atividade/Certificados/Classificações são por
> aprendiz (BFF chama `/api/members/[userId]/{gamification?audience,activity,certificates,ratings}`,
> keyados no id do aprendiz — a conta OU o profileId); Pagamentos busca `/api/payments/transactions?q=<email>`;
> **Cursos**:
> autoria — CRUD de cursos + editor de módulos/aulas com **drag-and-drop** (dnd-kit clássico:
> core 6.3 + sortable 10; hook `components/dnd/use-sortable-item.ts`; reorder otimista →
> endpoints `/reorder`, erro→toast+reload) + módulos **colapsáveis** com contador "X de Y aulas
> publicadas · N min" + **publicação por aula** (switch no dialog — aula nova nasce RASCUNHO —,
> badge Publicada/Rascunho; publicar curso sem aula publicada → 409 `NO_PUBLISHED_LESSON` no
> toast) + editor de blocos polimórficos (texto/vídeo/imagem/áudio/quiz/embed/**ebook**/**studio**/**certificate**/**coming_soon**) e anexos,
> — ⚠️ **`coming_soon` = "Em breve (aula em produção)"** (08/2026): você adiciona o bloco enquanto
> monta a aula e o ALUNO passa a ver só um recado; os demais blocos e os anexos **não saem do
> members** e o "Concluir aula" fica travado (409 `LESSON_COMING_SOON`). A EQUIPE vê a aula inteira,
> inclusive no "Ver como aluno". Apagar o bloco devolve tudo ao normal. Campo único `message`
> (opcional, ≤500) — vazio usa o recado padrão de cada plataforma. ⚠️ Ao acrescentar um `kind`,
> **`buildContent` tem `default: return {kind:'quiz'}`**: sem o `case` novo o bloco vira quiz em
> silêncio (o TS não avisa).
> ambos com DnD; **autoria v3 (06/2026): upload é o ÚNICO caminho** — imagem upload-only
> (`ImageUploader allowManualUrl={false}`; capa de curso mantém URL manual), vídeo **só Vimeo**
> (sem select de provider/URL/duração manual — o uploader TUS preenche src/duração/transcrição;
> `BlockForm.provider` interno preserva blocos legados youtube/file na edição), áudio via
> `AudioUploader` (bucket público + duração auto), interativo = **só HTML** (CodeMirror 6 —
> `components/editor/html-code-editor{,.impl}.tsx`, `@uiw/react-codemirror`+`@codemirror/lang-html`,
> dynamic ssr:false, `theme="light"` fixo desde a saída do modo escuro; renderiza iframe sandbox
> 16:9 no aluno) e **ebook** =
> PDF via `FileUploader` (bucket privado, `r2priv:`, ≤200MB) + título → livro 3D no community;
> o upload do PDF do e-book também cria AUTOMATICAMENTE o anexo da aula (material p/ download,
> `addEbookAttachment` com dedupe por URL; trocar o PDF deixa o material antigo — excluir manual); bloco
> **rich_text usa TipTap** (`components/editor/rich-text-editor{,.impl}.tsx` —
> saída MARKDOWN via tiptap-markdown, `dynamic ssr:false` + `immediatelyRender:false` +
> `shouldRerenderOnTransaction:true`; estilos `.rich-text-content` no globals.css; **suporta
> IMAGEM** via `@tiptap/extension-image` + botão da toolbar que faz upload em `/api/media/images`
> (`scope=block`) e insere `setImage`; a imagem é **REDIMENSIONÁVEL/ALINHÁVEL** —
> `components/editor/resizable-image.tsx` estende o Image com `width` (% 10–100) e `align`
> (left/center/right), NodeView (`ReactNodeViewRenderer`) com **alça de arrastar** + botões de
> alinhar quando selecionada, e serializa p/ `![](url){width=NN align=xx}` (sufixo só quando há
> atributo → sem atributo = `![](url)`, compat total). O renderer do aluno
> (`member-shell/lib/markdown`) LÊ esse mesmo sufixo (`imageStyleFromAttrs`) — mexeu num, mexa no
> outro. prop `compact` reduz a altura
> mínima) e bloco **quiz usa o MESMO editor TipTap** (`aulas/[lessonId]/quiz-builder.tsx` —
> enunciado, opções e explicação são MARKDOWN com formatação rica + imagens, `compact` nas
> opções/explicação; checkbox "correta"/nota de corte seguem; `validateQuiz` espelha o members;
> abas **Manual/Importar JSON** aceitam o formato amigável
> `{passingScore?,questions:[{prompt,choices:[{label,correct}],explanation?}]}`, geram os IDs
> internos, validam e mostram prévia antes de substituir o form local; há modelo baixável;
> o aluno renderiza via `member-shell/lib/markdown`)) + **Painel "Gestão de vendas"**
> (estilo Hotmart: filtros produto/período **7/30/90 dias + 6/12 meses**, cards
> líquido/transações/cancelamentos com tooltip, gráfico Recharts colapsável — série densa via BFF,
> **agregada por semana >90d / mês >270d** com `granularity`/`periodEnd`) + **cadastros inteligentes**
> (SKU/slug/code auto-gerados com dirty-flag, tooltips `Field.tooltip`, cupom com multi-select de
> ofertas, produto em PÁGINA dedicada com editores de combo e fulfillment, oferta com bônus/itens;
> **entrega derivada (06/2026)**: o FulfillmentEditor virou "O que esta compra libera" — `course`
> (picker de curso) ou `all_courses` (chave-mestra, todos os cursos atuais e futuros) + Liberação;
> sem select de accessType solto, sem editor de assets (download/external REMOVIDOS — tudo entrega
> via curso). Tipos oferecidos no select: ebook/curso/kit/comunidade/combo — `service`/`other`
> saíram do FORM (por enquanto; o catálogo segue aceitando — enum no banco, default 'other' — e
> produto legado com tipo fora da lista ganha opção "(legado)" na edição). Card de Entrega SOME
> quando kind=`bundle` (combo entrega via componentes); trocar o
> kind limpa o estado que não se aplica (`onKindChange`: → bundle zera fulfillment, ← bundle zera
> components) e o payload manda `fulfillment:null` p/ combo. Validação client espelha o
> `assertCoherent` do catalog: ATIVAR exige curso escolhido OU all_courses (não-combo) / ≥1
> componente (combo); rascunho livre. Produto legado (download/assets) é normalizado no load
> (`sanitizeFulfillment`) — salvar auto-limpa) +
> **Fatia Mídia** (upload de imagens/anexos → Cloudflare R2 com sharp→WebP; vídeos → Vimeo via TUS
> direto do browser + capa + transcrição re-hospedada no R2 — ver §Mídia) +
> **Fatia Auditoria (06/2026)** (item de nav "Auditoria" → `/admin/auditoria`,
> `auditoria-client.tsx`: trilha de ações administrativas com filtros ação/ator/alvo/período +
> paginação; BFF `GET /api/admin/audit` → gateway `GET /auth/admin/audit`, admin+. A trilha é
> ALIMENTADA pelo gateway nas rotas admin mutantes marcadas com `audit` — o painel só LÊ).
> Login via IdP (`@sistemazero/auth`) com JWT/RBAC. Badges usam tokens `--success/--success-foreground`
> (contraste AA no light; `bg-success/15 text-success-foreground`).

## Arquitetura (o padrão central — preserve-o)

```
Browser → /api/* (Route Handlers, mesma origem, cookie HttpOnly)
        → gatewayFetch (Bearer do cookie, refresh-on-401)
        → API Gateway (:3000) verifica JWT + RBAC → injeta X-Auth-User-* → serviço
```

- **Login:** `POST /api/admin/login` → gateway `/auth/login`; rejeita role ∉ {superadmin,admin,staff}
  (403); grava `sz_admin_access` (JWT) + `sz_admin_refresh` (opaco) em cookies **HttpOnly**.
  ⚠️ **Transição de sessão (login/logout) navega com `window.location.replace(...)` — NUNCA
  `router.replace + router.refresh`**: o refresh não espera a navegação commitar (corrida
  vercel/next.js#54766) e re-renderiza `/login` já com sessão → preso no login até um F5 (bug
  visto no community); o full load também descarta o router cache da sessão anterior.
- **Sessão (`src/server/session.ts`):** `getSession()` verifica o access JWT — a chave é escolhida
  pelo `alg` do token (espelha a jwt.strategy do gateway): **HS256** com `JWT_HS256_SECRET`
  (dev/local, MESMO segredo do auth/gateway) e/ou **RS256 via `JWT_JWKS_URL`** (PRODUÇÃO — o auth
  emite RS256; aponte p/ o gateway `<GATEWAY_URL>/auth/.well-known/jwks.json`; jose cuida do cache).
  Pelo menos UM dos dois é obrigatório (refine no env). **Em PRODUÇÃO o boot EXIGE `JWT_JWKS_URL` e
  RECUSA `JWT_HS256_SECRET`** (full review 2): um segredo HS256 fraco copiado de dev forjaria a
  sessão que autoriza LOCALMENTE o `/api/media/*` (essas rotas não passam pelo gateway). Token
  expirado → a assinatura já foi validada (jose checa assinatura ANTES do exp) → decodifica p/
  exibir; os dados renovam via refresh-on-401. Os **nomes dos cookies** vivem em `src/lib/cookies.ts`
  (fonte única — `session.ts` escreve, `proxy.ts` lê): em prod ganham o prefixo **`__Host-`**
  (`__Host-sz_admin_*` — o browser exige Secure+Path=/+sem Domain, prende o cookie a esta origem
  exata); em dev (http) o prefixo é omitido (`__Host-` exige Secure). ⚠️ A **remoção** também
  obedece o prefixo: expirar usa `expireCookieOptions` (`set('', maxAge:0)` com `Secure`) —
  `cookies().delete()` pelado é REJEITADO pelo browser p/ `__Host-*` e o cookie SOBREVIVE
  (logout não deslogava em prod; achado do e2e do community em staging, 07/06/2026). ⚠️ Ao subir
  p/ prod, sessões abertas (cookies sem prefixo) deixam de ser lidas → 1 re-login regrava.
- **Refresh (`src/server/gateway.ts`):** `gatewayFetch` em 401 chama `/auth/refresh`, regrava os
  cookies e re-tenta UMA vez. **Só** roda em Route Handlers/Server Actions (lá pode escrever cookies).
  A rotação compartilha o resultado por refresh token por 60 segundos: chamadas paralelas e uma
  chamada que chega logo após a primeira recebem os mesmos tokens, sem reapresentar ao auth o
  refresh já consumido (isso revogava a família e deslogava o operador ativo). **Cada resposta**
  regrava os cookies novos; só a primeira rotação não basta se sua resposta não chegar ao navegador.
  ⚠️ O mapa vive em **`globalThis`**, NÃO em escopo de módulo: o Turbopack separa route handlers (e o proxy)
  em BUNDLES distintos com cópias próprias do módulo — um Map de módulo daria uma rotação concorrente
  POR bundle, mesmo em UM processo, reabrindo o logout aleatório (lição verificada no community).
  ⚠️ Mesmo no `globalThis`, o single-flight é **POR PROCESSO → só cobre 1 réplica** (ver §Deploy).
  Falha de REDE no refresh NÃO limpa cookies (transitória); recusa do auth limpa. Toda chamada de
  saída tem **timeout** (`AbortSignal.timeout`: dados 60s, auth 15s) e **propaga
  `x-forwarded-for`/`x-request-id`** do request de entrada (sem isso o rate limit por IP do gateway e
  o log de login falho do auth veriam só o IP do host do admin).
- **Gate de UI + anti-CSRF:** `src/proxy.ts` (convenção `proxy` do Next 16, ex-`middleware`)
  (a) **barra mutação `/api/*` que não seja same-origin** (`requiresOriginCheck` + `isSameOriginRequest`
  de `lib/csrf.ts`) — defesa em profundidade além do `SameSite=Lax`, que NÃO barra um subdomínio
  IRMÃO (same-site) no domínio definitivo; e (b) bloqueia `/admin/*` sem cookie de refresh (redirect
  `/login`). `app/admin/layout.tsx` faz a checagem real (assinatura + role) e mostra "acesso negado"
  se preciso. ⚠️ Os **security headers NÃO ficam mais no proxy** — migraram p/ `next.config.ts`
  (`headers()`), que cobre TODAS as respostas, inclusive `/api/media/*` (fora do matcher do proxy):
  CSP, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, `X-Robots-Tag: noindex` e HSTS (prod).
  A **CSP** é sem-nonce (`'unsafe-inline'` p/ o bootstrap do Next; `connect-src` libera os hosts de
  upload TUS do Vimeo `*.cloud.vimeo.com`; `img-src https:` p/ capas do R2/externas; `frame-src`
  player.vimeo) — se o upload de vídeo sumir com erro de CSP, re-extraia o host de upload do Vimeo.

## Mídia (`/api/media/*` — R2 + Vimeo)

Upload nos cadastros de curso/aula (capa, blocos imagem/áudio, anexos, vídeo). **Estas rotas NÃO
passam pelo gateway** (falam com provedores EXTERNOS — não viola o invariante 1, que é sobre
serviços internos) → **todo handler exige `requireMediaSession()`** (sessão + role superadmin/admin;
`src/server/media.ts`). O guard é **ESTRITO** (full review 06/2026): como o gateway nunca revalida
essas rotas, token expirado NÃO autoriza — `verifyAccessToken` (exp incluso) + UMA tentativa de
`tryRefresh` (Route Handler pode regravar cookies) e re-verificação; falhou → 401. (`getSession`
tolera exp SÓ p/ exibição — não use p/ autorizar fora do gateway.) O `requireMediaSession` também
aplica a **mesma checagem anti-CSRF same-origin** do proxy (estas rotas ficam FORA do matcher dele).
Todo upload tem **pre-check de Content-Length** (`rejectOversizedRequest`) ANTES do `formData()` — o
parse materializa o corpo inteiro em memória; **Content-Length é OBRIGATÓRIO** (411 se ausente — sem
isso um corpo chunked passaria sem teto até o check pós-parse), excedente → 413. O matcher do
`proxy.ts` **exclui `api/media`** (o proxy buffeia o corpo a ~10MB e estrangularia multipart). Fatia
**stateless**: sem tabela de assets — URLs/IDs vivem no conteúdo dos blocos do members (lixo órfão no
R2 é dívida documentada; sem GC nesta fatia). Chamadas externas têm timeout (Vimeo API 30s / bytes
60s; S3/R2 connection 5s / request 120s) e o `mediaErrorResponse` **não vaza** a mensagem interna em
prod (fica no log) e **espelha o erro p/ o Sentry** (`captureServerException`, com a cadeia de
`cause` — o `r2.ts` embrulha o erro do S3 preservando a causa).

- `POST /api/media/images` (multipart ≤5MB png/jpg/webp; `scope=course|block`) → sharp→WebP →
  R2 `admin/{courses,blocks}/<uuid>.webp` → `{url,width,height,sizeBytes}`.
- `POST /api/media/audio` (multipart ≤50MB mp3/m4a/ogg/wav) → bucket R2 **PÚBLICO**
  `admin/audio/<uuid>.<ext>` (sem transformação) → `{url,fileType,sizeBytes}`. Áudio de aula é
  PÚBLICO de propósito: o `<audio>` do aluno toca a URL direto (bucket privado quebraria a
  reprodução — bug da v2, corrigido na autoria v3). A **duração é detectada no client**
  (`AudioUploader`: object URL + `loadedmetadata`) e salva no bloco — sem campo manual.
- `POST /api/media/files/presign` (JSON `{filename,contentType,sizeBytes}`, allowlist
  pdf/zip/office/txt/csv/imagem/áudio ≤200MB) → valida sessão/MIME/tamanho, gera a key
  server-side e devolve **URL PUT pré-assinada** → `{uploadUrl,url,contentType}`. O
  `FileUploader` então sobe o arquivo **DIRETO no bucket R2 privado** (XHR PUT com progresso),
  exatamente como o vídeo sobe direto pro Vimeo. **`url` = `r2priv:<key>`** (NÃO navegável).
  ⚠️ **Por que direto (e não multipart pelo admin):** `admin.sistemazero.com.br` fica atrás do
  **Cloudflare (plano Free → teto RÍGIDO de 100MB no corpo da requisição)** — um PDF de e-book
  >100MB é cortado pela borda do Cloudflare ANTES de chegar no admin (sintoma: "enviando…" pra
  sempre, sem log no Railway/Sentry pq nem chega na origem). O upload direto pula o Cloudflare E o
  buffer de memória do admin E o timeout de 300s da borda do Railway. Exige **CORS no bucket
  privado** (regra `admin-direct-upload`: PUT/GET/HEAD de `https://admin.sistemazero.com.br` +
  `http://localhost:3005`, header `content-type`) — setado via API Cloudflare R2 nos dois buckets
  privados (dev+prod) em 08/06/2026; e `connect-src https://*.r2.cloudflarestorage.com` na CSP.
- `POST /api/media/files` (multipart ≤200MB, mesma allowlist) → bucket R2 **PRIVADO**
  (`R2_PRIVATE_BUCKET`) `admin/attachments/*` → `{url,fileType,sizeBytes}` com `url = r2priv:<key>`.
  Rota legada/fallback (buffeia o corpo no admin → só serve ≤100MB atrás do Cloudflare Free); o
  `FileUploader` NÃO a usa mais (usa o presign acima). O aluno baixa pela rota autenticada do
  community, que resolve a key, aplica a **marca d'água com o e-mail do aluno** (PDF: rodapé em
  todas as páginas; imagem: selo no canto) e seta o Content-Disposition. URL http(s) colada
  manualmente no dialog de anexo segue suportada para formatos não protegidos (redirect). PDF e
  imagem externos são recusados no download: sem acesso aos bytes não há como estampar a marca.
- `POST /api/media/videos/ticket` (`{filename,sizeBytes,mimeType}` ≤5GB mp4/mov/webm) → Vimeo
  `POST /me/videos` approach tus + privacy `view=disable, embed=whitelist` (+ domínios da env) →
  `{vimeoVideoId,uploadLink,embedUrl}`. O vídeo sobe DIRETO do browser (tus-js-client, chunk 128MB).
  Pós-ticket, o vídeo é movido p/ a pasta `VIMEO_FOLDER_ID` (best-effort, como a whitelist —
  `PUT /me/projects/{id}/videos/{id}`): dev = "Testes" (29469881) · prod = "Comunidade Sistema
  Zero" (29469887); env ausente = sem pasta.
- `GET /api/media/videos/:id/status` → reconcilia transcode on-demand (sem webhook; polling do
  editor a ~5s/cap 10min) → `{status: processing|ready|failed, durationSeconds, embedUrl, captions?}`.
  Quando ready, baixa o VTT do Vimeo (link assinado, **EXPIRA**) e **re-hospeda no R2**
  (`admin/captions/<id>-<lang>.vtt`) → `captions[].url` estável p/ o bloco do members.
- `POST /api/media/videos/:id/thumbnail` (multipart jpg/png ≤5MB) → **SÓ Vimeo pictures** →
  `{ok:true,pictureId}`. O player do aluno usa a capa do próprio Vimeo; a cópia WebP no R2 + `posterUrl`
  da v2 foram removidas (decisão do usuário: capa direto no Vimeo, sem R2).

**Decisões load-bearing:** `src` do bloco vídeo = **embed URL** `player.vimeo.com/video/<id>?h=…`
(o renderer do community extrai o id por regex `vimeo\.com\/...` — id cru NÃO funciona); members e
community NÃO mudaram (`captions: {lang,url}[]` já existia no DTO; CSP do community já libera
`player.vimeo.com`). Server-only: `src/server/{r2,vimeo,image-optimizer,media}.ts`. Componentes:
`src/components/media/*` (image-uploader — fallback de URL manual opcional via `allowManualUrl`,
`false` no bloco de imagem; file-uploader; **audio-uploader** — bucket público + duração auto;
video-uploader + use-video-upload; video-thumbnail-uploader — só Vimeo, sem `onPoster`;
vimeo-preview). `next.config.ts` tem
`serverExternalPackages: ['sharp']` (binário nativo). Envs OPCIONAIS (R2_*, VIMEO_*) — ausentes →
503 `MEDIA_NOT_CONFIGURED` amigável, nunca quebra o boot. Buckets R2: dev = `testes` (público via
r2.dev), prod = `comunidade-sistema-zero` (`cdn.sistemazero.com.br`); **anexos** vão para o bucket
PRIVADO `R2_PRIVATE_BUCKET` (dev = `testes-privado` · prod = `comunidade-sistema-zero-privado`,
SEM acesso público — mesmas credenciais; criados via wrangler em 04/06/2026, o MESMO token S3
acessa os quatro). `scripts/verify-private-bucket.ts` (`bun scripts/verify-private-bucket.ts`)
valida put/get/delete no bucket privado com as envs do `.env` — útil ao configurar um host novo.
`R2_PRIVATE_BUCKET=comunidade-sistema-zero-privado` JÁ está setado no host de PROD do admin
(verificado 08/06/2026). ⚠️ Os buckets privados têm DUAS regras de **CORS**:
**`admin-direct-upload`** (PUT/GET/HEAD do admin — o upload de anexo/e-book é DIRETO do browser pro R2,
ver `/api/media/files/presign` acima; `connect-src https://*.r2.cloudflarestorage.com` na CSP) e
**`community-direct-download`** (GET/HEAD dos apps de ALUNO — community + community-kids — que LEEM o
bucket via `fetch` e SEGUEM o 302 pré-assinado: o **livro 3D do e-book** (pdf.js) e o download de anexo
por fetch; expõe `Content-Disposition` p/ o filename). ⚠️ **Origem (app/host) nova precisa entrar na
allowlist da regra certa, senão o navegador bloqueia por CORS** — sintoma clássico: o livro 3D não
renderiza e o console acusa "No 'Access-Control-Allow-Origin' header" no host `*.r2.cloudflarestorage.com`
(o community-kids quebrou assim em 25/06/2026 — a origem do kids faltava na `community-direct-download`,
que nasceu só com o community adulto). Gerencie com **`scripts/r2-cors-private.ts`**
(`bun scripts/r2-cors-private.ts` = dry-run que mostra atual+proposto; `--apply` grava; `--bucket=<nome>`
mira o privado de prod com as MESMAS credenciais): ele faz GET→MESCLA→PUT (PutBucketCors substitui tudo),
PRESERVA as outras regras e é idempotente. Origem nova de aluno → adicione em `STUDENT_APP_ORIGINS` e
re-rode nos dois buckets (`testes-privado` e `comunidade-sistema-zero-privado`).

## Invariantes (NÃO quebrar)

1. **O admin nunca chama os serviços direto** — tudo via gateway (`src/server/gateway.ts`).
   Exceção CONSCIENTE: `/api/media/*` fala com R2/Vimeo (provedores externos) e por isso tem
   guard de sessão próprio (ver §Mídia).
2. **Segredos só no servidor.** `src/lib/env.ts` é `server-only`; `src/server/*` idem. **Nunca**
   importe `env`/`server/*` de um Client Component (vaza p/ o bundle). Client fala só com `/api/*`.
3. **Tokens em cookie HttpOnly** (`sz_admin_*`; em prod prefixados **`__Host-`** — ver `lib/cookies.ts`),
   `SameSite=Lax`, `Secure` em prod, `Path=/`, sem `Domain`. Nunca exponha ao JS.
4. **Dinheiro em centavos** (inteiro). Conversão só na borda (`src/lib/format.ts`: `formatCents`/`reaisToCents`).
   O **payments** serializa valores como **string** (bigint) → use `formatCentsStr` (faz `Number()`).
5. **Cookies só se escrevem** em Route Handlers/Server Actions (limitação do Next). Refresh mora lá.

## Estrutura

```
src/
  app/
    layout.tsx            Root (Geist fonts, Providers: next-themes + Toaster)
    login/                Página + form (client) de login
    admin/                Shell autenticado (layout gate) + páginas
      page.tsx            Painel: overview cards (dashboard-cards.tsx, SEM card de receita) +
                          "Gestão de vendas" (sales-panel.tsx + sales-chart.tsx — Recharts client)
      catalogo/{ofertas,cupons}/  page.tsx + *-client.tsx (tabela + dialog CRUD; oferta com
                          slug/code AUTO-gerados de produto+preço+modo e editor de bônus;
                          cupom com multi-select de ofertas quando appliesToAll=false)
      catalogo/produtos/  listagem (links, sem dialog) + PÁGINA dedicada de form:
                          novo/page.tsx · [id]/page.tsx · product-form-client.tsx
                          (SKU/slug auto do nome + ComponentsEditor se kind=bundle + FulfillmentEditor)
      usuarios/             page.tsx (passa o operador p/ gating) + users-client.tsx (tabela + dialog edição)
      pagamentos/{transacoes,assinaturas,operacoes}/  page.tsx + *-client.tsx (lista/detalhe + estorno/cancelar; index redireciona p/ transacoes)
      notas-fiscais/       page.tsx + invoices-client.tsx (lista/filtros/stats + botão "Emitir
                          manualmente" no header) + invoice-detail-dialog.tsx (snapshot + timeline +
                          ações por estado, incl. "Emitir agora" p/ SCHEDULED) +
                          manual-invoice-dialog.tsx (emissão manual por Payment ID) +
                          invoice-status-badge.tsx (mapeamento puro em lib/nfse.ts)
      membros/             (conforme a fatia de membros; curso com slug auto do título)
    api/
      admin/{login,logout}/route.ts · admin/users/route.ts (+ [id]/route.ts p/ PATCH)
      catalog/{products,offers,coupons}/route.ts (+ [id]/route.ts — products tem GET-one + PATCH)
      payments/{transactions,subscriptions,stats,ops}/… (GET; [id] GET, [id]/refund POST, subscriptions/[id] DELETE)
      payments/stats/daily/route.ts (série diária do painel; ?from&to&productId)
      nfse/{invoices,stats}/… (GET lista/detalhe/stats; invoices POST = emissão manual por
      paymentId, uuid validado no BFF → 400; [id]/pdf GET = STREAMING pass-through
      do binário via gatewayFetchRaw; [id]/{retry,cancel,substitute,emit-now} POST)
  server/   session.ts · gateway.ts · catalog.ts · users.ts · payments.ts · nfse.ts · sentry.ts   (server-side)
            payments.ts: getDailyPaymentsStats DENSIFICA a série (dias civis BRT, zeros, totals
            via BigInt) e resolve productId→offerIds no catálogo antes de chamar o payments; +
            micro-cache TTL da lista de ofertas (garantia). sentry.ts: ingestão via fetch (sem SDK)
            forward.ts: `forwardUpstream({status,body})` — repassa a resposta do gateway; em SUCESSO
            o corpo intacto, em ERRO normaliza p/ `{error:{code,message}}` (não vaza corpo interno).
            Use SEMPRE no pass-through em vez de `NextResponse.json(body,{status})`. Exceções: rotas
            que TRANSFORMAM o body no sucesso (ex.: `api/members` hidrata e tem normalização própria).
  lib/      env.ts (server-only) · types.ts · format.ts · cn.ts · api.ts (client fetch)
            cookies.ts (nomes dos cookies, prefixo __Host- em prod) · csrf.ts (same-origin, puro)
            upstream.ts (normalizeUpstreamError, puro/testado — usado por server/forward.ts) ·
            list-params.ts (parseLimit COM TETO 100 / parseOffset, puros/testados — todo route de
            listagem usa, NÃO reintroduza o `num()` local sem teto) · dates.ts
            (dateInputToSaoPauloEndOfDayIso — validade `input[type=date]` → fim do dia em SP)
            slug.ts (slugify/skuify/offerSlugSuggestion/offerCodeSuggestion — kebab MINÚSCULO,
            espelha os VOs do catalog: Sku lowercase!; autogeração usa dirty-flag por campo)
  components/ catalog/* (offers-multi-select · components-editor · offer-items-editor ·
            fulfillment-editor — courseRef = SLUG do curso do members; **o campo "Quantidade de perfis
            (plataforma Kids)" MUDOU p/ o form da OFERTA (28/06)** — vive em `OfferContent.maxProfiles`
            (em `ofertas/offers-client.tsx`, mesclado no `content` sem apagar badge/cta), NÃO mais no
            produto) · admin/* (sidebar/nav/header/tabs/…)
            ⚠️ Primitivos de UI (button/card/input/table/dialog/badge/select/info-tooltip/…) vivem
            no **`@sistemazero/ui`** (packages/ui, compartilhado com o community) — importe
            `@sistemazero/ui/<componente>`; NÃO recrie cópias locais. O Button espelha as classes
            do projeto de referência (contraste por tema vem delas). Requisitos no app:
            `transpilePackages: ['@sistemazero/ui']` no next.config + `@source "../../../ui/src"`
            no globals.css (Tailwind v4 só gera classes que o scanner vê).
  proxy.ts              (ex-middleware; convenção Next 16, runtime nodejs)
```

> ⚠️ Drizzle (visto no payments, vale de lição aqui): em fragmento `sql` cru o Drizzle NÃO aplica o
> mapper da coluna — `Date` vira `toString()` JS e quebra no PG; passe `.toISOString()`.
> PATCH do catálogo SUBSTITUI coleções (components/items/offerIds) → os forms enviam o estado completo.

## Comandos (de dentro de `packages/admin`)

| Comando | O quê |
|---------|-------|
| `bun run dev` | Next dev server :3005 (**Turbopack** — ok, não pré-renderiza) |
| `bun run build` / `start` | build (**`next build`** — Turbopack) + produção |
| `bun test` | Suite (lógica pura de `src/lib/*`: sales-series, guarantee, filenames, vimeo-helpers, paths) |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run check` / `check:fix` | Biome |

Da raiz: `bun run dev:admin`, `bun run build:admin`, `bun run start:admin`.

> ⚠️ **Build = `next build` (Turbopack) + React `^19.2.4` + Next `^16.1.6`** — alinhado ao projeto de
> referência `comunidade-sistema-zero`. Havia o bug do Next 16 (`useContext null` no prerender estático
> de `/_global-error`//_not-found): a causa REAL **não** era versão/builder — era rodar o build via
> **`bun run --filter` a partir da RAIZ** do monorepo (o `next` hasteado na raiz + seus workers de
> static-export resolviam o React inconsistente → dispatcher nulo). **Fix:** os scripts da raiz
> (`build:admin`/`build:community`) rodam **package-local** (`cd packages/<app> && bun run build`),
> NÃO `--filter`. Builda limpo determinístico (admin 3× + community 3×). Sem `global-error.tsx` custom
> (usa o default do Next); `app/not-found.tsx` é página normal. (Issues: #84994/#85668/#86178.)

## Env (`.env.example`)

- `GATEWAY_URL` (default `http://localhost:3000`; **em prod é OBRIGATÓRIO explícito** — fail-fast).
- Verificação do access token — **pelo menos UM**: `JWT_HS256_SECRET` (dev/local, MESMO do
  auth/gateway) e/ou `JWT_JWKS_URL` (**produção** — o auth emite RS256; usar o JWKS via gateway:
  `http://api-gateway.railway.internal:3000/auth/.well-known/jwks.json`). ⚠️ **Em produção o boot
  EXIGE `JWT_JWKS_URL` e RECUSA `JWT_HS256_SECRET`** (full review 2 — HS256 fraco forjaria a sessão
  local de `/api/media/*`).
- `JWT_ISSUER`/`JWT_AUDIENCE`: **OBRIGATÓRIOS em produção** (fail-fast no boot — mesma regra do
  gateway; prod = `sistemazero-auth`/`sistemazero`); em dev, casar com o auth ativa a checagem.
- `HELPDESK_APP_URL` / `MARKETING_APP_URL` (opcionais): os outros consoles da equipe, no menu do
  avatar e no painel `/admin/atendimento`. Ausentes → os links somem.
- `SENTRY_DSN` (opcional): espelho de erros LOCAIS do painel (pipeline de mídia + exceções de Route
  Handler/RSC via `onRequestError`). Ausente = no-op. ⚠️ **Sem SDK** — o `src/server/sentry.ts` fala
  o protocolo de ingestão via `fetch` (o tracing do standalone/Turbopack não copia pacotes externos
  de forma confiável; ver §Deploy).

**Fail-fast de boot:** as regras acima vivem em DOIS lugares que precisam ficar em sincronia —
`src/instrumentation.ts` (cobre `next dev`; ⚠️ em PRODUÇÃO o Next 16 não roda `register()` no boot:
o `NextServer.prepare()` pula em prod e o `route-module.prepare` dispara a instrumentation por
request SEM await) e **`scripts/boot-check.mjs`** (o fail-fast REAL de prod — launcher do CMD do
Dockerfile: valida e só então importa o `server.js` standalone).

## Deploy (Railway)

- Serviço próprio via **`packages/admin/railway.json`** (builder DOCKERFILE, build context = RAIZ
  do monorepo, `healthcheckPath: /api/healthz`, watchPatterns admin+**core**+**member-shell**+
  **studio**+ui+lock). ⚠️ Os watchPatterns têm que cobrir TODA dependência `workspace:*` — o
  admin EMPACOTA studio/member-shell/core, e sem elas o painel servia um Estúdio VELHO até
  alguém deployar na mão (aconteceu em 08/2026, PRs #116 e #119). Mesma régua no `ci.yml`.
- **Dockerfile**: build em `node:22-bookworm-slim` com o binário do **bun copiado da imagem
  `oven/bun:1`** só p/ `bun install` (workspace); o `next build` roda **package-local com runtime
  Node** (`npm run build` — Next sob Bun não é suportado; e `--filter` da raiz quebra o React, ver
  gotcha do build). Runner copia `.next/standalone` (árvore espelha o monorepo —
  `outputFileTracingRoot` = raiz) + static + public e roda `node packages/admin/boot-check.mjs`
  (fail-fast de env → `server.js`). `PORT` injetado pelo Railway (fallback 3005), `HOSTNAME=::`
  (rede privada IPv6). `output: 'standalone'` + `poweredByHeader: false` no `next.config.ts`.
- `/api/healthz` é liveness puro (sem auth, sem tocar upstream — degradação de serviço ≠ outage do
  painel). **Security headers + CSP** vivem no `next.config.ts` (`headers()`, cobrem TODAS as rotas
  incl. `/api/media/*`): XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, `X-Robots-Tag:
  noindex`, **CSP** e **HSTS em prod**.
- ⚠️ **RÉPLICA ÚNICA (não escalar horizontalmente sem refatorar):** o single-flight do refresh
  (`gateway.ts`, em `globalThis`) e o micro-cache de garantia (`payments.ts`) são POR PROCESSO. Com
  2+ réplicas, duas rotações concorrentes do mesmo refresh (em réplicas distintas) colidem no claim
  atômico do auth → logout aleatório. O Railway roda 1 réplica por default (2-3 operadores não
  exigem escala); para escalar, mover o single-flight p/ um store compartilhado ou dar ao auth uma
  janela de reuso do refresh (`multiRegionConfig.<região>.numReplicas` no railway.json fixaria a
  contagem, mas exige escolher a região — preferimos o default do dashboard).
- ⚠️ **Tracing de externos no standalone (verificar no 1º deploy):** o `next build` (Turbopack) NÃO
  copia pacotes `serverExternalPackages` (ex.: `sharp`) p/ o `.next/standalone/node_modules` no build
  LOCAL (Windows) — os deps comuns são BUNDLADOS no chunk e não precisam, mas `sharp` é nativo e
  PRECISA. Confirme que `sharp` chega ao container (build Linux do Dockerfile); se não, o Dockerfile
  deve copiá-lo explicitamente. (Por isso o Sentry NÃO usa SDK — fala ingestão via `fetch`, sem dep
  externa, imune a esse tracing.)
- Envs de prod: `GATEWAY_URL` + `JWT_JWKS_URL` (+ `JWT_ISSUER`/`JWT_AUDIENCE`) + R2_*/VIMEO_*
  (incl. `R2_PRIVATE_BUCKET=comunidade-sistema-zero-privado`,
  `R2_UGC_BUCKET=comunidade-sistema-zero-ugc`, `VIMEO_FOLDER_ID=29469887`).

## Setup local (e2e)

1. Postgres :5433 + migrations do auth/catalog (`db:auth:migrate`, `db:catalog:migrate`).
2. Suba auth :3002, catalog :3003, gateway :3000 (com `JWT_HS256_SECRET` igual em todos).
3. Crie um admin: `bun run --filter @sistemazero/auth db:seed --email <e> --password <p> --role admin`.
4. `bun run dev:admin` → `http://localhost:3005` → login → Catálogo.

## Contratos consumidos

- Auth: `POST /auth/login` → `{ user: UserView, tokens: { accessToken, refreshToken, expiresIn,
  refreshExpiresIn } }`; `POST /auth/refresh` `{ refreshToken }` → `{ tokens }`.
- Catálogo (via gateway, JWT+RBAC): `GET /catalog/admin/{products,offers,coupons}` (`?q&status&limit&offset`,
  offers `?productId`; offers trazem `items` crus p/ o editor de bônus), `GET /catalog/admin/products/:id`
  (GET-one da página de edição — view completa com `fulfillment`/`components`),
  `POST/PATCH /catalog/{products,offers,coupons}`. Views espelhadas em `src/lib/types.ts`.
- Usuários (via gateway, JWT+RBAC): `GET /auth/admin/users` (`?q&role&status&limit&offset`) → `Paginated<UserView>`;
  **`POST /auth/admin/users`** `{ email, firstName, lastName, phone?, role }` → `{ user, inviteSent }`
  (criação pelo painel, fluxo CONVITE: o auth gera senha aleatória e envia o e-mail `welcome` com link de
  definição de senha; `inviteSent:false` = conta criada mas e-mail falhou → toast de aviso);
  `PATCH /auth/admin/users/:id` `{ role?, status?, firstName?, lastName?, phone?, version? }` → `{ user }`.
  Edição com `version` (concorrência otimista → 409 se defasada). Guards de papel/status são do `auth`
  (o client só faz gating de UX por `currentUser.role`).
  **Exclusão EM CASCATA (endurecida em 19/08/2026):** `DELETE /api/admin/users/:id` →
  `server/users.ts deleteUser` ORQUESTRA: (virada, lote V3b) primeiro duas conferências só de
  leitura, `GET /auth/admin/users/:id/deletion/eligibility` (a recusa, o `completed` e os perfis que
  o prepare daria) e `GET /members/admin/users/:id/data/deletion-preflight?profileIds=` com esses
  perfis; qualquer recusa volta intacta e nada é bloqueado nem apagado (`server/user-deletion.ts`,
  teste `tests/user-deletion.test.ts`) → `POST /auth/admin/users/:id/deletion/prepare` bloqueia a
  conta e devolve **todos** os perfis, inclusive arquivados → varre no R2 UGC
  `creations/<conta|perfil>/…`
  → `DELETE /members/admin/users/:id/data?profileIds=` → `DELETE /hub/admin/users/:id/data?profileIds=`
  → repete a varredura R2 best-effort → `DELETE /auth/admin/users/:id` (identidade por ÚLTIMO;
  falha aborta e a conta fica bloqueada, segura para retry; o Members agenda ainda, na mesma
  transação da purga, uma limpeza pós-TTL que cobre PUTs pré-assinados em voo); sucesso → 200
  `{ok:true}`. **Reten financeiro/fiscal** (payments/NFS-e não são tocados). UI: ação "Excluir" por
  linha em `users-client.tsx`, **gated por `currentUser.role === 'superadmin'`** + não-self +
  alvo não-admin/superadmin (o gateway/auth re-checam); **dupla confirmação** = `ConfirmDialog` com campo
  que exige digitar o E-MAIL do usuário (`confirmDisabled` até bater).
  A lista de usuários também tem ações **"Conceder acesso"** (cortesia/teste — abre o
  `GrantAccessDialog` compartilhado em `components/admin/grant-access-dialog.tsx`, com pickers de
  oferta/curso + modo **"Todos os cursos (chave-mestra)"** + presets de validade 7/30/90
  dias/vitalício/data, POST `/api/members/entitlements`)
  e **"Matrículas"** (link p/ `/admin/membros/[userId]`). O member-detail usa o MESMO dialog.
  **"Entrar como" (impersonação p/ suporte, 06/2026):** ação por linha (gating de UX =
  `canImpersonate` em `lib/impersonation.ts`, puro/testado — superadmin → qualquer ativo;
  admin → só customer/staff; nunca self/inativo; o AUTH re-checa a matriz no serviço) → BFF
  `POST /api/admin/users/:id/impersonate` → gateway `POST /auth/admin/users/:id/impersonate` →
  `{token, expiresAt, communityUrl}` (handoff single-use ~60s) → `window.open` de
  `<communityUrl>/impersonar?token=...` (`impersonationUrl`) em nova aba — a community troca o
  token pela sessão impersonada (claim `act`, banner, TTL curto). Adapter `impersonateUser` em
  `server/users.ts`.
- **Recorrência no painel (07/2026):** o "Gestão de vendas" (`sales-panel.tsx`) ganhou 3 cards —
  MRR (assinaturas ativas mensalizadas), Ativas (mensal × anual) e Novas × canceladas + churn na
  janela do período — via BFF `GET /api/payments/stats/subscriptions` (`server/payments.ts
  getSubscriptionStats` → gateway `GET /payments/admin/stats/subscriptions`;
  `SubscriptionStatsView` em `lib/types.ts`); some em falha (best-effort). O form de OFERTA
  (`ofertas/offers-client.tsx`) ganhou: Select "Intervalo de cobrança" (Mensal=1/Anual=12, SÓ em
  subscription, OBRIGATÓRIO no submit), campos da oferta IRMÃ do alternador
  (`content.altOffer.slug/label`, mesclados sem apagar badge/cta/maxProfiles), parcelas
  ESCONDIDAS em subscription (PATCH manda `installmentsMax: null`) e sufixo /mês|/ano no preço da
  listagem. **Uso de IA (07/2026):** página `/admin/ia` (grupo Gestão, ícone Sparkles) — cards
  mês/hoje/contas + breakdown por feature + top contas (badge "equipe") + seletor de mês; BFF
  `GET /api/members/ai-usage` (hidrata nomes via batchGetUsers) → gateway
  `GET /members/admin/ai-usage`. **Funil do Pensa (16/10/2026):** o card
  `admin/ia/pensa-funnel-card.tsx` lê `GET /api/members/pensa-funnel?days=7|30|90`
  → `GET /members/admin/pensa/funnel`. Conta projetos uma vez por equipe: definição,
  plano completo, aceite, primeira funcionalidade (instalação não conta), teste final e
  conclusão. Mostra também projetos aguardando escolha e adaptações aceitas. Somente
  contagens, sem narrativa das crianças. Regras puras em `lib/pensa-funnel.ts` e testes
  em `tests/pensa-funnel.test.ts`. Uso do Pensa expõe `projectsCompleted`.
- Pagamentos (via gateway, JWT+RBAC): `GET /payments/admin/payments` (`?q&status&method&consumerId&from&to&limit&offset`)
  → `Paginated<PaymentView>`; `GET /payments/admin/payments/:id`; `GET /payments/admin/subscriptions`
  (`?q&status&consumerId&limit&offset`) → `Paginated<SubscriptionView>`; `GET /payments/admin/subscriptions/:id`;
  `GET /payments/admin/stats` (`?from&to`) → `PaymentStats`;
  `GET /payments/admin/stats/daily` (`?from&to&offerIds` CSV) → série diária ESPARSA (o BFF densifica
  → `DailyPaymentStats` com `days` densos + `totals` + `granularity`; janelas >90d/>270d são
  AGREGADAS no BFF em semana/mês — `day` = início do bucket, `periodEnd` = último dia, somas em
  BigInt); `GET /payments/admin/ops` → `PaymentOps`;
  As rotas BFF de transações (`/api/payments/transactions[/:id]`) ENRIQUECEM cada linha com
  `guarantee` (`PaymentRow`): `metadata.offerId` → `guaranteeDays` da oferta (1 chamada
  `listOffers limit:100`, best-effort → `null` se catálogo indisponível/sem oferta) + cálculo
  `paidAt + dias` (`until/daysLeft/expired`);
  **`POST /payments/admin/payments/:id/refund`** (estorno Pix/cartão) → `PaymentView`; sob corrida
  (duplo-clique) o payments serializa por claim otimista e o perdedor recebe **409
  `REFUND_IN_PROGRESS`** (o refund de cartão NÃO é idempotente na Efí) — trate como "já em
  andamento, recarregue", não como falha;
  **`DELETE /payments/admin/subscriptions/:id`** (cancela) → `SubscriptionView`. Valores em **string**
  (bigint, centavos) → `formatCentsStr`. Adapter em `src/server/payments.ts`; views em `src/lib/types.ts`.
- Notas fiscais (via gateway, JWT+RBAC — serviço `@sistemazero/fiscal`, NFS-e pós-garantia):
  `GET /fiscal/admin/invoices` (`?status&q&limit&offset`) → `{ items: InvoiceView[], total }`;
  `GET /fiscal/admin/invoices/:id` → `{ invoice, events: InvoiceEventView[] }`;
  `GET /fiscal/admin/invoices/:id/pdf` → binário `application/pdf` (404 sem PDF) — o BFF
  repassa em STREAMING via `gatewayFetchRaw` (variante crua do gatewayFetch, mesmo
  Bearer/refresh-on-401, sem materializar o corpo); `POST …/:id/retry` (só FAILED);
  `POST …/:id/cancel` `{reason}` (obrigatório 15..255 = TSMotivo do XSD — validado no BFF E no serviço;
  fora disso a Sefin rejeita e a nota fica presa em CANCEL_PENDING);
  `POST …/:id/substitute` `{customerName?,customerDocument?,serviceDescription?}` (≥1 campo) →
  201 `{id}` da nota substituta (a original é cancelada por substituição);
  `POST …/:id/emit-now` → `{ok:true}` (só SCHEDULED — ANTECIPA a emissão: o worker emite em
  ≤30s e a re-verificação de estorno na emissão continua valendo; outros estados → 409
  `INVALID_STATE`; ação "Emitir agora" no detalhe, confirm em 2 passos);
  **`POST /fiscal/admin/invoices`** `{paymentId: uuid}` → 201 `{id}` — emissão MANUAL por
  pagamento (backfill/antecipação: emite AGORA, sem esperar a garantia). Erros: 404
  `PAYMENT_NOT_FOUND` · 409 `PAYMENT_NOT_PAID` ("Pagamento está X — só PAID emite nota") ·
  409 `INVOICE_ALREADY_EXISTS` (a mensagem traz o id da nota existente —
  `extractExistingInvoiceId` em `lib/nfse.ts` o extrai e a UI oferece abri-la) · 422
  `INVALID_DOCUMENT` (sem CPF válido) · 502 `PAYMENTS_UNAVAILABLE`. O BFF valida o uuid
  ANTES do gateway (400 `INVALID_PAYMENT_ID`; `isValidUuid` puro). UI: botão "Emitir
  manualmente" no header da página → `manual-invoice-dialog.tsx`;
  `GET /fiscal/admin/stats` → `{ byStatus }`. Status: SCHEDULED|EMITTED|SKIPPED|FAILED|
  CANCEL_PENDING|CANCELLED|SUBSTITUTED — labels/cores/gates de ação/máscara de CPF/chave
  truncada são PUROS em `src/lib/nfse.ts` (unit-testados). `amountInCents` é STRING (bigint) →
  `formatCentsStr`, como no payments. Adapter em `src/server/nfse.ts`; views em `src/lib/types.ts`.
- Membros (via gateway, JWT+RBAC): `GET /members/admin/members` (`?status&courseRef&limit&offset`) →
  `Paginated<MemberSummaryView>`; `GET /members/admin/members/:userId` → matrículas + progresso.
  **Perfis estilo Netflix (suporte):** o BFF de `/api/members/:userId` busca os perfis da conta
  em `GET /auth/admin/users/:id/profiles` (auth, `getUserProfiles`), repassa os ids ao members
  (`getMember(userId, profileIds)` → `?profileIds=`) e junta nome (auth) + progresso por perfil
  (members) em `MemberDetail.profiles`. A tela mostra a seção "Perfis e progresso" (uma grade por
  perfil); conta sem perfis cai no progresso da conta (compat)
  (matrícula `all_courses` renderiza "Todos os cursos (chave-mestra)" — `ACCESS_LABELS`);
  `POST /members/admin/entitlements` (`{mode:'offer'|'course'|'all_courses', userId,
  offerRef|courseRef?, expiresAt?}`) → concessão manual; `PATCH /members/admin/entitlements/:id`
  (`{action:'revoke'|'expire'|'extend', expiresAt?}`).
  **Ficha 360 (06/2026):** `GET /members/admin/members/:userId/gamification?audience=adult|kids`
  (→ `MemberGamificationView`), `…/activity?limit&offset` (→ `MemberActivityPage` = `{items,hasMore}`,
  mescla acesso/conclusão/quiz/entregas e distingue `studio_submission` de `pinta_submission`),
  `…/certificates` (→ `{certificates}`), `…/ratings` (→ `{ratings}`);
  `POST /members/admin/certificates/:id/revoke` (revogar certificado). Todas keyadas no `:userId` do
  APRENDIZ (a conta OU um profileId) — a UI chama 1× por aprendiz (audiência `adult` p/ a conta,
  `kids` p/ os perfis). Pagamentos do aluno na ficha reusam `/api/payments/transactions?q=<email>`.
  Adapters `getMember{Gamification,Activity,Certificates,Ratings}`+`revokeCertificate` em `server/members.ts`.
  O **BFF agrega**: o handler `GET /api/members` hidrata nome/email do auth via
  `POST /auth/admin/users/batch` (`server/users.ts`: `batchGetUsers`/`getUser`). Adapter em
  `src/server/members.ts`; views em `src/lib/types.ts`.
  ⚠️⚠️ **O selo da matrícula NÃO é `e.status` cru** (08/2026): a coluna do members fica
  `'active'` mesmo depois da validade passar (só cancelamento do provedor, ação manual ou a
  varredura de vencidas a mudam), então a ficha pintava **"Ativo"** de verde ao lado de uma
  coluna "Validade" com data vencida — foi assim que um assinante cortado passou por ativo
  no incidente de 17/08/2026. O members passou a mandar **`AdminEntitlementView.activeNow`**
  (o `isActiveAt` dele) e a palavra sai do helper PURO `lib/entitlement-status.ts`
  (`entitlementBadge`/`ENTITLEMENT_BADGE_LABEL`, testado em `tests/entitlement-status.test.ts`,
  precedente do `submission-status.ts`): `active` + `activeNow===false` → **"Vencida"**
  (variante `destructive` — acesso cortado não é estado neutro). ⚠️ `activeNow` é OPCIONAL:
  members mais velho que o painel não manda o campo, e aí o selo cai no comportamento antigo
  em vez de chamar tudo de vencido. As AÇÕES seguem gateadas pelo `status` cru — "Expirar"
  desaparece numa matrícula já vencida, o que é o certo; "Estender"/"Revogar" ficam.
- Membros — Autoria (via gateway, JWT+RBAC): `GET/POST /members/admin/courses`,
  `GET/PATCH/DELETE /members/admin/courses/:id` (GET = árvore curso+módulos+aulas); módulos/aulas
  via `…/modules`, `…/lessons` (+ `…/reorder`); blocos/anexos via `…/lessons/:id/blocks|attachments`
  (+ `…/reorder`) e `PATCH/DELETE /members/admin/{blocks,attachments}/:id`. Conteúdo de bloco é
  união por `kind`. Body de aula aceita **`isPublished`** (ausente → `false`: aula nova nasce
  RASCUNHO; `LessonView` devolve a flag); publicar curso `published` sem aula publicada → **409
  `NO_PUBLISHED_LESSON`**. Body de curso aceita **`salesPageUrl`** (nullable, 06/2026) — campo
  "Página de vendas (URL)" no dialog do curso (destino do cadeado no catálogo do community;
  vazio → fallback `FUNNEL_URL`; vira `metadata.salesPageUrl` no members e `CourseView` a devolve).
  ⚠️ O dialog do curso é o ÚNICO PATCH de curso (o editor `[courseId]` só toca módulos/aulas) —
  se outro PATCH de curso surgir, ele PRECISA enviar `salesPageUrl` (ausente/null limpa a chave).
  Body de curso também aceita **`audience`** (`adult`|`kids`, 06/2026 — plataforma Kids): select
  "Audiência" no dialog, **Kids por padrão no curso novo**, sempre enviado (o members PRESERVA
  quando ausente — ≠ salesPageUrl; o default legado do endpoint segue Adult);
  `CourseView.audience` devolvido; badge "Kids" na listagem.
  ⭐ A `audience` também desce até a **prévia e o ensaio da aula** (`LessonStructureEditor` →
  "Conferir livremente" e `LessonRehearsal` → "Ensaiar como aluno"), que passam `kids` ao
  `LessonSections`: desde 13/09/2026 os dois layouts DIVERGEM de verdade (no kids não existe a
  barra "O que falta para concluir"), então ensaiar sempre no layout adulto mostrava ao professor
  uma tela que a criança não tem. ⚠️ Desde 18/09/2026 o índice NÃO é mais uma dessas diferenças —
  ele mora no cabeçalho da seção nos dois —, e os dois pontos de entrada passam `lessonTitle` para
  o cabeçalho sair como na página de aula ("nome da aula · nome da seção"); sem isso o ensaio
  mostraria justamente o elemento que mudou diferente do que o aluno vê. ⚠️ O admin
  não carrega o `globals.css` do kids: aqui sai a ESTRUTURA certa, sem a pele (cartões brancos).
  Travado por `tests/lesson-rehearsal.test.tsx`, que monta o ensaio nas DUAS audiências. Curso `kids` fica FORA da chave-mestra
  `all_courses` (copy do GrantAccessDialog = "todos os cursos ADULTOS"; option de curso kids ganha
  sufixo `[Kids]`). Body de curso também aceita **`sequentialLock`** (boolean, 06/2026 — trava
  sequencial estilo Duolingo): checkbox "Trava sequencial das aulas" no dialog, **sempre enviado**
  (members PRESERVA quando ausente; default `true` no curso novo); `CourseView.sequentialLock`
  devolvido. Ligada, o aluno só abre a próxima aula após concluir a anterior (gate no members → 423).
  Body de curso também aceita **`videoBeforeActivity`** (boolean, 03/10/2026): checkbox "Assistir
  ao vídeo antes da atividade" logo abaixo da trava sequencial, **desligado por padrão** (é para
  os cursos de quem está começando) e **sempre enviado** (o members preserva quando ausente).
  Ligado, o painel de jogos, experiências ou editores aguarda 95% do vídeo da parte em todas
  as faixas. A equipe e a prévia do admin veem tudo liberado (para conferir a tranca é preciso uma conta de aluno: o
  "Ver como aluno" usa a conta da equipe). Trava: `tests/course-form-default.test.tsx`. `CourseView.videoBeforeActivity`
  é OPCIONAL (members antigo sem o campo → checkbox nasce desmarcado). ⚠️ Deploy: members antes.
  Body de curso também aceita **`level`** (`iniciante`|`intermediario`|`avancado`) **+ `track`**
  (`2d`|`3d`, reforma 2D/3D 07/2026 — o PAR é o DEGRAU pedagógico): o select "Nível do curso" no
  dialog virou UM select de **6 opções** ("Iniciante 2D"…"Avançado 3D", value composto
  `level:track` que escreve os DOIS campos), **sempre enviados** (members PRESERVA quando ausentes;
  defaults `iniciante`/`2d`); `CourseView.level`/`track` devolvidos. Alimenta a JORNADA DE 8 do
  aluno no community-kids (concluir + publicar no Mural cursos de cada degrau, na ordem da escada →
  Faísca→…→Lenda; `STUDENT_RANK_LABELS` do member-detail tem os 8, incl. Explorador(a) de
  Mundos/Arquiteto(a) de Mundos/Gênio da Criação). `COURSE_TIER_OPTIONS`/`courseTierLabel` em
  `lib/types.ts` (duplicação intencional do member-shell — manter em lockstep). O select "Nível" do
  bloco Estúdio no editor de aula usa `BLOCK_LEVEL_OPTIONS` do `@sistemazero/studio` (6 degraus de
  BLOCOS; aula legada normaliza no load via `normalizeBlockLevel`, e o clipboard de config normaliza
  no paste — localStorage guarda legado p/ sempre).
  **Posição na jornada (curso-base):** `careerSlot` é opcional. Só curso Kids pode ocupá-la;
  O número de posições é POR ETAPA (**Primeiros Passos** = 1, todas as demais = 8 — `slotsForTier`; o Iniciante 2D teve 7 entre 14/08 e 15/08 e a usuária desfez); **posição 1 = curso-base** (destrava as demais
  da etapa); **sem posição = bônus-RECOMPENSA da etapa (24/07)** — abre quando o aluno completa os
  cursos com posição da etapa do bônus (a listagem rotula "Bônus — recompensa da etapa X"; etapa
  sem base publicada não trava o bônus, fail-open). O dialog de curso virou o COMPONENTE
  COMPARTILHADO `cursos/course-form-dialog.tsx`
  (`CourseFormDialog`), reusado pela LISTAGEM (`courses-client.tsx`) E pelo EDITOR do curso
  (`[courseId]/course-editor-client.tsx` — botão "Editar curso" no header, atende "editar tb, não
  só criar"). O campo posição é um **`Select` com rótulos** ("Nenhuma — bônus (recompensa…)", "1 —
  Curso-base…", 2…) que mostra a OCUPAÇÃO da etapa selecionada e desabilita posição ocupada por
  OUTRO curso (evita o 409 `CAREER_SLOT_CONFLICT` do members); trocar de etapa (6→5) faz clamp.
  O `CourseFormDialog` busca os cursos Kids sozinho (`journeyCourses` opcional) p/ a ocupação e
  **envia o payload COMPLETO sempre** (o members preserva ausentes no PATCH, mas `salesPageUrl`
  ausente LIMPA a chave — mandar tudo é o contrato seguro). O card de prontidão `JourneyReadiness`
  é **CLICÁVEL** (`canWrite`): posição vazia → cria já mirando etapa+posição (`prefill`); ocupada →
  edita o curso. Ele carrega TODAS as páginas Kids com `loadAllPages` (as 49 posições, sem cortar
  nos primeiros 100). **Aviso "Sem vitrine" (24/07):** curso-base PUBLICADO sem aula publicada com
  bloco de Estúdio de vitrine (`CourseView.hasShowcaseBlock === false`, campo da listagem do
  members) aparece ⚠️ "Sem vitrine" no painel (NÃO conta como pronto) e o `CourseFormDialog` mostra
  um alerta ao editar — sem isso o slot 1 nunca qualifica e a etapa não destrava (Armadilha do
  Mural). A matriz operacional, o fail-open (etapa sem base publicada não trava) e as
  migrations `0048`/`0049` estão em `docs/jornada-do-criador.md`.
  **Hardening da autoria (full review 24/07):**
  - O members agora **BLOQUEIA** a transição p/ o estado-armadilha: PATCH que publica (ou dá
    slot 1 a curso já publicado) curso kids slot-1 SEM vitrine → **409 `NO_SHOWCASE_BLOCK`**
    (transição-only: curso JÁ preso segue editável). O dialog mapeia via
    **`lib/course-errors.ts`** (`courseSaveError`, puro/testado): `CAREER_SLOT_CONFLICT` →
    mensagem + **refetch da ocupação** (`refreshOccupancy` — a prop `journeyCourses` virou só
    SEED); `CONCURRENCY_CONFLICT` → "feche e reabra" (NUNCA rebasear silencioso);
    `NO_SHOWCASE_BLOCK` → toast com action "Abrir conteúdo do curso". O alerta ⚠️ preventivo
    também dispara quando o status VAI virar published.
  - **Checklist pré-publicação** (informar, nunca bloquear além do server; só na TRANSIÇÃO e
    só com aviso real): curso (sem capa/descrição/vitrine — `collectSaveWarnings` + modal
    ÚNICO concatenado com o aviso de audiência) e aula (`saveLesson` → aula sem bloco = "aula
    vazia", 1 GET on-demand na edição).
  - **Mudança de audiência** de curso publicado: `GET /api/members?courseRef=&status=active&
    limit=1` → matrícula ativa → modal com o N ("alunos mantêm acesso; curso sai da vitrine;
    kids fica fora da chave-mestra"); fetch falhou → avisa sem o N. Limitação aceita:
    matrícula só por chave-mestra não casa o filtro.
  - **Ebook**: trocar o PDF agora **ATUALIZA o anexo do PDF anterior in-place**
    (`addEbookAttachment(file, previousUrl?)` → PATCH do anexo; preserva a posição, sem
    material órfão). O OBJETO antigo no R2 segue lá (dívida da fatia de mídia).
  - **"Ver como aluno"** no editor de AULA: envs OPCIONAIS `COMMUNITY_URL`/`KIDS_COMMUNITY_URL`
    (ausentes → botão oculto) → abre `<app da audience>/cursos/<slug>/aulas/<id>` em nova aba
    com a PRÓPRIA conta de equipe (passe livre). SÓ habilita com curso E aula publicados
    (rascunho → 404 na visão do aluno — o filtro roda ANTES do bypass de equipe); tooltip
    avisa que travas/gamificação de aluno real não são simuladas. O editor busca a árvore do
    curso no load (slug/audience/status + isPublished da aula).
  - **Conformance admin×core**: `tests/journey-tier-conformance.test.ts` trava
    `COURSE_TIER_OPTIONS` ≡ `JOURNEY_COURSE_TIERS` (conjunto E ORDEM) e `slotsForTier`
    (exportada do course-form-dialog, que deriva o nº de posições POR degrau) ≡
    `CREATOR_JOURNEY_LEVELS.at(-1).requiredSlots` — import RELATIVO do core (precedente
    badge-conformance do kids; sem dependência nova).
  **Convite multi-plataforma**: `POST /auth/admin/users` aceita
  `platform: 'main'|'kids'` (select "Plataforma do convite" no dialog — decide a base do link do
  e-mail `welcome`); impersonação aceita `?platform=kids` (`impersonateUser(id, platform?)` em
  `server/users.ts` devolve a `communityUrl` do app kids; o botão de UI kids entra quando o
  community-kids existir).
  Páginas em `app/admin/membros/cursos/*` (lista + editor de curso + editor
  de aula com formulários por tipo de bloco). Adapter em `src/server/members.ts`; views em
  `src/lib/types.ts`.
  **Bloco `studio` (06/2026; FORM REDESENHADO 24/07 — essencial × avançado):** o form embute o
  **`@sistemazero/studio`** (`components/studio/studio-embed.tsx`, dynamic ssr:false,
  `persistence:'none'`) — o admin monta o PROJETO INICIAL (código/nome/extensões DENTRO do
  editor) e o `saveBlock` captura via `handleRef.getProject()`.
  **Organização (decisão da usuária 24/07):** ESSENCIAL sempre visível = (1) **Tipo de
  atividade** no TOPO ("Blocos e Ponte" × "Código Pro" — segmented; estado `studioKind` do
  componente, NÃO vai no payload: o kind real vive no projeto) → (2) Projeto inicial (embed) →
  (3) **Blocos visíveis** (picker; só no tipo Blocos) → (4) **Projeto contínuo** + toggle
  **"Última aula do projeto — libera o Compartilhar"** (= `showcase.enabled`). O RESTO vive em
  **"Configurações avançadas"** (colapsada; ABRE SOZINHA na edição quando algo está fora do
  default): clipboard + nível + modos + categorias + revelar (só Blocos) · Atividade ·
  extras da vitrine (título/resumo/capa — só editáveis com o toggle ligado). Escolher **Pro
  esconde TODA a curadoria de blocos** (estado preservado — editar legado não perde valores)
  e o payload OMITE `allowedModes` (o kind pro já resolve o modo Código).
  **"Aluno pode revelar blocos avançados" nasce DESMARCADO (08/08):** a curadoria por nível é a
  promessa da aula, e um botão que destrava tudo a esvazia sem ninguém perceber. Quem quiser a
  escapatória marca de propósito. ⚠️ Vale só para bloco NOVO: a hidratação preserva o `?? true`
  dos blocos já salvos, então aula publicada não muda de comportamento sozinha.
  **As 🗂️ Áreas do projeto entram no picker de blocos (08/08):** o `BLOCK_CATALOG` do studio
  passou a listá-las, então dá para restringir QUAIS áreas a criança recebe e a importação de
  lista de blocos as aceita (ela valida contra o mesmo catálogo). Sem lista, cada área aparece
  sozinha quando a paleta oferece algum bloco que mora nela.
  **Modos (default NOVO 24/07):** bloco novo nasce `studioModes: ['blocks']` → emite
  `allowedModes: ['blocks']` (aluno vê SÓ Blocos; Ponte é opt-in; Código NÃO é mais checkbox —
  bloco LEGADO com 'code' mostra "Código (legado)" removível e preserva ao salvar; legado SEM
  `allowedModes` segue = os 3 na edição).
  **Props novas do StudioEmbed** (opcionais — viewer de entregas intocado): `hideKindChooser`
  (esconde os botões internos; a barra só aparece no Pro c/ o seletor de modelo),
  `requestedKind` (controle externo → mesmo confirm+replace da troca interna) e
  `onKindResolved` (kind REAL: carga/troca/cancelamento — o form desfaz o segmented no cancel).
  Trocar tipo/modelo pede confirmação. Projeto Pro usa `proRuntime` pelo
  BFF local `/api/studio/pro-runtime/build`, que exige sessão admin estrita e chama o executor remoto
  com `STUDIO_PRO_RUNTIME_URL` + `STUDIO_PRO_RUNTIME_TOKEN`. O mesmo adapter visualiza entregas Pro,
  sem exigir COEP/WebContainer na rota do Admin. O members recusa template Pro fora da allowlist.
  ⚠️ **O `proRuntime` vai ao `<StudioLesson>` INCONDICIONALMENTE** (fix 24/07): o StudioCore trava o
  adapter no MOUNT (`useState` latch) — condicionado a `seed.kind === 'pro'` ele chegava tarde quando
  o autor trocava blocos→Pro na mesma sessão e o preview caía no WebContainer ('unsupported', a página
  do admin não tem COOP/COEP). Inerte em projeto de blocos (ProPreview só monta no Pro).
  Campos à
  parte: nível, modos liberados, categorias sempre visíveis, **lista de blocos** (RESTRITIVA —
  `components/studio/studio-blocks-picker.tsx`, busca + grupos por categoria, carrega o `BLOCK_CATALOG`
  do pacote — **CORE + extensões Jogo 2D/3D** — por import DINÂMICO; preenchida = o aluno vê SÓ esses
  blocos na paleta; rótulo repetido na MESMA categoria mostra o **id** ao lado p/ desambiguar, ex.:
  "Tocar som de explosão" nos 2 kits do Jogo 2D). O picker também tem abas **Manual/Importar JSON**:
  importa `{blocks:["id_do_bloco"]}` de forma estrita, valida cada ID no catálogo, mostra prévia e
  oferece downloads do modelo importável e do catálogo atual (ID/rótulo/categoria), tudo local no
  navegador e sem endpoint. **Reaproveitar config entre aulas:**
  `components/studio/studio-config-clipboard.tsx` — botões "Copiar/Colar configuração" (curadoria:
  nível+modos+categorias+lista de blocos+revelar) via `localStorage` (`sz:admin:studio-block-config`);
  copia numa aula, cola nas outras do curso (e entre cursos), sem backend; NÃO leva projeto
  inicial/atividade/cadeia/vitrine (são da aula). Mais: "revelar avançado" e **"Projeto contínuo
  (nome)"** (`BlockForm.studioChain` → `content.chain`): dar o MESMO nome a aulas que constroem um
  único projeto faz o aluno abrir cada aula com o código que enviou na anterior da cadeia (carryover
  no members/member-shell); vazio = aula independente. **Acompanhamento do
  professor:** botão "Entregas" no bloco → `studio-submissions-dialog.tsx` lista quem entregou +
  abre o projeto do aluno num Estúdio embutido (`…/:userId`, **modal LARGO `max-w-7xl`** p/ caber a
  IDE; lista em `max-w-2xl`) ou baixa o `.szproject.json`. A lista marca "Deixou um recado" e o
  detalhe mostra o **recado opcional do aluno** (`message` da entrega) quando há. **Entregas POR CURSO
  (07/2026):** o editor do curso (`cursos/[courseId]/course-editor-client.tsx`) ganhou uma **aba
  "Entregas"** (estado client, ao lado de "Estrutura") → `course-submissions-client.tsx` centraliza as
  entregas de TODAS as aulas (BFF `GET /api/members/courses/[courseId]/studio-submissions` → members
  `listByCourse`), agrupadas por aula + filtro por aluno/aula; abrir uma entrega usa o
  `studio-submission-viewer.tsx` (reusa o `StudioEmbed` + o detalhe por-bloco existente) com botão
  **maximizar/restaurar** (overlay CSS: `Dialog` vira `w-[98vw] h-[96dvh]`). A hidratação de identidade
  virou helper compartilhado `server/studio-submissions.ts` (`resolveSubmissionIdentities`, reusado pela
  lista por-bloco e por-curso). **Canal de RETORNO (Recados, 07/2026):** o viewer embute o
  `teacher-thread-panel.tsx` — o professor RESPONDE ao aluno (erro/correção/"resolvido"), o aluno vê
  no app dele (`/recados`). Carrega o histórico por CONTEXTO (`GET /api/members/teacher-threads/
  by-context?userId&contextType=studio_submission&contextRef=<blockId>` → `{thread}`) e envia por
  `POST /api/members/teacher-threads` (ensure-then-append; adapters `getTeacherThreadByContext`/
  `postTeacherThread` em `server/members.ts`). ⚠️ Passa a **`audience` do CURSO** (`tree.audience`, via
  `CourseEditorClient`→`CourseSubmissionsPanel`→viewer) — o recado precisa nascer na vitrine certa,
  senão o aluno não vê. Contrato: members §Conversas com o professor. **Identidade (kids):** a entrega vem com
  `accountId`, então a rota BFF (`GET /api/members/blocks/:id/studio-submissions`) mostra a CRIANÇA
  (nome do PERFIL via `getUserProfiles` da conta) + o RESPONSÁVEL (conta via `batchGetUsers`) —
  perfil≠conta no kids, iguais no adulto. Requer
  `transpilePackages:['@sistemazero/studio']` + `@source "../../../studio/src"` + na CSP do `next.config.ts`:
  `frame-src blob:` E **`script-src data: https:`** (+ `media/font/style/img https:`). ⚠️ **Sem `script-src
  data:` o PREVIEW do Estúdio fica EM BRANCO** nas Entregas (e na autoria): o `script.js` do aluno é
  injetado como `<script src="data:text/javascript;base64,…">` num iframe `srcdoc` que HERDA a CSP do
  painel — sem `data:` o navegador bloqueia e o professor abre os blocos mas não vê o resultado rodar
  (corrigido 27/06, espelha o community-kids; a fronteira de segurança é o sandbox sem `allow-same-origin`
  + a meta-CSP do próprio srcdoc, NÃO a CSP do pai). Mudança de CSP = HEADER → exige **restart do server**
  (não basta HMR). `features.extensions:false` no viewer só esconde o PAINEL de extensões; o runtime/blocos
  do projeto seguem carregando.

- **Bloco `pinta` — o ateliê de DESENHO na aula (15/08/2026):** o irmão do `studio`. O form
  (`lesson-editor-client.tsx`: `KIND_LABELS.pinta`, editor contextual amplo,
  campos `pinta*`) tem **Tipo do desenho** + **Tamanho** (`PINTA_LESSON_ASSET_OPTIONS` do pacote —
  personagem/cenário × pixel/formas; cenário para em **256** de propósito: acima disso o JSON não
  cabe no teto de corpo do gateway), o **Pinta embutido** (`components/pinta/pinta-embed.tsx`,
  `persistence="none"` + `features={{resize:true, export:true}}` — aqui quem manda no tamanho é a
  autora) e o preset de **ferramentas liberadas** ("Só o essencial" · "Desenho livre" · "Tudo" —
  `PINTA_TOOL_PRESETS` vive no PACOTE para admin e kids não drifarem; nasce em "essencial", porque
  a tela da criança não pode nascer cheia). O `saveBlock` captura com
  **`await handle.save()` ANTES de `getAsset()`** (o autosave do Pinta é debounced), igual ao
  Estúdio. ⚠️ Os selects de tipo/tamanho **só aparecem no bloco NOVO**: na edição quem manda é o
  desenho salvo (o botão "Tamanho" de dentro do editor resolve o resto) — trocar o select apagaria
  o desenho que ela acabou de fazer. O **viewer da entrega** (`studio-submission-viewer.tsx`)
  escolhe o editor pelo formato do payload (`isPintaAssetLike` de `@sistemazero/pinta/assets`) e
  baixa `.pinta.json` em vez de `.szproject.json`.
  A linha do tempo da ficha 360 também usa o kind autoritativo e mostra **"Entregou um desenho
  no Pinta"**, em vez de rotular toda linha de `studio_submissions` como Estúdio.
  ⚠️⚠️ **Desenho contínuo (cadeia):** o members **RECUSA com 409 `PINTA_CHAIN_TYPE_MISMATCH`**
  quando dois blocos da mesma cadeia têm TIPOS diferentes, e a mensagem (que o `run()` já mostra
  no toast) nomeia a aula culpada e o tipo dela. Diferente do Estúdio, aqui o tipo é load-bearing:
  o carryover VENCE o desenho inicial, então tipo e tamanho passam a vir do desenho carregado — o
  `hint` do campo diz isso.
  Requisitos de build (mesmos do Estúdio): `transpilePackages: ['@sistemazero/pinta']` + o par
  `@import` do `pinta.css` (junto dos outros imports, ANTES de qualquer `@source`) + `@source
  "../../../pinta/src"` no globals.css — sem o `@import` os tokens `--color-pin-*` não existem e o
  editor sai sem cor; `packages/pinta/**` nos watchPatterns do `railway.json` e no `ci.yml`.
- **Bloco `certificate` (06/2026; layout por imagem base 26/06):** o "diploma" do curso — pode ficar em
  QUALQUER aula (libera quando as ANTERIORES estão concluídas; ver o members). O form (em
  `lesson-editor-client.tsx`, `KIND_LABELS.certificate` + `case 'certificate'` em
  `buildContent`/`validateBlock`/`blockSummary` + campos `cert*` no `BlockForm`) é metadado de autoria do
  PDF: **imagem base por CURSO** (`baseImageUrl` via `ImageUploader` — fundo A4 paisagem com logo/título/
  decoração; o conteúdo é escrito POR CIMA), `introLine` (default "Certificamos que o aluno"), `coursePhrase`
  (frase curta), `bodyText` (parágrafo) e **2 assinaturas** (slots `cert{Sig1,Sig2}{Url,Name}` →
  `signatures[]`). ⚠️ Na assinatura a **IMAGEM é a assinatura** (rabisco, via `ImageUploader`); o `name` é
  só RESERVA — o PDF usa o nome NO LUGAR da imagem quando ela não foi enviada (decisão da usuária 26/06; não
  desenha os dois). **SEM campo de cor** (removido — `accentColor` deprecado; o nome sai escuro). O NOME do
  aluno e a DATA entram sozinhos na emissão (não há campo). A **mensagem** (frase E/OU parágrafo, abaixo do
  nome) é **OBRIGATÓRIA** (`validateBlock` exige ≥1 das duas); o resto é opcional. `buildContent` PRESERVA os
  campos legados (`title`/`issuerName`/`logoUrl`/`signatureImageUrl`/`message`) via `previousContent` ao
  editar um bloco antigo. Sem `baseImageUrl` o BFF cai no layout "marca" antigo. O formulário usa o
  editor contextual da aula. Validação client de URLs `^https?://` (imagem base/assinaturas; o `ImageUploader`
  do admin sobe WebP no R2 — o renderizador do BFF converte WebP→PNG via sharp). ⚠️ **A aula do
  certificado NÃO pode ter blocos que TRAVAM a conclusão** (quiz com nota de corte / Estúdio) — o
  members recusa (`VALIDATION_ERROR`→400, `lessonHasGatingBlock`); conteúdo livre (vídeo/texto de
  parabéns) convive. A nota no topo do form avisa o autor. Flui pelos endpoints de bloco já existentes
  (`POST …/lessons/:id/blocks` · `PATCH …/blocks/:id`) — o DTO do members já tinha `CertificateBlockSchema`.

- **Comunidade (hub) — fatia 06/2026.** Item de nav "Comunidade" (`MessagesSquare`) + abas
  `COMMUNITY_TABS` (Servidores · Moderação). Páginas em `app/admin/comunidade/`: **`servidores`**
  (lista + criação/edição de servidores e canais — `servers-client.tsx`), **`servidores/[id]`**
  (detalhe do servidor + canais — `space-detail-client.tsx`) e **`moderacao`** (fila de aprovação +
  denúncias + silenciar/banir — `moderation-client.tsx`). BFF: adapter `src/server/hub.ts` + tipos
  `src/lib/hub-types.ts`; a árvore de route handlers `app/api/hub/admin/*` espelha as rotas admin do
  gateway (spaces/channels + reorder, `pending`/approve/reject/hide/delete/pin/lock, reports/resolve,
  mutes/bans). Consome o **`@sistemazero/hub`** via gateway (JWT + RBAC: leitura staff+, escrita admin+).
  **Contexto da moderação (08/2026):** fila/denúncias trazem servidor, canal, data, autor,
  tópico pai/resposta e anexos. `server/identities.ts` hidrata responsável via
  `POST /auth/admin/users/batch` e criança via `POST /auth/admin/profiles/batch`, ambos em
  chunks de 100 e best-effort (Auth fora não transforma a fila em 500). Quando snapshots legados
  não têm `accountId`, o batch de perfis (inclusive arquivados) devolve `accountUserId`; o resolver
  remonta primeiro perfil → conta e então hidrata o responsável, ainda sem N+1. O download usa
  `GET /hub/admin/attachments/:id/resolve` — nunca a política de leitura do aluno — e o BFF
  assina no bucket `R2_UGC_BUCKET`. A UI só oferece Ocultar quando `content.status='visible'`;
  o Hub re-checa a transição atomicamente e responde 409 sob corrida/repetição.

## Embaixadores (indicações/bolsas — 08/2026, Fase 1)

Item "Embaixadores" no grupo **Gestão** (ícone `Gift`) → `/admin/embaixadores`
(`embaixadores-client.tsx`): gestão de quem distribui acesso ao curso **Cadê Todo Mundo?** por indicação
(pessoas COM ou SEM conta). Criar = nome + e-mail → o **@sistemazero/referrals** gera o código +
a página (capability-URL) e envia o magic-link por e-mail (`emailSent:false` = copie o link no
detalhe e mande por fora). Tabela: nome/código/bolsas resgatadas/convites/status; ações: detalhe
(links copiáveis + resgates do código — `failedReason` tipo `grant_conflict` aflora aqui),
reenviar e-mail do link (não rotaciona o token) e desativar/reativar (o CÓDIGO acompanha —
landing 404). Escrita gated `superadmin/admin` (UX; o gateway `referrals-admin-write` + o
serviço re-checam). BFF: adapter `server/referrals.ts` + shims
`app/api/admin/referrals/ambassadors/{route,[id]/route,[id]/resend-link/route}.ts`; views
`Ambassador*View` em `lib/types.ts`. Consome via gateway `GET|POST|PATCH /referrals/admin/*`.
**Bônus de indicação (extensão 09/2026):** a MESMA página ganhou a seção **"Bônus de indicação"**
(`BonusSection` no `embaixadores-client.tsx`) — cada linha é um bolsista que assinou a Comunidade
dos Criadores: embaixador, bolsista, assinou em (oferta + valor via `formatCentsStr` — string
bigint), bônus (`formatCents`), **chave Pix copiável** (`copyToClipboard`; sem chave = "Ainda não
informou"), status (`Na garantia`/`Aguardando Pix`/`Pago`/`Assinatura estornada`/`Autoindicação`)
e ações **"Marcar como pago"** (só `eligible`, `useConfirm` — a marcação NÃO envia dinheiro, só
registra o Pix manual já feito; 409 `CONVERSION_NOT_ELIGIBLE` = recarregue) + **"Antecipar"** (só
`pending`, confirm DESTRUTIVO — libera antes da garantia de 7 dias; p/ teste/exceção consciente).
O `AmbassadorDetailDialog` ganhou a coluna **"Jornada"** por resgate (`JourneyBadge`: Só no
Desafio · Assinou, na garantia · Bônus liberado · Bônus pago · estornada · autoindicação —
deriva de `AmbassadorRedemptionView.conversion`). ⚠️ **Apresentação por status = Records
EXAUSTIVOS** (`CONVERSION_STATUS_LABEL`/`CONVERSION_STATUS_BADGE`/`JOURNEY_LABEL` — status novo
no referrals reprova a compilação em vez de cair num rótulo errado sobre dinheiro), travados
contra a fonte por `tests/conversion-status-conformance.test.ts` (import RELATIVO do port puro do
referrals, precedente do journey-tier-conformance). O badge "Pago" carrega no title quem/quando
marcou + a `note` quando houver, e as DATAS (libera em / pago em + operador) saem também em texto
VISÍVEL — tooltip não existe no toque nem por teclado, e é justamente o que se usa para programar
os Pix da semana e auditar quem pagou. O `load` da BonusSection tem guarda última-vence (trocar o
filtro rápido não pinta linhas velhas) e estado de ERRO próprio: falha de carga NUNCA vira
"nenhum bônus" (numa tela de dinheiro, o vazio falso faz concluir que não se deve nada).
⚠️ A seção inteira só renderiza para quem PODE ler: o gateway restringe
`GET /referrals/admin/conversions` a admin+ (chave Pix + e-mail do bolsista), então para staff ela
nem aparece. Tipos `ConversionStatus`/`ConversionAdminView`;
adapter `listConversions`/`markConversionPaid`/`matureConversionNow`; shims
`app/api/admin/referrals/conversions/{route,[id]/mark-paid/route,[id]/mature-now/route}.ts`
(cabem nos wildcards `referrals-admin-*` do gateway — nenhuma rota nova lá).

## Animação ediSVG por módulo, 31/10/2026

O Admin recebe **Animação para web** (`.edi-animation.json`), não o projeto editável.
O fluxo é exportar no ediSVG, enviar em Editar módulo, conferir a prévia e salvar.
O JSON é declarativo: o servidor não executa SVG, HTML, JSX nem scripts enviados.

- `lib/animation-file.ts` usa o parser canônico de `@sistemazero/edisvg/data`: até
  10.000.000 bytes, UTF-8 válido, versão e recursos seguros, reserva PNG verificada.
- `POST /api/media/module-animation`: sessão da equipe, Content-Length antes de materializar
  multipart, validação real dos bytes, duas chaves novas por revisão no R2 público:
  `admin/module-animation/<uuid>/poster.png` e `animation.edi-animation.json`.
  O JSON do runtime não duplica o PNG. Falha de envio tenta remover somente as chaves novas.
- O valor salvo é `ModuleAnimation`: URL, SHA-256, tamanho, título e reserva com dimensões/hash.
  Omitir o campo preserva; null remove. Não persistir só a URL de um editor ou um projeto .edisvg.
- `ModuleAnimationUploader` monta o mesmo `EdiAnimation` que o app do aluno. A prévia passa por
  `GET /api/media/module-animation/preview`: sessão obrigatória, prefixo/UUID/arquivo exatos,
  nenhum redirect, leitura limitada e prazo de 15 s. Fetch same-origin mantém o cookie local.
  Isso preserva o connect-src estreito. Os recursos do arquivo são embutidos e validados.
- O layout do player compartilhado usa Yoga WASM empacotado. Manter wasm-unsafe-eval na CSP;
  isso não habilita eval de JavaScript. Não baixar runtime de CDN de terceiros.
- Dev/build sincronizam os 14 recursos hashados de `packages/edisvg/assets` para public/edisvg.
  `sync-assets.ts` verifica os hashes; URLs hashadas usam cache immutable.
- O teste público de CORS do deploy continua obrigatório para a leitura JSON das comunidades.
  O probe temporário é texto em `admin/media/cors-probes`, não uma animação falsa.
- Migração operacional e ordem de deploy estão em
  `docs/plans/2026-10-31-migracao-rive-edisvg.md`. A coluna nova precede a troca do backend;
  dados são mapeados e conferidos antes de retirar o armazenamento antigo.

## Checklist antes de finalizar

- [ ] `bun test` verde · `bun run typecheck` limpo · `bun run check` (Biome) limpo · `bun run build` passa.
- [ ] Nenhum `server/*`/`env` importado por Client Component. Sem `any` novo.
- [ ] Novo endpoint do gateway? Atualizou `src/server/*` + tipos + (se preciso) o `gateway.config.ts`.
- [ ] Mexeu nas regras de env? `src/instrumentation.ts` e `scripts/boot-check.mjs` em SINCRONIA.

## Zappy do Studio (08/2026)

- A página de IA mostra consumo `studio-zappy`, métricas agregadas e saúde da base, sem expor
  conversas infantis. Consumo, métricas e saúde carregam de forma independente: a falha de uma
  fonte mantém os outros painéis e o último dado válido, com erro local na seção afetada. O botão
  de backfill sincroniza todos os cursos kids publicados.
- Salvar/excluir blocos sincroniza VTT re-hospedado, texto rico e PDFs explicitamente marcados
  como **Caderno do aluno**. PDF sem texto selecionável fica em erro visível para correção.
- **"Perguntas que falharam" (08/2026):** card próprio abaixo das métricas em `/admin/ia`
  (`ZappyFailedQuestionsCard` no `ia-client.tsx`) — a lista do que as crianças perguntaram e o
  Zappy NÃO conseguiu responder bem, com filtro (todas / reprovadas pela validação / erros
  técnicos / marcadas com 👎), motivo da reprovação e "Carregar mais". É o dado que faltava para
  melhorar o tutor. ⚠️ **Só falhas e SEM identificação** (decisão da usuária): a rota não devolve
  userId/projectId e as perguntas já vêm PII-redigidas do members. BFF: shim
  `app/api/members/zappy/questions/route.ts` (valida `month` e a allowlist de filtro) →
  `getZappyFailedQuestions` → gateway `GET /members/admin/zappy/questions` (staff+). As métricas
  ganharam o bucket **reprovadas** (`ZappyMetricsView.rejected?`, opcional para tolerar members
  antigo).
```

## Avanço por vídeo e arquivos

O editor `SectionCompletionEditor` permite escolher arquivos `file` individualmente em um bloco
`materials`. Selecionar o primeiro item inclui o bloco em `blockIds`; desmarcar o último o remove.
`materialItems` guarda apenas IDs de itens exigidos e pode coexistir com o vídeo a 95%; arquivos
restantes são opcionais. `suggestedCompletion` nunca ativa downloads obrigatórios sozinho. A
publicação valida a seleção pelo `sectionCompletionIssues` compartilhado com o members.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Como fazer: a biblioteca de ajuda do Kids (26/09/2026)

**Tipo do tutorial (16/12/2026, Mesa da família, lote 6):** o editor tem o campo "Tipo" (Passo a
passo ou Pergunta, `#t-kind`), que grava `draft.kind`; o padrão (`passo_a_passo`) fica fora do
documento, então o tutorial de antes não muda ao abrir. O import aceita a chave `kind`
(`CHAVES_DRAFT`). ⚠️ Ordem de deploy: members antes do admin (o `HelpDocumentSchema` do members é
fechado). Trava: os dois últimos casos de `tests/help-editor-client.test.tsx`.

Item **Como fazer** no grupo Configuração (`LifeBuoy`) → `/admin/como-fazer`
(`como-fazer-client.tsx`: abas **Tutoriais** (lista com filtros e "Novo tutorial"), **Coleções**
(criar/editar/subir/descer/arquivar/restaurar; ícone e cor vêm das allowlists do core) e
**Importar** (`JsonImportPanel`, o formato de `docs/como-fazer/como-fazer.json`); "Exportar JSON"
gera o mesmo arquivo para levar de staging a produção) e `/admin/como-fazer/[id]`
(`help-editor-client.tsx`). A criança só vê o PUBLICADO; o Zappy passa a citar o tutorial na hora.

- **BFF**: um catch-all `app/api/members/help/[[...path]]/route.ts` com **allowlist explícita**
  (molde do teacher-broadcasts), adapters em `server/help.ts`; sem DELETE. Trava:
  `tests/help-route-handlers.test.ts`.
- **O editor não tem autosave, de propósito**: "Salvar rascunho" manda `expectedRevision`; 409
  `HELP_TUTORIAL_CONFLICT` → "recarregue". "Revisar e publicar" repete o diálogo da aula:
  bloqueios de `validateHelpTutorial` (a MESMA função que o members roda) + `<details>` com
  `helpEditorialWarnings` (sem keywords, passo longo, sem imagem/vídeo, pitch comercial). A prévia
  é o `HelpTutorialView` REAL do member-shell (sem marca d'água aqui). Vídeo por `VideoUploader`
  (sem `blockId`) ou URL Vimeo/YouTube; imagem do passo por `ImageUploader scope="block"` e o
  alt é obrigatório quando há imagem. Slug trava depois de publicado (os links das aulas apontam
  para ele). Trava: `tests/help-editor-client.test.tsx` (o TipTap é substituído por um
  `<textarea>` no mock, preservando a superfície do módulo).
- ⚠️ O import só mexe no RASCUNHO: depois de importar, cada tutorial passa por "Revisar e
  publicar". Regras de escrita e o lote inicial: `docs/como-fazer/README.md`.
- **Full review 26/09/2026 (o que mudou no editor):** "Revisar e publicar" publica a revisão
  que está NA TELA (`record.revision`, atualizada pelo save), nunca uma revisão "fresca" do
  servidor (isso publicava o rascunho de outra pessoa sem revisão); defasado → 409 com "recarregue".
  O `save()` só limpa o `dirty` se ninguém digitou durante o request (refs do draft/meta). O slug
  fica travado com o tutorial publicado e o members recusa a troca (409 `HELP_SLUG_LOCKED`). O
  `parseImport` confere chaves fora do contrato (`additionalProperties: false` do members) e lista
  por tutorial o que "Revisar e publicar" cobraria; o `JsonImportPanel` ganhou `onApply` assíncrono
  (o toast de sucesso espera o servidor) e `confirmMessage` (o texto padrão falava de um "Salvar"
  que aqui não existe). A pele do `HelpTutorialView` mora em `member-shell/src/styles/help.css`,
  importada pelo `globals.css` do admin e do kids (sem ela a prévia saía sem numeração).
  `/admin/como-fazer/<não-uuid>` → `notFound()`.

## Convites e campanhas (02/10/2026)

A rota `/admin/embaixadores` usa `ConvitesClient`: campanhas na aba inicial; o painel existente de pessoas e bônus permanece na outra. BFF `/api/admin/referrals/campaigns` passa pelo gateway com sessão e RBAC. O relatório inicial conta resgates e conversões, não confunde cadastro com atividade da criança. A ficha da conta permite examinar o progresso dos perfis.

Datas do formulário são explicitamente de Brasília (`campaign-dates.ts`). Título público difere de nome interno. Código não muda após criar; duplicar exige outro. Prévia é somente leitura no funil. O QR é gerado localmente pelo member-shell com o link público retornado pelo serviço; jamais usar a capability privada do embaixador. Migração e pendências em `docs/marketing/kids/cade-todo-mundo/implementacao.md`.

**Público do presente (20/10/2026):** cada campanha é `audience: 'kids' | 'adult'` (contrato do
`@sistemazero/core/referrals`; ausente = Kids). O editor tem o grupo "Público do presente" (dois
cartões de rádio com o texto do Canvas "Presente Kids e adulto") e trava fora do rascunho pelo
status GRAVADO (o referrals responde 409 `CAMPAIGN_AUDIENCE_LOCKED`, que vira
`AUDIENCE_LOCKED_MESSAGE`); o corpo leva sempre o `audience`, para o PATCH nunca trocar por
omissão. A lista tem a coluna Público (badge), o detalhe mostra o badge e "Pessoa" no lugar de
"Responsável" nas adultas, duplicar leva o público junto e a prévia (`previewUrl`) manda
`audience`. O BFF repassa o corpo inteiro e o QR já sai certo (o público vem do código).
**Oferta de presente (15/11/2026):** o aviso do curso adulto saiu (`useAdultGiftCourse`). O
presente é uma OFERTA do catálogo: o editor tem o campo obrigatório "Oferta de presente"
(`campaign-gift-offer.tsx`), com as ofertas do público da lente (`/api/catalog/offers`, todas as
páginas: a listagem do Catálogo filtra o público, mas não a política de acesso, e só uma situação
por vez) de pagamento único sem prazo (`lifetime`) ou com prazo fixo em DIAS (prazo em meses fica
de fora, o referrals recusa), mostrando nome, curso (produto principal), "+ Mural" (item cujo
produto é o Mural completo do público, achado pela busca
`/api/catalog/products?q=mural-dos-criadores`) e prazo (`giftDurationLabel` do Core: "7
dias"/"sem prazo"). Arquivada só aparece quando já é a da campanha (o referrals recusa escolher). Pausada pode ser
escolhida e mostra a situação; RASCUNHO aparece desabilitada, porque a leitura pública do
catálogo trata oferta em rascunho como inexistente e o referrals recusaria. POST e PATCH levam
`giftOfferId`; campanha antiga sem oferta mostra "Oferta padrão do Cadê" e o PATCH omite o campo
(o referrals conserva). Fora do rascunho ou com cadastros o campo trava (409
`CAMPAIGN_GIFT_OFFER_LOCKED` vira `GIFT_OFFER_LOCKED_MESSAGE`; 503 `CATALOG_UNAVAILABLE` vira
`GIFT_CATALOG_UNAVAILABLE_MESSAGE`). Lista (coluna Presente), detalhe e cartão de divulgação
falam da oferta escolhida. Testes:
`tests/campaign-audience.test.tsx` e a guarda de copy em `tests/ambassador-copy.test.ts`.

Edição envia `expectedUpdatedAt` da versão exibida: o serviço recusa outra aba desatualizada com 409. Não reenviar automaticamente com versão nova, pois isso apagaria a proteção de conflito. Lista/detalhe ignoram respostas antigas; falha limpa resultados e oferece atualização. Regressão em `tests/campaigns-client.test.tsx`.

## Fila de regularização financeira (24/10/2026)

`/admin/pagamentos/regularizacao` mantém a política e mostra casos/conferências paginados.
A fila é somente leitura; staff consulta, inclusive filtros Kids/Adultos/público desconhecido.
Sem inferência de audiência pelo nome do produto. Consulta com erro não vira fila vazia;
a troca de filtros aborta a consulta anterior. BFF revalida sessão/filtros/duplicação de
parâmetros e aplica private/no-store. Ações financeiras auditadas são lote separado.

A fila agora oferece a ação separada de conferir período PAID na operadora, exclusiva
admin/superadmin (staff vê o botão desabilitado). A escrita usa versão e requestId,
sem datas/ator escolhidos pelo cliente. Resposta perdida gera consulta, sem repetir
POST automaticamente. Auditoria permanente e CAS pertencem ao Payments, não ao BFF.

## Jogo: desafios do Arquipélago (28/10/2026)

Editor em `src/app/admin/jogo/game-admin.tsx` e regras do rascunho em
`src/lib/game-challenge-authoring.ts`. Desafio do dia: `challengeType` troca o tipo (quadro só no
Quadro das Cores, prêmio padrão do tipo por `MOEDAS_PADRAO_POR_TIPO`, cor desligada); a caixa da
cor fica desligada no desafio do dia e `challengePayload` nunca manda a cor ligada (o contrato
recusa, `corPermitida`). Regras: `docs/arquipelago-regras.md` §7.12. Testes:
`tests/game-challenge-authoring.test.ts`.

## Minijogos aprovados (desafios-16, 29/10/2026)

Medição do Arquipélago mostra minijogos aprovados quando o serviço traz a categoria, respeitando a proteção de grupos pequenos.

Plano e testes: docs/plans/2026-10-29-arquipelago-minijogos.md.

## Bolsas (P1-09, 02/12/2026)

Tela `Negócio > Bolsas` em `src/app/admin/bolsas` (dentro do guarda de `/admin`, não em
`src/app/scholarships`). BFF `src/server/scholarships.ts` + `src/app/api/scholarships/**`: valida
ids, filtros e a ação da decisão antes do Gateway e remonta cada resposta pelo contrato estrito do
Core (campo a mais vira 502, então a justificativa não chega a listas nem ao resumo financeiro).
Quem indicou vê "Aprovar" apagado; o Members confere de novo. A tela reaproveita o `operationId`
na nova tentativa (`operationKeeper`). Testes: `tests/scholarship-model.test.ts`,
`tests/scholarships-bff.test.ts` e a prova `tests/scholarships-browser.mjs` (CI e
`familias-escolas-ui.yml`). Guia: `docs/implantacao/fase-1/bolsas.md`.

## Bloco Conheça a aula (11/12/2026)

"Conheça a aula" no catálogo (entre os primeiros do Kids). O formulário escolhe SÓ o tema
(`ConhecaTemaPicker`), sem faixa: o jeito vem da faixa de quem joga. Nunca é candidato a critério de
conclusão; viaja no manifesto; a lista da parte mostra um aviso amarelo (`conhecaParteIssue`) quando a
parte não tem o que o tema ensina. ⚠️ A descrição do catálogo não cita outro bloco: a busca lê a
descrição e "estúdio" passaria a achar dois cartões.

## Ferramentas de curso na Família

A aba ?aba=ferramentas usa o registro do core, os rascunhos e a prévia ToolCards. Salvar ferramentas atualiza o curso diretamente. Revisar e publicar avisa sobre informações ausentes e pares incompletos. Uma exploração interativa pode declarar collects. Para uma atividade pronta, use readyActivities e registre a tela em member-shell. Confira o manifesto de ida e volta e a permissão de leitura.

### O que eu digo agora?

O que eu digo agora? usa a chave dizer e requer nome, idade e assunto no verificador. A ferramenta também funciona sem um interesse preenchido. Habilitar e escolher a aula são ações explícitas por curso.

## Atividades prontas da Família

Em Exploração interativa, selecione Atividade pronta da plataforma. Título e instrução são editáveis. Os campos de coleta vêm do registro. A aba Ferramentas avisa se falta uma das duas reflexões e apresenta apenas totais autorizados pelo servidor. Confira o seletor com tests/curso-ferramentas-browser.mjs.

## Atividades de frustrações e crises

O editor usa as instruções da atividade selecionada em readyActivities. Os quatro exemplos ficam em docs/propostas/frustracoes-e-crises-2027-01-02/atividades/blocos. Cada exemplo exige chegar a Na sua casa e dispensa a anotação pessoal.
