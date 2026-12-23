# Matemática da Faísca em flat 2D: o acervo da produção

Curso **Um mundo de descobertas matemáticas** (Faísca, 5 e 6 anos): 12 aulas, 24 clipes, cerca de 29 minutos (1.718 s estimados com as pausas de participação, antes das margens de corte). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md).

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-12.storyboard.md` | Os dois clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 24 clipes, para montar no EdiSVG (planos, eventos, poses, pausas e o último quadro) |
| `storyboards.py` | A fonte das cenas. Escreve os storyboards e o `cenas.json` (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt`, Na tela, Rever do jogo e vocabulário |

A fala não mora aqui. Ela vem de `FAISCA_VIDEO` em [`pedagogia.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/pedagogia.py), passa pelo gerador e chega aos roteiros (`../aulas/NN-*.roteiro.md`) e ao `.elevenlabs.txt` de cada aula. Para mudar uma frase:

```powershell
# 1. editar FAISCA_VIDEO em docs/aulas-interativas-tecnico/matematica-olimpica/producao/pedagogia.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --so-faisca
# 2. se a frase era âncora, ajustar storyboards.py
python docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/faisca/matematica-olimpica/producao-flat2d/conferir.py
```

O `--so-faisca` regera só a Faísca (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-faisca.ts` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo (`packages/core/src/activity-games/explorador/a1-aulas.ts`, `a2-aulas.ts`, `a3-aulas.ts`), o `conferir.py` acusa: troque o Rever lá e rode o `--so-faisca` de novo.

## Como cada clipe funciona

- **Clipe 1 (`video-N-ideia`)**: uma situação de casa ou de brincadeira com Dedé ou Debinha, a pergunta, a pausa para a criança, a resposta mostrada naquela situação, a ideia numa frase e um pedido de gesto (apontar, mostrar nos dedos, passar o dedo no ar). A brincadeira prepara a primeira ação do Faça você. Se mudar de objetos, mostre o que continua igual.
- **Clipe 2 (`video-N-exemplo`)**: retome a situação em uma frase e mostre o que a criança precisa saber para brincar. Apresente o desafio inicial do jogo, faça a pergunta e segure a imagem durante a resposta. A partir da aula 4, a Helena volta em plano médio ao lado do desafio e diz “Agora é a sua vez!”. Convide a agir sem revelar a solução ou instruir sobre a navegação. Siga a [receita do Faísca](../../../../../scripts/cursos/estudio/README.md#faísca--assistir-junto-ou-em-dias-diferentes).
- **Pausa de participação**: cada `[short pause]` da fala usa o tempo indicado por `pausaS` no storyboard, em geral 3 ou 4 s. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio é ajustado na montagem (contrato de voz, "Pausas e cortes"). Entre os dois clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes. Entra no começo, sai do quadro quando o conteúdo precisa da tela (planos `detalhe`, `superior` e `comparacao`, em que só a voz conduz) e volta para o convite final.
- **Crianças**: Dedé e Debinha atuam na cena e, em onze clipes, dizem uma frase curta com a própria voz (`../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Eles nunca falam no clipe em que o Zappy fala, e a frase nunca responde à pergunta do vídeo.
- **Zappy**: entra em 9 dos 24 clipes, com uma dúvida curta ou um engano que a criança desfaz. Ele fala com a própria voz ([zappy-videos.elevenlabs.txt](../vozes/zappy-videos.elevenlabs.txt)), a Helena responde pelo nome, e ele nunca dá a resposta (regras em `zappy_no_video.py`). Na página, continua acompanhando o Faça você.
- **Alinhamento**: cada storyboard declara a BNCC e o que a aula prepara para a OBMEP Mirim e o Canguru ([ALINHAMENTO.md](../../ALINHAMENTO.md)).
- **Texto na cena**: só numerais grandes (56 px ou mais, quando um número é contado) e os cartões de pista desenhados. Nenhuma palavra escrita é necessária para entender a cena.

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem Helena, Dedé criança e Debinha criança, de frente, com cabeça, olhos, pálpebras, sobrancelhas, óculos, dez bocas e membros separados, e mãos em repouso, apresentar e apontar. O figurino é uma camada do rig: trocar a roupa da cena não redesenha o personagem. As cores-assinatura ficam (azul-marinho e tênis vermelho no Dedé, rosa na Debinha, azul-marinho na professora).

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Figurino de professora do acervo, definido em `art/aulas/flat-2d` (chave `helena`) | todas | existe (figurino padrão) |
| `dede-casa` | Dedé | Camiseta azul-marinho com a estrela amarela, bermuda cinza, meias e tênis vermelho | 1, 3, 5, 10, 11, 12 | existe a camiseta; **falta** a bermuda (o padrão é calça) |
| `dede-casa` nas aulas 7 a 9 | Dedé | Camiseta azul-marinho com a estrela amarela, calça e tênis vermelho | 7 a 9 | Produzido com o figurino padrão |
| `debinha-casa` | Debinha | Vestido rosa de gola clara, legging azul-marinho e sapatilha rosa | 4, 6, 8, 10, 12 | existe (figurino padrão) |
| `debinha-praca` | Debinha | Vestido rosa e óculos da Debinha criança | 2 | usado nas duas partes |
| `debinha-jardim` | Debinha | Vestido rosa, galochas rosa (pedras do jardim) | 6 | **falta** as galochas |

## Poses e expressões

| Pose | Quem usa | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso`, `apresentar`, `apontar-d`, `apontar-e` | Helena, Dedé, Debinha | sim | rig atual (mão aberta, apresentar e apontar, lado anatômico registrado) |
| `escuta` | Helena (44 vezes, toda pausa) | **falta** | cabeça um pouco inclinada para a criança, mãos juntas na frente da cintura, boca `rest`; piscada pontual, sem gesto |
| `contar-dedos` | Helena, Dedé, Debinha | **falta** | mão com 1 a 5 dedos levantados, cinco desenhos por lado, trocados no número falado |
| `palma` | Debinha (aula 4) | em uso | duas mãos se encontrando na frente do peito; preparação e volta ao repouso |
| `pensar` | Dedé e Debinha | **falta** | mão no queixo, olhar para cima |
| `comemorar` | Dedé e Debinha | **falta** | braços para cima com punhos fechados (pode partir do `maos-ao-alto` com mão fechada nova) |
| `maos-ao-alto` | Dedé (aula 12) | parcial | rotação de braço e antebraço existe; falta testar o gesto extremo sem fissura no ombro |
| `surpresa` | Dedé e Debinha | parcial | olhos e sobrancelhas existem; falta o conjunto (boca `O`, ombros para cima) |
| `sentado` | Dedé e Debinha | **falta** | corpo sentado no chão de pernas cruzadas e sentado à mesa (duas variações); hoje só há a vista de frente em pé |
| `agachado` | Dedé e Debinha | **falta** | agachado de frente, para o tapete e as bonecas |
| `olhos-fechados` | Dedé (aula 11) | parcial | pálpebra fechada existe; falta mantê-la com a mão sobre a caixa |

Expressões usadas: `curiosa`, `duvida`, `descoberta`, `atencao` e `satisfeita` (Helena); `surpresa` aparece só como pose das crianças. Existem como controles de olhos, sobrancelhas e boca; falta registrar cada uma como conjunto nomeado no EdiSVG.

Vista três quartos: não é necessária nestes 24 clipes. Helena fica de frente, à esquerda do quadro, olhando e apontando para a direita; quando o conteúdo ocupa a tela, ela sai.

## Aula 1 · Um lugar para cada peça

O [projeto editável no acervo privado](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-1-2026-12-22T22-27-36-469Z-b509f1.zip) contém a montagem EdiAula e as duas partes em EdiSVG. A versão de revisão tem 4.733 quadros a 30 fps. O corte fica no quadro 2.347 (01:18,233), dentro de uma pausa de 3,18 s.

Antes de gravar cada aula, compare o exemplo com a primeira tela do jogo. Confira se a criança consegue responder antes da pista e se entende a segunda parte mesmo depois de um dia. Nesta aula, retome os mesmos quatro ursinhos, mova cada um para a fila uma única vez e deixe os quatro lugares e as três peças do jogo sem solução. Confira as seis pausas no MP4 e escute os finais de “cadeira” e “ursinhos” ao remontar com outras tomadas.

## Aula 2 · O que chegou e o que saiu

O [pacote editável da aula 2](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-2-2026-12-22T22-50-31-633Z-3d7483.zip) traz as duas partes no EdiAula. As [notas de câmera](aula-02.camera.json) acompanham as receitas do EdiSVG. O vídeo tem 3.866 quadros a 30 fps. Para separar as partes, corte no quadro 1.817 (01:00,567), no silêncio de 3,2 s entre as falas.

- A Debinha diz “Olha, estão chegando mais dois!” com a voz DeboraPro. Use a tomada da Helena correspondente ao texto revisado, que passa diretamente ao pedido de apontar. A gravação integral anterior continua guardada no acervo.
- Nas sete pausas, espere a resposta antes de destacar a dupla ou mostrar números. Verifique o caminho até o ninho quadro a quadro. A palha fica atrás dos patinhos.
- O jogo começa com quatro pedras cinzas no lago e duas laranjas no carrinho. Mantenha as cores e posições enquanto a Helena explica a ida e a volta. A criança faz as duas ações no jogo.

## Aula 3 · Como deixar os grupos iguais

O [pacote editável da aula 3](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-3-2026-12-22T23-20-09-573Z-3c9ca3.zip) contém o EdiAula e os dois EdiSVG. Consulte as [notas de câmera](aula-03.camera.json). A montagem tem 4.603 quadros a 30 fps. Corte no quadro 2.211 (01:13,700), durante o silêncio.

- Na primeira parte, ligue um carrinho de cada garagem por vez. Espere a previsão da criança antes de destacar as duas sobras. Mostre o mesmo tipo de ligação entre Dedé e Debinha. Zappy fala por si ao perceber que ficou sem par.
- Reabra a segunda parte com quatro carrinhos na garagem azul e dois na amarela. Depois do pedido do Dedé, acompanhe a transferência do carrinho vermelho sem cortes. Conte os três de cada lado e refaça os pares.
- Preserve três pausas para resposta em cada parte. No convite ao jogo, mostre cinco morangos em um prato e três no outro. Deixe a criança decidir qual morango mover.
- Confira os braços do Zappy com as asas abertas e durante a fala. O gerador de protótipos espelha as três peças do braço esquerdo no eixo central do SVG. Use o protótipo da aula para preservar a correção.

### Volume a partir da aula 3

Na Matemática do Faísca, o estúdio mede cada tomada em mono e nivela as vozes antes de inserir os diálogos e as pausas. Para a revisão, espere cerca de −18 LUFS integrados no MP4 e pico real abaixo de −1 dBTP. Escute a passagem da Helena para os outros personagens e a retomada no mesmo volume. Confira também o arquivo final com o comando abaixo. As aulas 1 e 2 mantêm a mixagem anterior.

~~~sh
ffmpeg -hide_banner -nostats -i aula.mp4 -vn -af ebur128=peak=true:framelog=verbose -f null -
~~~

## Aula 4 · A parte que recomeça

O [pacote editável da aula 4](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-4-2026-12-23T00-01-52-008Z-dd72f5.zip) contém o EdiAula e os dois EdiSVG. Consulte as [notas de câmera](aula-04.camera.json). A montagem tem 4.088 quadros a 30 fps. Corte no quadro 2.167 (01:12,233), dentro dos 3,24 s de silêncio entre as partes.

- **O pedacinho que volta**. Mostre seis contas, uma por vez. Espere a criança descobrir o grupo antes de contornar cada trio. O som `motivo-tres-notas` repete a mesma frase musical duas vezes, acompanhando as notas na tela. Só revele a sétima conta depois do palpite.
- **Um ritmo com o corpo**. Retome o colar para quem voltou em outro dia. A Debinha apresenta o ritmo com a própria voz. Confira a boca na troca de locutora. Sincronize `palma` com o encontro das mãos e `toque-mesa` com o contato no tampo. Mantenha o quinto lugar em aberto para a criança completar a sequência no jogo e indicar a dupla que volta.
- Na volta ao ateliê, confira a distância entre o cabelo da Helena e a primeira carta. Durante o convite, verifique as cinco cartas, o gesto da professora e a interrogação. Use a tomada montada `voz-fdc19153982c919adc1d9769`. A ficha de origem identifica os trechos da voz da Helena nas aulas 4 e 2 e os pontos de corte.
- Preserve as seis pausas de participação, três por parte. As duas imitações duram três segundos cada e as outras quatro esperas duram quatro segundos cada.

## Aula 5 · A forma continua quando gira

O [pacote editável da aula 5](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-5-2026-12-23T00-30-23-768Z-a0896b.zip) leva o EdiAula e os dois EdiSVG. Consulte as [notas de câmera](aula-05.camera.json). A montagem soma 4.220 quadros a 30 fps. O corte fica no quadro 2.103 (01:10,100), entre as duas falas.

- **Contar os lados com o dedo**. O Dedé anuncia a pipa com a própria voz. A estrela marca o canto inferior direito. Na mesa, deixe só uma estrela. No traçado, confira a ponta do dedo no início, no meio e no fim de cada lado. O número fica sobre o papel depois da passagem do dedo. Mostre o encontro de dois lados e compare o canto do papel com o da página do caderno.
- **Girou e continua quadrado**. Reapresente a pipa para quem voltou em outro dia. Gire o papel 45 graus em torno do centro, com a estrela presa ao mesmo canto. A fala do Zappy é um palpite. Espere a resposta antes da contagem. Compare figuras do mesmo tamanho e mostre a estrela na pipa pronta. Mantenha o triângulo de [a2-aulas.ts](../../../../../packages/core/src/activity-games/explorador/a2-aulas.ts) sem lados destacados. A Helena volta ao lado dele para convidar a criança a contar e procurar triângulos em outras posições.
- Preserve as três esperas de cada parte, 22 s ao todo. Na primeira, procure a estrela, conte os lados e faça o gesto no ar. Na segunda, avalie o palpite do Zappy, encontre a estrela na pipa e conte os lados do triângulo.

## Aula 6 · Do começo até o destino

O [pacote editável da aula 6](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-6-2026-12-23T08-57-33-412Z-57e6eb.zip) contém o EdiAula e os dois EdiSVG. As [notas de câmera](aula-06.camera.json) acompanham as falas. São 3.811 quadros a 30 fps. O corte fica no quadro 1.919 (01:03,967), dentro de 3,15 s de silêncio.

- **A casa do começo não é passo**. O pino da Debinha espera na casa da bandeira. O dado mostra três e a criança aponta a chegada antes de ver a contagem. O Zappy pergunta se a casa do começo conta. O pino pousa em cada número. Depois a criança refaz o caminho com o dedo.
- **Pedra por pedra**. Reapresente o jogo de trilha e leve a ideia para o rio de [a2-passos.tsx](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a2-passos.tsx). A bandeira laranja marca o começo nos dois lugares. Cada pezinho da placa vale um pulo. Mantenha a placa com dois pezinhos e a Debinha na primeira pedra ao passar para a atividade.
- Reserve 4 e 5 segundos na primeira parte e 4 e 4 na segunda. Nos 17 segundos de participação, mantenha o quadro sem pistas novas.
- A atividade usa a mesma Debinha e o mesmo rio do vídeo. Se a personagem mudar, gere de novo o desenho dela com [ilustra-das-atividades.ts](../../../../../scripts/cursos/estudio/ilustra-das-atividades.ts) e confira os dois momentos em `/faca-voce?manifesto=matematica-olimpica/6`, da página de teste do Kids.
- Edite as artes em [arte_trilha.py](../../../../../scripts/cursos/estudio/arte_trilha.py) e as cenas em [receita_trilha.py](../../../../../scripts/cursos/estudio/receita_trilha.py). Os dois escrevem os SVGs e as receitas.

## Aula 7 · Peças que formam outra figura

O [pacote editável da aula 7](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-7-2026-12-23T08-26-37-581Z-1789f2.zip) contém o EdiAula e os dois EdiSVG. As [notas de câmera](aula-07.camera.json) acompanham as falas. São 4.155 quadros a 30 fps. O corte fica no quadro 2.017 (01:07,233).

- **Sem buraco e sem peça em cima**. Uma peça do tapete fica afastada da outra. A criança aponta o vão e acompanha a correção. A pergunta do Zappy motiva o segundo teste. A lua fica parcialmente coberta e o chão reaparece à direita. A pergunta final prepara o giro das estrelas.
- **Girar para caber**. Reapresente o tapete do Dedé. Deixe a sobra e o buraco visíveis antes da reação dele. Espere o gesto da criança, gire a faixa de estrelas e encaixe. Mantenha as bandejas de [a2-montar.tsx](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a2-montar.tsx) com as peças nas posições de partida. A Helena convida a arrastar, depois explica como girar.
- Reserve 4, 3 e 3 segundos na primeira parte e 3, 4 e 4 na segunda. Nos 21 segundos de participação, mantenha o quadro sem pistas novas.

## Aula 8 · Comparar com o mesmo começo

O [pacote editável da aula 8](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-8-2026-12-23T08-45-14-801Z-9ec0a9.zip) contém o EdiAula e os dois EdiSVG. As [notas de câmera](aula-08.camera.json) acompanham a fala. São 4.831 quadros a 30 fps. Corte no quadro 2.049 (01:08,300).

- **Começar na mesma linha**. A Debinha acha que a rosa é maior. A criança pode apontar as diferenças entre as posições iniciais. Na pista, confira os pés dos dois na linha. De volta à mesa, mova as cobrinhas sem mudar o tamanho. Dê tempo para comparar antes de realçar a cabeça azul.
- **Medir com blocos iguais**. Retome as cobrinhas. A rosa mede três blocos e a azul mede quatro. A guia passa pelo fim da rosa, exatamente entre o terceiro e o quarto bloco da azul. Espere a resposta antes de destacar o bloco a mais.
- Mostre os dois pares de [a2-fitas.tsx](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a2-fitas.tsx) nas posições iniciais. No primeiro, a criança alinha e escolhe. No segundo, mede e conta apenas o que passa. A mão da Helena deixa a bandeirinha visível.
- Reserve 3, 3 e 4 segundos na primeira parte e 4, 4 e 4 na segunda. São 22 segundos para a criança observar e responder.

## Aula 9 · Antes, depois e o que se repete no dia

O [pacote editável da aula 9](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-9-2026-12-23T09-45-53-779Z-4d78aa.zip) contém o EdiAula com os dois EdiSVG. Consulte as [notas de câmera](aula-09.camera.json). São 5.586 quadros a 30 fps. Corte no quadro 2.165 (01:12,167).

- **Lavar, enxaguar e secar**. A hipótese do Zappy inverte as duas últimas ações. A criança prevê o resultado antes de ver as gotas. Na pia, molhe as mãos antes do sabão, retire toda a espuma e só então mostre a toalha. Reserve 3, 4 e 4 segundos para a criança responder e fazer o gesto.
- **Os dias que passaram**. Retome a sequência da pia. O Dedé encontra o casulo já formado. De uma manhã até a manhã seguinte passa um dia. Deixe o primeiro dia sem xis. Marque o segundo e o terceiro abaixo das ilustrações, com um destaque para cada xis na contagem. Reserve 4, 3 e 4 segundos para as três respostas.
- Confira [a3-semente.tsx](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a3-semente.tsx). Mostre a bandeja com broto, plantio e rega. A criança decide a ordem. A partir de 02:38,874 do MP4, mostre a mão plantando, a seta para a direita e o dia em que aparece o broto. Demonstre o toque e o xis abaixo da semana. Retome os dois xis da borboleta com duas bolinhas em um exemplo separado. Termine com o calendário em branco. No jogo, a primeira fala pede apenas o toque no dia seguinte ao plantio. A instrução muda conforme as marcas, inclusive quando a criança pula um dia.
- Edite as figuras em [a3-semente-arte.ts](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a3-semente-arte.ts). Rode `bun scripts/cursos/estudio/arte-semente.ts` na raiz para atualizar as duas pranchas do EdiSVG antes de montar o vídeo. Confira a mão soltando o feijão sobre a cova, a água saindo do regador e o broto com duas folhas no mesmo canteiro.
- No teste [faisca-semente.spec.ts](../../../../../packages/community-kids/e2e-scenes/faisca-semente.spec.ts), a criança troca duas cartas com as vagas cheias, experimenta dias fora do intervalo, conta os xis e corrige a resposta. Para repetir, entre em `packages/community-kids` e rode `bun x playwright test --config playwright.scenes.config.ts faisca-semente.spec.ts`.

## Aula 10 · O que as pistas deixam escolher

O [pacote editável da aula 10](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-10-2026-12-23T10-23-54-131Z-5077bf.zip) contém o EdiAula com os dois EdiSVG. Consulte as [notas de câmera](aula-10.camera.json). São 5.036 quadros a 30 fps. Corte no quadro 2.179 (01:12,633).

- **Uma pista ajuda a escolher**. A Debinha dá a pista com a própria voz. Aguarde a criança apontar antes de realçar os cantos. Percorra a borda do livro e a volta da bola. Ao mudar a pista para páginas, conserve os objetos nas posições originais. Vire a página depois da pausa.
- **Duas pistas**. Retome a bola. Mostre as duas candidatas e teste o palpite do Zappy. O dado tem listras e cantos. A bola listrada atende às duas pistas. Antes do jogo, acompanhe os quatro lados da capa, um de cada vez. A criança escolhe uma peça com três lados, depois procura uma peça com três lados dentro da caixa.
- Em cada parte, preserve as pausas de 4, 3 e 4 segundos. Confira as vozes da Debinha e do Zappy, o movimento da boca e a correspondência dos cartões com a fala.
- Para atualizar a caixa, as pistas e as formas, edite [a3-pistas-arte.ts](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a3-pistas-arte.ts) e rode `bun scripts/cursos/estudio/arte-pistas.ts` na raiz antes da montagem. O gerador lê o jogo sem carregar a resposta na cena. Verifique as duas rodadas com [faisca-pistas.spec.ts](../../../../../packages/community-kids/e2e-scenes/faisca-pistas.spec.ts) pelo mesmo procedimento da aula 9.

## Aula 11 · Pode, não pode, vai acontecer

O [pacote editável da aula 11](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-11-2026-12-23T10-37-15-401Z-40b899.zip) contém o EdiAula com os dois EdiSVG. Consulte as [notas de câmera](aula-11.camera.json). São 3.344 quadros a 30 fps. Corte no quadro 1.635 (00:54,500).

- **O que está lá dentro**. A criança vê os quatro brinquedos entrarem na caixa e continua vendo todos pela janela. O Dedé fecha os olhos para pegar um. Espere a resposta antes do sinal de certo e antes do xis. Percorra os quatro brinquedos quando a Helena responde ao Zappy. O carrinho volta para a caixa antes da pergunta da bola, para a caixa ter de novo tudo o que a criança viu.
- **Quando só tem um tipo**. Retome a caixa, guarde só bolas no saco e compare os dois. Os sinais de dois certos e de interrogação são os mesmos dos cestos do segundo desafio.
- **Ponte para o jogo**. Mostre primeiro a sacola. Cada cesto aparece quando a Helena fala dele, e os cartões só entram na pergunta. O último quadro repete o começo da atividade.
- As seis pausas têm 4 segundos, sem dica na tela. Preserve os olhos fechados do Dedé enquanto a mão procura.
- A caixa, o saco, a sacola, os cestos e os sinais saem de [arte_sacola.py](../../../../../scripts/cursos/estudio/arte_sacola.py), que escreve os SVG do vídeo e o [a3-sacola-arte.ts](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a3-sacola-arte.ts) da atividade. Depois de rodar, formate o arquivo TypeScript com o Biome. As receitas saem de [receita_sacola.py](../../../../../scripts/cursos/estudio/receita_sacola.py). Os dois desafios têm o teste [faisca-sacola.spec.ts](../../../../../packages/community-kids/e2e-scenes/faisca-sacola.spec.ts).

## Aula 12 · Mostre como você descobriu

O [pacote editável da aula 12](https://github.com/informach/sistema-zero-aulas-producao/blob/main/editaveis/matematica-olimpica-faisca/matematica-olimpica-faisca-aula-12-2026-12-23T12-11-02-453Z-99c49e.zip) contém o EdiAula com os dois EdiSVG. Consulte as [notas de câmera](aula-12.camera.json). São 3.767 quadros a 30 fps. Corte no quadro 1.781 (00:59,367).

- **Fila comprida engana**. O Dedé dá o palpite errado com a própria voz. Espere a criança responder antes de mostrar qualquer linha. Cada par ganha a linha quando a Helena fala o número. As setas nos espaços vazios mostram por que a fila ficou comprida.
- **Mostrar como descobriu**. As mesmas quatro bonecas viram uma roda, se espalham e fazem um montinho. Os carrinhos não saem do lugar. Os três cartões mostram jeitos de explicar: apontar, contar nos dedos e falar. A Debinha dá um exemplo com a própria voz.
- **Ponte para o jogo**. O último quadro repete o jardim da atividade, com cinco flores e cinco borboletas, sem linhas. A pergunta fica sem resposta para a criança descobrir jogando.
- As seis pausas têm 4 segundos, sem dica na tela. No pulo das bonecas, mantenha a altura baixa: um pulo maior passa por cima dos carrinhos.
- As filas, as linhas, os cartões, o jardim e as bolachas saem de [arte_pares.py](../../../../../scripts/cursos/estudio/arte_pares.py), que escreve os SVG do vídeo e o [a3-pares-arte.ts](../../../../../packages/member-shell/src/components/activity-library/games/explorador/a3-pares-arte.ts) da atividade. Depois de rodar, formate o arquivo TypeScript com o Biome. As receitas saem de [receita_pares.py](../../../../../scripts/cursos/estudio/receita_pares.py). Os dois desafios têm o teste [faisca-pares.spec.ts](../../../../../packages/community-kids/e2e-scenes/faisca-pares.spec.ts).

## Cenários

A [sala com tapete](../../../../../art/aulas/estudio/faisca-mat-sala.svg) e as peças da primeira aula ficam em `art/aulas/estudio/faisca-mat-*.svg`. Nas próximas aulas, mantenha fundos claros e destaque o objeto da ação pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `quarto-de-brinquedos` | 11 (os dois) | Mesa na frente, janela, bandeirinhas e estante com brinquedos. Nos planos de perto, só a parede clara e as bandeirinhas |
| `sala-tapete` | 1, 3 e 12 (os dois de cada) | Tapete grande visto de frente e levemente de cima, sofá ao fundo, área livre para cadeirinhas, garagens, filas de carrinhos e bonecas. Na aula 12, a mesma sala tem uma mesa na frente, com um tapetinho para as duas filas |
| `mesa-da-cozinha` | 4, 5, 8 e 10 (os dois de cada) | Mesa de madeira de frente, com cadeiras; e a **vista de cima** da mesma mesa, com a beirada reta (aula 8 usa a beirada como linha de partida) |
| `lagoa-da-praca` | 2 (os dois) | Lagoa de frente com margem, ninho à direita e variação de fim de tarde com paleta mais quente |
| `tabuleiro-de-trilha` | 6-ideia | Vista de cima com oito casas grandes em curva, cada uma com um desenho, e a bandeira laranja na casa do começo. O mesmo tabuleiro aparece inclinado na mesa da sala |
| `rio-de-pedras` | 6-exemplo | O rio raso do jogo, com seis pedras em fila, a bandeira laranja ao lado da primeira e a placa de pezinhos |
| `quarto-do-dede` | 7 (os dois) | Quarto de frente e a vista de cima do canto do chão com o contorno tracejado do tapete de encaixe |
| `pia-do-banheiro` | 9-ideia | Pia baixa com torneira, sabão e toalha à vista, espaço ao lado da toalha para o Zappy |
| `jardim` | 9-exemplo | Jardim com arbusto e casulo pendurado; ao lado, a fileira de dias (quadrados grandes com sol ou nuvem, sem nome de dia escrito) |
| `palco-do-jogo` | fim do clipe 2 das 12 aulas | O fundo claro do Faça você. Cada aula monta nele o caso do momento 1 com o visual do jogo (tabela abaixo) |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, para o "Como no vídeo" ser reconhecível. Redesenhar em vetor, no traço da aula, a partir dos componentes do jogo em `packages/member-shell/src/components/activity-library/games/explorador/` (cores em `A1_COR` e nos `*-comum.tsx`). Deixe a navegação e as dicas na plataforma. Mostre somente os elementos necessários à ação explicada. Se a criança precisar tocar para ouvir uma pista, indique o cartão correspondente. Reserve a solução para a criança.

| Aula | Componente | O caso parado na tela |
| --- | --- | --- |
| 1 | `a1-lugares.tsx` | 4 lugares tracejados em fila, 3 peças coloridas fora |
| 2 | `a1-chegou.tsx` | o lago com 4 pedras e o carrinho com 2 na beira |
| 3 | `a1-iguais.tsx` | dois pratos de morangos, 5 e 3 |
| 4 | `a1-bloco.tsx` | figuras palma, toque, palma, toque e o 5º lugar vazio |
| 5 | `a2-gira.tsx` | um triângulo grande, sem números |
| 6 | `a2-passos.tsx` | fila de 6 pedras, Debinha na do começo |
| 7 | `a2-montar.tsx` | grade 5 × 4 com quadrado 2 × 2 e duas peças em pé, depois retângulo 3 × 2 e três peças deitadas |
| 8 | `a2-fitas.tsx` | verde de 6 e rosa de 4 desalinhadas, depois rosa de 5 e verde de 7 na linha, com os trilhos vazios e a bandeja de blocos |
| 9 | `a3-semente.tsx` | três lugares vazios e bandeja com broto, plantio e rega. Depois, os sete dias do calendário sem marcas |
| 10 | `a3-pistas.tsx` | o cartão "três lados" e círculo, quadrado e triângulo. Depois, dois cartões com as peças dentro e fora da caixa |
| 11 | `a3-sacola.tsx` | a sacola com 3 estrelas, os cartões da estrela e da lua na prateleira e os cestos do ✓ e do ✕ vazios |
| 12 | `a3-pares.tsx` | 5 flores em fila comprida no canteiro e 5 borboletas juntinhas embaixo. Depois, o pote com 8 bolachas e duas bandejas vazias |

## Objetos e diagramas

Objetos grandes, contorno firme, cor nunca como única pista (a garagem azul também é a da esquerda; o cartão "não pode" também é tracejado e fica de fora).

- **Aula 1**: `cadeirinha` (×3), quatro ursinhos, um deles com laço azul, quatro numerais, mão de indicação, quatro lugares tracejados e três blocos nas cores do jogo. Consulte as [receitas](../../../../../art/aulas/receitas/matematica-olimpica-faisca) e as [notas de câmera](aula-01.camera.json).
- **Aula 2**: `patinho` (×5, nadando e saindo), `ninho`, `pedra-do-lago`, `carrinho-de-pedras`.
- **Aula 3** usa garagens azul e amarela, seis carrinhos, ligações entre pares, marcação de sobras, seta de transferência, dois pratos e oito morangos.
- **Aula 4** usa o ateliê, a bandeja, o fio, contas redondas e quadradas, molduras de três peças, notas musicais, mão e mesa em detalhe e as cartas de palma, toque e interrogação.
- **Aula 5** usa as artes `faisca-mat-pipa-*.svg` da oficina, o papel com a estrela, as faixas de contagem, o dedo, as marcações de cantos, o caderno, o campo, a pipa e o triângulo do jogo.
- **Aula 6** usa o tabuleiro de cima e na mesa, o pino, o dado com quatro desenhos do giro, a bandeira, os arcos, os numerais e o contorno em `faisca-mat-trilha-*.svg`. O rio, as pedras, a placa, os pezinhos e a Debinha de braços abertos ficam em `faisca-mat-rio-*.svg`.
- **Aula 7** usa as artes `faisca-mat-tapete-*.svg` do quarto, piso, peças, contornos e dois tabuleiros. O fundo da atividade é `faisca-mat-pipa-jogo.svg`.
- **Aula 8** usa as artes `faisca-mat-medir-*.svg` da massinha, da largada, das cobrinhas, dos blocos, das guias e dos dois pares de fitas. Reutiliza a cozinha de Computação, a mesa do ateliê e o fundo de jogo da aula 5.
- **Aula 9** usa as artes `faisca-mat-dias-*.svg` para o lanche, a pia, a sequência, o jardim, o calendário e as duas telas iniciais do jogo. A cozinha vem de Computação.
- **Aula 10** usa as artes `faisca-mat-pistas-*.svg` para os objetos da mesa, as pistas, a contagem dos lados e as duas rodadas. O gesto de toque vem da aula 9.
- **Aula 11** usa as artes `faisca-mat-sacola-*.svg` do quarto, da mesa, da caixa e do saco com janela, dos brinquedos, dos cartões, dos sinais, da mão, da sacola e dos cestos. Os carrinhos vêm da aula 3.
- **Aula 12** usa as artes `faisca-mat-pares-*.svg` da sala, da mesa, do tapetinho, das bonecas, das linhas, das setas, dos seis cartões e do jardim com flores e borboletas. Os carrinhos vêm da aula 3.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 3 | Dedé e Debinha ligados como os carrinhos, com Zappy ao lado | “E eu fiquei sem par!” |
| 4 | Debinha entre dois grupos de três notas, com a mesma melodia duas vezes | “É como o refrão de uma música” |
| 5 | O canto do papel ao lado do canto da página do caderno | “Cada um é igualzinho ao canto de uma folha de caderno.” |
| 8 | Dedé e Debinha lado a lado na linha de largada | “Pra ser justo, os dois saem da mesma linha.” |
| 9 | Zappy propõe secar antes da água. Depois da espera, mostrar as gotas caindo | “Molhadas, Zappy!” |

## Mecanismos usados

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `separar-juntar` (pares), `comparar` (lado a lado, mesma escala), `barra` (blocos de medida em escala fixa), `trajeto` (pulos da trilha), `troca-estado`, `lugar-vazio` (pulsando), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens e comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. Poses que faltam (`escuta`, `contar-dedos`, `pensar`, `comemorar`, `sentado`, `agachado`) e os conjuntos de expressão: servem às 12 aulas.
2. `sala-tapete` e `mesa-da-cozinha` (16 dos 24 clipes) e o `palco-do-jogo` com os 12 casos.
3. Os figurinos `dede-casa` (bermuda) e `debinha-casa`, e depois os de cena.
4. Uma aula piloto inteira (a 1: dois clipes, um cenário, objetos simples) para testar a voz, as pausas de 3 s e o tempo dos gestos antes das outras 11.
