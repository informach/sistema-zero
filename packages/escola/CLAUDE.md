# CLAUDE.md — @sistemazero/escola

## As salas de jogo da turma (Multiplayer na escola, 23/12/2026)

Proposta aprovada `docs/propostas/multiplayer-escola-2026-12-23/`; recibo em
`docs/qa/multiplayer/ESCOLA-MULTIPLAYER-20261223.md`.
- **P2, aba "Salas de jogo · N"** (`?parte=salas`, `components/screens/turma-salas-de-jogo.tsx`): só com o
  combinado ligado; as salas abertas (quem abriu não tem "Tirar da sala"), "Hoje" (o registro do dia)
  e "Como funciona". A página lê `readClassGameRooms` para todos: a gestão recebe 403 e não vê a aba
  nem o combinado.
- **Janelas** (`turma-salas-de-jogo-actions.tsx`): encerrar e tirar com o motivo obrigatório (três
  opções; "Outro motivo" abre o campo de até 200), `lib/school-game-rooms.ts` com as frases puras.
- **Combinados:** "Salas de jogo da turma" com a chave "Os alunos jogam juntos online"
  (`GameRoomsSwitch`); desligar encerra as salas da turma.
- **Visão da unidade:** o cartão "Salas de jogo agora" (`GameRoomsCard`, `readUnitGameRooms` em
  `unit-data.ts`), sem encerrar nem tirar; "Ver na turma" leva à aba.
- **Relatórios (G12):** "Salas de jogo encerradas pela escola" (`GameRoomsLogCard`,
  `readClassGameRoomsLog`), o registro completo da turma no período, só leitura.
- **BFF** (`space-routes.ts`, quem chama: professor e coordenação): `PUT turmas/:id/salas-de-jogo`,
  `POST turmas/:id/salas-de-jogo/:sala/encerrar` e `…/alunos/:aluno/tirar` (o motivo pela régua do
  core, só `reason` e `text` seguem). Provas: `tests/salas-de-jogo-bff.test.ts` e
  `tests/salas-de-jogo-telas.test.tsx`.

## Virada, lote V6: a porta dos clientes (07/12/2026)

O player da aula da professora escolhe o rascunho pela leitura da aula (`lessonDraftCloudForSource`,
com `audience: 'adult'`). As rotas `/api/criacoes/livres/studio/.../seal/...` e
`/api/criacoes/livres/pinta/causal/*` estão montadas como nos outros apps. Detalhes:
`docs/implantacao/escola/README.md`, "Virada, lote V6".

App do **Sistema Zero Escola** para a equipe de cada escola: gestão, coordenação e professores.
Next.js 16, porta 3018, só no staging por enquanto. Nasceu no lote A1 da frente "Jornada única +
Sistema Zero Escola" (`docs/implantacao/escola/README.md`); as telas da gestão (G1 a G12) chegam
na A2 e as do professor (P1 a P9) na A3, a partir do canvas "Sistema Zero Escola" (04/12/2026). Na
A4 a professora passa a fazer a aula no próprio Escola (Jornada do professor e formação).

## A voz gravada da criança não abre no mural da turma (proteção do menor, 07/12/2026)

`server/school-wall-play.ts` responde 409 `SCHOOL_WALL_RECORDED_VOICE` quando a leitura do
member-shell lança `SchoolWallRecordedVoiceError`, com a frase de quem só vê
(`STUDIO_RECORDED_VOICE_VIEWER_REFUSAL`, "Este jogo não pode ser aberto aqui."): a professora não é
a dona da voz. Teste: `tests/professor-bff.test.ts`.

## A faixa da turma até uma acima da sugerida (proteção do menor, 07/12/2026)

- **Criar turma** (`CreateClassForm` em `turmas-actions.tsx`): o seletor "Faixa da turma" só oferece
  `allowedSchoolClassAgeBands(grade)` do core (a sugerida pelo ano, as de baixo e a logo acima). Ao
  trocar o ano escolar, a faixa escolhida que não cabe mais volta para a sugerida. O serviço das escolas
  confere de novo (400 `SCHOOL_CLASS_AGE_BAND_TOO_HIGH`, a frase dele aparece no alerta;
  `CODE_MESSAGES` tem a de reserva). Testes em `tests/gestao-telas-1.test.tsx` (G7).

## Gravação das oficinas online (E-8, 06/12/2026)

- **Formulário:** "Gravação dos encontros" aparece só para a oficina online. As opções são não
  gravar ou 7, 14 e 30 dias.
- **BFF:** `recordingDays` repassa o número inteiro, e o vazio vai como "não grava".
- **Agenda:** mostra a frase "Gravação pedida: N dias…".
- **Autorização:** quem autoriza é cada família, no Família.

## Os pedidos de ajuda das oficinas (E-7, 10/12/2026)

- **Telas:** `/oficinas/ajuda` (lista) e `/oficinas/ajuda/[id]` (conversa e resposta), na seção
  Oficinas; o cartão "Pedidos de ajuda" na página das Oficinas leva à lista. Vista
  `components/screens/oficinas-ajuda-screen.tsx`, resposta `oficinas-ajuda-reply.tsx` (abrir com
  recado novo marca como lida; o id do recado se repete na nova tentativa do mesmo texto), frases
  puras em `lib/school-workshop-help.ts`.
