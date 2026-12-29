# Multiplayer: guia pedagógico dos projetos de referência (MP-51)

Este guia é para a equipe que prepara aulas e jogos com o Multiplayer do Estúdio. Ele explica os
33 projetos de referência: dez motores, cada um com cooperação, turnos e ação, mais três híbridos
(Jogo 2D, Jogo 3D e Pygame Zero). O código dos exemplos fica em
`packages/studio/src/examples/multiplayer/`, e o executor que prova cada um fica em
`packages/studio/tests/multiplayer/reference-examples.ts`.

## Regras de uso

- **Só a equipe vê os exemplos**, como toda a galeria do Estúdio. As crianças não recebem exemplos
  prontos: a equipe cria os jogos antes. Os exemplos aparecem na aba "Quatro jogadores" do editor
  (o laboratório da equipe), na seção "Exemplos de referência", só para o motor do projeto aberto.
- **Os exemplos não substituem os cursos.** Ilha do Farol, Chave, Jardim e Cadê seguem como estão;
  nenhum exemplo tem o nome de um curso nem troca uma aula.
- **Arte só do motor:** formas e cores do próprio motor (retângulos, círculos, cubos, o texto da
  tela). Quem quiser personagens desenhados usa o Pinta (2D) ou o Molda (3D) depois. O Pygame Zero
  é a exceção que confirma a regra: o `Actor` só nasce de uma imagem do projeto, então o exemplo usa
  o desenho `jogador` que a galeria já tem (Bolhas que se Dividem), com um círculo da cor de cada
  vaga embaixo. "Usar este exemplo" acrescenta esse desenho ao projeto, e a criança troca pelo dela
  no Pinta.
- **Cada jogador tem o seu personagem na tela (29/12/2026):** o programa cria um objeto do motor
  para cada jogador, liga à partida e pede as setas para o seu. No Python isso acontece quando a
  partida começa (`sz.bind_player` e `sz.use_player_controls`), com a tartaruga no Turtle, o
  `Actor` no Pygame Zero, o `Sprite` no pygame-ce, o `Vector2` no Raylib 2D e o `Vector3` no
  Raylib 3D. No JavaScript, o bloco "Para cada jogador" faz o mesmo (`mp.bindPlayer` e
  `mp.usePlayerControls`): o sprite no Jogo 2D, o personagem no Jogo 2D Avançado (o jogo começa
  direto em "jogando"), a caixa no Jogo 3D e um molde por cor que nasce quando o jogo entra em
  "jogando" no Jogo 3D Avançado (o menu passa direto para o jogo). O Mundo 3D tem uma pessoa a pé
  só: ela vira o personagem de quem joga naquela tela, e os outros aparecem pela partida. Sem isso as setas não andam: a tela só manda as
  setas para o objeto que o programa ligou e pediu (o e2e e a execução nativa da MP-51 acharam isso
  nos 33 exemplos).
- **O Espaço já é um botão do controle no Jogo 2D e no Python:** com os controles do personagem, o
  Espaço manda a primeira ação sem valores das regras (marcar um ponto, pegar a bandeira). Nesses
  motores o programa não pede essa ação de novo, senão cada aperto viraria dois pedidos (o e2e da
  MP-51 viu uma marca virar duas). Nos motores 3D o Espaço é o pulo, e o programa pede a ação no
  Espaço como antes.
- **De 2 a 4 pessoas** em todos os exemplos. O executor joga cada um com quatro pessoas e os de
  turnos e os híbridos também com duas.

## A progressão

Em cada motor o percurso tem a mesma ordem. Cada etapa acrescenta uma ideia nova:

1. **Cooperação, objetivo único.** A turma junta itens até a meta. A ideia nova é o **estado
   compartilhado**: o placar é um só, para todo mundo, e cada item conta uma vez só (quem decide é a
   sala, não a tela de cada um).
2. **Turnos, vez e regra válida.** Cada um, na sua vez, põe de 1 a 2 (ou 3) peças; quem chega
   exatamente no alvo vence. As ideias novas são **esperar a vez** (jogar fora da vez é recusado) e
   **regra válida** (passar do alvo é recusado, mesmo na vez certa). A vez passa sozinha para a
   próxima pessoa da sala.
3. **Ação, resultado decidido pela sala.** Pega-bandeira (o primeiro pedido confirmado perto da
   bandeira vence), corrida até a chegada ou coleta para si (quem junta primeiro vence). A ideia
   nova é o **resultado único**: duas pessoas podem apertar ao mesmo tempo, mas só uma vence, e
   depois do fim ninguém muda o vencedor.
4. **Híbrido, as três partes na mesma sala** (Jogo 2D, Jogo 3D e Pygame Zero): a turma abre os
   baús juntos, cada um escolhe a equipe (Sol ou Lua) na sua vez e as equipes disputam as
   estrelas. As ideias novas são as **fases que mudam quando o estado pede** (todos os baús
   abertos, todos escolheram), os **pedidos com referência** (qual baú) e **com escolha** (qual
   equipe) e as **equipes**.

Entre os motores, a sugestão é começar pelo Jogo 2D ou pelo Turtle (o Turtle desenha e corre;
não tem tiro), seguir para o Pygame Zero, o pygame-ce e o Raylib 2D e deixar o 3D (Jogo 3D, Jogo 3D
Avançado, Mundo 3D e Raylib 3D) para quem já conhece o motor.

