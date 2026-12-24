# MP-51: trinta projetos de referência e três híbridos do Multiplayer (24/12/2026)

Segue a MP-51 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md)
e a linha MP-51 da [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md).
Guia da equipe: [`guia-pedagogico.md`](../../estudio-evolucao/multiplayer/guia-pedagogico.md).

- **Onde:** worktree `D:/sz-mp-mp51-20261224`, branch `feat/multiplayer-mp51-referencias-20261224`,
  base `eee4fe97e5`, com a origin/staging juntada por merge duas vezes: `40188719ea` (`9aa1c6290d`)
  e `f33e119e44` (`90ca32b443`).
- **Commits:** `6f65492160` (catálogo, executor, testes, índice do servidor e passo de CI),
  `30b0f270c2` (seção da equipe na aba "Quatro jogadores"), `43205b8b0a` (guia e CLAUDE.md do
  Estúdio), `9aa1c6290d` (merge da staging), `87d7824541` (tipos), `64a5b61ad5` (a seção sem
  repartir o pacote dos modos), `75c842958d` (matriz, plano e CLAUDE.md), `90ca32b443` (merge da
  staging) e o commit deste recibo.
- **Core:** nenhuma mudança. **Migration:** nenhuma. **Variável nova:** nenhuma. Nada foi
  implantado, nenhuma PR foi aberta, a staging não recebeu push e nada foi publicado no Mural.

## O que ficou pronto

### Um catálogo só (`packages/studio/src/examples/multiplayer/`)

- `types.ts`: `MultiplayerExample = { id, engineId, mode, enabledModes, project, learningGoals,
  requiredBlocks, expectedChecks, ... }` como no plano, mais o percurso (`order`), o passo a passo
  (`steps`), o que é da sala e o que é da tela (`sharedState`, `localState`) e de 2 a 4 pessoas.
- `catalog.ts`: os 33 exemplos (`multiplayerExamples`); `referenceExamples` (30) e
  `hybridReferenceExamples` (3) são filtros do mesmo array, sem cópia nem `id` repetido.
- `rules.ts`: as regras saem de quatro arquétipos, só dados que o kernel interpreta:
  cooperação (encostar para pegar até a meta; o Turtle marca pontos do desenho), turnos (somar de 1
  ao passo máximo sem passar do alvo; a vez passa para o próximo jogador da sala), ação
  (pega-bandeira por pedido, corrida até a chegada ou coleta para si) e o híbrido (baús abertos por
  referência, equipe escolhida na vez e estrelas por equipe, com transições pelo estado).
- `source.ts`: escreve as regras como a criança escreveria, `mp.rules.*` e `sz.rules.*`, com os
  construtores do contrato (`setShared`, `declareWinner`, `passTurn`, `confirmPoint`,
  `usePlayerControls`, `myPlayer`, `currentPlayer`, `forEachPlayer`, `sharedValue`, `setTeam`).
- `programs.ts`: a parte da tela de cada motor (cenário, placar e teclas que pedem jogadas), só com
  APIs que os exemplos oficiais do motor já usam, sem imagem, modelo ou som novo.
- Dois arquivos gerados por `bun run gen:multiplayer-examples` e conferidos no CI
  (`check:multiplayer-examples`, no passo "Verificar IR gerada dos exemplos e receitas de jogos" do
  `ci-pacotes`): o índice leve do servidor (`MULTIPLAYER_REFERENCE_INDEX` em
  `@sistemazero/studio/server-examples`, sem código) e os dados do editor
  (`examples/multiplayer/__gen_editorData.ts`, sem nenhum import: a IR que a Ponte lê do código de
  cada exemplo JavaScript e o `main.py` de cada Python). O índice dos 149 exemplos não mudou.

### Os 33 exemplos

