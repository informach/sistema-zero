# Recibo: Multiplayer na escola, a sala da turma (23/12/2026)

Branch `feat/multiplayer-escola-20261223` (worktree `D:/sz-mp-pgzero-20261223`), base
`origin/staging` `d9232adf6d`, com a staging de `8311815d58` juntada. Proposta aprovada:
`docs/propostas/multiplayer-escola-2026-12-23/` (9 pranchas e os post-its de `notas.json`). Contrato
aprovado: `@sistemazero/core/multiplayer/school-rooms`.

## Decisões da dona aplicadas

- O aluno joga online só com colegas da MESMA escola e da MESMA turma (`schoolRoomAdmits`), conferido
  no serviço de salas a cada pedido, lugar e reconferência, com a turma de agora vinda do serviço das
  escolas. A sala da família nunca recebe o crachá; a sala da turma nunca recebe ninguém de fora.
- Encerram e tiram: o professor da turma (só nas turmas dele) e a coordenação (todas). A gestão só vê
  o cartão da Visão da unidade (e o registro em Relatórios, só leitura).
- Encerrar e tirar sempre com motivo (três opções; "Outro motivo" com até 200 caracteres) e com o
  registro de quem fez, o papel, a turma, a sala e a hora (`school_room_actions`, na mesma transação
  da ação). O registro entra na Auditoria do Admin (a borda grava as três escritas com `audit`) e no
  registro da turma ("Hoje" na aba e o completo em Relatórios).
- Limites da família: 3 salas por aluno e 4 pessoas por sala (os do banco do serviço de salas). A sala
  fecha quando acaba o tempo do tablet: o lugar vale até o fim da sessão do crachá e a sala da turma
  reconfere pelo autor com a sessão dele; o tablet avisa 2 minutos antes.
- O combinado "Os alunos jogam juntos online" nasce desligado; desligar encerra as salas abertas da
  turma (e, com o serviço de salas fora, a reconferência fecha em até 5 minutos).

## O que mudou, por pacote

- **core:** `multiplayer/school-rooms.ts` (o contrato aprovado, com os fios internos).
- **multiplayer:** migrations `0021_escola_salas_da_turma` (gerada: a escola e a turma da sala, o
  `school_room_actions`, `session_kind = 'school'`, `participant_audience = 'school'`, `guardian_via =
  'school_class'`) e `0022_escola_sala_da_turma_imutavel` (custom: a turma no vínculo imutável da sala).
  `SchoolHostingPolicy`, `InstitutionsSchoolPlay`, `SchoolRoomsService`, `school-api.ts`, o pedido
  sem convite (`requestInClass`), os lugares com o apelido do crachá e a reconferência com a sessão do
  crachá.
- **institutions:** migration `0044_escola_salas_de_jogo` (`classes.multiplayer_enabled`),
  `InstitutionSchoolGameRoomsService`, as rotas do espaço e a pergunta privada do serviço de salas.
- **auth:** `POST /auth/internal/school/sessions/standing` (a sessão do crachá e o tempo do tablet).
- **api-gateway:** a sala da turma para o crachá (`kidsMayAccess`), as rotas novas do Multiplayer, do
  espaço da escola (com auditoria nas ações) e a do Auth para o `institutions`.
- **member-shell:** `routes/school-multiplayer.ts`, a variante da escola das janelas do pedido e o
  fim da sessão na renovação do tablet.
- **community-kids:** o cartão "Salas da turma", `/escola/salas`, `/escola/sala/[roomId]` e o aviso
  "A escola encerrou esta sala." / "A escola tirou você desta sala.".
- **escola:** a aba "Salas de jogo · N", as janelas de encerrar e de tirar, o combinado, o cartão da
  Visão da unidade e o registro em Relatórios.

## Variáveis novas (staging; criar no painel com `pendente` antes de a lista chegar à origin)

- `multiplayer`: `MP_INSTITUTIONS_URL` (o endereço privado do `institutions`) e `MP_SCHOOL_TOKEN`.
- `institutions`: `MULTIPLAYER_SCHOOL_URL` (o endereço privado do `multiplayer`) e
  `MULTIPLAYER_SCHOOL_TOKEN` (o MESMO valor de `MP_SCHOOL_TOKEN`, 32+ caracteres).

Sem as quatro, o aluno da escola não joga (indisponível) e as rotas da equipe respondem 503.

