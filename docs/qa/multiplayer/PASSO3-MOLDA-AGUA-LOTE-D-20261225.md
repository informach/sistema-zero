# Passo 3 do Multiplayer, lote D: chão, água e cenário do Molda no kernel (25–26/12/2026)

Trata o item de classe c das MP-36 e MP-38 no [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md):
"Cenário do Molda, água e precisão do terreno no kernel" (antes: recusados, e a precisão do chão
nem recusada: o kernel recebia 65 x 65 amostras e o chão dele ficava até 10 cm longe do chão do
motor). Branch `feat/multiplayer-passo3-molda-agua-20261225`, worktree `D:/sz-mp-passo3d-20261225`,
sem push na staging, sem PR, sem deploy. SHA final e runs do CI: no fim deste recibo.

## O que entrou

| Parte | Antes | Agora |
| --- | --- | --- |
| Precisão do chão (Mundo 3D) | 65 x 65 amostras de qualquer mundo: o chão do kernel até 10,0 cm longe do motor (mundo da fixture) | o chão do kernel é a grade em que o motor anda, a menos de 1 mm (medido); o que não cabe nos limites do kernel é recusado com o lugar e o que mudar |
| Água (Mundo 3D) | recusada quando o chão descia abaixo dela | a regra do jogo individual a pé no kernel; a ponte sobre a água é recusada com o lugar |
| Cenário do Molda (Jogo 3D, Jogo 3D Avançado, Mundo 3D) | recusado com uma frase só, sem lugar | recusado na compilação com o bloco, o lugar no código e o que trocar; recusado também na foto do mundo e na prévia |

### 1. O chão na grade do motor (MP-38)

O motor anda, pousa e põe a natureza sobre a GRADE VISUAL do terreno (`sampledTerrainHeight` em
`world-3d/runtime.ts`): `seg × seg` células (de 64 a 320, conforme o tamanho do mundo e os morros),
cada uma cortada pela diagonal de (x0, z1) a (x1, z0). A foto do motor (`exportCollisionMap`) só
tinha 65 x 65 amostras, e mudar a foto mudaria os bytes do jogo individual. Por isso:

- **A medida fica no script confiável da foto** (`world-3d/multiplayerField.ts`, dentro de
  `multiplayer/world3dCapture.ts`, o mesmo do laboratório e do servidor): ele lê o
  `groundHeight(x, z)` público do motor e acha a MENOR grade que reproduz o chão (os vértices são
  lidos; em cada célula, um ponto de cada triângulo tem de bater a menos de 1 µm com a conta do
  motor). A grade vai na foto ao milímetro (`field`). Um cenário do Molda não tem grade: não sai
  `field`.
- **O compilador do mapa** (`multiplayerMap.ts`) confere a grade contra as 65 x 65 amostras da foto
  (a menos de 5,6 mm: centímetro da foto + milímetro da grade) e recusa sem ela (falha fechada).
  - Grade de 64 células ou divisor de 64: as 65 x 65 amostras já são os vértices do motor e o mapa
    sai de uma placa só, **com os mesmos bytes e o mesmo hash de antes** (fixado no teste
    `multiplayerLoteD.test.ts::o mapa de sempre continua com os mesmos bytes`, valores tirados do
    código da origin/staging).
  - Outra grade: **placas** de heightfield na grade do motor (`multiplayerTerrain.ts`), blocos de até
    64 células do mesmo tamanho, cada placa no passo mais largo que fica a menos de 5 mm do motor
    (passo largo só onde o chão é plano; nos morros, a grade inteira). A diferença entre a placa e o
    motor é linear em cada triângulo do motor (a diagonal da célula larga passa pelos vértices do
    motor), então a conta confere TODOS os vértices, não uma amostra.
- **O kernel ganhou o heightfield empacotado** (`packed-heightfield`): as mesmas amostras em
  milímetros inteiros num texto. O contrato das regras reserva 24 bytes por número (256 KiB): a grade
  de um mundo de 160 m (18 mil alturas) não cabia como números e cabe como texto (cerca de 6 bytes
  por altura). Mesma geometria, mesmo custo de bytes de colisão; o kernel e o Core leem só a forma
  canônica de cada inteiro e a contagem exata. Kernel versionado novo: `45d867e8…` (build
  reproduzível do CI, abaixo).