| # | Motor | Modo | Nome | O que acontece | `id` |
| --- | --- | --- | --- | --- | --- |
| 1 | Jogo 2D | Cooperação | Pomar da Turma | A turma junta 6 maçãs. Cada maçã conta uma vez só, para todos. | `multiplayer:game-2d:cooperacao` |
| 2 | Jogo 2D | Turnos | Torre de Caixas | Cada um, na sua vez, põe de 1 a 2 caixas. Quem chegar exatamente em 10 vence. | `multiplayer:game-2d:turnos` |
| 3 | Jogo 2D | Ação | Pega-Bandeira | Corra até a bandeira e aperte o botão. O primeiro pedido confirmado vence. | `multiplayer:game-2d:acao` |
| 4 | Jogo 2D | Híbrido | Festival do Pomar | Três partes na mesma sala: a turma abre os baús, cada um escolhe a equipe na vez e as equipes Sol e Lua disputam as estrelas. | `multiplayer:game-2d:hibrido` |
| 5 | Jogo 2D Avançado | Cooperação | Cristais da Caverna | A turma junta 5 cristais. Cada cristal conta uma vez só, para todos. | `multiplayer:game-2d-advanced:cooperacao` |
| 6 | Jogo 2D Avançado | Turnos | Escada de Pedras | Cada um, na sua vez, põe de 1 a 3 pedras. Quem chegar exatamente em 12 vence. | `multiplayer:game-2d-advanced:turnos` |
| 7 | Jogo 2D Avançado | Ação | Corrida das Moedas | Cada um junta moedas para si. Quem pegar 3 primeiro vence. | `multiplayer:game-2d-advanced:acao` |
| 8 | Jogo 3D | Cooperação | Luzes do Parque | A turma junta 6 luzes. Cada luz conta uma vez só, para todos. | `multiplayer:game-3d:cooperacao` |
| 9 | Jogo 3D | Turnos | Pilha de Cubos | Cada um, na sua vez, põe de 1 a 2 cubos. Quem chegar exatamente em 9 vence. | `multiplayer:game-3d:turnos` |
| 10 | Jogo 3D | Ação | Corrida até a Torre | Uma corrida até a torre. Quem chegar primeiro vence. | `multiplayer:game-3d:acao` |
| 11 | Jogo 3D | Híbrido | Expedição no Parque | Três partes na mesma sala: a turma abre os baús, cada um escolhe a equipe na vez e as equipes Sol e Lua disputam as estrelas. | `multiplayer:game-3d:hibrido` |
| 12 | Jogo 3D Avançado | Cooperação | Frutas da Floresta | A turma junta 6 frutas. Cada fruta conta uma vez só, para todos. | `multiplayer:game-3d-advanced:cooperacao` |
| 13 | Jogo 3D Avançado | Turnos | Ponte de Tábuas | Cada um, na sua vez, põe de 1 a 3 tábuas. Quem chegar exatamente em 11 vence. | `multiplayer:game-3d-advanced:turnos` |
| 14 | Jogo 3D Avançado | Ação | Pega-Estrela | Corra até a estrela e aperte o botão. O primeiro pedido confirmado vence. | `multiplayer:game-3d-advanced:acao` |
| 15 | Mundo 3D | Cooperação | Sinos da Vila | A turma junta 5 sinos. Cada sino conta uma vez só, para todos. | `multiplayer:world-3d:cooperacao` |
| 16 | Mundo 3D | Turnos | Fogueira de Gravetos | Cada um, na sua vez, põe de 1 a 2 gravetos. Quem chegar exatamente em 10 vence. | `multiplayer:world-3d:turnos` |
| 17 | Mundo 3D | Ação | Coleta de Cogumelos | Cada um junta cogumelos para si. Quem pegar 3 primeiro vence. | `multiplayer:world-3d:acao` |
| 18 | Turtle | Cooperação | Constelação da Turma | A turma desenha junta: cada tartaruga marca pontos até a figura ter 8. | `multiplayer:python-turtle:cooperacao` |
| 19 | Turtle | Turnos | Escada de Traços | Cada um, na sua vez, põe de 1 a 2 degraus. Quem chegar exatamente em 8 vence. | `multiplayer:python-turtle:turnos` |
| 20 | Turtle | Ação | Corrida até a Bandeira | Uma corrida até a bandeira. Quem chegar primeiro vence. | `multiplayer:python-turtle:acao` |
| 21 | Pygame Zero | Cooperação | Pescaria Juntos | A turma junta 6 peixes. Cada peixe conta uma vez só, para todos. | `multiplayer:python-pgzero:cooperacao` |
| 22 | Pygame Zero | Turnos | Baú de Moedas | Cada um, na sua vez, põe de 1 a 3 moedas. Quem chegar exatamente em 15 vence. | `multiplayer:python-pgzero:turnos` |
| 23 | Pygame Zero | Ação | Bandeira do Castelo | Corra até a bandeira e aperte o botão. O primeiro pedido confirmado vence. | `multiplayer:python-pgzero:acao` |
| 24 | Pygame Zero | Híbrido | Feira da Vila | Três partes na mesma sala: a turma abre os baús, cada um escolhe a equipe na vez e as equipes Sol e Lua disputam as estrelas. | `multiplayer:python-pgzero:hibrido` |
| 25 | pygame-ce | Cooperação | Bolhas do Aquário | A turma junta 6 bolhas. Cada bolha conta uma vez só, para todos. | `multiplayer:python-pygame:cooperacao` |
| 26 | pygame-ce | Turnos | Contagem até 20 | Cada um, na sua vez, põe de 1 a 3 pontos. Quem chegar exatamente em 20 vence. | `multiplayer:python-pygame:turnos` |
| 27 | pygame-ce | Ação | Coleta de Gemas | Cada um junta gemas para si. Quem pegar 3 primeiro vence. | `multiplayer:python-pygame:acao` |
| 28 | Raylib 2D | Cooperação | Planetas da Galáxia | A turma junta 5 planetas. Cada planeta conta uma vez só, para todos. | `multiplayer:python-raylib-2d:cooperacao` |
| 29 | Raylib 2D | Turnos | Muralha de Blocos | Cada um, na sua vez, põe de 1 a 2 blocos. Quem chegar exatamente em 10 vence. | `multiplayer:python-raylib-2d:turnos` |
| 30 | Raylib 2D | Ação | Corrida Espacial | Uma corrida até a estação. Quem chegar primeiro vence. | `multiplayer:python-raylib-2d:acao` |
| 31 | Raylib 3D | Cooperação | Cristais de Gelo | A turma junta 5 cristais. Cada cristal conta uma vez só, para todos. | `multiplayer:python-raylib-3d:cooperacao` |
| 32 | Raylib 3D | Turnos | Torre de Cubos | Cada um, na sua vez, põe de 1 a 3 cubos. Quem chegar exatamente em 12 vence. | `multiplayer:python-raylib-3d:turnos` |
| 33 | Raylib 3D | Ação | Bandeira na Montanha | Corra até a bandeira e aperte o botão. O primeiro pedido confirmado vence. | `multiplayer:python-raylib-3d:acao` |

