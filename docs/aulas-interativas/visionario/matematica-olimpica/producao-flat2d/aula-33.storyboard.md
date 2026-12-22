# Aula 33 · Quando objetos iguais mudam a contagem

Representar cada distribuição de peças iguais em caixas diferentes como uma fila de peças e separadores, contar escolhendo as posições dos separadores, C de n mais dois, dois, justificar a correspondência nos dois sentidos e dizer as condições em que a contagem vale: peças iguais, caixas com nome e caixa vazia permitida. · Faça você: 4 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição. Previsão antes de começar: 4 peças iguais em 3 caixas, vazia vale. Comparado a 3⁴ = 81, dá... Depois do acerto, o teste da fronteira. Depois, outro caso: Agora 3 peças e 5 posições. Monte uma fila com os 2 separadores. · Plano do jogo: Pôr os separadores · Listar algumas · Contar sem listar · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/33-repeticao-combinatoria.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-33-ideia · Bolas iguais em caixas da robótica

Duração estimada: 112 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Zappy · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O Dedé vai guardar cinco bolas iguais da robótica em três caixas com nome: sensores, motores e peças.” | conjunto | Bancada de projeto; Dedé com cinco bolas iguais na mão e três caixas etiquetadas: Sensores, Motores, Peças. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso` | bancada | situar |
| 2 | “Cada bola escolhe uma caixa: não são três elevado a cinco jeitos?” | medio | O Zappy aparece sobre a caixa de sensores, contando nas patas três, três, três. | Zappy `falando`; Helena `escuta` (curiosa); Dedé `pensar` | caixas | tentar o engano comum |
| 3 | “Boa tentativa, Zappy.” | detalhe | Duas bolas trocam de caixa e a contagem 1, 1, 0 continua igual; o 3⁵ aparece riscado. | Helena `apresentar` (atencao) | caixas | explicar o engano |
| 4 | “Ponha as bolas numa fila e use duas barras como separadores: o que vem antes da primeira barra vai para os sensores, o que fica entre as barras, para os motores, e o resto, para as peças.” | detalhe | Uma fila de sete lugares: ● ● | ● | ● ●, com as três caixas embaixo, ainda sem números. | só a voz da Helena | caixas | representar |
| 5 | “Que distribuição a fila bola, bola, barra, bola, barra, bola, bola representa?” | detalhe | A fila ● ● | ● | ● ● parada, sem a legenda embaixo. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | ler a fila |
| 6 | “Cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila.” | detalhe | Embaixo da fila, “sensores 2, motores 1, peças 2”; setas de ida e de volta entre a fila e a distribuição; os 7 lugares numerados, 2 marcados. | só a voz da Helena | fila | justificar a correspondência |
| 7 | “Isso é C de sete, dois: sete vezes seis dividido por dois, vinte e um.” | detalhe | Embaixo: C(7, 2) = 7 · 6 ÷ 2 = 21 e a forma geral C(n + 2, 2); sob o n, “bolas iguais”; sob o 2, “barras”. | só a voz da Helena | fila | notação com significado |
| 8 | “No quadro, uma afirmação: a fila conta também caixas sem nome.” | detalhe | Quadro de fronteira: em Afirmação, “A fila conta também caixas sem nome”; em Casos, o caso da robótica com um visto e “2 bolas, 2 caixas iguais” com as filas ●●| e |●● juntas num jeito só. | Helena `apresentar` (atencao); Dedé `repouso` | notação | pôr a afirmação à prova |
| 9 | “A condição: as caixas precisam ter nome, porque a fila diz qual é a primeira e qual é a última.” | detalhe | Em Condição: “as caixas têm nome”. | só a voz da Helena | casos | nomear a condição |
| 10 | “Leia em voz alta a fila bola, barra, barra, bola, bola, bola, bola como uma distribuição.” | conjunto | A fila ● | | ● ● ● ● sozinha no centro, parada. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso` | tudo | passar a vez |

**Voz do Zappy:** “Cada bola escolhe uma caixa: não são três elevado a cinco jeitos?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a fila de bolas e barras, a notação C de sete, dois e o quadro de fronteira com a condição, parados, enquanto quem assiste lê uma fila como distribuição.

**Acervo usado:** `helena`, `dede-visionario`, `zappy`, cenário `bancada-de-projeto`, objetos `caixas-da-robotica`, `fila-de-separadores`, `notacao-combinacao`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-33-aplicar · Listar com ordem ou escolher os lugares

Duração estimada: 94 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O grêmio vai montar kits: seis canetas iguais em três estojos com nome, e estojo vazio vale.” | conjunto | Sala da 2ª série; Dedé e Debinha de uniforme com seis canetas iguais e três estojos etiquetados na carteira. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | carteira | situar |
| 2 | “A Debinha listou com ordem: seis canetas no primeiro estojo, um jeito; cinco, dois jeitos; quatro, três jeitos; e assim até zero, sete jeitos.” | comparacao | Na metade esquerda, a lista organizada da Debinha cresce linha a linha: 6 no 1º → 1; 5 → 2; 4 → 3; … ; 0 → 7. | só a voz da Helena | carteira | mostrar a estratégia 1 |
| 3 | “O Dedé fez a fila de seis canetas e duas barras e escolheu dois lugares entre oito: C de oito, dois.” | comparacao | Na metade direita, na mesma altura, a fila de 8 lugares com 2 barras e C(8, 2) = 8 · 7 ÷ 2. | só a voz da Helena | lista da Debinha | mostrar a estratégia 2 |
| 4 | “A lista soma um mais dois até sete.” | comparacao | As duas metades paradas; embaixo da lista, 1 + 2 + … + 7; embaixo da fila, 8 · 7 ÷ 2. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | comparar estratégias |
| 5 | “Porque um mais dois até n mais um é n mais um vezes n mais dois, dividido por dois: as duas contam as mesmas filas, vinte e oito.” | comparacao | A soma 1 + 2 + … + (n + 1) = (n + 1)(n + 2) ÷ 2 liga as duas metades; o 28 aparece embaixo das duas; embaixo da fila, “canetas iguais, vazio vale”. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 6 | “Agora é a sua vez, com a fila.” | medio (fusao) | Fusão para o palco do jogo da aula 33; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar algumas”, “Contar sem listar”. | Helena `apresentar` (curiosa) | palco | ponte |
| 7 | “São quatro peças iguais e três caixas.” | conjunto | Visual do jogo: a fila de seis posições vazias, os dois separadores na bandeja e as três caixas embaixo. | Helena `apontar-d` (atencao) | fila | apresentar o caso |
| 8 | “Antes de montar, aposte: quatro peças iguais em três caixas, vazia vale.” | conjunto | Nenhum separador sai da bandeja. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a fila do jogo com seis posições vazias e os dois separadores na bandeja, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `kits-do-gremio`, `lista-organizada`, `fila-de-separadores`, `cartao-do-plano`, `fila-do-jogo`. O que falta desenhar está no [README](README.md).