- **Leituras:** `readWorkshopHelp` e `readWorkshopHelpConversation` (`server/teaching-reads.ts`,
  `/members/school/workshop-help`). **BFF:** `app/api/oficinas/ajuda/[id]/[acao]` (`responder` e
  `lida`), só id e texto no corpo.
- Quem vê é o Members (a delegação de agora para conduzir ou ajudar a turma do encontro). A conversa
  é da criança: o responsável a lê no Família, e a equipe do Sistema Zero acompanha.
- Testes: `tests/oficinas-ajuda.test.tsx`.

## As oficinas da escola (E-9, 06/12/2026)

Área **Oficinas** (`/oficinas`, no menu depois de Atividades, para os três papéis; o serviço das
escolas decide o que cada um faz). Página `app/(escola)/oficinas/page.tsx`, vista
`components/screens/oficinas-screen.tsx`, ações `oficinas-actions.tsx`, regras puras
`lib/school-workshops-view.ts`.
- **Quem conduz** (gestão e coordenação): as delegações com o rótulo, as ações, os formatos, o
  período e a situação; conceder e revogar. Sem as Oficinas no contrato, o aviso.
- **Oficinas escolhidas:** a oferta (curso ao vivo publicado, formato, título, orientações e as
  aulas na ordem do curso); arquivar.
- **Agenda:** cada oficina com a turma, quem conduz, os encontros e a turma do live em texto
  ("Turma pronta", "Montando a turma", "Não montou" com o motivo, quem ficou sem vaga); "Tentar de
  novo" e cancelar. O formulário monta um encontro por aula no mesmo horário (São Paulo, -03:00).
- **BFF:** as rotas `oficinas/*` da tabela `space-routes.ts` (delegações, ofertas, agendas,
  `revogar`, `arquivar`, `cancelar`, `sincronizar`), com os campos da régua e 25 s nas que vão ao
  Members. Leituras em `school-reads.ts` (`readDelegations`, `readWorkshopOfferings`,
  `readWorkshopCourses`, `readWorkshopSchedules`).
- **A sala de quem conduz (E-9b):** cada encontro com a turma pronta tem "Abrir a sala"
  (`/oficinas/sala/[sessionId]`, os encontros vêm na `materialization.sessions` da agenda). A página
  mostra o `LiveClassroom` do member-shell em modo professora (`oficina-sala.tsx`): recepção, admitir,
  começar, encerrar, a fila de mãos e a vez de falar. O BFF é `app/api/live/[...path]` com o
  `shell.routes.schoolLive` (escopo `school` do `live-route-policy`). O Members confere a delegação
  de agora a cada pedido. **Ainda não:** o conteúdo da aula dentro da sala (a professora usa a aula da
  Jornada da A4) e o botão de ajudar no projeto da criança (as rotas `school/workspaces` já passam
  pelo BFF; falta o `LiveClassroom` apontar para elas no Escola).
- Testes: `tests/oficinas-tela.test.tsx`, `tests/school-workshops-view.test.ts` e o bloco E-9 de
  `tests/escola-bff.test.ts`.

## Python e Pro no mural da turma (lote D2, 06/12/2026)

Jogar devolve `version` e `viewerId` (a pessoa da equipe); o `SchoolWallPlayer` do member-shell
recebe o `runtime` e pede o ambiente Python a `api/escola/mural/[postId]/ambiente` e o Pro a
`.../pro` (`createWallRuntime` em `server/school-wall-play.ts`, sobre os mesmos auxiliares do
member-shell). O envio é confirmado de novo e os bytes conferidos em cada pedido. Provas:
`mural-telas`, `professor-bff` e os passos novos de `tests/mural-turma-browser.mjs`.

## O mural da turma (lote C4, 06/12/2026)

P2 ganha a aba "Mural da turma · N" (`?parte=mural`, `components/screens/mural-turma.tsx` e
`mural-actions.tsx`); P1 ganha a linha do mural em "Pede sua atenção" (`wallAttentionRow`). As
leituras são `readWallReview` e `readWallAttention` (`server/school-reads.ts`, pela régua do core).
A decisão vai pela tabela do BFF (`mural/:id/decisao`); jogar tem rota própria
(`api/escola/mural/[postId]/jogar`, `server/school-wall-play.ts`), que lê os bytes no servidor
presos à versão da linha. Regras puras em `lib/school-wall.ts`. Revisão do C4: o jogo que mudou
pode ser não aprovado (`wallItemActions` com `approve` e `reject`); o número da aba é a conta exata
do hub, com o que mudou, e a lista diz isso em texto (`wallPendingNotes`). Provas: `tests/mural-telas.test.tsx`,
os casos C4 de `professor-bff` e `professor-paginas` e `tests/mural-turma-browser.mjs` (CI).
Detalhes: `docs/implantacao/escola/README.md`, seção C4.

## Concluir no tablet com a galeria (lote D3, 06/12/2026)

