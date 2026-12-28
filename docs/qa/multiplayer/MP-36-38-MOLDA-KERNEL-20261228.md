# MP-36 e MP-38: o cenário do Molda e a ponte no kernel (28/12/2026)

Fecha a parte de kernel que faltava no [lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md) e no
[aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md): o **colisor de malha** no kernel (com os
tetos de triângulos), o **cenário do Molda** na partida do Jogo 3D e a **ponte** do Mundo 3D.
Branch `feat/multiplayer-molda-kernel-20261228`, worktree `D:/sz-mp-molda-kernel-20261228`, sem push
na staging, sem PR, sem deploy. SHA final e runs do CI: no fim deste recibo.

Kernel novo versionado: **`61bb61b4c761e30e71e768413bdd324348ec3626a8d0c1e47e964756300d5fab`** (build
reproduzível do CI, `sourceHash` `aec13400…`, rustc 1.100.1, duas compilações idênticas; antes
`a6b955bc…`).

**O jogo individual não mudou nem um byte**: nenhum arquivo que o Jogo 3D, o Mundo 3D ou o Molda
carregam no jogo individual foi mexido. O leitor da colisão da cena é um módulo novo do motor dos
cenários (subpath `./colisao`), que o runtime da cena não importa (`check:scene3d-runtime` sem
diferença); a variante Multiplayer do runtime do Jogo 3D continua sendo o individual mais os nove
ganchos (`multiplayerHost.test.ts::o individual não tem marcador…`, agora nas quatro variantes).

## 1. A malha no kernel e no Core

Asset novo **`packed-trimesh`** (`schema/rules.json`, `collision_assets.rs`,
`core/src/multiplayer/packed-trimesh.ts`): os vértices em milímetros inteiros num texto (a régua do
heightfield empacotado do lote D, três por vértice) e os índices noutro texto. Como números, uma
malha não caberia nos 256 KiB das regras (24 bytes por número no contrato).

- **A régua, igual nas duas pontas:** forma canônica de cada inteiro, contagens exatas, cada índice
  menor que o número de vértices, nenhum triângulo com dois índices iguais ou sem área (o produto
  vetorial exatamente nulo, com as coordenadas decodificadas na mesma conta) e todo vértice usado.
  O Core junta os vértices iguais ao milímetro e tira os triângulos que ficam sem área.
- **Só parada:** a malha vale em corpo `static`, sem sensor e sem controle (`program.rs` e
  `validateRules`). É o que o cenário e a ponte pedem; corpo que anda ou cai com malha fica de fora.
- **Os limites (aditivos):** até 8.192 vértices e 8.192 triângulos por asset, e o custo de geometria
  `256 + 32 por vértice + 96 por triângulo`, cobrado no MESMO orçamento de 1 MiB de geometria da
  partida. Nenhum número da v1 mudou; `limitsVersion` continua 1 (ver "Decisões").
- **O custo foi medido no checkpoint** (`multiplayer-sim/tests/trimesh.test.ts`, a diferença entre
  o checkpoint da partida com a malha e o da mesma partida com dois triângulos):

| Malha | Triângulos | Vértices | Bytes no checkpoint | Cobrado |
| --- | --- | --- | --- | --- |
| Grade 64 × 64 (a maior grade de um asset) | 8.192 | 4.225 | 834.878 | 921.888 |
| Triângulos soltos (pior caso dos vértices) | 2.730 | 8.190 | 462.634 | 524.416 |

  O primeiro candidato (16 bytes por vértice) cobrava 393.376 pela malha de triângulos soltos, menos
  que os 462.634 medidos: o teste novo reprovou, o custo subiu para 32 e o kernel foi refeito.

## 2. O cenário do Molda na partida do Jogo 3D (MP-36)

| Antes (lote D) | Agora |
| --- | --- |
| todo projeto com `loadScene` recusado na compilação (`$.scene`), "o jogo junto ainda não tem o chão e as paredes dos cenários do Molda" | o compilador lê a colisão do cenário e a põe nas regras; a partida abre com o cenário desenhado pelo jogo e o chão dele no kernel |

- **O mesmo chão do jogo individual.** `lerColisaoDaCena` (motor dos cenários) faz o caminho da
  carga inteira do `carregarCenaNoThree`: confere o pacote, lê cada arquivo de colisão com o mesmo
  `lerGlb`, monta as mesmas fontes (matriz da colisão vezes a da parte) no mesmo `MundoDoTeste` e
  devolve os triângulos dele (`triangulosNaCaixa`). O relevo em campo (mundos grandes) volta à parte.