## Provas (locais, um arquivo por vez; o resto no CI)

Negativas primeiro:

- aluno de outra turma e de outra escola recusado: `multiplayer/tests/unit/school-hosting-policy`
  (lugar e reconferência), `tests/db/school-rooms` (pedido, lista e lugar no Postgres real, no CI) e a
  borda (`api-gateway/tests/unit/school-session`, `tests/multiplayer-wss`);
- professor de outra turma não vê, não encerra e não tira; coordenação de outra escola recusada; a
  gestão não age: `institutions/tests/application/institution-school-game-rooms.service` e
  `tests/integration/school-game-rooms-routes`, `escola/tests/salas-de-jogo-bff`;
- encerrar ou tirar sem motivo recusado: core `school-rooms`, `multiplayer/tests/unit/school-api`,
  institutions (serviço e rotas), escola (BFF e a janela com o botão desligado);
- combinado desligado recusa abrir e entrar (`school-hosting-policy`, `tests/db/school-rooms`) e
  desligar encerra as salas abertas (`tests/db/school-rooms`, institutions);
- a turma da sala não muda e o registro exige motivo (gatilho e CHECK, `tests/db/school-rooms`).

Telas: `community-kids/tests/school-class-rooms` e `school-game-room`, `escola/tests/salas-de-jogo-telas`,
`member-shell/tests/school-multiplayer-bff`, `auth/tests/unit/school-access`.

## Abrir a sala pelo tablet (segunda entrega, mesma data)

Branch `feat/multiplayer-escola-abrir-20261223` (a partir da `origin/staging` `1921733f7f`).
Origem aprovada pela dona: `school-lesson-draft` em `@sistemazero/core/multiplayer/room-origin`. A
coordenação decidiu (a pedido dela, mesma origem) que a sala usa a **cópia selada** do rascunho da
aula, tirada ao abrir e presa à escola, à **turma**, à aula, ao bloco, à revisão, ao hash do
manifesto e ao perfil de quem abre.

- **core:** `SchoolLessonDraftRoomOriginSchema` (escola, turma, aula, bloco, revisão, `sourceHash` e
  perfil; o perfil é o autor e a "conta" do slot, sempre no público Kids). Nenhum outro contrato do
  Core mudou.
- **multiplayer-client:** `SchoolLessonDraftRoomRequest` (sem chave, perfil nem escola no corpo).
- **multiplayer:** migrations `0025_escola_rascunho_da_aula` (gerada: `school_lesson_id`,
  `school_block_id` e o ramo novo do `rooms_origin_shape`; o projeto salvo e a publicação passam a
  exigir a sala sem turma) e `0026_escola_rascunho_imutavel` (custom: a aula e o bloco no vínculo
  imutável). Eram 0023/0024; na junção com a MP-27, que chegou antes à staging com as suas
  0023/0024, foram regeradas pelo `db:generate` oficial depois delas (SQL da 0025 igual byte a
  byte à antiga 0023; a 0026 parte da guarda da 0024 da MP-27 e só acrescenta a aula e o bloco). `SchoolLessonDraftResolver`: pergunta a turma de agora ao serviço das escolas ANTES de
  ler qualquer byte, deriva as chaves só do perfil da sessão do crachá (o endereço dos rascunhos da
  aula; o projeto de casa nunca é lido), confere partes e bytes e compila como o projeto salvo
  (`compileSealedOrigin`). A sala guarda o projeto e as regras conferidos na memória e na cópia
  durável da retomada: nunca relê o rascunho vivo. `SchoolHostingPolicy.authorizeRoom` abre só essa
  origem para o crachá, com a turma da cópia igual à de agora; a família e a equipe nunca a usam.
- **api-gateway:** o crachá alcança `POST /multiplayer/v1/rooms` (a rota ainda exige a prova HMAC do
  member-shell).
- **member-shell:** `POST /api/escola/salas` (`createRoom`): a versão confirmada do rascunho pelo
  Members, conferida no BFF (perfil do crachá, impressão, voz gravada, extensões em construção menos o
  Multiplayer), endereços assinados só das chaves do próprio rascunho, Bearer do crachá e HMAC.
  `POST /api/escola/salas/:id/ambiente-python` (`roomPython`): o contexto `multiplayer-room` do Kids
  e do convidado, lido pela borda com o crachá (lugar, geração e a turma da sala).