A galeria da aula abriu no tablet (escolhe entre os trabalhos desta aula). O texto da aula que não
conclui no tablet (P4 e P7) cita "uma galeria sem trabalhos desta aula para escolher", não mais "a
entrega pela galeria". A entrega aparece onde a professora já vê a aula: a conclusão no P7 e no P8.
Provas: `professor-telas-1` e `professor-telas-2`.

## Concluir no tablet (lote C2b, 05/12/2026)

O texto da aula que não conclui no tablet (P-Jornada e P7) não cita mais o envio do desenho do Pinta:
fica a galeria, o certificado, o material e a ação na plataforma (`schoolTabletCompletion`, core).

## O chamado do tablet (lote K, 05/12/2026)

`SchoolMessageView.kind` (`recado` ou `ajuda`) chega do serviço das escolas: `isHelpCall` lê o campo
(só o recado do aluno) e o P8 mostra "Chamou a professora". O P1 mostra os chamados à parte
(`teacherAttention().help`, pelo `helpCalls` da atenção), e a linha dos recados conta só o resto.

## A aula da professora (A4, 05/12/2026)

Detalhes, provas e limites: `docs/implantacao/escola/README.md`, seção A4.

- **Onde mora.** `/trilhas/cursos/[slug]` e `.../aulas/[lessonId]` (trilhas por faixa, U3: era
  `/jornada/...`, que leva às Trilhas por 308), e o mesmo em `/formacao/cursos/`.
  Os `page.tsx` só chamam `escolaCoursePage` e `escolaLessonPage` (`server/course-pages.tsx`), com a
  área. Os endereços saem de `lib/escola-course.ts` (`escolaCourseHref`, `escolaLessonHref`,
  `isEscolaLessonPath`, `sectionBack`); nunca monte `/cursos/...` à mão. `requireEscolaSection` aceita
  o `next` da página (o curso e a aula voltam para si depois do login).
- **Leitura.** `server/course-reads.ts` (`readCourse`, `readLesson`): as rotas do Members que o Família
  lê, com `audience=adult`, por `gatewayFetchReadonly`. A página trata 403 (sem a licença), 423 (só a
  trava da aula anterior; o curso inteiro não trava mais, U3), 409 `COURSE_MOVED` (vai para o canônico
  na mesma área) e 404.
- **A área segue o curso** (revisão da A4). O detalhe do Members traz `origin` e `destination`:
  `courseSectionOf` (`lib/escola-course.ts`) leva o curso canônico das crianças (o das trilhas) às
  Trilhas, o curso de destino `escola` à Formação e dá 404 no resto. O recado da aula usa
  `sectionKicker(área)`. Sem a distribuição na leitura (a prévia da equipe), vale a área do endereço.
- **O player** (`components/course/escola-lesson-player.tsx`) é a composição do Família com as peças do
  member-shell. Não crie peças de aula aqui: se faltar algo, a mudança é no member-shell, para os três
  apps. O Escola liga `helpRequests: false` (sem Recados), `helpLinks: false` (sem "Como fazer") e
  `enableStudioShare={false}`, e não mostra as recompensas da gamificação.
- **Ícones.** O Escola não depende de `lucide-react` nem de `sonner`: use o `EscolaIcon` (ganhou o
  `cadeado`) e o recado em texto na própria tela.
- **A moldura** (`components/escola-frame.tsx`, cliente, pelo endereço): na aula, a barra escura com a
  volta para a área no lugar do menu, `sz-lesson-ui` e `kids-shell-row` no contêiner e o `<main>`
  `kids-aula` com `--sz-lesson-tabs-height: 0px`. O menu e a barra moram em `sz-community-chrome`.
- **CSS da aula.** A folha que o app usa é a GERADA (`src/app/globals.generated.css`, pelo
  `ui/scripts/lesson-theme.mjs`): as regras do `globals.css` só valem fora da aula ou dentro de
  `sz-community-chrome`, e o tema das aulas só sob `sz-lesson-ui`. Depois de mexer no `globals.css`,
  `bun run lesson-theme:gen` na raiz; o dev, o build e `ui/tests/lesson-theme.test.ts` recusam a folha
  velha. Na página da aula, as classes `escola-*` NÃO valem fora da barra: o recado da aula
  (`components/course/lesson-notice.tsx`) usa utilitárias e o `sz-btn` do tema das aulas.
- **CSP.** A régua da aula do Família para o app inteiro (`next.config.ts`), com a regra própria da
  casca da prévia do Clássico (`v1/classic-shell/1.html`) por último. As origens do Python e do Pro
  entram no `next build`: o `Dockerfile` declara os `ARG` de cada `process.env` que o
  `next.config.ts` lê (`scripts/ci/next-csp-build.test.ts` confere). O microfone fica fechado
  (`microphone=()`, revisão da A4): a fala não funciona no Escola.
