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

## Não feito, e por quê

1. **Abrir a sala pelo tablet ("Jogar com a turma" no Estúdio).** O tablet da escola não tem o
   "Guardado na sua conta": o jogo do aluno é o rascunho da aula (`lesson-studio`, outro formato e
   outro armazenamento), e o projeto de casa não pode ir para a escola. A sala precisa de uma origem
   nova no Core (`@sistemazero/core/multiplayer/room-origin`, um tipo `school-lesson-draft` com a aula,
   o bloco, a revisão e o hash do manifesto, lido pelo serviço como a cópia selada) e no protocolo do
   BFF (`multiplayer-client/room-protocol`). É contrato novo além do `school-rooms` aprovado: parou
   aqui, à espera da aprovação da dona. O resto já está pronto para ela (a turma e o apelido gravados
   pela decisão da regra, `authorizeRoom` recusando até lá, a borda sem `POST /multiplayer/v1/rooms`
   para o crachá).
2. **O ensaio no navegador (job `multiplayer-online-browser`).** Sem a origem acima não existe sala
   da turma pelo caminho de produção: "um abre" depende da aprovação. O ensaio entra junto com ela.

## CI completo

Ref `qa/multiplayer-escola-20261223-d`, SHA `092c259e802b85b3046a0dd4e186c6a63319862d`, run
`51431807230`. Todos os jobs das partes desta entrega verdes (os quatro `typecheck`, `ci-multiplayer`
com o Postgres real, `ci-banco`, `multiplayer-online-browser`, `ci-estudio`, `ci-sandbox`, `ci-demais`,
os e2e do Kids e do Estúdio). Só o `ci-pacotes` falhou, e só no `@sistemazero/members`, em quatro
testes de outra frente (`minha-peca-extra-import` e a importação de "A Tartaruga": "Em Material do
curso, escolha o livro…"), que falham igual no CI da `origin/staging` (run `51425380746`, SHA
`6224e4c482`, job `ci-pacotes`). Os pacotes desta entrega passaram inteiros no mesmo job (core,
multiplayer, institutions, auth, api-gateway, member-shell, community-kids e escola).
