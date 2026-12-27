# Passo 3 do Multiplayer, lote C2: contato a 1 px no kernel e soltura na troca de vez (26/12/2026)

Fecha os dois itens que os lotes C e B deixaram no [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md):
o contato (pouso andando, borda, quina) a 1 px na `controller-parity` da MP-35
([lote C](PASSO3-FISICA-LOTE-C-20261225.md)) e o defeito do kernel nos turnos: quem andava continuava
andando na vez do outro ([lote B](PASSO3-ONLINE-LOTE-B-20261225.md)). Branch
`feat/multiplayer-kernel-contato-turnos-20261226`, worktree `D:/sz-mp-passo3c2-20261226`, sem push na
staging, sem PR, sem deploy. SHA final e runs do CI: no fim deste recibo.

Kernel novo versionado: **`ede89f6d5abeb3efc5518562296ee0cbecd2c95d43698189fbc2d747b700a02e`**
(build reproduzível do CI, `sourceHash` `2121d181…`, rustc 1.100.1, duas compilações idênticas;
antes `45d867e8…`).

## 1. O contato: o kernel passou a resolver o herói como a campanha

**A campanha não mudou nem um byte** (o jogo individual e os cursos gravados): nenhum arquivo do
motor do Jogo 2D Avançado foi mexido. Quem passou a reproduzir a campanha é o kernel, e só para o
herói da aventura.

O kernel ganhou o controlador **`tile-platformer`** (corpo de peças,
`packages/multiplayer-sim/native/src/tiles2d.rs`). Em vez da colisão contínua e do CCD do Rapier, o
kernel resolve esse corpo contra as caixas paradas com o MESMO resolvedor de peças da campanha
(`stepCampaign` e `collideTilemap` de `game-2d-advanced/runtime.ts`), em cada passo de física de
1/60 s (o passo fixo da campanha, dois por tick):

1. coiote medido antes da gravidade (o chão do passo anterior vale por 0,1 s; subindo, acabou);
2. gravidade, com teto só da queda (`maxSpeed`, o `TERMINAL_FALL` de 900 px/s), e "no chão" volta
   a falso;
3. anda pela velocidade e varre o caminho em pedaços de meia célula, até 16 (`sweepSolid`);
4. em cada pedaço, as células sólidas que a caixa ocupa, linha de cima para baixo e coluna da
   esquerda para a direita, pelo eixo de menor sobreposição (`resolveSolid`), com a sonda da direita
   e a de baixo recuadas 1/16 de célula (o `- 1` px da campanha). É daí que vêm a zona morta (o
   herói parado afunda até 0,87 px e sai da borda já caindo), o empurrão da emenda e a subida pela
   quina: agora os dois lados fazem o mesmo;
5. a caixa cinemática não-sensora (a plataforma móvel) é resolvida depois, pelos centros, e quem
   pousou nela anda junto depois do passo do Rapier (a ordem da campanha: o herói primeiro, o
   cenário depois).

Uma célula é sólida quando o centro dela está dentro de uma caixa estática não-sensora: as caixas
do chão da aventura (juntadas por linha pelo `compileCollisionMap`) caem exatamente nas células das
peças. A posição e a velocidade desse corpo ficam em f64 no kernel (fora do f32 do Rapier); o Rapier
recebe a pose a cada passo (corpo cinemático por posição, com os tipos de colisão ligados contra
estático e cinemático) só para os sensores (moeda, espinhos, saída, retorno) e os contatos. A
velocidade horizontal é a do controle: a campanha zera `vx` ao bater, mas reescreve das teclas no
começo de todo passo; zerar no kernel pararia o segundo passo do tick, que a campanha anda.

**Validação** (a mesma régua no `Program::validate` do kernel e no `validateRules` do Core): corpo
de peças só no 2D, cinemático, não sensor, uma caixa no centro sem giro e de até 8 células por lado;
onde ele existe, todo colisor não sensor de corpo estático ou cinemático é caixa (o resolvedor só
conhece caixas). Fora disso, `RULES_INVALID` antes de abrir.