- **Rotas de aula.** 47 atalhos iguais aos do Família (`tests/aula-rotas.test.ts` confere byte a byte)
  e o Pro da aula (`api/studio/pro-runtime/build`) com o `shell` deste app. Revisão da A4: só as rotas
  que o player chama do navegador no Escola. Fora, de propósito (lista `LEFT_OUT` do teste): publicar
  no Mural e o jogo publicado (público, sem login), as limpezas S2S, o Estúdio livre (tutor Zappy e
  créditos incluídos), a medida dos mundos, o pedido de ajuda do Pinta, a voz e o `section-help`. Rota
  de aula nova no Família só entra aqui se a aula do Escola a chamar; o teste reprova a diferença.
  Nenhuma rota que lê a `APP_PUBLIC_URL` como a própria origem pode entrar (aqui ela é a base do
  Família, para o QR do certificado).
- **Botões.** P4 "Fazer a aula"/"Ver aula" (o título escolhe o cartão), P9 "Continuar"/"Começar"/"Ver a
  trilha" (`trackAction`), P1 "Fazer a aula N" e "Continuar" (`formationFocus` leva `slug` e
  `nextLessonId`). Revisão da A4: o P1 e o P4 só levam à aula que abre para a conta
  (`readOpenLessons` em `server/course-reads.ts`, pela leitura do curso; `openLessonIds` puro); a
  travada, ou de curso que não carregou, leva ao curso ("Ver o curso").
- **Acesso.** Quem decide é o Members: a Jornada pela licença do professor (E6) e a trilha da formação
  (destino `escola`) só pela licença, com o contrato em vigor (`CheckAccessService.assertSchoolCourse`).
- **Variáveis da aula** (R2, runtimes do Estúdio, casca do Clássico): `.railway/variables.ts` e
  `.env.example`; os valores são os do `community`. A `APP_PUBLIC_URL` (revisão da A4) é a URL
  pública do Família, que serve `/validar`: é a base do QR do certificado.
- **O download do material** grava no Escola desde a revisão da A4: o member-shell leva a sessão
  verificada ao registro S2S, e o Members decide pela licença como nos outros caminhos.
- **Provas de navegador:** `tests/curso-browser.mjs` e `tests/aula-browser.mjs` (com `splitting` no
  executor), no passo "Aula da professora no app Escola (A4, curso e aula)". Só no CI.

## As telas do professor (A3, 05/12/2026)

P1 a P9 do canvas, no mesmo molde da A2 (página do servidor com o portão, vista em
`components/screens/`, ações de cliente que chamam o BFF e `router.refresh()`). Detalhes, provas e
limites: `docs/implantacao/escola/README.md`, seção A3.

- **Onde mora cada tela.** P1 `/turmas` (o professor; a gestão e a coordenação seguem no G7, que ganhou
  "Abrir a turma"), P2 `/turmas/[id]` (abas Atividades e `?parte=alunos`), P6 `/turmas/[id]/aula`, P3
  `/atividades` (`?atividade=`, `?tempo=30|50`, `?turma=`), P5 `/atividades/atribuir` (`?aula=` ou
  `?atividade=`, mais `?turma=`), P7 `/atividades/[id]` (`?filtro=olhar`), P8
  `/atividades/[id]/alunos/[matricula]`, as Trilhas `/trilhas` (`?faixa=`, `?area=`, `?item=`, `?turma=`,
  `?todos=1`; U3, no lugar do P4 da Jornada) e P9 `/formacao`. A turma ganhou a aba `?parte=combinados`
  (o ranking da turma). Só a
  Ajuda segue provisória.
- **As turmas de cada função** (`server/teaching-classes.ts`): o professor lê só as dele
  (`/my-classes`, pelas linhas de `class_teachers`; turma de outra pessoa é 404); a gestão e a
  coordenação, as ativas do ano em andamento (e qualquer turma pelo id). O serviço das escolas confere
  de novo em cada leitura e escrita.
- **Leituras.** Do espaço: `readMyClasses`, `readClassStudents`, `readActivity`, `readResults` (60 por
  página, a turma inteira), `readThread` e `readClassSession` em `server/school-reads.ts`. Do Members
  (`server/teaching-reads.ts`, só a sessão do app Escola com vínculo de equipe): `readBandTracks`
  (as Trilhas, U3), `readLessonCards` (POST, até 20), `readLibrary`, `readFormation` e `readOwnCertificates`. Mesma régua
  da forma do corpo: corpo torto é `{ok:false, status: 502}` e cartão de erro daquela parte.
- **Só o que a escola contratou.** O P3 só lê o catálogo da Biblioteca Escolar quando alguma turma de
  quem lê está coberta (`libraryCovered`); o P5 só oferece as turmas cobertas para a atividade da
  biblioteca. O serviço das escolas recusa a turma sem biblioteca ao atribuir.
- **BFF** (`server/space-routes.ts`, a mesma tabela da A2, agora com `PATCH` e `timeoutMs`):
  `atividades` (criar, `open` atribui, `requestId` por formulário), `atividades/:id` (PATCH do prazo,
  da instrução e de "em casa"; `dueOn: null` tira o prazo), `/atribuir`, `/encerrar`, `/quem-entrou`,
  `/recados/:matricula` e `/recados/:matricula/lidos`, `turmas/:id/aula`, `aulas/:id` (PATCH do Zappy)
  e `aulas/:id/encerrar`. Quem chama: gestão, coordenação e professor (`EQUIPE`).
