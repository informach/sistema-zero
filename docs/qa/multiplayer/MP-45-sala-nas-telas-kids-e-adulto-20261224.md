# MP-45: a sala de jogo nas telas Kids e adulto, 24/12/2026

Segue a MP-45 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md),
a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
e a proposta aprovada pela dona em 23/12/2026 (`docs/propostas/multiplayer-mp45-48-2026-12-23/`,
pranchas `Kids-*` e `Convidado-*`, com os post-its de `notas.json`).

- **Onde (fechamento):** worktree `D:/sz-mp-mp56-20261224`, branch
  `feat/multiplayer-mp45-48-fechar-20261224`, base `origin/staging` `bdac6e7a47`, com a
  `origin/staging` juntada por merge três vezes (`0f1f812b4b`, `c47bbbcde0` e `520690e9e0`, este
  já com a MP-49 e a MP-50 na staging).
- **CI completo:** ver "CI" no fim.
- **Core:** nenhuma mudança nesta entrega. **Migration:** nenhuma. **Variável nova:** nenhuma. As telas
  continuam atrás de `MULTIPLAYER_FAMILY_CONTROLS` (desligada na staging; não foi ligada).

## O que já estava na staging (lotes de 23/12/2026, sem recibo até aqui)

Commits (todos na `origin/staging`): `e71d293cb2` (lote A: cancelar o pedido, reações e a sessão
Kids na sala), `2595fdba88` (lote B: a aba "Jogar junto" do Estúdio), `46500ce69e` (as rotas novas
na tabela do roteador), `d638e8d021` (lote C: o convite `/sala` e a sala `/sala/[id]`),
`ab12e51df9` (lote D: o convidado, ver a MP-46), `34a44ffc8d` (tipos), `c5526787a2` (guias),
`af54d6af0a` (ensaio da criança e do convidado pelo app Kids), `c478f56405` e `0dfe523aac` (o jogo
Python da sala na página de quem entra e o ensaio), `2c1471c29c` (os ensaios também no WebKit),
`deb91d1bf4` (guia do ensaio) e `572b596083` (os controles da sala não mudam de lugar quando alguém
sai durante o clique). A correção do formato 2 (a sala do jogo JavaScript que a criança guarda) está
no [recibo próprio](FORMATO-2-SALA-20261224.md).

- **Aba "Jogar junto" do Estúdio** (prancha `Kids-JogarJunto`): `OnlineRoomSection` com
  `variant="child"` (`studio/.../editorHost/playTogetherCopy.ts`), só com a chave "Abrir salas com
  os jogos que criou" (`community-kids/src/server/multiplayer-kids.ts`). Convite como link
  (`/sala#<código>`, o código depois do `#`), sem o código da sala da equipe; pedidos com "da sua
  família"; "Na sala" com número, forma e cor (`PlayerSeal`) e "Tirar da sala".
- **Convite `/sala`** (pranchas `Kids-Convite` e `Kids-Convite-recusado`): lê o `#`, guarda o
  código só nesta aba e tira do endereço; prazo sem dizer de quem é a sala; "Pedir para entrar" com
  as janelas aprovadas ("quem abriu a sala"); recusas com as frases da nota; sem login, entrar com a
  conta ou como convidado. Pública só no caminho exato (`publicExactPaths`).
- **Sala `/sala/[id]`** (pranchas `Kids-Sala`, `Kids-Partida`, `Kids-Partida-conexao`,
  `Kids-Partida-tempo`, `Kids-Denunciar`, `Kids-Sair`, `Kids-Sala-fechou`):
  `components/kids/multiplayer/sala-de-jogo.tsx`, com o jogo vindo DA SALA
  (`@sistemazero/studio/multiplayer-room`). Ajuda, sair, denunciar e as seis reações (uma a cada
  2 s) ficam fora do jogo; "Mostrar as reações dos outros"; conexão caiu (lugar guardado 1 min);
  tempo do dia (aviso 2 min antes; só a criança sai); "Encerrar e sair" para quem abriu; "A sala
  fechou" e "Você não está mais nesta sala." sem dizer quem tirou nem por quê.
- **Python na sala de quem entra:** o contexto `multiplayer-room` (Core aprovado em 23/12), a rota
  `…/salas/:id/ambiente-python` (Kids e convidado) e o Members autorizando só rodar e pausar.