### Onde a equipe abre os exemplos

Aba "Quatro jogadores" do editor (laboratório da equipe, `multiplayerLab`), seção "Exemplos de
referência" (`editorHost/ReferenceExamplesSection.tsx`, carregada com `lazy`; o catálogo só baixa no
clique). A seção pede também os exemplos liberados pelo host (`useStudioExamplesVisible`), lista os
exemplos do motor do projeto aberto na ordem do percurso, mostra o passo a passo e "Usar este
exemplo" troca o código do projeto depois de confirmar: no JavaScript, a IR gerada vira blocos e
arquivos por `buildProjectFromIR` (a mesma entrada sob demanda da galeria); no Python, o `main.py`.
A seção baixa só os dados gerados e essa entrada: a primeira versão importava a Ponte, o gerador e
os blocos sob demanda, e o `initialBundleBudget` reprovou o BlocksMode (23 arquivos, teto 20; cada
import dinâmico de um módulo que o modo já carrega vira um pedaço próprio). O teste
`fora da carga inicial` trava as duas entradas.

### Como cada exemplo roda (`tests/multiplayer/reference-examples.ts`)

1. `abre-no-editor`: JavaScript pelo caminho da seção (a IR gerada, igual à que a Ponte lê agora
   do código, vira blocos e `script.js` por `buildProjectFromIR`); Python pelo analisador CPython 3.14.2 do editor, projeção nos blocos,
   Blockly salvo e recarregado, AST igual. Os `requiredBlocks` do exemplo estão na projeção e nenhum
   pedaço vira "regra mantida no código" (`multiplayer_code`) nem trecho opaco com `sz`.
2. `regras`: o compilador da MP-08 com o descritor do motor devolve as regras do catálogo byte a
   byte, no modo e nas modalidades do exemplo. No Mundo 3D, o mundo é fotografado pelo motor real
   com o `mp` sem partida (como no laboratório e no servidor), e o mapa é somado às regras.
3. A partida: a sala local do laboratório (`createLocalRoom`) com o kernel qualificado, 4 pessoas,
   e de novo com 2 pessoas nos turnos e nos híbridos. O executor anda com cada personagem pelo
   controle `andar` e pede as ações como a tela pediria; cada `expectedChecks` é conferido no estado
   confirmado de todas as telas, mais `mesma-visao` e `sala-viva`.