- **Regras puras** em `lib/teaching.ts`: os nomes da atividade, as contas do andamento
  (`progressSummary`, o "Feita antes" conta como concluída), os selos, os números do P7, a planilha
  (CSV montado no navegador com as linhas da tela), a frase da turma e do Zappy, o uso de cada aula
  nas turmas, a biblioteca, o que pede atenção, a trilha da formação e o gancho `isHelpCall` do lote K.
- **A aula que não conclui no tablet** (`tabletCompletion: false`, a régua `SCHOOL_LESSON_GATED` do E6)
  aparece em texto no P4, no P5 e no P7: abre para ler, a conclusão fica para casa. Não é falha.
- **Certificado** (P9): `api/certificates/[id]/download` reexporta `certificateOwnExport` do
  member-shell; o botão usa `downloadCertificateFile`. A lista (`readOwnCertificates`, todas as páginas
  até `CERTIFICATE_PAGES`) acha os certificados das trilhas pelo `courseId` (`formationCertificates`;
  sem o id, pelo slug da emissão).
- **A aula abre no Escola desde a A4** (seção acima): "Ver aula" e "Fazer a aula" do P4 abrem o
  player; o título da aula escolhe o cartão ao lado.
- **Provas de navegador**: `tests/<tela>-browser.mjs` das nove telas, no passo "Telas do professor do
  app Escola (A3, P1 a P9)" do CI. O `escola-frame.tsx` aceita `personName`.
- **Revisão da A3** (detalhes no README, A3, "Revisão"):
  - "Pede sua atenção" (P1) vem contado do serviço das escolas (`readTeacherAttention`,
    `GET …/school/attention`): todas as abertas das turmas da pessoa e as encerradas com recado sem
    ler. Não conte isso na página a partir dos resultados.
  - O P8 só marca os recados como lidos com a conversa na tela e o vínculo `professor` (`markRead`).
  - O `requestId` do P5 é de cada pedido (turma, quem recebe, conteúdo e botão), não do formulário: o
    formulário continua montado quando a turma troca no endereço.
  - `?turma=` segue do P2 pelas Trilhas (a faixa da turma, "Atribuir" de cada aula ou atividade) e
    pelo "Trocar" do P5.
  - A planilha do P7 usa o `formatSchoolCsv` do core (nada de CSV montado à mão no app).
  - A volta do P7 para a turma só quando a página da turma abre (`classReachable`).
  - `tests/professor-paginas.test.ts` chama as páginas do servidor como função (borda e portão dublês)
    e confere o `data` que cada uma entrega à vista.

## As telas da gestão (A2, 05/12/2026)

G1 a G12 do canvas. Detalhes, provas e limites: `docs/implantacao/escola/README.md`, seção A2.
Revisão final: o bilhete vai para casa antes da primeira aula no tablet (`TICKET_BEFORE_TABLET` no
G2 e no G10, `TICKET_USE_ONCE` no papel e na prévia, `lib/ticket-copy.ts`); a linha do prazo do
bilhete cabe ao lado do QR (`ticketValidityLine`, provado em `impressos-pdf`).

- **Onde mora cada tela.** A página (`src/app/(escola)/<área>/page.tsx`, Server Component) faz o
  portão (`requireEscolaSection`), lê o espaço da escola (`server/school-reads.ts`, cada leitura
  `{ok, data} | {ok:false, status}`) e passa tudo pronto para a vista em
  `src/components/screens/<tela>-screen.tsx`. As ações ficam nos componentes de cliente
  `<tela>-actions.tsx` (ou `-form.tsx`), que chamam o BFF e depois `router.refresh()`.
  - G1 `/convite/instituicao?token=` (fora do grupo logado), G2 `/unidade/passos` (e `/unidade` em
    implantação), G3/G4 `/unidade`, G5 `/contrato`, G6 `/equipe`, G7 `/turmas` (o professor vê o P1 da
    A3), G8 `/alunos/importar`, G9 `/alunos`, G10 `/alunos/impressos`, G11
    `/tablets`, G12 `/relatorios`.
- **Regras puras** (testadas sem Next): `lib/unit-overview.ts` (qual tela da unidade, a lista da
  implantação, "Pede sua atenção"), `lib/school-classes.ts` (dica do Zappy, quem dá aula),
  `lib/school-import-view.ts` (a prévia e a planilha modelo), `lib/school-report.ts` (as contas, o
  período e o CSV do relatório), `lib/escola-format.ts` (datas de São Paulo, frases) e
  `lib/escola-api.ts` (o cliente do BFF e a frase de cada erro: a do serviço vence).
- **BFF.**
  - `server/space-bff.ts`: quem chama (`escolaCaller`: sessão estrita, renova uma vez o access
    vencido, a função da tela), `schoolPath` (a escola é a do vínculo, nunca a do navegador),
    `readBody` com teto e `relay` (status e corpo como vieram, `private, no-store`).
  - `server/space-routes.ts` + `app/api/escola/[...caminho]/route.ts`: as mutações numa tabela
    (método, caminho, caminho no serviço, funções, campos do corpo). Rota nova de mutação simples
    entra na tabela, com o teste em `tests/escola-bff.test.ts`.
  - Rotas próprias: `api/convite/aceitar` (G1, `server/invite.ts`), `api/escola/impressos` (G10,
    `server/print.ts` + `server/print-pdf.ts`), `api/escola/relatorios` (G12, `server/report.ts` +
    `server/report-pdf.ts`) e `api/escola/anos/[id]/planilha` (G7, `server/raw-gateway.ts`).