## O que esta entrega acrescentou: a sala a partir do player (`/jogar`)

O lançador da MP-50 (já na staging) leva a cópia exportada ao `/jogar/<id>` oficial, e o player
ainda tocava o jogo só com o runtime que para em `mp.*`. A cópia exportada não muda. Agora o autor abre a sala do jogo publicado pela própria
página do jogo, nos dois públicos, usando a origem `publication` e a revisão retida da MP-27 e a
regra de hospedagem da MP-26 (nada refeito):

- `d066ffb3f0` (Estúdio): `OnlineRoomPanel` é a tela da sala sem o editor (a
  `OnlineRoomSection` passa a montá-la, sem mudar o comportamento);
  `@sistemazero/studio/multiplayer-room` ganhou `createRoomHost` (a sessão de quem abre, com o
  "projeto" fixo na publicação) e `PublicationRoomSection` (a aba "Jogar junto" com a frase da
  versão do Mural). O ambiente Python da sala é o mesmo de quem entra (`roomHost.ts`).
- `c0df3d03e8` (member-shell): o adaptador da sala aceita `publication: { playId }` e manda só
  `{ origin: { kind: 'publication', playId } }` (outro "projeto" é recusado sem rede);
  `viewerAuthorsPublication` confere o autor pelo MESMO recibo de propriedade que o BFF usa ao abrir
  a sala (`readStudioPublicationOwner`); `SalaDoJogoPublicado` é a página; o `PublicPlayer` mostra
  "Jogar junto" só quando a página passou o endereço da sala E o jogo tem o Multiplayer.
- `5606d427fd` (Kids e Família):
  - Kids: `/jogar/<id>` mostra "Jogar junto" à criança AUTORA, na própria sessão, com a chave
    "Abrir salas com os jogos que criou" (`server/multiplayer-publication.ts`, a mesma regra da aba
    do Estúdio); `/jogar/<id>/sala` é a sala, com o convite para `/sala#` do próprio app e o tempo
    do dia contando (`UsageChrome`). Quem não é a autora volta para o jogo.
  - Família: o adulto AUTOR, na própria sessão (`learningDeliveryActor` = conta adulta), com o
    convite para a página do convite do Kids deste ambiente (`KIDS_COMMUNITY_URL`, que já existe);
    sem ela, nada aparece. As rotas `…/salas/:id/participantes` e `…/salas/:id/ambiente-python`
    entraram no BFF do Família (atalhos das rotas do member-shell que o Kids já usa).
  - Tudo atrás de `MULTIPLAYER_FAMILY_CONTROLS`. Quem decide se a sala abre é o servidor: o BFF
    (só o autor, revisão ativa presa no Worker) e o serviço de salas (regra de hospedagem de agora,
    chaves dos responsáveis, limite do dia, três salas por autor).
- `e81ed9e476` (ensaio): o Axe passa no convite sem login, na entrada do convidado, na sala de espera
  e na partida da criança (`studio/e2e/multiplayer-editor-online-kids.spec.ts`; barram as violações
  sérias e críticas; o quadro do jogo fica de fora).
- `929cd92c53` (achado do Axe no CI, run 51567085623): o "Denunciar" da partida estava abaixo do
  contraste mínimo (`color-contrast`), porque a tela usava o vermelho do tema do criador. As pranchas
  aprovadas usam o vermelho de estado da paleta (`--sz-estado-erro`, `#b42f27`): o "Denunciar", o
  botão de perigo das janelas da sala e os erros da entrada do convidado passaram a usá-lo.
- `994ea29507` (MP-46), `e1462eea52` (MP-48) e `60f8c534b7` (guias do Estúdio, do Kids e do
  Família) completam a rodada.

## O plano, item por item