4. Os alvos: JavaScript no Pro (conversão real, descritor lido das cópias, mesmo `rulesHash`) e na
   cópia web (manifesto com motor, modo e `rulesHash`; `script.js` igual); Python com a cópia web
   recusada pela frase da plataforma e o pacote local do "Baixar fonte" (MP-49) com o `main.py` do
   exemplo, o `partida.json` com o `rulesHash` e o kernel versionado.

### Teste negativo primeiro

O teste do plano rodou antes com o catálogo vazio e reprovou como devia:

```
error: expect(received).toBe(expected)
Expected: 30
Received: 0
(fail) cada motor possui exemplos executáveis para os três modos
```

O executor também reprova exemplos quebrados (`o executor reprova exemplos quebrados`): o código que
troca "não passar do alvo" por "ficar abaixo do alvo" reprova `regras` e `vez-roda`; um bloco
prometido que o código não usa reprova `abre-no-editor`; uma bandeira ao lado de quem começa
reprova `longe-recusado`.

### Local

- `bun test ./tests/multiplayer/reference-examples.test.ts` (Windows, Bun 1.3.11, CPython 3.14.2,
  kernel qualificado em `.cache/multiplayer-sim`): 12 testes, 0 falhas, 1210 conferências, 167 s.
- `bun test ./src/examples/serverExamples.test.ts`, `bun run gen:multiplayer-examples --check`,
  `bun run --cwd packages/studio-runtime check:validation-profile`, Biome nos arquivos mexidos e o
  `tsc` do Estúdio restrito aos arquivos novos e mexidos (sem erros).

## CI