- **Orientação medida no kernel qualificado:** a diagonal das células do heightfield é a do motor
  (uma célula com um canto erguido: a sonda pousa no triângulo plano, nos dois tipos de asset); as
  linhas do heightfield vão ao longo de z e as colunas ao longo de x. Na placa única de 65 x 65 isso
  não aparecia; numa placa que não é quadrada, trocar os dois punha o chão no lugar errado (achado
  pela medida abaixo e corrigido).
- **A tela confere o mundo** pelas 65 x 65 amostras guardadas no mapa (`terrainCheck`); a placa
  única confere pela própria placa, como antes.

**Tabela de paridade** (`multiplayer/adapters/world3dTerrainParity.test.ts`, kernel qualificado
`45d867e8…`). **Tolerância decidida ANTES de medir: 1 cm** entre o chão do kernel e o chão em que o
motor anda, em todo ponto medido (o "1 px" da `controller-parity` do lote C nos metros do Mundo 3D).
A sonda é uma esfera de 3 cm solta 1 cm acima do chão (uma esfera de milímetros atravessa o chão: fica
abaixo da folga de contato do Rapier); do tick 4 ao 8, em cada tick, o centro dela é comparado com a
altura em que uma esfera de 3 cm encosta nos triângulos do motor naquele (x, z), com os vértices do
`groundHeight` do motor real (distância de ponto a triângulo; nada do mapa compilado entra na conta).

| Mundo | Grade do motor | Placas | Sondas (x5 ticks) | Máx. diferença | Antes do lote D (65 x 65) |
| --- | --- | --- | --- | --- | --- |
| Fixture (120 m, morros 3) | 104 | 4 | 142 | 0,71 mm | 100,0 mm |
| Padrão (160 m, morros 2,5) | 134 | 9 | 144 | 0,51 mm | 55,9 mm |
| Pequeno (40 m, grade 64: placa única de sempre) | 64 | 1 | 144 | 4,69 mm | 4,61 mm |

No mundo pequeno a diferença é o arredondamento ao centímetro da foto, como sempre (o mapa não
mudou). **O que não cabe é recusado:** um mundo de 600 m com morros (grade de 320, 105 mil alturas)
passa do orçamento de geometria do kernel (1 MiB) e é recusado com o quadro de 80 m mais detalhado e o
que mudar ("Deixe o chão mais liso perto de x …, z … (menos morros ou morros mais largos no bloco do
terreno) ou use um mundo menor."); antes ele abria com o chão impreciso.

### 2. A água (MP-38)

A regra do jogo individual a pé (`world-3d/runtime.ts`, o passo da pessoa): a água não empurra nem
freia (o arrasto é do carro); quando os pés ficam mais de 1,1 m abaixo do nível da água, a pessoa vai
para 1,5 m adiante (em x e z) da última fogueira em que encostou (a menos de 5 m), ou do `lastSafe`,
que a pé fica no centro do mundo (só o carro o move, e na partida o carro não anda), na altura do chão.

No kernel (`world-3d/multiplayerWater.ts`): uma regra de tick (`agua-resgate`) sobre cada corpo
dinâmico dos jogadores; a fogueira tocada fica num campo público (`agua-fogueira`, só quando há
fogueira); o resgate é um `transform` para o ponto calculado na compilação, com o chão do motor (a
grade da foto). O script da foto anota as fogueiras (as seis primeiras, o teto do motor). A regra só
entra quando o chão desce mais de 1,1 m abaixo da água: antes disso nenhum resgate é possível e as
regras ficam idênticas às do mundo seco (teste). Medido no kernel qualificado
(`world3dWaterKernel.test.ts`, lago com fundo a −3 m):

| Caso | Resultado no kernel |
| --- | --- |
| Corpo nasce no fundo (pés 2,5 m abaixo da água), sem fogueira | volta para (1,5; 0,9; 1,5): os pés no chão, no ponto do jogo individual |
| Corpo encosta na fogueira (−20, 5) e mergulha | volta para (−18,5; 0,9; 6,5) |
| Água em −2 (1 m de fundura no máximo) | ninguém é resgatado; a regra nem entra |
| Corpo no seco | não se mexe |