**A aventura** (`multiplayer/adapters/game2dAdvancedCampaign.ts`) compila o herói como
`tile-platformer` cinemático, com a física `campaignKernelPhysics().adventureHero`: a mesma gravidade
e o mesmo andar, impulso **J = v + g/60** (o controle troca a velocidade antes do passo, que ainda
soma a gravidade; na campanha a troca vem depois da gravidade) e teto só da queda (900 px/s). O
herói dinâmico das regras da MP-35 (`__fixtures__/game2dAdvanced`) segue com a física de antes.

### A medida: alinhar o tick de abertura

A `controller-parity` do lote C dava o tick de abertura da sala só ao kernel (o `stepFrame` vazio
anda dois passos de física) e comparava a campanha, um tick atrás, com o kernel: as duas pontas
estavam fora de fase. Agora a campanha também anda esse tick, sem tecla (`run.run(2)` antes do
roteiro), e as duas partem do mesmo instante com o mesmo número de passos. Com o kernel antigo e o
harness alinhado o contato continua fora (tabela abaixo): o alinhamento só conserta a medida.

### `controller-parity` antes e depois (os sete trechos, px da fase)

Tolerância de **1 px**, decidida no lote C antes da medida, sem alargar; agora vale para os sete
trechos (o teste exige os dois eixos ≤ 1 px em todo tick, contato incluído).

| Trecho | Tipo | Lote C (kernel `45d867e8…`, harness antigo) Δx × Δy | Kernel `45d867e8…`, harness alinhado Δx × Δy | **Kernel `ede89f6d…` (C2)** Δx × Δy |
| --- | --- | --- | --- | --- |
| andar 60 ticks e parar | controle | 0,968 × 0,866 | 1,301 × 0,866 | **2,8·10⁻¹⁴ × 0** |
| pulo parado | controle | 0 × 0,866 | 0 × 0,866 | **0 × 5,7·10⁻¹⁴** |
| voo do pulo andando | controle | 0,967 × 0,866 | 0,000 × 0,866 | **2,8·10⁻¹⁴ × 5,7·10⁻¹⁴** |
| andar até a parede e empurrar | controle | 0,968 × 0,866 | 0,001 × 0,866 | **0 × 0** |
| pouso do pulo andando | contato | 2,68 × 0,87 | 0,98 × 0,87 | **2,8·10⁻¹⁴ × 5,7·10⁻¹⁴** |
| sair da borda e cair 5 tiles | contato | 3,44 × 18,74 | 1,17 × 10,38 | **0 × 5,7·10⁻¹⁴** |
| subir a quina do degrau | contato | 4,10 × 15,48 | 2,73 × 15,48 | **0 × 5,7·10⁻¹⁴** |

Os números do C2 são os mesmos nos três modos (cooperação, turnos e ação). A diferença que sobra é
o arredondamento das unidades do kernel (um tile = 16 px, a fase deslocada no mundo): a trajetória é
a da campanha tick a tick.

## 2. Turnos: quem perde a vez solta o controle

**Regra escolhida:** ao passar a vez, o kernel aplica nas entidades de quem perdeu a vez (as da vaga,
com controle) a MESMA entrada neutra que a soltura da seta mandaria: eixos zero, sem pulo
(`turns::release`, chamada em `turns::set`, que serve ao fim da vez, à saída de quem tinha a vez e ao
efeito de vez das regras, e na vez da rodada ou da fase nova). O andar para no mesmo tick; o que é da
física continua (a queda, o pulo no ar; no plataforma, a velocidade vertical fica). A entrada fora da
vez continua recusada, inclusive a soltura.

**Por que essa e não "aceitar a soltura fora da vez":** com a seta segurada, o adaptador reenvia o
andar a cada tick e nenhuma soltura chega; a velocidade antiga ficaria a vez inteira do outro do
mesmo jeito. E executar uma ação de entrada fora da vez abriria a porta para os outros efeitos da
mesma ação (placar, campos) na vez do outro. Zerar o controle na troca resolve os dois casos e não
abre nada.

## Testes (um arquivo por vez, Bun 1.3.11, kernel qualificado `ede89f6d…`)