## O que é da sala e o que é da tela

Todo exemplo separa duas coisas, e o guia de cada um lista as duas (`sharedState` e `localState`):

- **Da sala (compartilhado):** onde cada personagem está, o placar, o total, de quem é a vez, a
  equipe de cada um e quem venceu. A tela só mostra o que a sala confirmou (`mp.sharedValue`,
  `mp.teamScore`, `mp.isMyTurn`, `mp.roundResult` no JavaScript; `sz.shared_value`,
  `sz.team_score`, `sz.is_my_turn`, `sz.round_result` no Python).
- **Da tela (local):** as cores, o chão, os textos e o aviso que aparece só para você. Mudar isso
  não muda a partida de ninguém.

As teclas **pedem** jogadas (`mp.submitTurn`, `mp.requestAction`; `sz.submit_turn`,
`sz.request_action`). A sala pode recusar, e a tela continua igual.

**Um pedido por aperto.** A sala confere cada pedido com o estado que a tela viu (a revisão). Dois
pedidos da mesma tela no mesmo instante: o primeiro é conferido e o segundo chega velho e é
recusado. Por isso o híbrido tem uma tecla para cada baú (o número dele), e não um laço que pede
todos de uma vez: a execução nativa da MP-51 (29/12/2026) mostrou que, com o laço, só o primeiro baú
abria.

## Os 33 exemplos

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

Teclas: setas para andar; **1, 2 ou 3** para somar nos turnos do plano (**Q, E ou R** nos motores
3D); **espaço** para pegar a bandeira ou marcar a estrela (Turtle); nos híbridos, **1, 2 ou 3** para
abrir o baú com esse número (os baús ficam em fila, da esquerda para a direita; o Jogo 3D tem dois,
1 e 2) e **S** ou **L** para escolher a equipe (**Q** ou **E** no 3D).

## Como usar com a turma

1. Abra (ou crie) um projeto do motor com o Multiplayer instalado.
2. Na aba "Quatro jogadores", abra "Exemplos de referência" e escolha um exemplo.
3. "Usar este exemplo" troca o código do projeto pelo do exemplo (o editor pede para confirmar).
4. "Abrir as quatro telas" e jogue com até quatro pessoas. Leia junto o passo a passo do exemplo.
5. Depois, mude uma coisa de cada vez: a meta, o alvo, o passo máximo, a posição de um item. O
   código das regras fica no começo do arquivo, e o jogo da tela, depois do comentário "2. O jogo
   na sua tela".

## Vocabulário na tela da criança

Frases curtas, uma ideia por frase, passo a passo. Na tela e no passo a passo usamos "a sala",
"a turma", "a sua vez", "o placar", "a equipe", "o pedido". Não usamos "servidor", "kernel",
"sincronizar", "latência" nem "pais" (o teste `texto para criança` confere). As palavras técnicas
ficam só nos objetivos de aprendizagem e neste guia, para a equipe.

## O que o executor confere em cada exemplo

| Conferência | O que prova |
| --- | --- |
| `abre-no-editor` | O código abre no editor: a Ponte (JavaScript) ou o analisador do Python montam os blocos, e os blocos Multiplayer prometidos estão lá. |
| `regras` | O compilador devolve exatamente as regras do catálogo, no modo e nas modalidades do exemplo. |
| `objetivo-completo`, `conta-uma-vez`, `teto-de-pontos` | Cooperação: a meta completa uma vez, sem contar item duas vezes nem passar do teto. |
| `vez-recusada`, `vez-roda`, `jogada-invalida-recusada` | Turnos: fora da vez é recusado, a vez passa por todos e a jogada que passa do alvo é recusada. |
| `longe-recusado`, `chegada-primeiro`, `pontos-de-cada-um`, `depois-do-fim-recusado` | Ação: a distância é regra, quem chega primeiro vence, cada um tem os seus pontos e o fim é final. |
| `bau-por-referencia`, `equipe-escolhida`, `transicoes-confirmadas`, `equipe-vence` | Híbrido: o pedido com referência, a escolha da equipe, as três fases em todas as telas e a vitória da equipe. |
| `vencedor-unico`, `mesma-visao`, `sala-viva` | Um resultado só, as quatro telas iguais e a sala sem falha. |
| `alvo-pro`, `alvo-web` (JavaScript) | O mesmo projeto no Pro (descritor das cópias, mesmas regras) e a cópia web (manifesto e código preservado). |
| `alvo-web`, `alvo-pacote-local` (Python) | A cópia web Python é recusada com a frase da plataforma; o pacote do "Baixar fonte" leva o `main.py`, as regras e o kernel. |

## Limites

- O executor roda no Bun: a partida é a do kernel qualificado na sala do laboratório, e a tela de
  cada motor (os desenhos e as teclas) é a que os harness de cada motor já provam (MP-33 a MP-43).
  O código de tela dos exemplos não roda aqui, só no editor.
- Python na partida depende da release do ambiente com o Multiplayer de cada motor (MP-39 a MP-43).
- A ajuda do Zappy sobre os exemplos é a MP-52.