| O plano pede | Onde está a prova | Situação |
| --- | --- | --- |
| E2E: convidado autorizado abre a sala do jogo de OUTRO autor, com o autor offline | — | **Não feito, por decisão já registrada.** A proposta aprovada só abre salas "com os jogos que criou" (nota de `Kids-JogarJunto`) e a MP-27 abre a sala da publicação só para o autor. "Outra pessoa hospeda com o autor ausente" existe pela vez de anfitrião: quando quem abriu sai, a vez passa (ETAPA-5-3c2, 5.5a; a MP-47 prova a vez passando quando o responsável tira a criança anfitriã, `multiplayer/tests/integration/guardian-remove-host.test.ts`). Abrir a sala do jogo de outra pessoa precisa de decisão dela. |
| Estados, quatro lugares com número/ícone/cor, copiar convite, prontidão, mínimo de jogadores, iniciar | `sala-de-jogo.tsx`, `OnlineRoomPanel.tsx`; mínimo no servidor (`room-authority.ts`, `NOT_ENOUGH_PLAYERS`); `OnlineRoomSection.test.tsx`, `PublicationRoomSection.test.tsx`, `multiplayer-convite-da-sala.test.tsx`; ensaio `multiplayer-editor-online-kids.spec.ts` (Chromium e WebKit) | Feito |
| Confirmação de saída | "Sair da sala?" / "Encerrar e sair" na sala de quem entra (prancha `Kids-Sair`) | Feito na sala; na aba "Jogar junto" a prancha aprovada não tem confirmação no "Encerrar a sala" (seguida à risca) |
| Erro acionável | recusas com frase própria (`playTogetherCopy.ts`, `panelCopy.ts`, `convite-api.ts`) | Feito |
| Entrada em rodada só na janela segura | `safeJoinWindowTicks` (Core) e `room-authority.ts` | Feito (servidor) |
| Limite do autor orienta sem revelar outras famílias | `AUTHOR_ROOM_LIMIT`, `HOST_ROOM_LIMIT`, `PLAYER_LIMIT` com frase sem dado de ninguém | Feito |
| Autor/responsável vê as próprias salas | Kids: a aba; Família: "Salas de jogo de Ana" (MP-47) | Feito |
| Sem assistir como quinto | nenhum lugar de assistir (nota de `Kids-Sala`); quinto recusado (`PLAYER_LIMIT`) | Feito |
| Sair/ajuda/denunciar/silenciar fora do canvas, teclado, toque, foco visível, 44 px, menos movimento | `sala-de-jogo.tsx` e `sala-pecas.tsx` (`min-h-11`, `focus-visible`, `motion-reduce`); "silenciar" = "Mostrar as reações dos outros" (só para quem desligou) | Feito |
| Tempo diário avisa e tira só a criança | evento `sz:usage-tempo` da `UsageGuard`; prancha `Kids-Partida-tempo` | Feito |
| Reconexão explica a recuperação; gamepad/teclado/toque continuam | prancha `Kids-Partida-conexao`; ensaio move o personagem pelo teclado; a tela do jogo é a mesma prévia do Estúdio | Feito |
| A11y automatizada | Axe no ensaio (esta entrega) e no simulador (`multiplayer-simulator.spec.ts`) | Feito (Kids e convidado) |
| Avaliação manual com teclado, leitor de tela e toque | — | **Depende dela** (pessoa com leitor de tela e tablet) |
| Sala cheia, consentimento, direito vencido, aba suspensa | sala cheia: `PLAYER_LIMIT` (frase da nota); consentimento: chaves dos responsáveis (`PARENT_PERMISSION_REQUIRED`); direito vencido: MP-25/26 (`ACCESS_ENDED`, `STUDIO_PLAY_DORMANT`); aba suspensa: o lugar fica 1 min (prancha da conexão) | Feito nos testes; aba suspensa num aparelho real **depende dela** |
| Dois dispositivos em redes diferentes | — | **Depende dela** (dois aparelhos fora da mesma rede, na staging) |
| Interface "nos players Kids e adulto" | esta entrega (`/jogar/<id>/sala`) | Feito para o AUTOR (ver limites) |

## Testes desta entrega (um arquivo por vez, sandbox desligado, Bun 1.3.11)

Negativos primeiro:

| Arquivo | Resultado |
| --- | --- |
| `studio/src/official-extensions/multiplayer/roomPlayer/PublicationRoomSection.test.tsx` (novo): recusa do servidor sem entrar; chave do responsável desligada; a sala criada só pela publicação recebe quem abriu; texto da aba com a versão do Mural | 4 aprovados |
| `studio/src/official-extensions/multiplayer/editorHost/OnlineRoomSection.test.tsx` (depois da separação do painel) | 8 aprovados |
| `studio/src/components/layout/ClassicDock.test.tsx` | 36 aprovados (na primeira rodada local, 35 e 1 falha sem mensagem; a segunda passou inteira) |
| `member-shell/tests/multiplayer-online-adapter.test.ts` (outro "projeto" não sai da página; só a origem `publication`) | 10 aprovados |
| `member-shell/tests/multiplayer-publication-viewer.test.ts` (novo: sem sessão nada é lido; outra pessoa, sem recibo ou recibo ilegível não mostram; o autor vê) | 3 aprovados |
| `community-kids/tests/multiplayer-jogo-publicado.test.ts` (novo: chave da família desligada, suporte, leitura, sem a chave dos responsáveis, Members fora, jogo de outra criança; a autora vê) | 4 aprovados |
| `community-kids/tests/public-player.test.tsx` (3 casos novos: sem endereço, jogo sem Multiplayer, autora) | 18 aprovados |
| `community-kids/tests/school-game-room.test.tsx` | 6 aprovados |
| `familia/tests/multiplayer-jogo-publicado.test.ts` (novo: chave desligada ou sem o Kids, sem sessão, suporte, perfil dentro da conta, jogo de outra pessoa; o adulto autor vê) | 3 aprovados |
| `studio/e2e/multiplayer-editor-online-kids.spec.ts` (Axe) | só no CI (`multiplayer-online-browser`) |

Biome nos arquivos mexidos. Typecheck dos pacotes grandes (Estúdio, member-shell, Kids, Família) só no
CI.

## Decisões tomadas pela recomendação

1. **A sala a partir do player só para o autor**, pela regra que já está na staging (MP-27) e pela
   nota aprovada ("com os jogos que criou"). Quem joga o jogo de outra pessoa continua entrando pelo
   convite.
2. **A tela da sala do player é a da aba "Jogar junto"**, sem tela nova: a mesma sessão, os mesmos
   textos aprovados. A página dela tem só o "Voltar ao jogo" (frase já aprovada na prancha
   `Kids-Denunciar`).
3. **Frase nova (uma só):** `intro.published`, "Abra uma sala com este jogo e chame até 3 pessoas.
   Cada uma joga no próprio aparelho. A sala usa a versão do jogo que está no Mural." É a frase
   aprovada da aba, com a última frase trocada: a sala do player usa a versão publicada, não a
   última salva no editor.
4. **O botão "Jogar junto" no player** usa o nome aprovado da aba e só aparece no jogo com o
   Multiplayer. Na criança, com a mesma chave dos responsáveis da aba do Estúdio.
5. **No Família, o convite leva à página do convite do Kids** (`KIDS_COMMUNITY_URL`): é lá que a
   criança e o convidado entram. Sem o endereço do Kids, o botão não aparece (nunca um link
   quebrado).
6. **Core intacto**; o editor continua sem importar o índice `@sistemazero/core/multiplayer`.
7. **A11y automática no ensaio do Kids**, com a régua do simulador (sérias e críticas barram).

## O que fica de mentira nos ensaios

- O ensaio do Kids sobe Auth, borda, serviço de salas e o build de produção do Kids de verdade; de
  mentira só o direito do editor, as chaves dos pais e o tempo do dia (`tests/e2e/kids-family.ts`).
- A sala a partir do player não tem ensaio no navegador: o ensaio não sobe o Worker de publicações
  do studio-runtime. O pino da revisão e a criação pela origem `publication` estão provados no BFF
  (`member-shell/tests/multiplayer-publication-room.test.ts`, com o Worker de verdade em memória,
  MP-27) e a tela nos testes de componente acima.

## Limites e o que depende dela

