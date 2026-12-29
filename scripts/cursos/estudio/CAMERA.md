# Câmera e revisão por fala

Abra o [capítulo de câmera da proposta](../../../docs/propostas/aulas-animadas-2026-12-21/index.html#camera) e o storyboard da aula. Para cada fala, escreva o que a pessoa precisa enxergar e quando pode tirar os olhos dali. Uma mudança na fala pode pedir só um gesto ou o destaque de uma peça.

## Decisões de direção

| Momento | Enquadramento e verificação |
| --- | --- |
| A pessoa se apresenta | Comece com a pessoa centralizada, da cintura para cima. Veja a mão inteira no ponto mais alto do aceno. Abra espaço no lado certo antes de apresentar outra pessoa. |
| Uma personagem responde | Mostre a reação de quem escuta e a boca de quem fala. Preserve os lados da conversa. Quando o mascote fala, confira no celular se dá para distinguir a boca. |
| Uma ação produz um resultado | Mostre primeiro onde está o objeto. Aproxime antes da ação. Mantenha o quadro parado do toque até a consequência visível. Verifique ponta do dedo, alvo, sentido e chegada. |
| A criança imita | Mostre a demonstração maior, depois o conjunto para a imitação. Confira mãos, cabelo e mangas antes, durante e depois de cada contato. Um som por batida. |
| Há uma sequência ou comparação | Alinhe posições. Preserve os dois termos da comparação. Use arcos, gestos ou uma mudança por vez. Se o fundo contém cartões, separe os cartões do fundo e mova-os com as figuras. |
| Há uma pergunta | Situe as lacunas e termine o movimento antes de dar a vez ao aluno. Na espera, sem antecipar a resposta, efeitos, piscar automático ou mudança de câmera. |
| A aula recomeça em outro dia | Recupere o exemplo na voz e na imagem. Reproduza a parte isoladamente. Preserve as margens de corte. |
| Encerramento | Aproxime quem convida para a atividade. Desloque a pessoa para o lado se ainda for preciso ver o material. Deixe os próximos passos reconhecíveis. |

No Faísca, valide o que se entende sem leitura. Nos cursos juvenis, conserve a relação entre ação e consequência, inclusive em capturas de ferramenta. Para pais, estabeleça a situação familiar e mostre a reação da pessoa antes de voltar à explicação. Use uma vista superior apenas com arte desenhada para esse ângulo.

## Como escrever na receita

A lista `camera` segue a ordem da fala. O campo `plano` descreve a intenção. O que se vê depende da geometria e do tempo. Este é o início da [primeira parte de Computação](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a01-p01.json).

```json
{
  "plano": "medio-da-professora",
  "alvo": "helena",
  "ate": { "fala": "comigo está", "offset": 0, "vez": 1 },
  "zoom": 2.35,
  "centroX": 910,
  "centroY": 306,
  "entradaS": 0,
  "saidaS": 0,
  "compor": [{ "ids": ["helena"], "dx": 685, "dy": -78 }]
}
```

- Omita `de` para começar no quadro zero e `ate` para segurar até o fim. Prefira frases exatas. Use `vez` em frases repetidas, `fim` para contar da última sílaba e `offset` em segundos. Confira novamente depois da voz definitiva.
- `entradaS` e `saidaS` são as durações antes de `de` e depois de `ate`. Zero faz corte direto. Para dois planos contíguos, use a mesma âncora no fim do primeiro e início do segundo com saída e entrada zero. A transição usual leva 0,5 s para entrar e 0,38 s para sair. Não sobreponha transições.
- A câmera acompanha a explicação. Mantenha o alvo até o resultado ficar claro. Se for preciso estender o plano em silêncio para concluir uma ação, use `junto: true` nos movimentos envolvidos. Durante uma pergunta de previsão, aguarde a criança antes de mostrar a resposta.
- Se a mão espera uma resposta parada, deixe a mão inteira dentro do quadro. Uma ponta de dedo na borda parece erro. Termine o contorno antes do corte: um quadro a mais já pisca na cena seguinte. Quando um toque causa uma resposta, o personagem só começa a se mexer depois do toque; conte o preparo do gesto (a palma começa a subir 0,4 s antes do contato).
- Use `centroX` e `centroY` juntos para direção manual em 1920 × 1080. Sem `centroY`, o enquadramento usa a caixa do alvo. Em `compor`, cada grupo recebe uma escala uniforme em torno da origem da cena e depois `dx` e `dy`. A câmera enquadra o resultado. Para retirar uma camada do plano use `ocultar`. Preserve o desenho e o movimento interno. Inclua as peças dependentes no mesmo grupo.
- Confira rosto, mãos, pontas e lacunas no intervalo x 84–1836 e y 92–1008. Mantenha o essencial fora da faixa de legendas y 922–1022. O teste de alvo não detecta todas as oclusões. Veja os quadros em 360 px e em tela cheia.
- O esboço Faísca sugere a abertura central nas apresentações pessoais. A composição dos demais planos exige conferir as peças da aula. Quando o cenário mudar, recalcule as posições. A aula 1 emprega o mesmo plano para mostrar a fila e os arcos, pois outra aproximação esconderia parte do padrão.

## Conferência por aula

Na raiz de Sistema Zero, com os recursos descritos no [README](README.md), faça o ensaio e abra o HTML indicado no terminal.

```powershell
bun scripts/cursos/estudio/producao.ts ensaio computacao-faisca 1
bun scripts/cursos/estudio/revisar-camera.ts computacao-faisca 1 --ensaio
```

Depois da montagem com voz, retire `--ensaio` para conferir o EdiSVG. A revisão usa as âncoras do storyboard, acrescenta gestos e pausas e indica divergências entre os tipos declarados. O HTML amostra um instante por fala. Confira o movimento e as trocas no vídeo também. A revisão gera quadros localmente e não pede vozes.

Para comparar duas versões com o mesmo relógio, indique arquivos existentes e escolha uma saída nova. As notas editoriais são opcionais, organizadas por clipe e frase. Mantenha o MP4 atual junto ao HTML ao mover a revisão.

```powershell
bun scripts/cursos/estudio/revisar-camera.ts computacao-faisca 1 --anterior=anterior.mp4 --video=atual.mp4 --saida=revisao.html --notas=docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-1.camera.json
bun test scripts/cursos/estudio --timeout 90000
```

Ouça a aula sem imagem para conferir a retomada. Veja sem som para conferir a relação entre instrução, ação e resultado. Reabra o ZIP em outra pasta e confira o vínculo de cada EdiSVG e seu áudio. A entrega entre computadores continua sendo o pacote editável.

## Computação 2 como exemplo de movimento

Na [primeira parte](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a02-p01.json), as tampas e os desenhos das caixas vêm à frente dos brinquedos. Leve todas as peças da mesma casinha juntas quando mudar a composição. Confira o chão sob cada objeto e a ponta do dedo ao apontar.

Na [segunda parte](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a02-p02.json), a pose `bater-asas` precisa de ao menos um segundo e espaço para os dois braços. O corpo e a asa do pássaro compartilham deslocamento e duração em `mover`. Só a asa recebe `oscilar`, com a origem da rotação na articulação. Use `som.efeitos` para ligar o som a uma palavra e confira a sincronização no áudio final. O pássaro fica imóvel até a confirmação da Helena. Evite som duplo ao reutilizar a abelha, que já tem efeito automático. Use `silenciosa` quando escolher outra entrada de som.

Para revisar as duas partes e as quatro esperas sem gerar nova voz, mantenha o MP4 ao lado da página e execute na raiz do Sistema Zero com o projeto montado.

```powershell
bun scripts/cursos/estudio/revisar-camera.ts computacao-faisca 2 --video=aula-2.mp4 --saida=revisao-2.html --notas=docs/aulas-interativas/faisca/computacao/producao-flat2d/aula-2.camera.json
```

## Computação 3 e objetos na mão

- Na [brincadeira da meia](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a03-p01.json), reserve pelo menos um segundo para cada gesto de imitação (`vestir-meia` e `calcar-tenis`). Enquadre as mãos e o objeto. Confira se o tempo de resposta começa depois da demonstração completa. Use âncoras distintas quando o convite repetir uma frase da explicação.
- Na [cozinha](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a03-p02.json), a peça `na-mao` inclui os dedos que seguram o copo. `pegada` identifica o ator e o ponto do pulso em coordenadas locais da arte. O braço do lado direito da tela acompanha esse ponto. Mantenha a peça à frente, com os mesmos tempos de entrada e saída do ator. Use trajetos retos e agrupe ator, bigode e copo em todos os reenquadramentos. Verifique a posição do pulso durante o movimento e a volta da mão em repouso. O copo deve baixar antes da fala.
- A revisão inclui três pausas e os 16 planos do roteiro. Confira os sons de tecido, pisada, gole e vidro no MP4 e abra o ZIP em outra pasta para testar os vínculos.

## Computação 4 e a leitura de trajetos

- Na [primeira parte](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a04-p01.json), demonstre um passo em um quadro separado. Deixe o desafio intacto e espere o fim da instrução completa antes da pausa. Use `entrada: "crescer"` nas setas para ampliar em torno do centro. Evite movimentos simultâneos nos primeiros 0,38 s. Confira a direção do dedo e a ponta da seta em cada close.
- Na [segunda parte](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a04-p02.json), coloque cada rota sobre o mapa com a mesma origem e escala. Use um SVG com segmentos `path` consecutivos diretamente na raiz, em ordem de percurso. Defina `tracarS` em segundos e mantenha as duas rotas até a comparação da chegada. Use `entrada: "fixa"` no mapa para evitar deslocamento durante a fusão. Os sons `trilha` e `sinal` marcam o percurso e a chegada.
- Confira os quatro intervalos de resposta, a retomada e a troca de voz do Zappy. Na volta ao tabuleiro, retire os trajetos antes de pedir que a criança planeje o voo.

## Computação 5 e a correção de um plano

- Na [torre da Debinha](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a05-p01.json), só a peça solta muda de posição. Em cada trecho de `mover`, `graus` define o ângulo final em torno do canto superior esquerdo. Com `encaixarCom`, passe o ator e as coordenadas locais do pulso na peça. Mantenha o objeto atrás da mão. Reserve ao menos 0,25 s para alcançar a peça, 0,4 s para movê-la e 0,32 s para soltar. Confira o cotovelo e o cabelo no meio do movimento.
- Acenda somente a instrução em teste. No impacto, sincronize o som `pedra` com o recuo de voo `susto` do Zappy. Deixe o recuo terminar antes da fala. Ao trocar de voz, ouça o fim da palavra anterior e a primeira sílaba da próxima.
- Na [previsão](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a05-p02.json), use os gestos `joinha-cima` e `joinha-baixo` com o braço à direita da tela. Deixe os dois ícones visíveis durante a espera. Coloque a pausa de localização depois de “Aponte”. Espere o fim da resposta para realçar a diferença entre os dois tabuleiros.

## Computação 6 e a mudança de condição

- Na [calçada](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a06-p01.json), combine `dar-mao-d` da Helena com `dar-mao-e` da Debinha pelo mesmo intervalo. As poses pressupõem as posições e escalas dessa receita. Reenquadre as duas juntas e confira o contato no vídeo. O outro braço da Helena usa o alvo do sinal verde.
- Para imitação, use `mao-pare` com a palma voltada para a câmera. Reserve 0,88 s para `dedos-andando` antes da pausa. Ajuste a troca de fundo e a câmera para o centro da transição `iris`, com 0,45 s livres de cada lado. Na porta, preserve a visibilidade das duas opções durante a pergunta.
- No [piquenique](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a06-p02.json), dê espaço até as duas bordas para `bracos-abertos`. Volte ao repouso antes de `telhado`. A Helena precisa de 0,62 s para levantar os braços e mais 0,62 s para voltar ao repouso depois da pausa. Confira as pontas dos dedos acima do cabelo em close.
- Mantenha os dois combinados em cena. Ao mudar o tempo, preserve as posições da árvore, da casinha e da cesta. Sincronize o efeito `chuva` com a chegada das gotas e deixe 1,82 s para o som terminar antes da resposta. Confira a fala da Debinha e a pergunta do Zappy em suas próprias tomadas.

## Computação 7 e os botões

A procura do ursinho termina antes da brincadeira com a lâmpada. A câmera mantém a cama no quadro durante a pergunta e aproxima o brinquedo depois da espera. Na brincadeira seguinte, confira o gesto da Helena, o tempo para imitar, o clique e o efeito visível, nessa ordem.

- No [quarto](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a07-p01.json), use `pressionar` para dirigir o indicador ao centro do alvo. Confira se está ao alcance do braço. Mantenha o mesmo instante para o contato, o clique e a mudança do interruptor. O traçado mostra onde o efeito aparece. O gesto `abracar` foi ajustado para a Debinha com a peça `faisca-toque-abraco`. Reenquadre as duas juntas e confira a entrada e a saída do plano.
- Na [sala](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a07-p02.json), deixe o mais à esquerda e ligar à direita. Confira os dois contatos do Dedé. O movimento do rotor usa `giro` em voltas por segundo, com o eixo no centro da peça. No segundo toque a fita sobe e as hélices aceleram. Congele a imagem nas duas pausas.
- Reserve `fundoIntegral` para cenário ou filtro de luz fixo de 1920 × 1080. Mantenha os objetos didáticos e o texto na área protegida. Revise também o tamanho aparente dos símbolos na tela de um celular.

## Computação 8 e as duas buscas

No [álbum](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a08-p01.json), use `mover[].proporcao` para animar o tamanho de uma imagem. O valor é relativo à escala da peça na receita. A flor vai a 0,62 e volta a 1. As coordenadas indicam o canto superior esquerdo do novo tamanho. Confira o toque, a miniatura e a reabertura em sequência. Para comparar dois desenhos, preserve cor e orientação. Mantenha a resposta oculta até o fim da espera.

Nas [caixas](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a08-p02.json), mantenha os mesmos deslocamentos e tempos na caixa, tampa e marca. Separe as trajetórias na vertical antes da passagem horizontal. Confira o meio do cruzamento. Na volta à atividade, mostre as alternativas nas posições iniciais sem indicar uma delas.

## Computação 9 e o tempo de decidir

Na [cena da flor](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a09-p01.json), preserve a autoria. A primeira espera termina antes de aparecer o balão. A segunda termina antes de a folha entrar na pasta. Desenhe a frente da pasta por cima da folha e o fundo atrás dela. O ensaio da frase de permissão mantém a pasta fechada.

No [pedido de foto](../../../art/aulas/receitas/computacao-faisca/computacao-faisca-a09-p02.json), use a voz da Debinha para chamar a Helena. Confira o início de “Helena” e o fim de “ajudar” em velocidade normal. No descanso, confira as pontas dos dedos das duas personagens e o cabelo durante o percurso inteiro. A tela permanece apagada. A volta dos braços ao repouso precede o corte para a Helena.

## Conferir cada corte e cada mão

`python scripts/cursos/estudio/cortes.py PASTA_DO_FILME folha.jpg` gera uma folha com os quadros 1, 3, 5 e 12 depois de cada corte. Procure peça que ainda está surgindo, fundo errado e mão solta.

A mão da `pegada` é uma peça separada do braço. Se um objeto passa na frente do braço e a mão fica na frente do objeto, ela parece solta. Mantenha a mão atrás do objeto quando ela descansa e só a mostre na frente enquanto o punho estiver inteiro fora dele, como na [Matemática 11](receita_sacola.py).
