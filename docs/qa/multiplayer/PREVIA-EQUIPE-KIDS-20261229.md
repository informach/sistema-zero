# A prévia da equipe no Kids: o editor e a sala decidem igual (29/12/2026)

Trata os defeitos 1 e 2 do [aceite na staging de 29/12](MP-22-ACEITE-STAGING-20261229.md)
(seção "Defeitos e divergências achados"). Nenhuma caixa da matriz foi marcada: o aceite pela tela
vem depois do deploy.

## O defeito e a causa

- A borda HTTP do Members (`resolveStudioFreeActor` → `resolveKidsStaffPreviewActor`) admite como
  prévia da equipe a conta da equipe e um perfil da PRÓPRIA conta (o Kids obriga a escolher um
  perfil; regra de 20/10/2026 no `CLAUDE.md` do members). A sala do Multiplayer
  (`MultiplayerHostingService`) pulava a conferência das extensões para todo ator `privileged`; o
  editor (`FreeStudioAccessService`) só dava o catálogo inteiro com `userId === accountId`, o que no
  Kids nunca acontece.
- Histórico (`git log -S`): o `userId === accountId` entrou em `83bffdb85d` (10/12/2026, "normaliza
  estudo da equipe"). O plano daquele dia (`docs/superpowers/plans/2026-12-10-perfis-ferramentas.md`,
  "Conta da equipe") decidiu que, na área de estudo, o papel de equipe não amplia o catálogo do
  perfil; o mesmo commit fez o `learnerToolsForSession` recusar `all` na sessão de estudante e o
  `canShowPythonCreation` ignorar o papel. O comentário do serviço e a sala ficaram com a regra de
  20/10 ("a prévia da equipe tem todas as ferramentas"). Daí os dois defeitos.

## O que já estava na staging quando juntei