- **studio:** `multiplayerRooms: 'school'` e a aba "Jogar com a turma" (sem convite; "Quem vê a
  sala" com a turma; "da sua turma, pediu agora"; recusas com a frase do aluno). O Estúdio da aula
  não tem a loja de extensões: no jogo JavaScript cujo motor abre a sala, a aba oferece "Pôr o
  Multiplayer" (texto novo, fora das pranchas: "Para jogar com a turma, este jogo precisa do
  Multiplayer.").
- **community-kids:** a aula do tablet liga a aba com o combinado da turma ligado (o nome da turma
  vem da mesma leitura do cartão "Salas da turma"); as rotas `/api/escola/salas` (POST) e
  `…/:id/ambiente-python`.

Provas (negativas primeiro): core `room-origin`; `multiplayer/tests/unit/school-lesson-draft-origin`
(fora do crachá, fora da turma, rascunho de outro aluno, projeto de casa, bloco/revisão/geração e
endereço trocados, bytes trocados; depois o que abre), `school-hosting-policy`, `tests/db/school-rooms`
(a forma da origem e a aula/bloco imutáveis no Postgres real); `member-shell/tests/school-multiplayer-open-bff`
(sem sessão/prova, rascunho alheio, nada guardado, endereço e impressão trocados, voz gravada; o que
abre; o ambiente Python com o serviço real do Members), `member-shell/tests/multiplayer-online-adapter`
(o bloco tirado do id do projeto da aula desta sessão; outro projeto não sai do tablet);
`api-gateway` (`school-session`, `multiplayer-wss`); `studio` (`OnlineRoomSection`, `ClassicDock`:
o jogo do formato antigo não ganha "Pôr o Multiplayer").

Ensaio no navegador (job `multiplayer-online-browser`, passo "Sala da turma no tablet da escola",
`studio/e2e/multiplayer-editor-online-school.spec.ts`, `MP_ONLINE_STACK_SCHOOL_LESSON=1`):

- Os três alunos (perfil da escola, crachá e tablet de verdade no Auth) entram pela **entrada real do
  tablet** no app Kids: o código do tablet, o código do crachá, "Sou eu, entrar"
  (`studio/e2e/fixtures/school-tablet-entry.ts`). Os cookies saem das respostas do app.
- A autora abre a aula pela atividade que a professora mandou, na **página real do Estúdio da aula**
  (`/escola/aula/[lessonId]?atividade=`). A aula vem depois de outra que ela não fez (trava de
  sequência): o Members só a abre porque o serviço das escolas confirma que a professora a mandou
  (o ensaio confere a pergunta). Na aba "Jogar com a turma", o modelo da aula não traz o Multiplayer;
  ela toca em "Pôr o Multiplayer", o rascunho do bloco sobe de novo pelo C1 (reservar, PUT assinado
  no armazenamento, confirmar) e ela abre a sala, que nasce da cópia selada desse rascunho.
- O colega da turma pede, a autora aprova e ele entra; o ambiente Python da sala pela rota da escola
  responde pelo lugar e pela geração; a aluna de outra turma não abre a aula (não recebeu a
  atividade), não vê a sala e é recusada ao pedir e no ambiente Python; a escola tira o colega e
  encerra a sala pelo cliente real do serviço das escolas.

O que é de verdade: Auth, borda (`gateway.config.ts`), serviço de salas (Postgres e Redis
descartáveis, kernel certificado), o build de produção do app Kids com o BFF do tablet, o **Members
real das aulas** em processo e banco próprios (`members/tests/support/serve-members-for-school-tablet.ts`:
a Jornada da escola, a aula com o bloco do Estúdio, a vaga pelas rotas reais
`/members/internal/school-access` pela borda com o HMAC `institutions`, a admissão do perfil da
escola e o escritor canônico do C1) e um **armazenamento S3 que confere a assinatura** (VersityGW
v1.12.0 fixado por digest, `multiplayer/tests/e2e/s3-storage.ts`) no lugar do bucket UGC do R2,
atrás da porta única do app Kids (HTTPS, como a staging deixou o ensaio: o certificado do ensaio é
gerado uma vez por execução e o BFF do app e o serviço de salas confiam nele por
`NODE_EXTRA_CA_CERTS`).

O que fica de mentira: o serviço das escolas (a turma de agora, a atividade da aula, a liberação da
aula e as ações da equipe, que vão ao serviço de salas pelo cliente real), o R2 (o S3 do ensaio) e o
semeio do curso direto no banco do Members (o Admin não entra no ensaio). O Turtle da escola
(`studio/e2e-runtime/python-online-kids.spec.ts`) segue com a autora na bancada do Python: ver as
decisões abaixo.

Achados que o ensaio pela página real pegou (corrigidos):

- O Estúdio da aula guarda o projeto com o id `lessonStudioProjectId(bloco, sessão)`, e o adaptador
  da escola mandava esse id como bloco: o BFF recusava toda abertura de sala pelo tablet.
  `lessonStudioBlockOf` (member-shell) tira o bloco só quando o id é desta sessão.
- "Pôr o Multiplayer" aparecia no jogo do formato antigo (2), cuja sala o servidor nunca compila
  (o compilador lê o documento do formato 3). Agora o botão só aparece no formato atual.
- A página da sala de quem entra pedia o jogo antes de ter o lugar (o serviço recusa,
  `SPACE_FORBIDDEN`) e não pedia de novo: o nome do jogo não aparecia no topo. Agora lê só com o
  lugar (`SalaDeJogo`, vale também para a sala da família).
- O ensaio antigo esperava 403 no pedido da aluna de outra turma e a fase `closed` da autora quando
  a escola encerra; o serviço responde `INVITE_INVALID` (404, a sala não existe para ela) e a
  autora vê "A sala foi encerrada." (fase `failed`, a sala acabou sem ela pedir), como na família.

Iteração do ensaio sozinho (workflow temporário, fora da branch): o passo passou na run
`51482615157` (SHA da iteração `4ca1b27a85`, o mesmo código da branch mais o workflow).

## Decisões tomadas pela recomendação (para a dona conferir)

- **"Pôr o Multiplayer" só no formato atual do Estúdio.** No jogo do formato antigo, a aba mostra a
  frase de sempre "Este motor ainda não abre a sala online." (texto já aprovado, sem texto novo),
  porque a sala dele nunca abriria. Commit próprio.
- **O Turtle da escola fica na bancada.** Para a autora do Turtle abrir pela página real da aula, o
  aluno precisaria pôr o Multiplayer num jogo Python pela aula, o que contraria duas decisões
  aprovadas ("o modelo de aula não pode vir com o Multiplayer" e "no Python sem o Multiplayer a aba
  não aparece"). A opção conservadora foi não mudar a regra da aba: o ensaio do Turtle continua
  provando o ambiente Python da sala pela rota da escola, com a autora na bancada.

## CI completo

Ref `qa/multiplayer-escola-20261223-d`, SHA `092c259e802b85b3046a0dd4e186c6a63319862d`, run
`51431807230`. Todos os jobs das partes desta entrega verdes (os quatro `typecheck`, `ci-multiplayer`
com o Postgres real, `ci-banco`, `multiplayer-online-browser`, `ci-estudio`, `ci-sandbox`, `ci-demais`,
os e2e do Kids e do Estúdio). Só o `ci-pacotes` falhou, e só no `@sistemazero/members`, em quatro
testes de outra frente (`minha-peca-extra-import` e a importação de "A Tartaruga": "Em Material do
curso, escolha o livro…"), que falham igual no CI da `origin/staging` (run `51425380746`, SHA
`6224e4c482`, job `ci-pacotes`). Os pacotes desta entrega passaram inteiros no mesmo job (core,
multiplayer, institutions, auth, api-gateway, member-shell, community-kids e escola).

### CI completo de abrir a sala pelo tablet (24/12/2026)

Ref `qa/multiplayer-escola-abrir-20261223-f`, SHA `8a4882f23a0a6811354d44f405620bfd1a7cf55d` (a branch
com a `origin/staging` `6585a80416` juntada), run `51495970189`: **todos os jobs verdes** (34 de 34; o
deploy da staging pula fora da staging). No `multiplayer-online-browser` passaram o passo "Sala da
turma no tablet da escola" (a autora pela página real da aula) e o Turtle da escola no Chromium e no
WebKit. As runs superadas (`51453230192`, `51485484105` cancelada, `51489116682`) acharam os tipos
dos testes, o ensaio da turma rodando na suíte geral do Estúdio e o tablet sem as rotas do Auth no
ensaio do Turtle, todos corrigidos. O commit deste recibo vem depois e só muda o recibo.