- **G1, o aceite.** Quem aceita não tem vínculo, e o Auth só abre a sessão do Escola com vínculo:
  o BFF entra sem app (sessão de passagem que nunca vira cookie), aceita com esse Bearer, encerra a
  passagem e só então entra no Escola com a mesma senha. Não mude a ordem. Para criar a conta, o BFF
  confere antes, pela consulta pública, que o convite vale e que o e-mail digitado é o dele (a dica
  mascarada, pela régua `maskInvitationEmail` do core): conta nenhuma nasce para convite que não vale.
- **G10, os códigos.** Os códigos do bilhete e do crachá aparecem só na resposta da emissão e no PDF
  montado no mesmo pedido. Nunca grave, logue ou devolva um código em JSON; o resumo do cabeçalho
  `x-escola-impressos` só tem contagens.
  - Tudo o que recusa vem antes de emitir. Bilhetes e crachás são emitidos juntos, com um prazo só
    (`PRINT_ISSUE_BUDGET_MS`, 40 s, dentro do `maxDuration = 60` da rota). O PDF fica pronto inteiro
    antes da resposta.
  - Depois de emitir, a falha vira `PRINT_FAILED` (500) e a emissão que passou do prazo, sem nada
    para imprimir, vira `PRINT_TIMEOUT` (504). As duas dizem que os códigos foram (ou podem ter sido)
    trocados e que é preciso imprimir de novo.
  - O bilhete sai sem QR e diz o caminho da Conta no app ("Tenho um código"), com a mesma frase no
    PDF e na prévia (`lib/ticket-copy.ts`). O QR (`<FAMILIA_URL>/bilhete#codigo=…`, o código depois
    de `#`) aparece com a `FAMILIA_URL`: o lote F criou o `/bilhete` no Família e declarou a variável.
- **G12, baixar.** Os botões da planilha e do PDF baixam com `fetch` (`relatorios-actions.tsx`): a
  recusa (401, 403, 404, com a frase da rota) aparece na página. A leitura segue o cursor das
  atividades até `REPORT_ACTIVITY_PAGES` por situação e fica com as 30 mais recentes do período; se
  houver mais, `reportNotice` avisa na tela, na planilha e no PDF.
- **Leituras.** `server/school-reads.ts` confere a forma do corpo de cada leitura (a escola com
  `school.institution`, cada lista com o array). Corpo torto é `{ok:false, status: 502}`, e a página
  mostra o cartão de erro daquela parte.
- **Variáveis.** `FAMILIA_URL` (o QR e o endereço impresso do bilhete, a URL pública do Família) está
  declarada no `escola` desde o lote F e entra com o portão do serviço (criar no painel na ativação). No serviço das escolas, `ESCOLA_URL` (o link do convite),
  que entra na IaC com o portão do `escola` (`.railway/staging-gates.mjs`).
- **CSS.** As peças das telas (`escola-cols`, `escola-g2/3/4`, `escola-chip[data-tone]`,
  `escola-line`, `escola-table`, `escola-tip`, `escola-step`, `escola-pill`, `escola-tab`,
  `escola-btn[data-tone="brand"]`, `escola-btn2` etc.) ficam em `@layer components` no
  `globals.css`, só com os papéis `--sz-escola-*`. Selo sempre com texto (`Chip`).
- **Provas de navegador.** Uma por tela em `tests/<tela>-browser.mjs`, com a entrada em
  `tests/fixtures/<tela>-browser.tsx` (a casca real em `escola-frame.tsx`) e o executor
  `tests/fixtures/escola-component-browser.mjs` (CSS e fontes reais, BFF falso, captura em 1440 e
  390 px em `.cache/escola-telas/`). No fixture, `router.refresh()` só conta em
  `window.__escolaRefreshes`. Só no CI (passo "Telas da gestão do app Escola"); não rode aqui.

## O que existe (A1, 05/12/2026)

- **BFF do member-shell.** `src/server/shell.ts` chama
  `createShell({ cookieBase: 'sz_escola', audience: 'adult', app: 'escola' })`. Cookies
  `sz_escola_access`/`sz_escola_refresh` (`__Host-` em produção), separados do Família: quem também
  é pai ou mãe usa o mesmo e-mail nos dois apps, com sessões separadas.
- **Login só da equipe da escola.** `app: 'escola'` vai no login por senha e por código (J4b). O
  Auth só abre a sessão do Escola com vínculo de equipe ativo com uma escola; sem ele devolve 403
  `SCHOOL_STAFF_REQUIRED`, que o formulário mostra com o próximo passo. A renovação confere o
  vínculo de novo e encerra a sessão quando ele acaba.