Enquanto esta correção era feita, entrou na `staging` o commit `72a7e5923a` ("Staging: conferir a
prévia da equipe no Estúdio..."), de outra frente, que corrige o editor **só na staging**: o
`FreeStudioAccessService` recebe as provas do Auth (`activeTeam`, `ownsProfile`, `standing`) e dá o
catálogo inteiro ao perfil da própria conta da equipe; o `free-options` marca `teamPreview: true`
(campo novo no Core, `StudioFreeOptionsSchema`); o Kids monta as ferramentas do Estúdio com
`catalog: 'all'` (`studioToolsForSession`, `server/studio-preview.ts`) e o `/estudio` liga a
galeria e o laboratório "Quatro jogadores" por elas. A minha primeira versão (`qa/previa-equipe-a`,
`4ed309c8c0`) fazia o mesmo por outro caminho (`/gamification/me`) e em todos os ambientes; para não
ter duas regras, ela foi descartada e esta versão só completa o que faltava, em cima da de lá.

## O que esta entrega acrescenta

1. **A sala usa a resposta do editor para o catálogo** (`multiplayer-hosting.service.ts`). Em vez de
   pular a conferência das extensões para todo `privileged`, a sala recusa `extension_locked` sempre
   que o editor respondeu com os blocos conquistados e o projeto usa uma extensão que eles não
   liberam. Só `blocks: null`, a prévia que o PRÓPRIO editor deu, abre o catálogo inteiro. É a
   mesma decisão nas duas pontas por construção: na staging, com as provas do Auth, os dois abrem;
   fora dela (sem a prévia no editor), os dois seguem a faixa e as conquistas do perfil.
2. **Python no "Novo projeto" da prévia.** O `/estudio` passava `canShowPythonCreation`, que ignora o
   papel desde 10/12: mesmo com o `free-options` liberando Python, o botão não aparecia.
   `canShowPythonCreationForTools` (member-shell) oferece Python com `catalog: 'all'` e, para quem
   aprende, pela conquista.
3. **O Estúdio do jogo (Arquipélago)** (`api/arquipelago/ferramentas/estudio`) usava as ferramentas
   do perfil no portão: o menu dizia "pronto" (pelas do Estúdio) e a rota respondia "indisponível"
   à equipe sem conquistas. Agora usa as mesmas ferramentas do Estúdio da sessão que o `/estudio`
   (portão, exemplos, Python); Zappy e voz seguem as do perfil.
4. **A gravação selada não leva a prévia no suporte.** O member-shell mandava `privileged` pelo papel
   da sessão, também no suporte de escrita (que leva o papel do ALVO); na staging, com as provas do
   Auth, o suporte gravaria como a prévia da equipe. Agora o `privileged` sai do envelope em toda
   sessão de suporte (`authorizePintaActor` devolve `support`).

## Por que não abre brecha

- Nada vem do navegador: a borda lê só os cabeçalhos que o gateway injeta depois de verificar o JWT
  (todo `x-auth-*` de entrada é removido; o papel é o da conta dona do perfil, assinado pelo Auth
  depois de conferir que o perfil é dela). Na staging, o editor ainda confere no Auth, a cada
  pedido, o papel atual, a titularidade do perfil e a situação (`72a7e5923a`).
- A mudança da sala só **fecha**: ela passa a recusar o que o editor recusa; nunca abre nada novo.
- `canShowPythonCreationForTools` só abre com `catalog: 'all'`, que no Kids só existe depois da prova
  do Members (`teamPreview` do `free-options`) e numa sessão de equipe ativa, sem `act`, de
  estudante. O papel sozinho nunca abre.
- O suporte (leitura ou escrita), o tablet e o app da Escola e o computador nunca são a prévia
  (borda); a gravação selada agora também não a leva no suporte.
- A criança comum não ganha nada: o editor segue produto, faixa e conquistas, a sala recusa a
  extensão que ela ainda vai ganhar e o Kids mantém `earned`. A extensão Multiplayer continua
  travada para os outros e a galeria de exemplos continua só da equipe.

## Testes (cada arquivo rodado sozinho; primeiro antes, depois com a correção)

| Arquivo | Antes | Depois |
| --- | --- | --- |
| `members/tests/unit/kids-team-preview-studio.test.ts` (novo: borda, editor e sala juntos) | base `6e7fd2fa9c`: 2 falhas (editor recusava a prévia; sala abria o que o editor recusava). `origin/staging`: 1 falha (a sala) | 6/6 |
| `members/tests/unit/multiplayer-hosting.test.ts` | 1 falha (a sala abria extensão não conquistada ao perfil da equipe sem a prévia no editor) | 34/34 |
| `community-kids/tests/fixtures/arquipelago-tool-access.ts` (por `arquipelago-tool-access.test.ts`) | 1 falha (sem exemplos nem Python para a equipe no Estúdio do jogo) | 4/4 |
| `member-shell/tests/studio-sealed-writes.test.ts` | 1 falha (suporte de escrita levava `privileged`) | 8/8 |
| `member-shell/tests/studio-unlocks.test.ts` | arquivo falha (função nova não existia) | 32/32 |

No `multiplayer-hosting.test.ts`, o dublê do editor passou a devolver `blocks: null` quando o caso
pede (antes `null` virava `[]`), e o caso "a prévia da equipe abre com o catálogo inteiro" usa a
resposta real do editor para a conta da equipe (`blocks: null`). Vizinhos rodados sem mudança:
`studio-free-runtime` (unidade e integração), `kids-staff-profile-preview`,
`multiplayer-s2s-contract`, `hosting-rights`, `multiplayer-play-people`, `studio-hosted-play`,
`learner-tools` e `studio-preview` (Kids).

## Deploy (não feito aqui)

- **members**: a regra da sala.
- **community-kids**: Python e o Estúdio do jogo.
- **familia** e **escola** (e o community-kids): a gravação selada do member-shell sem `privileged`
  no suporte.
- O `72a7e5923a` da outra frente também pede members, community-kids e o Core (só tipo) no deploy.
- Sem migration, sem variável nova, sem mudança no Core nesta entrega.

## Decisões tomadas pela recomendação

1. **Ficar com a correção que já estava na staging (`72a7e5923a`)** e descartar a minha primeira
   versão (`qa/previa-equipe-a`), que fazia o mesmo por outro caminho e também em produção: duas
   regras para a mesma prévia seriam o defeito de novo. Consequência: a prévia no perfil da própria
   conta vale **só na staging**; em produção a equipe no Kids segue a faixa do perfil (a decisão de
   10/12), agora com a sala decidindo igual ao editor.
2. **A sala segue o editor também para a conta adulta da equipe no Família**: ela passa a recusar
   `extension_locked` ao que o editor dela recusa (antes abria tudo pelo papel).
3. **O Estúdio do jogo no Arquipélago** recebe a mesma prévia do `/estudio` (era a mesma divergência
   numa segunda porta).
4. **A gravação selada perde a prévia em toda sessão de suporte**, no Kids, no Família e no Escola.