- **Código verificado:** `90ca32b443` (ref `qa/multiplayer-mp51-20261224-d`, com a origin/staging
  `f33e119e44`), run [`51614474944`](https://github.com/informach/sistema-zero/actions/runs/51614474944).
  Verdes: os quatro `typecheck`, `ci-pacotes` (com `check:multiplayer-examples`: "índice e dados do
  editor do Multiplayer conferidos: 33 exemplos"), `ci-banco`, `ci-sandbox`, `multiplayer-kernel`,
  `multiplayer-online-browser`, os três `multiplayer-pacote-local`, os e2e do Estúdio (Chromium,
  Firefox e WebKit), `studio-storage-macos`, `studio-python-extensions`, `desktop-windows`,
  `virada-browser`, `molda-cenarios-e2e`, `arquipelago`, `members-image` e `community-kids-scenes`.
  O `ci-multiplayer` reprovou na tentativa 1 no teste aleatório da MP-56 ("10000 interleavings das
  salas contra o banco", caso 8314, de outra frente) e passou no rerun só do job (tentativa 2).
- **No `ci-estudio` desta run, a suíte desta entrega passou:** `reference-examples.test.ts` (o teste do
  plano em 98 s, com duas pessoas, os negativos e o catálogo) e o `initialBundleBudget`
  ("a lista inicial não pré-carrega o editor nem os catálogos pesados"). O job reprovou só no grupo
  `src/official-extensions/game-2d` ("payload do runtime do Jogo 2D > não cresce sem alguém decidir"
  e três conferências do runtime injetado), que reprova igual na origin/staging (run 51614175595,
  `b35eb07785`).
- **Iguais na origin/staging** (51614175595 e 51603057324): `ci-demais` ("a oficina no nível de
  entrada" e "inventário da oficina"; antes, as duas da matemática e do Explorador) e
  `community-kids-e2e` (`kids-platform-browser.mjs` esperando o alerta). Nada destes arquivos mudou
  nesta branch.
- **Antes do segundo merge:** `64a5b61ad5` (ref `-c`), run
  [`51608674365`](https://github.com/informach/sistema-zero/actions/runs/51608674365): `ci-estudio`
  verde (esta suíte em 97 s e o `initialBundleBudget`), `ci-pacotes` verde com o
  `check:multiplayer-examples`, tipos verdes; o `ci-banco` reprovou num teste do Explorador que a
  staging corrigiu em `427e239ac4` (entrou no merge da `-d`).
- **O que as primeiras refs pegaram:** a `-a` (run 51598716554) reprovou nos tipos (`programs.ts` com
  índice possivelmente indefinido) e no `initialBundleBudget` (BlocksMode com 23 arquivos, teto 20,
  pelos imports sob demanda da Ponte, do gerador e dos blocos); a `-b` (51604711218) corrigiu os
  tipos e foi cancelada pela `-c`, que tirou os imports. As refs `-a`, `-b` e `-c` foram apagadas.
- Depois da `-d`, só este recibo mudou (commit seguinte, documentação).

## Decisões tomadas pela recomendação

- **Arquétipos e temas.** Cooperação = encostar para pegar até a meta, com vitória da turma sem
  vencedor; turnos = somar até o alvo exato (1 a 2 ou 1 a 3 por vez); ação = pega-bandeira (Jogo
  2D, Jogo 3D Avançado, Pygame Zero, Raylib 3D), corrida (Jogo 3D, Turtle, Raylib 2D) ou coleta
  para si (Jogo 2D Avançado, Mundo 3D, pygame-ce). Nenhum tiro em nenhum motor. Nomes e temas
  como na tabela; "Jardim de Luzes" virou "Luzes do Parque" para não lembrar o curso Jardim.
- **Turtle:** cooperação desenhando (cada tartaruga marca pontos onde está, até 8, com teto),
  turnos de degraus e corrida até a bandeira (movimento).
- **A vez passa sozinha** depois de cada jogada, calculada na própria regra (para cada jogador,
  o primeiro depois de quem jogou, e volta ao primeiro): o contrato não tem "próximo jogador".
- **Híbridos:** Jogo 2D ("Festival do Pomar"), Jogo 3D ("Expedição no Parque") e Pygame Zero
  ("Feira da Vila"). As três partes: baús abertos com a referência do baú (a tela pede cada baú e
  a sala só abre o que está perto), equipe escolhida na vez (escolha Sol ou Lua) e estrelas por
  equipe. As equipes começam Sol 1 e 3, Lua 2 e 4 (o contrato pede jogador em cada equipe) e cada
  um pode trocar na sua vez. As fases mudam quando a meta dos baús completa e quando todos
  escolheram.
- **Teclas:** 1, 2 e 3 para somar no plano; Q, E e R nos motores 3D (o menu comum de teclas das
  extensões 3D não tem números). Espaço para pegar, marcar ou abrir; S e L (Q e E no 3D) para a
  equipe.
- **Onde abrir:** na aba "Quatro jogadores" da equipe, e não na galeria geral: a galeria fica fora
  do editor, sem o sinal do Multiplayer (ela mostraria os exemplos a quem não tem o Multiplayer),
  e a lista de exemplos das extensões só aceita blocos JavaScript.
- **Texto da criança:** "a sala" no lugar de "o servidor" no passo a passo e na tela; as palavras
  técnicas ficam nos objetivos de aprendizagem e no guia, para a equipe.
- **Índice do servidor separado** do índice dos 149 exemplos (não muda a contagem nem os contratos
  de QA); o Zappy que usa os exemplos é da MP-52.
- **Velocidade e escala:** personagem a 5 unidades por segundo, posições escaladas para caber na
  tela padrão de cada motor.

## O que fica de mentira e os limites

- **A tela de cada exemplo não roda no executor.** O placar, as teclas e o desenho de cada exemplo
  só rodam no editor (laboratório). O executor prova a abertura no editor, as regras, a partida e os
  alvos; a apresentação de cada motor (réplicas, teclas, câmera) é a dos harness de adaptadores e
  e2e de cada motor (MP-33 a MP-43), com o projeto da família. Não há e2e que abra os 33 exemplos no
  navegador.
- **Descritor de teste** no compilador (`engineHash` fixo), como nos harness: o inventário aprovado
  do motor é do host confiável (MP-21/22).
- **Desktop:** o pacote local do "Baixar fonte" é conferido no Bun (estrutura, regras e kernel). A
  execução nativa nos três sistemas segue sendo a do job `multiplayer-pacote-local`, com os ensaios
  dos motores, não com estes exemplos.
- **Python na sala** depende da release do ambiente com o Multiplayer de cada motor (MP-39 a MP-43).
- **Revisão pedagógica:** a revisão de vocabulário, frases e passo a passo é automática (teste) e
  minha; não houve teste com crianças. Ficam para a equipe: jogar cada exemplo no laboratório com
  quatro pessoas e conferir a compreensão.
- Publicações de QA: nenhuma foi feita (nada para remover).