- **Portão** (`src/lib/escola-session.ts`, puro): a sessão precisa ter `user.app === 'escola'`
  (o member-shell lê a claim `app` pela régua `resolveSessionApp` do core) e um vínculo de equipe
  com escola na claim `inst`. Sessão de suporte, de perfil ou do Kids nunca entra. Vale o vínculo
  de maior alcance (gestão, coordenação, professor). Sem sessão, o login; sessão recusada, a tela
  `EscolaNoAccess` com o motivo e o Sair (nunca redireciona ao login, que voltaria para cá).
  - A sessão é lida pela verificação ESTRITA (`readEscolaAccessFrom(shell.session)`, com
    `verifyAccessTokenLocally`). Nunca use o `getSession` aqui: ele aceita o token vencido, e o
    portão decidiria por claims velhas quando o proxy não renova. Access vencido vira
    `unavailable`: "Não foi possível confirmar o seu acesso agora", com Tentar de novo e Sair.
- **Login com destino.** O proxy roda com `loginNext: true`: sem sessão, o `/login` recebe a página
  pedida em `next`. As páginas mandam a própria área (`sectionGate`). O login confere o `next` em
  `src/lib/escola-next.ts` (`safeEscolaNext`: uma barra só, sem barra invertida nem caractere de
  controle, e só a raiz ou as áreas do menu) e volta para ele depois de entrar.
- **Senha.** `/senha` ("Criar ou recuperar senha") pede o código de `password_reset` e grava a
  senha nova pelas rotas do member-shell que o Família usa (`/api/auth/otp/request` e
  `/api/auth/password/reset-otp`). O login leva até lá no modo senha e no aviso de
  `PASSWORD_NOT_SET`.
- **Menu por função** (`src/lib/escola-menu.ts`, puro, fonte única do menu, do proxy e das
  páginas):
  - gestão: Visão da unidade, Turmas, Alunos e famílias, Atividades, Trilhas, Formação e o grupo
    UNIDADE (Equipe, Tablets e crachás, Contrato e vagas, Relatórios);
  - coordenação: o mesmo, menos Equipe e Contrato e vagas (tabela "Quem entra no Escola" do
    canvas);
  - professor: Turmas, Atividades, Trilhas e Formação;
  - Ajuda no pé, para todos. A primeira tela é `/unidade` (gestão e coordenação) ou `/turmas`
    (professor).
- **Casca** (`src/components/escola-shell.tsx`): o menu escuro do canvas (marca, cartão da unidade,
  áreas, pé com Ajuda, pessoa e Sair) e a área clara. O cartão da unidade lê
  `GET /institutions/space/:id/school` (E2) e some quando o serviço não responde.
- **Páginas provisórias** em `src/app/(escola)/<área>/page.tsx`: título real e uma frase do que vem
  (`EscolaPlaceholder`). Cada página chama `requireEscolaSection('<área>')`, que manda área de outra
  função para a primeira tela do papel. Desde a A3, só a Ajuda segue provisória.
- **Marca:** `<html data-sz-system="escola" data-sz-palette="blue">`, folha
  `@sistemazero/ui/system-escola.css` (papéis `--sz-escola-*` sobre a paleta, sem cor própria),
  Baloo 2 e Nunito. `public/marca/` e os favicons saem de
  `bun scripts/marca/gerar-icones.ts escola`; não edite à mão.

## Como trazer uma tela (A2/A3)

1. Troque o `EscolaPlaceholder` da área pela tela, mantendo o `requireEscolaSection`.
2. Leituras de Server Component: `shell.gateway.gatewayFetchReadonly` (não renova token). Mutações:
   um `route.ts` em `src/app/api/...` com `shell.gateway.gatewayFetch` (renova no 401). O serviço
   das escolas autoriza pelo vínculo do cabeçalho `x-auth-institutions`; a tela só esconde.
3. Rota nova de serviço só existe na borda se entrar no gateway
   (`api-gateway/src/infrastructure/config/institutions-routes.ts`).
4. Origem externa nova (imagem, fonte, quadro) entra na CSP do `next.config.ts`, com o motivo.
5. Copy do canvas, em português, sem travessão; estado sempre com texto.

## Armadilhas

- **Leituras usam `server/shell-context.ts`**: a sessão e os clientes comuns, sem os handlers e
  editores. `server/shell.ts` acrescenta as rotas à mesma instância e fica nos atalhos que usam
  `shell.routes` ou mídia. Importar o compositor em página/leitura volta a carregar Estúdio,
  Pinta, Molda e Three.js na primeira abertura. A lista de `transpilePackages`, o heap8GB do build
  e os tipos ainda cobrem os editores das aulas; não remover dependências sem conferir o CI.
- **A CSP é a da aula do Família desde a A4** (vídeo, `srcdoc`, Estúdio, Pinta, Molda). Origem
  externa nova entra no `next.config.ts` com o motivo, como no Família.
- **Sem cookie da cor.** O Escola fixa a paleta azul; o `createMemberProxy` roda sem
  `paletteCookie`.
- O e-mail do código de entrar sai com o contexto adulto do member-shell (`main`); um modelo
  próprio do Escola fica para depois.
- Testes de componente com happy-dom: compare texto e booleanos, nunca o elemento num `expect` que
  pode falhar (regra do monorepo).

