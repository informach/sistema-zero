# MP-34 e o fim da rodada: o kernel solta o controle que ninguém mais pode soltar (29/12/2026)

Dois defeitos do kernel (`packages/multiplayer-sim`), com a mesma causa: o controle grava a
velocidade na entidade e a física a conserva; quando a vaga perde o direito de mandar entrada, a
soltura da seta também é recusada, e a velocidade antiga fica.

1. **O personagem continuava andando depois do fim da rodada** (achado no e2e da MP-51, corrida do
   Turtle: o Jogador 1 cruzou a chegada no passo 366 e seguiu subindo 0,3 por passo até y 473;
   `docs/qa/multiplayer/MP-51-E2E-E-NATIVO-20261229.md`). Depois do fim, o kernel recusa o efeito
   `control` (`ensure(!self.data.finished …)` em `rules.rs`), da entrada e das regras.
2. **MP-34, "falta o corte do kernel para a soltura fora da vez"** (matriz). O que a linha pedia:
   no [lote B](PASSO3-ONLINE-LOTE-B-20261225.md) (25/12) quem segurava a seta na própria vez seguia
   andando a vez inteira do outro, porque fora da vez a entrada é recusada, inclusive a soltura; a
   correção era um kernel novo (corte de lançamento) e ficou para decisão. O
   [lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md) (26/12, kernel `ede89f6d…`) fez esse corte
   (`turns::release` na troca de vez), e o [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md)
   marcou "feito"; a linha da MP-34 na matriz não foi atualizada. Na mesma causa, este trabalho achou
   um caso que o C2 não cobria: **a fase de turnos que vem de uma fase sem vez** (o híbrido:
   cooperação ou ação, depois turnos). Ali o `reset_turn` só soltava "quem estava com a vez", e numa
   fase sem vez ninguém está: todas as vagas andavam, a vez fica com a primeira, e as outras seguiam
   andando a vez inteira dela com a seta recusada.

Branch `fix/multiplayer-kernel-fim-20261229`, worktree `D:/sz-mp-kernel-fim-20261229`, sem push na
staging, sem PR, sem deploy. SHA final e runs do CI: no fim deste recibo.

## A regra escolhida

- **Fim da rodada** (`result` ou `round end`, no tick em que `finished` vira verdadeiro): o kernel
  aplica em tudo o que a entrada `control` move a mesma entrada neutra que a soltura da seta
  mandaria: eixos zero, sem pulo (`turns::release_all`, chamada nos dois lugares de `rules.rs` que
  encerram a rodada). Vale nas entidades de todas as vagas e nas do mundo que uma regra controlava.
  O andar para no tick do fim; o que é da física continua (a queda, o pulo no ar; no plataforma, a
  velocidade vertical fica; no corpo de peças da aventura, o `TileInput` neutro, que também corta a
  subida do pulo como a campanha). O inimigo da campanha (que anda sozinho) e a zona das peças não
  têm controle e não mudam. A seta depois do fim continua recusada; a rodada seguinte (`round
  start`) volta a aceitar o controle. Placar, vencedor e decisão não mudam.
- **Fase de turnos** (rodada nova ou fase nova em modo de turnos): a vez fica com a primeira vaga e
  **todas as outras** soltam o controle (antes: só quem estava com a vez). Cobre a entrada no modo de
  turnos vinda de uma fase sem vez.
- `controllers::takes_control` é a régua única do que tem controle (não é `none`, não é zona das
  peças, não é inimigo da campanha): o efeito `control` e a soltura usam a mesma.

**Por que essa e não "aceitar a soltura depois do fim":** com a seta segurada, o adaptador reenvia o
andar a cada tick e nenhuma soltura chega; e aceitar entrada depois do fim abriria a porta para os
outros efeitos da mesma ação. É a mesma escolha do C2 para a troca de vez.

## Testes que reprovavam antes

Testes Rust novos em `packages/multiplayer-sim/native/src/release_tests.rs` (regras próprias: herói
`top-down` sem gravidade nas vagas 1 e 2, a caixa do mundo empurrada por uma regra de tick enquanto
a rodada não acabou, e o herói `platformer` com gravidade e sem chão):

| Teste | O que prova |
| --- | --- |
| `round_result_stops_every_control_in_2d_action` | 2D, ação, `result`: as duas vagas e a caixa param no tick do fim e ninguém anda depois; vencedor 1; a rodada seguinte anda |
| `round_result_stops_every_control_in_2d_turns` | 2D, turnos, `result` |
| `round_end_stops_every_control_in_2d_cooperation` | 2D, cooperação, `round end` (sem vencedor) |
| `round_end_stops_every_control_in_3d_action` | 3D, ação, `round end` |
| `round_result_stops_every_control_in_3d_turns` | 3D, turnos, `result` |
| `round_end_stops_every_control_in_3d_turns` | 3D, turnos, `round end` |
| `at_the_end_the_walk_stops_and_the_fall_goes_on_in_2d` / `_in_3d` | plataforma no ar: no fim, o andar para e a queda continua (2D em ação, 3D em turnos) |
| `turns_phase_after_cooperation_releases_who_waits_in_2d` / `_in_3d` | híbrido: na troca da cooperação para os turnos, a vaga 2 (sem a vez) para; a 1, com a vez, segue |