A ponte sobre a água é recusada com o lugar ("Tire a ponte perto de x …, z … ou a água do mundo"):
no jogo individual a pessoa anda no tabuleiro da ponte, e o kernel ainda não tem a ponte.

### 3. O cenário do Molda (MP-36, 37 e 38)

A colisão de um cenário do Molda é uma malha de triângulos (`molda-cenarios-motor`,
`teste/colisoes.ts`), com campo de alturas para o relevo, regiões de água e mundos de até 2 km. O
kernel v1 não tem colisor de malha, e o contrato v1 (256 KiB de regras, 1 MiB de geometria, 128
entidades) não comporta um cenário inteiro; a prévia Multiplayer também não leva o módulo das cenas
(`SZScene3D`) nem a foto do mundo carrega os arquivos do cenário. Então o cenário continua recusado,
agora com o lugar e o que trocar:

- **Compilação** (`compiler/lower-js.ts` guarda cada `loadScene`/`sceneStart` com o lugar;
  `compiler/index.ts` recusa no caminho `$.scene`): "Este projeto usa o cenário do Molda "…" (bloco
  loadScene no trecho indicado), que ainda não entra na partida com quatro jogadores: … Para jogar
  junto, troque o cenário por {o terreno do próprio Mundo 3D | o chão e as plataformas do próprio
  Jogo 3D | … do Jogo 3D Avançado}. Seu projeto foi preservado." A recusa vem antes da foto do mundo.
- **Laboratório:** frases próprias (`lab.problem.scene`, `lab.problem.world-map`), no lugar de "As
  regras do Multiplayer têm um problema".
- **Foto do mundo e prévia:** as recusas que já existiam ganharam o que trocar.

## Testes (um arquivo por vez, Bun 1.3.11, kernel `45d867e8…`)

| Arquivo | Resultado |
| --- | --- |
| `core/src/multiplayer/packed-heightfield.test.ts` (ida e volta, forma canônica, validador e custo) | 3/3 |
| `world-3d/__tests__/multiplayerLoteD.test.ts` (hash fixado, placas, recusas, água, nomes reservados) | 9/9 |
| `world-3d/__tests__/multiplayerMap.test.ts` (com o motor real: grade 100, recusa do mundo de 600 m) | 9/9 |
| `multiplayer/adapters/world3dTerrainParity.test.ts` (diagonal e tabela acima) | 4/4 |
| `multiplayer/adapters/world3dWaterKernel.test.ts` | 3/3 |
| `multiplayer/adapters/world3dRuntimeBridge.test.ts` (inclui "outro morro é outro mundo") | 25/25 |
| `multiplayer/compiler/world3d.test.ts` (inclui o Molda com o lugar nos dois motores) | 8/8 |
| `multiplayer/server/savedProjectRules.test.ts` (ponte sobre a água; água na sala) | 27/27 |
| `multiplayer/compiler/campaign.test.ts`, `editorHost/labCompile.test.ts`, `preview/gameKit3DPrelude.test.ts` | 6/6, 7/7, 1/1 |

## Arquivos gerados

Bun 1.3.11 e CPython 3.14.2: bindings das regras (`gen:bindings`: Core, Rust, Python, o pacote local
`gerar`), os cinco bootstraps Multiplayer (`gen:multiplayer-bootstrap`: o validador gerado do Core
entra em todos), o manifesto da MP-53 (`release-artifacts.ts --gravar`: o kernel novo e o SDK) e o
`adapter-support.json` (a evidência leva o hash do kernel: todas as entradas). `check:pro-engine-copies`
sem diferença.

## Decisões tomadas pela recomendação

1. **Kernel novo com o heightfield empacotado, sem mudar os limites v1.** Era isso ou recusar quase
   todo mundo com morros (a grade não cabia como números nas regras). Os limites, o protocolo e a ABI
   não mudaram; o asset novo custa o mesmo que o heightfield.
2. **A medida fica no script da foto, não no motor.** O jogo individual não muda de bytes; o script lê
   só o `groundHeight` e o `worldSize` públicos e embrulha `campfire` e `bridge` antes do código da
   criança (só no documento da foto).
