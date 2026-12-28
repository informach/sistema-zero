# A 33ª sala do ensaio online recusada no WebKit (28/12/2026)

O caso da aventura do Jogo 2D Avançado em `studio/e2e/multiplayer-editor-online-modes.spec.ts` estava
com `test.skip` só no WebKit: nos runs `52182602490` e `52188786391` (job `multiplayer-online-modos`)
ele era a 33ª sala da suíte e a criação voltava `503 CAPACITY_REACHED` antes do saguão
("A sala online recusou (CAPACITY_REACHED)"). O skip saiu.

## Causa

A sala do ensaio (`multiplayer/tests/e2e/online-stack.ts`) sobe o serviço pelo `startRooms`
(`tests/helpers/rooms-app.ts`), que passava ao serviço o relógio do banco de teste
(`rig.clock.now`). Esse relógio é PARADO: `database-rig.ts` guarda `Date.now()` uma vez e só muda
com `rig.clock.set`, como os testes de integração precisam.

A varredura das origens guardadas (`SavedProjectArtifacts.retainOnly`, a cada 30 s no
`composition-root.ts`) solta a origem sem sala aberta quando `now - storedAt >= 2 min`. Com o `now`
parado, a diferença é sempre zero: nenhuma origem saía, nem a das salas já encerradas. O teto é de
32 origens (`SAVED_PROJECT_ARTIFACT_LIMITS.maxEntries`), e cada caso da suíte abre a sala com uma
origem nova (a chave tem o perfil de quem abre, e cada caso tem a sua dupla). A 33ª reserva voltava
`null` e o resolvedor recusava com `CAPACITY_REACHED` (`saved-project.resolver.ts`).

Evidência:

- Os dois runs: 32 casos abriram sala (os 32 passaram no `52188786391`; no `52182602490` dois
  falharam depois do saguão, com a sala aberta) e a 33ª criação foi recusada, nos dois na mesma
  posição. Com o Firefox sem pular o WebGL (xvfb), a suíte tem 11 salas por navegador; o WebKit
  roda por último, então a aventura do WebKit é sempre a 33ª.
- As outras causas de `CAPACITY_REACHED` na criação ficam de fora pela conta: o teto global
  provisório é de 21 salas abertas e o de lugares do nó é de 32 abertas (`capacity-policy.ts`);
  como todo caso encerra a sala, a contagem de abertas nunca passou de uma ou duas. Se as salas
  ficassem abertas, a recusa viria na 22ª, não na 33ª. O pool de kernels só abre na partida, depois
  do saguão. A memória do nó não é uma contagem e não cairia sempre na mesma posição.
- O serviço não imprimia registro nenhum no ensaio (`log` padrão vazio), então a recusa não tinha
  linha no job. Agora o ensaio imprime `capacity.refused`, `rooms.artifact_sweep_failed` e
  `origin.saved_project_unavailable`.

Não é defeito do serviço em produção: lá o `now` é o relógio do processo e a varredura solta as
origens das salas encerradas (`saved-project-origin.test.ts::as regras ficam só enquanto alguma sala
aberta usa a origem` e `::com o teto de entradas cheio...`). O teto de 32 continua o de produção.

## Correção

- `startRooms` aceita `clock` (o padrão segue o relógio parado do banco, para os testes que
  adiantam o tempo à mão).
- `online-stack.ts` passa `clock: () => new Date()`: o ensaio roda em tempo real por dezenas de
  minutos, como a produção. Isso vale para todos os ensaios que usam o `online-stack.ts` (modos,
  telas da criança, escola, dispositivos).
- O `test.skip` do WebKit saiu do caso da aventura.
- `packages/multiplayer/CLAUDE.md` registra a armadilha.

## Antes e depois

- Antes: runs `52182602490` e `52188786391`, aventura do WebKit recusada com `CAPACITY_REACHED`;
  run `52195368973`, aventura do WebKit pulada.
- Depois: `multiplayer-online-modos` com 33 de 33 casos verdes, a aventura do WebKit inclusive, em
  quatro CI completos: `qa/multiplayer-webkit-cap-20261228-a` (`bdfe363a1a`, run `52218071256`,
  aventura do WebKit em 29,6 s), `-b` (`8174d9aed8`, run `52222381100`), `-c` (`93a9153db5`, run
  `52230012409`, 27,4 s) e `-d` (`a1f1a76d5d`, run `52243985568`, 27,4 s). Nenhum `capacity.refused` no registro. Os outros
  ensaios do `online-stack.ts` com o relógio de verdade também passaram nos runs `-c` e `-d`:
  `multiplayer-online-browser` (telas da criança, escola e salas Python) e
  `multiplayer-dispositivos`.

## Runs

- `-a`: o `multiplayer-online-modos` passou; `community-kids-e2e`, `typecheck-2` e
  `multiplayer-dispositivos` reprovaram no erro de tipo de
  `docs/aulas-interativas-tecnico/qa/falas-explorador/7-o-foguete-na-mesa-3d.ts`, o mesmo do
  `community-kids-e2e` da origin/staging `4cc0a99881` (run `52216490329`), corrigido na staging em
  `ded42764a1`. Cancelado e juntada a staging.
- `-b`: `ci-demais` reprovou em `faixa-explorador-cena-viva.test.ts` (aulas do Explorador, fora do
  Multiplayer) e `multiplayer-online-browser` num caso do laboratório local do Raylib 3D no Firefox
  ("too much recursion" ao ler as regras do Python, sem a sala do ensaio). Juntada a staging de novo.
- `-c`: `ci-pacotes` reprovou num teste do community-kids (`a página do convite da sala > as outras
  recusas usam a mesma janela`, o mesmo instável do recibo da MP-35) e passou refeito sozinho;
  `ci-demais` reprovou no mesmo teste do Explorador, igual na origin/staging `af864795c1` (run
  `52232359870`), corrigido na staging em `757cc679bd`. Juntada a staging de novo.
- `-d` (`a1f1a76d5d`, run `52243985568`): todos os jobs verdes, inclusive
  `multiplayer-online-modos` (33 de 33, aventura do WebKit em 27,4 s), `multiplayer-online-browser`,
  `multiplayer-dispositivos`, `ci-multiplayer`, `ci-banco`, `ci-pacotes` e os quatro `typecheck`,
  menos o `ci-demais`, que reprovou em `scripts/ci`: `CI and deployment budgets preserve individual
  proofs and other job deadlines` espera 45 min para o `ci-banco`, e a staging subiu para 60 em
  `7ba760e548` sem o teste. A mesma falha está na origin/staging `42cd088ad0` (run `52248684917`,
  job `ci-demais`). Com ela, o agregador `ci` fica vermelho; nenhum arquivo desta correção está em
  `.github` ou `scripts/ci`.