| Arquivo | Antes (kernel `45d867e8…`) | Depois |
| --- | --- | --- |
| `multiplayer-sim/tests/turn-release.test.ts` (a vaga 1 para no tick em que a vez passa; a seta fora da vez segue recusada; a vaga 2 anda) | reprovou: a velocidade ficou `[5, 0, 0]` | 1/1 |
| `multiplayer-sim/tests/tile-contact.test.ts` (o pé afunda menos de 1 px; anda, pula com o ápice da campanha e para na parede; checkpoint e restauração iguais tick a tick; na troca de vez o andar para e a queda continua; validação no Core e no kernel) | reprovou 4/4 (o controlador não existia) | 4/4 |
| `studio/tests/multiplayer/controller-parity.test.ts` (sete trechos a 1 px, três modos) | reprovou (andar, borda, quina) | 3/3 |
| `adapters/game2dAdvancedCampaign.test.ts` (herói `tile-platformer` cinemático; o pé no chão como o da campanha) | — | 7/7 |
| `adapters/game2dAdvancedPhysics.test.ts` (a física `adventureHero`; o herói das regras da MP-35 igual) | — | 3/3 |
| `adapters/game2dAdvancedCampaignPresentation.test.ts`, `adapters/game2dAdvanced.test.ts`, `compiler/campaign.test.ts` | — | 2/2, 12/12, 6/6 |
| `core/src/multiplayer/rules.test.ts` | — | 25/25 |

**Os outros motores e mundos não mudam:** o corpo de peças só existe onde as regras o declaram (a
aventura); sem ele o `World2D` não monta nem as caixas. A soltura na troca de vez só age em regras de
turnos. A paridade existente (replays de dez mil ticks 2D, 3D, híbrido e voxel, `test:parity` nos
navegadores e no Python, as `controller-parity`/`terrain-parity` e o `adapter-support.json` dos onze
motores) roda no CI: ver abaixo.

## Ensaio no navegador

`packages/studio/e2e/multiplayer-editor-online-modes.spec.ts`, caso de turnos dos cinco motores: além
do aperto que começa parado na vez do outro e anda na própria vez, quem abriu troca, ainda na própria
vez, para a seta da esquerda (o personagem volta pelo caminho que andou, longe de qualquer parede) e
a segura até a vez passar: o personagem ainda anda no fim da própria vez e, depois de meio segundo
da vez da outra pessoa (o atraso da tela), fica parado por pelo menos 800 ms. Roda no job
`multiplayer-online-modos` (Chromium, Firefox e WebKit).

## Arquivos gerados

Bun 1.3.11 e CPython 3.14.2 local: bindings das regras (`gen:bindings`: Core, Rust, Python), o
pacote local Python (`gerar`: contratos, versão, dependências, licenças e o
`multiplayerPythonPackage.generated.ts` do Estúdio), o manifesto da MP-53
(`release-artifacts.ts --gravar`: o kernel novo, o lock, o SDK do navegador e o pacote local), os
cinco bootstraps Multiplayer (`gen:multiplayer-bootstrap`: o validador do Core entra em todos) e o
`adapter-support.json` (a evidência leva o hash do kernel; o detalhe da `controller-parity` diz os
sete trechos). `check:pro-engine-copies` e `check:validation-profile` sem diferença.

## Mudanças de comportamento

1. **Herói da aventura na partida:** pousa, sai da borda e sobe a quina como na campanha (o pé
   parado fica até 0,87 px dentro do chão, como na tela individual). Coiote da campanha no pulo.
2. **Os heróis da aventura passam uns pelos outros** (antes eram corpos dinâmicos e se empurravam;
   na campanha há um herói só). Corpos dinâmicos de outras regras não seguram o herói da aventura.
3. **Plataforma móvel:** caixa sólida por todos os lados que leva quem pousou nela (antes, carona
   por atrito; a da campanha só leva quem está em cima).
4. **Turnos (todas as regras de turnos, todos os motores):** quem perde a vez para de andar no tick
   da troca.
5. Regras com corpo de peças e um colisor não-caixa parado ou cinemático são recusadas.

## Decisões tomadas pela recomendação

1. **O kernel reproduz a campanha; a campanha não muda** (a decisão pedida): controlador novo, só
   nas regras que o declaram.
2. **Célula de 1 unidade e sonda de 1/16 fixas no kernel:** são o resolvedor da campanha (16 px por
   tile). Um parâmetro de célula nas regras não tem outro uso hoje e abriria combinações sem prova.