3. **O mundo detalhado demais agora é recusado.** Antes abria com o chão do kernel a até 10 cm do chão
   visível; agora abre exato ou é recusado com o lugar. Mundos de até ~200 m com os morros padrão
   cabem; mundos grandes e muito acidentados, não (mudança de comportamento).
4. **A regra da água é a do jogo individual a pé**, inclusive o ponto do centro quando não há fogueira
   (o `lastSafe` a pé não se move). Sem nado, empuxo nem arrasto (o motor individual não tem a pé).
5. **Ponte sobre a água recusada** com o lugar (o kernel ainda não tem o tabuleiro da ponte). Ponte em
   mundo sem água continua como estava (diferença já existente, registrada abaixo).
6. **Campo da fogueira público:** o kernel não deixa um campo escondido decidir um efeito público (o
   `transform`); mostrar qual fogueira cada um tocou não vaza nada de ninguém.
7. **Cenário do Molda continua recusado**, com o lugar e o que trocar (ver "O que faltou").
8. **Dica da sala online:** o mundo detalhado demais usa a dica `world-budget` que já existe (a frase
   online fala de tirar objetos ou usar um mundo menor); uma dica própria do chão passa pelo serviço de
   salas, o BFF e o painel online, que o lote B está mexendo.

## O que faltou e o motivo real

- **Cenário do Molda no kernel:** pede um colisor de malha de triângulos no kernel (Rust, ABI de
  regras), limites v2 (um cenário inteiro passa de 256 KiB e de 1 MiB), o módulo das cenas na prévia
  Multiplayer das três engines e os arquivos do cenário no ambiente sem internet da foto. É uma etapa
  própria (kernel e contrato), não cabe como regra compilada.
- **Ponte do Mundo 3D no kernel** (o tabuleiro em arco): com água, recusada; sem água, a partida não a
  tem (já era assim).
- **Obstáculos do mundo** continuam caixas de 4 m (o motor usa círculos): fora deste lote.

## CI

- `qa/multiplayer-passo3d-20261225-a` (`28be9b2e15`, run `51883363583`): o `multiplayer-kernel`
  compilou o Rust novo e reprovou só por o kernel versionado ser o antigo (esperado); o artefato
  candidato (`45d867e8…`, sourceHash `d64fdec7…`, duas compilações idênticas) foi versionado no commit
  seguinte. O typecheck achou um import faltando e tipos de teste; o pacote local, os geradores a
  regerar. Cancelado; ref apagada.
- `qa/multiplayer-passo3d-20261225-b` (`00895ff6d8`, run `51887603350`): kernel conferido; o
  `ci-demais` reprovou no formato de `art/aulas/direcao/criacao-de-jogos-explorador.json` (da
  staging, consertado lá depois). Cancelado pela versão nova; ref apagada.
- `qa/multiplayer-passo3d-20261225-c` (`83a9423762`, com a origin/staging `87e10e6b84` juntada, run
  `51889680361`): achou a CLI do e2e do Mundo 3D cortando o JSON das regras no cano (as regras com
  o chão em placas passam de 64 KiB; consertado: espera o texto sair antes de encerrar) e um "Out of
  memory" do JavaScriptCore ao criar instâncias do kernel no `adapter-support.test.ts` (Jogo 3D e
  Pygame Zero, motores que este lote não mexe); não se repetiu no run seguinte. Cancelado; ref apagada.
- `qa/multiplayer-passo3d-20261225-d` (`08ca423759`, run `51895088577`): `ci-estudio`, typecheck,
  kernel, `ci-demais`, `ci-banco`, `ci-sandbox`, os e2e do Estúdio (Chromium, Firefox, WebKit,
  inclusive `multiplayer-adapter-world3d`), pacote local nos três sistemas e o navegador Python
  verdes. Falhas que não são deste lote, iguais na origin/staging: `ci-pacotes` (member-shell,
  "Explorador · computação", o mesmo no run `51886781771` da staging `024cb001ba`, job
  `160419108861`) e `community-kids-telas-5` (cancelado no teto de 45 min, o mesmo no run
  `51886781771`); `ci-multiplayer` reprovou no MP-56 (interleavings das salas contra o Postgres), a
  mesma instabilidade registrada no lote C, sem relação com o kernel ou as regras.
- Ref final: a seguinte (`-e`), com este recibo; ver o relatório do lote.