- **As peças** (`multiplayer/moldaScene.ts`): os triângulos em malhas de até 8.192 vértices e
  triângulos; o campo em placas de heightfield empacotado de até 64 × 64 células (a mesma diagonal
  do campo, a do heightfield do kernel medida no lote D; `rows` ao longo de z, `columns` ao longo de
  x); a placa com buraco vai como malha, só com as células que têm chão. Corpos parados
  `cenario-molda-<hash>-<n>` (até 16 colisores cada), depois das regras da criança.
- **Recusas com o lugar e o que mudar:** o cenário que não está no projeto; o bloco sem o nome fixo
  do cenário; dois cenários diferentes; o cenário grande demais (o quadro de 80 m com mais triângulos
  e "No Molda, troque a colisão dos objetos pequenos por caixa ou tire a colisão deles, ou use um
  cenário menor"); a cena com mais de 100 mil triângulos de colisão.
- **Apresentação:** a réplica do cenário não tem peça (`game3dPresentation.ts`): quem desenha o
  cenário é o próprio jogo, com o módulo das cenas. O documento da partida
  (`runtime/javascript/multiplayerDocument.ts`) leva o mesmo transporte das cenas da prévia
  individual, e as quatro variantes do runtime do Jogo 3D (com e sem o Kit Plataforma, com e sem o
  cenário) abrem a partida.
- **Sala online:** o serviço de salas compila o projeto com o cenário com o mesmo hash das regras do
  laboratório (`savedProjectRules.test.ts`: o laboratório lê a cena no Worker, o serviço direto); a
  leitura da cena roda sem DOM (conferido num processo sem `window` nem `document`).

**Paridade** (`multiplayer/adapters/moldaSceneParity.test.ts`, kernel qualificado `61bb61b4…`).
**Tolerância decidida ANTES de medir: 1 cm**, a do chão do Mundo 3D no lote D. O lado individual é a
cena aberta como o Jogo 3D a abre (`carregarCena3DDoProjeto`), os triângulos do `MundoDoTeste` dela;
o lado do kernel, as regras com o cenário. Sonda: esfera de 3 cm solta 1 cm acima do chão; do tick 4
ao 8, o centro comparado com a altura em que a mesma esfera encosta nos triângulos da cena.

| Cena (fixture real do Molda) | Malhas | Placas | Triângulos no kernel | Sondas | Máx. diferença |
| --- | --- | --- | --- | --- | --- |
| Colinas no terreno de sempre (malha) e uma rampa | 2 | 0 | 8.200 | 49 | 0,42 mm |
| Relevo em campo | 1 | 1 | 4 | 49 | 0,42 mm |
| Relevo em campo com buraco (placa do buraco como malha) | 1 | 0 | 8.116 | 48 | 0,42 mm |

Os 0,42 mm são a folga de contato do Rapier e o arredondamento ao milímetro.

**Fica de fora:** o projeto de Código (Pro) com o cenário (o executor do Pro ainda não leva o módulo
das cenas; a tabela das cópias do Pro não muda), o Jogo 3D Avançado e o Mundo 3D (abaixo).

## 3. A ponte do Mundo 3D (MP-38)

| Antes (lote D) | Agora |
| --- | --- |
| sobre a água: recusada ("Tire a ponte perto de x …"); fora da água: a partida não tinha a ponte | o tabuleiro em arco é uma malha parada do mapa (`map-ponte-<hash>-<n>`), com ou sem água |

`world-3d/multiplayerBridge.ts` reproduz o `buildBridge`/`heightAtDrive` do motor: largura presa
entre 2 e 12 m, pontas no chão da foto mais 20 cm, `y(t) = y1 + (y2 − y1)·t + 1,2·sen(π·t)` com `t`
preso entre 0 e 1. A faixa vai em 64 trechos (a curva fica a menos de 0,36 mm da reta) e as
meias-luas das pontas em leques de 32 fatias (inscritos: na borda, até 7,3 mm para dentro numa ponte
de 12 m). A recusa `MAP_BRIDGE_WATER` saiu; o orçamento do mapa conta a malha.

**Paridade** (`multiplayer/adapters/world3dBridgeParity.test.ts`, kernel qualificado, tolerância de
1 cm decidida antes): o motor real com uma ponte de 24,5 m sobre a água num chão com morros; a pessoa
entra pela ponta e atravessa com a tecla W.

| Medida | Resultado |
| --- | --- |
| A conta da ponte contra a altura da pessoa no motor, em todo quadro sobre o tabuleiro | 0,25 mm (as pontas saem do chão da foto, ao milímetro) |
| 48 sondas do kernel nos pontos da travessia, ticks 4 a 8 | 0,84 mm |
| Um herói de plataforma do kernel (cápsula de 1,8 m) nasce antes da ponta, entra por ela e anda 8 s | passa do meio da ponte, acima da água; os pés a até 4,8 cm do tabuleiro enquanto anda |

**Diferença declarada:** no motor o tabuleiro só conta para quem está a menos de 80 cm abaixo dele
(o barco passa por baixo; quem vem do lado sobe até 80 cm); no kernel a malha é sólida dos dois
lados. Entrar pelas pontas (degrau de 20 cm) é igual; subir pelo lado onde o tabuleiro está alto e
passar por baixo dele a pé não são.

## 4. Testes (um arquivo por processo, Bun 1.3.11)

| Arquivo | Antes (código e kernel da staging) | Depois (kernel `61bb61b4…`) |
| --- | --- | --- |
| `core/src/multiplayer/packed-trimesh.test.ts` (novo: junção dos vértices, triângulo sem área, régua, regras) | 0/4 (o módulo não existia) | 4/4 |
| `multiplayer-sim/tests/trimesh.test.ts` (novo: pisos, parede, custo no checkpoint nos dois casos, régua no Core e no kernel) | 0/5 (o asset não existia no esquema) | 5/5 |
| `multiplayer-sim/tests/committed-kernel.test.ts` | 2/2 (o kernel `a6b955bc`) | 2/2 |
| `studio/.../compiler/moldaScene.test.ts` (novo: compila com o cenário e o mesmo hash duas vezes; as recusas; sem o leitor, recusa; o Avançado recusado; placas, buraco, repartição e o cenário grande demais) | o primeiro caso reprova (recusa `$.scene`) | 8/8 |
| `studio/src/runtime/javascript/multiplayerDocument.test.ts` (o documento da partida com o cenário: o transporte das cenas, o módulo das cenas antes do motor completo com a porta nativa) | o caso novo reprova (o projeto nem compilava) | 8/8 |
| `studio/src/projects/__tests__/initialBundleBudget.test.ts` (o pacote que abre o modo Blocos) | 4.748.316 bytes na staging | 4.748.316 bytes (passa) |
| `studio/.../adapters/moldaSceneParity.test.ts` (novo, tabela acima) | não roda (sem `moldaScene.ts`; o kernel `a6b955bc` recusa a malha) | 3/3 |
| `studio/.../adapters/world3dBridgeParity.test.ts` (novo, tabela acima) | reprova (`MAP_BRIDGE_WATER`) | 1/1 |
| `studio/.../adapters/game3dPresentation.test.ts` (o cenário sem peça; a malha fora do cenário recusada) | o caso novo reprova (`collider sem forma conhecida`) | 7/7 |
| `studio/.../game-3d/__tests__/multiplayerHost.test.ts` (as quatro variantes; o completo abre a partida) | o caso novo reprova (o completo dava `null`) | 15/15 |
| `studio/.../world-3d/__tests__/multiplayerLoteD.test.ts` (a ponte sobre a água entra como malha) | o caso novo reprova (`MAP_BRIDGE_WATER`) | 9/9 |
| `studio/.../server/savedProjectRules.test.ts` (a ponte na sala; o cenário do Molda na sala com o hash do laboratório) | os dois casos novos reprovam | 28/28 |
| `studio/.../compiler/world3d.test.ts` (a ponte sobre a água saiu da lista das fotos recusadas) | 8/8 | 8/8 |

## 5. Arquivos gerados

Bun 1.3.11 e CPython 3.14.2 local: bindings das regras (`gen:bindings`: Core, Rust, Python e o
esquema empacotado), os cinco bootstraps Multiplayer (o validador do Core e a forma vazia do
cenário), o kernel novo (`kernel/`, `compatibility.lock.json`, `committedKernel.ts`), o manifesto da
MP-53 (`release-artifacts.ts --gravar`: o kernel, o lock e os pacotes), o pacote local Python
(`gerar`) e o `adapter-support.json` (`gen:adapter-support`: dez motores × três modos aprovados com o
kernel novo). Depois do merge da origin/staging `e35d0eeeeb` (e de novo no CI depois do merge da `2076a77d8f`), sem diferença: `check:validation-profile`,
`check:pro-engine-copies`, `check:multiplayer-bootstrap`, `check:scene3d-runtime`,
`check:adapter-support`, `release-artifacts.ts` (conferido), `gerar.ts --check` e
`gen-bindings.ts --check`.

## 6. Mudanças no Core

- `core/src/multiplayer/packed-trimesh.ts` (novo, também no índice e no subpath
  `@sistemazero/core/multiplayer/packed-trimesh`): codificar, decodificar e a conta do triângulo sem
  área.
- `limits.ts`: cinco números novos (`maxTrimeshVertices`, `maxTrimeshTriangles`,
  `trimeshGeometryBaseBytes`, `trimeshGeometryVertexBytes`, `trimeshGeometryTriangleBytes`); nenhum
  número existente mudou.
- `rules.ts` (`validateRules`): a malha só em corpo parado, sem sensor nem controle, e a régua do
  texto; `rule-budget.ts`: o custo da malha; `rule-bindings.generated.ts` regerado.

## 7. Mudanças de comportamento

1. **Jogo 3D com cenário do Molda:** abre a partida (antes recusado), com o chão e as paredes do
   cenário no kernel e o cenário desenhado em todas as telas.
2. **Mundo 3D com ponte:** a ponte entra na partida (antes, sobre a água, recusada; fora da água,
   ausente). Mundos com ponte publicados antes compilam com regras novas (outro hash).
3. **Kernel (todas as regras):** só um asset a mais; as regras sem malha não mudam de comportamento.

## Decisões tomadas pela recomendação

1. **Os "limites v2" são aditivos, dentro da versão 1 do contrato.** Os tetos da malha (vértices e
   triângulos por asset) e o custo dela são números novos; nenhum número da v1 mudou, então
   `limitsVersion` continua 1. Subir para 2 obrigaria o serviço de salas, o cliente, o pacote local e
   os manifestos já publicados a aceitar outra versão, sem ganho: um cenário que não cabe no
   orçamento de geometria de 1 MiB é recusado com o lugar, como o mundo grande do lote D. O "tamanho
   do mundo" fica limitado pelo mesmo orçamento (triângulos e placas), e as coordenadas pelo teto
   numérico das regras.
2. **O custo da malha é o medido no checkpoint, com folga.** 32 bytes por vértice e 96 por triângulo
   cobrem a grade e os triângulos soltos com 10% e 13% de folga.
3. **A colisão do cenário é lida pelo mesmo código do jogo individual**, num módulo novo do motor dos
   cenários, em vez de um leitor de GLB próprio: a paridade sai por construção e a medida confere.
4. **No compilador, não numa foto, com o leitor entregue pelo anfitrião.** A colisão do cenário é
   função só dos arquivos do projeto (sem código da criança), então não pede o ambiente aprovado nem
   deploy do Worker. O leitor (`moldaSceneReader.ts`) é um serviço do compilador: o serviço de salas
   o chama direto; o editor o roda num Web Worker (`editorHost/moldaScene.worker.ts`). No mesmo grafo
   do editor, o motor dos cenários levava o descompressor (`fflate`) inteiro para os pedaços que abrem
   o modo Blocos: 4.751.882 bytes, acima do teto de 4.750.000 (`initialBundleBudget.test.ts`, run
   `52225343082`); com o Worker, 4.748.316, os mesmos bytes da staging (medido no mesmo build). Sem o
   leitor, o cenário é recusado (falha fechada).
5. **O relevo em campo vai em placas de heightfield**, não em triângulos: custa um sexto e tem a
   mesma diagonal. A placa com buraco vai como malha (o heightfield do kernel não tem buraco).
6. **Um cenário só, com o nome fixo**, igual para todos do começo ao fim; trocar de cenário durante
   o jogo é recusado com o lugar.
7. **O `sceneStart` não move ninguém na partida:** os jogadores nascem onde as regras dizem (como os
   outros objetos ligados ao kernel).
8. **O Pro, o Jogo 3D Avançado e o Mundo 3D continuam recusando o cenário** (ver "O que falta").
9. **A ponte é malha sólida.** A regra dos 80 cm do motor depende da altura de quem anda (um teste por
   corpo a cada passo); no kernel isso seria um colisor que liga e desliga por corpo, sem prova de
   paridade. A diferença fica declarada e medida.
10. **Sem ensaio online novo** no `multiplayer-editor-online-modes.spec.ts`: o caminho da sala está
    provado no serviço (`savedProjectRules`, mesmo hash do laboratório) e o kernel, na paridade; um
    caso online com o cenário pede uma fixture de cena com os arquivos do Molda no projeto do ensaio
    e mais uma sala na suíte, que já bate o teto de 32 salas no WebKit (MP-35).

## O que falta e o motivo real

- **Cenário do Molda no Jogo 3D Avançado (MP-37) e no Mundo 3D (MP-38).** O kernel já tem a malha; o
  que falta é de cada motor. No Avançado, o runtime Multiplayer dele só aceita as variantes sem o
  cenário e a apresentação dele não tem a forma vazia. No Mundo 3D, o mapa da partida sai da foto do
  mundo, que roda no ambiente aprovado (studio-runtime) sem os arquivos do cenário; o mapa precisa do
  `terreno-<hash>` e da grade em que o motor anda, que um mundo com o cenário não tem. Pede o
  transporte das cenas na foto (deploy do Worker, dependência da dona) e o mapa com o cenário no
  lugar do terreno. Continuam recusados com o lugar e o que trocar ("por enquanto, só no Jogo 3D").
- **Pro com o cenário:** o executor do Pro ainda não leva o módulo das cenas.
- **Aparelho real e deploy do Worker:** dependências da dona, como antes.

## CI

- `qa/multiplayer-molda-kernel-20261228-a` (`f5330d83ea`, run `52220679551` do CI focado cancelado e
  run `52220723488`): o `multiplayer-kernel` compilou o Rust novo duas vezes igual e reprovou só por o
  kernel versionado ser o antigo (esperado); o candidato `6c9e8fcb…` mediu o checkpoint e mostrou o
  custo por vértice baixo demais (16 bytes). Cancelado; ref apagada.
- `qa/multiplayer-molda-kernel-20261228-b` (`b690d2d124`, run `52221845012`): o candidato
  `61bb61b4…` (sourceHash `aec13400…`, `reproducible: true`) foi versionado no commit seguinte; os
  quatro `typecheck` passaram com o código do cenário e da ponte. Cancelado; ref apagada.
- `qa/multiplayer-molda-kernel-20261228-c` (`92e227d61b`, com a origin/staging `e35d0eeeeb` juntada,
  run `52225343082`): kernel conferido, `ci-multiplayer`, `multiplayer-online-modos` e os
  `typecheck` verdes. Reprovaram: `ci-estudio` (o pacote do modo Blocos 1.882 bytes acima do teto,
  `initialBundleBudget.test.ts`: corrigido, ver a decisão 4), `ci-demais` (o
  `scripts/cursos/estudio/intervalos-de-acao.test.ts` da staging pede o repositório irmão
  `informach-apps`; o mesmo erro no run `52222920503` da staging `e35d0eeeeb`, job `161505972769`) e
  `community-kids-telas-3` (o `desafio-final-browser.mjs` do community-kids, sem relação com o
  Multiplayer; passou nos runs seguintes). Ref apagada.
- `qa/multiplayer-molda-kernel-20261228-d` (`3303c729d3`, run `52231335885`): o `import()`
  preguiçoso não bastou (o mesmo 4.751.882 no `ci-estudio`); `ci-demais` igual ao da staging.
  Ref apagada.
- `qa/multiplayer-molda-kernel-20261228-e` (`5de2ed2889`, com a origin/staging `2076a77d8f` juntada
  por merge, run `52238684982`): **CI completo verde**, o agregador `ci` verde e 45 jobs com sucesso,
  entre eles `multiplayer-kernel` (o kernel `61bb61b4…` conferido), `ci-estudio` (a paridade do
  cenário e da ponte, o `adapter-support.json` e o teto do pacote inicial), `ci-multiplayer`,
  `ci-banco`, `ci-pacotes`, `ci-demais`, os quatro `typecheck`, os três `multiplayer-pacote-local-*`,
  `multiplayer-online-modos`, `multiplayer-online-browser`, `multiplayer-python-browser`,
  `multiplayer-dispositivos` e os e2e do Estúdio (`deploy-staging` pulado, como em toda ref de QA).
- O commit seguinte só acrescenta este trecho do recibo (sem código).