- **Avaliação manual** (teclado, leitor de tela, toque), **aba suspensa num aparelho real** e **dois
  aparelhos em redes diferentes**: precisam de alguém com os aparelhos e de uma conta de teste na
  staging com o Multiplayer ligado para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`), que segue
  desligado.
- **Adulto entrando na sala de outra pessoa:** o Família não tem página de convite para o adulto
  (as pranchas aprovadas só têm a da criança e a do convidado). O adulto autor abre a sala pelo
  player; o adulto que quer jogar na sala de outro ainda não tem tela.
- **Abrir a sala do jogo de outra pessoa** (o E2E do plano): decisão dela.
- **Ensaio no navegador da sala a partir do player:** precisa do Worker de publicações no ensaio.

A caixa da MP-45 na matriz fica aberta por esses itens.

## CI

Run completo [51585597997](https://github.com/informach/sistema-zero/actions/runs/51585597997) na ref
`qa/multiplayer-mp45-48-20261224-f`, SHA `9507b75a7563da59656fee16e229813d340db56a` (todo o código
desta entrega e os recibos, com a `origin/staging` `e633732370` juntada): **verde na primeira
tentativa**, 34 jobs aprovados e o `deploy-staging` pulado fora da staging. No
`multiplayer-online-browser`, o ensaio da criança e do convidado pelo app Kids (com o Axe e as
chamadas diretas do convidado) passou no Chromium e no WebKit, e o das telas do responsável e do
Admin também; os quatro runners de tipos verdes; `ci-multiplayer` com o teste novo de muitas salas.

Rodadas anteriores, superadas:

- `-a` (run 51563477818) e `-b` (run 51563751611), canceladas: o `-b` mostrou o formato da página
  da sala (Biome), corrigido; os tipos passaram nos quatro runners.
- `-c` (run 51567085623, `c47bbbcde0`): o Axe achou o contraste do "Denunciar" (`929cd92c53`).
- `-d` (run 51572642039, `929cd92c53`): o Axe passou no Chromium; no WebKit, a análise antes do
  balão da reação deixava o balão sumir (3 s) da tela do convidado; a análise foi para depois
  (`66d3c48097`). Os outros jobs do `-d` passaram.
- `-e` (run 51582677060, `520690e9e0`, com a `origin/staging` que já trazia `f72c2f3f99`): reprovou os quatro runners de tipos, `ci-demais`, `arquipelago`, `ci-banco`,
  `ci-pacotes`, `community-kids-e2e` e a compilação do Kids do ensaio, todos nos arquivos novos do
  Explorador em `core/src/activity-games` (`aula-exp-ano.ts`, `x2-aulas.ts`, `x3-aulas.ts`,
  `catalog-explorador-ano.ts`), que chegaram pela staging em `f72c2f3f99` e foram consertados na
  própria staging depois (`6e062c0473`). Nada disso é desta entrega; o run foi cancelado.

Última rodada, com a `origin/staging` `381f142f3a` juntada (`90d97f6fee`): run
[51594102082](https://github.com/informach/sistema-zero/actions/runs/51594102082), ref
`qa/multiplayer-mp45-48-20261224-g`. Os jobs desta entrega passaram de novo (os quatro runners de
tipos, `ci-estudio`, `ci-multiplayer`, `multiplayer-online-browser` com o ensaio do Kids no Chromium
e no WebKit e as telas do responsável e do Admin, os e2e do Estúdio e do Kids). Reprovaram só jobs
com arquivos de outras frentes que chegaram pela staging, nenhum tocado por esta branch (o
`git diff origin/staging...HEAD` não passa por eles):

- `ci-demais` (Biome): o formato de três `docs/aulas-interativas/faisca/criacao-de-jogos/*/publicacao-staging.json`
  (vindos de `6a12be5985` e `5d629fcd8c`); `bunx biome check` no arquivo da staging reprova igual.
- `ci-pacotes`: `familia/tests/profile-canonical-editor.test.tsx` procura a frase "aba Limites, na
  seção Autorizações", que mudou em `4885d7a2b7`/`c5ac73a7a3`; rodado aqui sozinho, reprova igual.
- `ci-banco`: "Explorador só troca a edição quando a expedição está completa" (Members, Postgres),
  da frente do Explorador.
- `multiplayer-pacote-local-ubuntu-24.04` (MP-49): `test_rodada_recomecada_encerra_a_execucao_com_a_frase`
  reprovou uma vez; a nova tentativa só do job passou (job `159488310498`).

Os mesmos três jobs (`ci-demais`, `ci-pacotes` e `ci-banco`) reprovam no CI da própria
`origin/staging` `381f142f3a`, a que foi juntada: run
[51592194642](https://github.com/informach/sistema-zero/actions/runs/51592194642). A evidência
verde completa desta entrega é o run 51585597997.

Os "CI focado" disparados pelos pushes foram cancelados e as refs antigas apagadas.