E em TypeScript, com o kernel compilado: `multiplayer-sim/tests/tile-contact.test.ts` › "no fim da
rodada, o corpo de peças para de andar e a queda continua" (o herói da aventura, `tile-platformer`).

**Prova do antes e do depois** (workflow temporário `tmp-mp34-kernel-fim`, só nas refs de prova,
apagadas depois; `cargo test` na toolchain do kernel, rustc 1.100.1):

- antes (a origin/staging `d1772e4365` com os testes e sem a correção; testes TS com o kernel
  versionado `01e42e16…`), run [52655020530](https://github.com/informach/sistema-zero/actions/runs/52655020530):
  **os 10 testes Rust novos reprovam**, todos na asserção da causa (`left: [5.0, 0.0, 0.0]` no tick
  do fim; `left: [-5.0, 0.0, 0.0]` "a vaga 2 seguiu andando fora da vez" no híbrido; `left: 5.0` no
  plataforma), os outros 24 passam; o teste TS do corpo de peças no fim reprova (7 de 8 passam);
- depois (a correção, kernel compilado da fonte), run
  [52655019766](https://github.com/informach/sistema-zero/actions/runs/52655019766): 34/34 Rust e
  8/8 TS (com `turn-release.test.ts` e `hybrid.test.ts`).

## Kernel novo

Kernel versionado **`0528cb4c04f3199a3085d040134624c54f982d8edfca6ced2f31a69451eadb18`** (build
reproduzível do CI, run [52656127804](https://github.com/informach/sistema-zero/actions/runs/52656127804),
artefato candidato de `7983372465`, `sourceHash` `ed2578bf…`, rustc 1.100.1, duas compilações
idênticas; antes `01e42e16…`). Trocados `kernel/`, o `wasmHash` do `compatibility.lock.json` e
`committedKernel.ts`.

## Lançamento 1.1.0 (política N/N-1 da MP-53)

O kernel `01e42e16…` do lançamento 1.0.0 já roda na produção (a `main` tem o mesmo manifesto e o
mesmo kernel). Por isso o kernel novo não regrava o 1.0.0: corta o **1.1.0**
(`packages/multiplayer-sim/releases/1.1.0.json`), como manda o `docs/operacao/multiplayer/pacote-local.md`
e o `successor` do `tests/sdk-release.test.ts`:

- `previous`: 1.0.0 (o manifesto já com a MP-58: protocolo 2, aceita 1), com o SHA-256 dele
  (`39c38dc4…`), o kernel `01e42e16…` e os dois protocolos;
- `kernelHashes`: atual `0528cb4c…`, **retido `01e42e16…`** (o arquivo em
  `packages/multiplayer-sim/kernel/retidos/`);
- protocolos iguais aos do 1.0.0 (sala 2, local 2; aceitos 1 e 2);
- os zips com `-1.1.0` no nome; SHA-256, tamanho e o lock regravados pelo `release-artifacts --gravar`
  no CI (o zip do navegador leva os dois kernels: 10.589.370 bytes).

O `sync-kernel.mjs` dos apps copia o atual e o retido para `public/multiplayer/`: a página aberta antes
do deploy continua carregando o kernel dela. O pacote local diz `versao` 1.1.0 e o kernel novo.


## Arquivos gerados

Gravados no GitHub (nada pesado aqui), pelo workflow temporário `tmp-mp34-gerados` na ref
`qa/multiplayer-kernel-fim-gerar-a` (run [52751187226](https://github.com/informach/sistema-zero/actions/runs/52751187226),
já com a origin/staging `810656c18b` juntada, com a MP-58 e a MP-51; o workflow só existiu na ref,
apagada depois), com o kernel compilado duas vezes da fonte: `gerar.ts` do pacote local
(`versao.json`, `DEPENDENCIAS.json`, `LICENCAS.txt`, `multiplayerPythonPackage.generated.ts`), o
`gen:adapter-support` (dez motores, três modos, aprovados; a evidência leva o kernel novo) e o
`release-artifacts --gravar` (CPython 3.14.2). Os bootstraps, as cópias do Pro
(`pro-multiplayer-loaders.generated.json`) e o `validation-profile.json` foram gerados de novo e
**não mudaram** (as conferências passaram no mesmo run). Aqui só se aplicou o patch.

## Mudanças no Core

Nenhuma.


## CI

- `qa/multiplayer-kernel-fim-b` (`db518b3af0`, origin/staging `810656c18b` juntada, run
  [52753044379](https://github.com/informach/sistema-zero/actions/runs/52753044379)): 56 jobs verdes,
  todos os do Multiplayer inclusive; reprovou só o `ci-pacotes`, duas vezes igual, num teste do
  Pinta no member-shell (`pinta-local-authority.test.ts`, "a ponte de nuvem preserva a autoridade
  local em realm isolado": a unidade com sucessor durável ficava pendente), que nada tem do kernel.
  A staging tinha commits novos no Pinta e no member-shell, e o `ci-pacotes` da staging passou no
  `1781988e60` (run 52754800806). Juntei a staging de novo. Ref apagada.
- **`qa/multiplayer-kernel-fim-c` (`e84f3f56ae`, origin/staging `6896398619` juntada), run
  [52773790804](https://github.com/informach/sistema-zero/actions/runs/52773790804): 58 jobs verdes,
  o agregador `ci` verde e o `deploy-staging` pulado (como em toda ref de QA).** Entre eles:
  `multiplayer-kernel` (o kernel compilado duas vezes igual ao versionado `0528cb4c…`),
  `ci-multiplayer` (o `cargo test` com os 10 testes novos, as suítes do kernel e do cliente e a
  paridade 2D e 3D), `ci-estudio` (o `adapter-support.json` conferido pelo harness), os três
  `multiplayer-pacote-local-*` (paridade do pacote local pelo wasmtime e os artefatos do 1.1.0 iguais
  ao manifesto no Linux, no Windows e no macOS), `multiplayer-online-modos` (o Jogo 2D em turnos com a
  seta apertada até a vez passar, nos três navegadores), `multiplayer-exemplos-*` e
  `multiplayer-exemplos-nativo-*` (os 33 exemplos da MP-51 com o kernel novo), `ci-demais` e os
  quatro `typecheck`. Na primeira tentativa, o `ci-multiplayer` foi cancelado pelo limite de 40 min
  no meio da fundação do serviço de salas. O mesmo job leva 39 min na staging pura (run 52754800806,
  13:17 a 13:56), sem nada desta branch. Repetido sozinho, passou em 39 min (job 163413708518).
  Isso fica registrado para quem cuida do CI: o job está colado no limite.

## O que a produção precisa

Deploy, nesta ordem, quando esta entrega estiver na staging promovida:

1. **multiplayer** (Railway): o serviço de salas com o kernel `0528cb4c…`. Sem migration e sem
   variável nova. **As salas abertas na hora do deploy fecham**: um nó com outro kernel não retoma
   a sala. Com durabilidade, a sala sai do nó velho e nenhum nó novo a aceita: ela fecha com
   `recovery-expired`, e a tela mostra o fim da sala. Sem durabilidade, ela segue até o prazo da
   drenagem e fecha com `node-drained`. Quem estava jogando abre a sala de novo (já no kernel
   novo). Recomendo o deploy quando o Admin (Conteúdo › Multiplayer) não mostrar salas abertas.
2. **Os apps que levam o editor e o kernel** (`sync-kernel` no build): community-kids, community (o
   pacote `familia`), admin e escola. Servem o kernel novo e o retido `01e42e16…`: a página aberta
   antes do deploy segue carregando o kernel dela (a sala online não depende do kernel da página;
   o laboratório e a prévia do editor, sim).
3. **studio-runtime** (Worker): nada mudou (o `validation-profile.json` e os carregadores do Pro
   foram gerados de novo sem diferença). Não precisa de deploy por esta entrega.

O pacote local (o download do Python) passa a dizer 1.1.0 e o kernel novo. Um computador com o
download anterior e outro com o novo na mesma rede de casa recusam juntos com a frase de "outra
versão do jogo" (o kernel é diferente), como já era a regra.

## Decisões tomadas pela recomendação

1. **Fim da rodada: soltar o controle, não aceitar a soltura depois do fim.** A mesma escolha do
   C2 para a troca de vez: com a seta segurada nenhuma soltura chega, e aceitar entrada depois
   do fim abriria os outros efeitos da ação.
2. **Soltar tudo o que tem controle, inclusive o que é do mundo** (uma regra de tick controlava a
   caixa e também é recusada depois do fim). O inimigo da campanha não tem controle e continua
   andando sozinho, como no jogo individual.
3. **Na fase de turnos, soltar todas as vagas sem a vez**, e não só quem estava com ela: é a causa
   do caso que o C2 não cobria (a entrada nos turnos vinda de uma fase sem vez).
4. **Lançamento 1.1.0, e não o 1.0.0 regravado.** O kernel do 1.0.0 está na produção. Pela política
   N/N-1 ele fica retido, e as páginas abertas antes do deploy continuam funcionando.
5. **Os gerados pesados foram gravados por um workflow temporário só na ref** (o patch como
   artefato, aplicado aqui sem mexer). O workflow não entra na staging.
6. **A linha MP-34 da matriz continua `[ ]`.** A soltura fora da vez está provada, e a linha não
   pede mais nada além disso. Ela depende da MP-31 (a publicação, ainda aberta), por isso não marquei.