## Registros

- Raiz: `dev:escola`, `build:escola`, `start:escola`, `typecheck:escola`, `test:escola`;
  `scripts/dev.ts` (`escola`, 3018).
- Railway (só staging): `.railway/staging-services/escola.json`, `.railway/variables.ts`
  (`escola`), `.railway/staging-sources.ts` (origem literal, como o Institutions) e
  `scripts/ci/railway-config.mjs` (o gate aceita atualizar build/deploy, nunca criar o serviço).
- Portão da IaC: `.railway/staging-gates.mjs`. O `railway.ts` só declara o `escola` com o id em
  `ESCOLA_SERVICE_ID`; sem ele o serviço fica fora da IaC e o plano não pede criação. O mesmo portão
  leva a `ESCOLA_URL` do `institutions` (`variables.institutions`): ela entra na lista do
  institutions só com o id.
- CI (`ci.yml`): `ESCOLA_SERVICE_ID` vem de `vars.RAILWAY_ESCOLA_SERVICE_ID`; vazia, o app fica
  fora da IaC e da onda. Com ela, entra na IaC, no mapa, no `add_escola` dos caminhos (o próprio
  pacote e as libs que o member-shell compila) e na guarda do autodeploy nativo
  (`scripts/ci/staging-native-autodeploy-guard.mjs`). O `check-plan` da jornada Kids recusa
  build, deploy e origem do `escola` no apply. Typecheck e testes entram sozinhos (todo pacote com
  os scripts `typecheck` e `test`).
- O Dockerfile passa `--app=@sistemazero/escola` ao `boot-check` do member-shell.
- Ordem de ativação do serviço: `docs/implantacao/escola/README.md` (A1) e
  `docs/ambientes-e-fluxo.md`, "App Escola".

## Testes

`bun test` (preload happy-dom em `test-setup.ts`):

- `tests/escola-menu.test.ts`: menu por função, áreas fechadas, primeira tela, área aberta e uma
  página por área.
- `tests/escola-session.test.ts`: vínculo escolhido, quem entra (app, suporte, perfil, sem
  vínculo) e a leitura estrita do access (vencido vira acesso não confirmado).
- `tests/escola-next.test.ts`: o `next` do login (o que vale e o que cai) e a página sem sessão
  mandando a própria área.
- `tests/escola-login.test.tsx`: o caminho para criar ou recuperar a senha, o aviso de
  `PASSWORD_NOT_SET`, a volta ao `next` depois de entrar e os dois passos da `/senha`.
- `tests/escola-sidebar.test.tsx`: o menu lateral da gestão, da coordenação e do professor.
- A2: `tests/gestao-rules.test.ts` (regras puras), `tests/escola-bff.test.ts` (a tabela do BFF e o
  aceite do convite, com dublês), `tests/gestao-telas-1/2/3.test.tsx` (as telas no happy-dom),
  `tests/impressos-pdf.test.ts` (o PDF e a rota do G10) e `tests/relatorio-server.test.ts` (a leitura
  do G12). Os dados de exemplo ficam em `tests/fixtures/escola-data.ts`.
- Revisão da A2: `tests/relatorio-rota.test.ts` (as recusas da rota do relatório) e
  `tests/escola-leituras.test.ts` (a forma do corpo das leituras). `impressos-pdf` ganhou o prazo
  das emissões, a falha do PDF e o bilhete sem QR; `escola-bff`, o convite conferido antes de criar
  a conta; `relatorio-server`, o cursor e o aviso; `gestao-telas-3`, baixar com `fetch` e o aviso.
- A3: `tests/professor-rules.test.ts` (as regras de `lib/teaching.ts` e as datas novas),
  `tests/professor-bff.test.ts` (as mutações do professor na tabela, com dublês),
  `tests/professor-leituras.test.ts` (as leituras do espaço, do Members e as turmas de cada função) e
  `tests/professor-telas-1/2.test.tsx` (P1 a P9 no happy-dom). Os dados de exemplo ficam em
  `tests/fixtures/professor-data.ts`.
- A4: `tests/aula-telas.test.tsx` (os endereços, o curso, a moldura e o player no happy-dom),
  `tests/aula-paginas.test.ts` (as páginas do curso e da aula chamadas como função, com a borda dublê),
  `tests/aula-rotas.test.ts` (as rotas de aula iguais às do Família) e `tests/aula-csp.test.ts` (a CSP
  e a folha gerada). Os dados de exemplo da aula ficam em `tests/fixtures/aula-data.ts`.

Contratos fora do pacote: `ui/tests/system-escola.test.ts` (a folha e o atributo),
`ui/tests/system-brand.test.ts` (marca e favicons do app), `member-shell/tests/session-app-claim.test.ts`
(a claim `app` na sessão), `member-shell/tests/proxy-login-next.test.ts` (o `next` do proxy),
`member-shell/tests/boot-check.test.ts` (o nome do app na recusa da env),
`scripts/ci/railway-config.test.ts` (Railway do staging e o portão da IaC) e
`scripts/ci/staging-native-autodeploy-guard.test.ts` (a guarda do autodeploy).