3. **Turnos: zerar o controle de quem perde a vez** (seção 2), em vez de aceitar a soltura fora da vez.
4. **Alinhar o tick de abertura na `controller-parity`:** corrige a medida (as duas pontas com o mesmo
   número de passos); a tabela mostra que só isso não fecha o contato.
5. **Plataforma sólida com carona** para o corpo de peças, e não a carona da campanha. Medido no
   motor real (`playCampaign`, plataforma do catálogo sobre o vazio): o herói pousa, o pé afunda a
   cada passo (de 76,3 para 83,2 px com o topo em 80 px, em 1 s) e ele cai através da plataforma
   cerca de 1 s depois de pousar. Copiar isso para a partida seria levar um defeito do jogo
   individual para a rede; o defeito do jogo individual fica registrado para decisão (mexer nele
   muda o jogo individual).

## O que faltou e o motivo real

- **Água, escada, plataforma de passar por baixo, bloco de prêmio, inimigos, guardião, poder e
  gatilhos na aventura da partida:** continuam recusados (cada um pede regra nova). Por isso a MP-35
  segue `[ ]` na matriz.
- **Buffer e corte do pulo:** o kernel pula no tick em que o pulo chega (com o coiote da campanha);
  listados em `CAMPAIGN_KERNEL_DIFFERENCES`.
- **A plataforma móvel da campanha individual derruba o herói ~1 s depois do pouso** (medido acima):
  defeito do jogo individual, fora deste lote porque a campanha não podia mudar; decisão da dona.

## CI

- `qa/multiplayer-passo3c2-20261226-a` (`0f520870da`, run `51916728340`): só a compilação do Rust
  (bindings com o enum novo à mão). O `multiplayer-kernel` compilou sem aviso e reprovou só por o
  kernel versionado ser o antigo (esperado). Cancelado; ref apagada.
- `qa/multiplayer-passo3c2-20261226-b` (`53892b3737`, run `51917741265`): o `multiplayer-kernel`
  construiu o candidato `ede89f6d…` (sourceHash `2121d181…`, duas compilações idênticas), versionado
  no commit seguinte. Cancelado; ref apagada.
- `qa/multiplayer-passo3c2-20261226-c` (`a5c2acbef4`, com a origin/staging `be46a8fe96`, run
  `51920711274`): 39 jobs verdes, entre eles `multiplayer-kernel` (o kernel `ede89f6d…` conferido),
  `ci-estudio` (a `controller-parity`, a aventura e o `adapter-support.json`), `ci-multiplayer`
  (kernel, cliente e paridade), os três `multiplayer-pacote-local-*`, `multiplayer-online-browser`,
  `multiplayer-python-browser` e os e2e do Estúdio. Reprovaram: `ci-demais` (o Biome quebra o enum
  do esquema em linhas; o hash do esquema não muda), `typecheck-0` (tipos dos dois testes novos do
  kernel), `multiplayer-online-modos` (três casos de turnos, pelo próprio ensaio: no Mundo 3D do
  WebKit o personagem andava a vez inteira e chegou ao fim do caminho antes de a vez passar, e nos
  3D a tela grava menos de dez amostras por segundo; os outros 27 passaram, inclusive os de turnos
  dos motores 2D), `ci-sandbox` (o checkout ficou parado 40 min; na staging o mesmo job passa em
  11 min) e `ci-pacotes` (a trava do design system do community-kids, `trava.test.ts`, pela folha
  `explorador-aula-financas.css` que cresceu na staging: a mesma falha na origin/staging
  `d7d6dfb01d`, run `51920728336`, job `160527616465`). Os três primeiros foram corrigidos nos
  commits seguintes; ref apagada.
- `qa/multiplayer-passo3c2-20261226-d`: o SHA final, com a origin/staging `e1c9a15c92` juntada por
  merge (o manifesto da MP-53 conflitou: fiquei com o lado do kernel novo e regravei com `--gravar`;
  `check:adapter-support`, `check:multiplayer-bootstrap` e `check:pro-engine-copies` conferem); o
  run e os jobs estão no relatório do lote.
