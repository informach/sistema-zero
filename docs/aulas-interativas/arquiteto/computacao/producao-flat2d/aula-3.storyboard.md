# Aula 3 · O desenho que se repete

Objetivo observável: Programar um caso de parada e uma chamada menor, observando a ida e a volta da recursão. · BNCC: EF08CO01 · EF08CO04 · Faça você: Programar a parada e a chamada menor da árvore de luz; depois, somar as fileiras do palco por recursão, na volta das chamadas.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-3.md). Voz da professora: [aulas-arquiteto.elevenlabs.txt](../vozes/aulas-arquiteto.elevenlabs.txt). Acervo e poses: [README](README.md).

## Clipe computacao-arquiteto-a03-p01 · A regra que chama a si mesma

Duração estimada: 73 s (pela fala) · Elenco: Helena, Dedé Arquiteto · Cenário: `sala-de-projetos`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O Dedé está desenhando a estampa da camiseta da feira:” | conjunto | Sala de projetos: o Dedé na bancada, de moletom, com o notebook; na área do objeto, à esquerda, uma camiseta lisa. | Helena `apresentar`; Dedé `apresentar` | sala | situar |
| 2 | “um triângulo com triângulos menores nos cantos,” | detalhe | Na camiseta, a estampa pronta: um triângulo grande com três menores nos cantos, e cada um deles com três ainda menores. | Helena `apontar-d` | bancada | o objeto |
| 3 | “se o nível ainda não chegou a zero,” | detalhe | No quadro de hipótese, à direita, a regra em três linhas curtas: nível zero, parar; senão, desenhar; chamar três vezes com nível menos 1. | Helena `apresentar`, câmera parada na regra | estampa | a regra |
| 4 | “chama a mesma regra três vezes,” | detalhe | No painel de estado, um triângulo grande ganha três cópias menores nos cantos, cada uma com a etiqueta "nível 1"; o original fica. | Helena `contar-dedos` | regra | a chamada menor |
| 5 | “No nível zero, não desenha nada e para.” | detalhe | A linha "nível zero, parar" acende, e as chamadas do nível zero aparecem como cantos vazios. | Helena `apresentar` | triângulos | o caso de parada |
| 6 | “se chama recursão,” | médio da professora | Helena ao lado do quadro de hipótese, com a etiqueta "recursão" sobre a regra. | Helena `apresentar` | regra | nomear a ideia |
| 7 | “o notebook ficou desenhando até o limite de segurança cortar.” | detalhe | Na tela do notebook, triângulos cada vez menores até virarem um borrão; a ventoinha sopra o cabelo do Dedé; um aviso de limite de segurança aparece. | Dedé `surpresa` | bancada | humor e consequência |
| 8 | “Com nível 2, quantos triângulos aparecem?” | detalhe | A regra e uma área de desenho vazia com a etiqueta "nível 2"; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | executar um caso pequeno |
| 9 | “Quatro: o grande e os três do nível 1.” | detalhe | O triângulo grande aparece e, em seguida, os três do nível 1, cada um acendendo na contagem; os cantos do nível zero ficam vazios. | Helena `contar-dedos` | regra | confirmar o aquecimento |
| 10 | “E se cada chamada recebesse o mesmo nível,” | comparação | Lado a lado: a regra com "nível menos 1" e a mesma regra com "mesmo nível", cada uma sobre uma área de desenho vazia; nada é desenhado. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar a parada |
| 11 | “Não. O nível precisa diminuir até chegar a zero.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: Não. O nível precisa diminuir até chegar a zero. Repetir o mesmo nível deixa a chamada sem fim. | Helena `apresentar` | tela | conferir a hipótese |
| 12 | “Na Estação Aberta, você vai” | médio da professora | Helena volta ao primeiro plano; ao fundo, na tela grande, a instalação de luz da feira apagada, só com o tronco. | Helena `apresentar` | tela | passar a vez |

**Termina em:** as duas regras lado a lado e, ao fundo, a árvore de luz da feira apagada, só com o tronco; Helena em escuta.

**Acervo usado:** `helena`, `dede-arquiteto`; cenário `sala-de-projetos`; objetos `bancada-tres-areas`, `estampa-da-camiseta`, `regra-do-triangulo`, `triangulo-nivel-dois`, `triangulos-do-nivel-um`, `notebook-do-dede`, `aviso-de-seguranca`, `mesmo-nivel`, `arvore-de-luz`.

## Clipe computacao-arquiteto-a03-p02 · A volta das chamadas

Duração estimada: 75 s (pela fala) · Elenco: Helena, Debinha Arquiteto · Cenário: `corredor-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na fila do show da escola,” | conjunto | Corredor da escola com uma fila que dobra a esquina; a Debinha no meio dela, olhando para a frente, e colegas em silhueta. | Helena `apresentar`; Debinha `pensar` | corredor | situar |
| 2 | “Ei, você sabe a sua posição na fila?” | detalhe | A Debinha fala com a pessoa da frente; um balão com um ponto de interrogação sai dela, e a pessoa da frente passa outro balão adiante, de cabeça em cabeça. | Debinha `falando` | fila | a chamada menor |
| 3 | “um, não tem ninguém na minha frente.” | detalhe | Na frente da fila, um colega em silhueta ao lado da porta do auditório levanta um cartão com o número 1. | Helena `apresentar` | fila | o caso de parada |
| 4 | “cada pessoa pegou o número que recebeu, somou 1 e devolveu para trás.” | superior | Vista de cima da fila: os cartões voltam de pessoa em pessoa, com 1, 2 e 3 aparecendo um de cada vez; a casa da Debinha ainda fica vazia. | Helena `contar-dedos`, câmera parada na fila | fila | a volta |
| 5 | “as perguntas só se empilham;” | detalhe | No canto, uma pilha de cartões de pergunta cresce na ida e começa a encolher na volta, um cartão por vez. | Helena `apresentar` | fila | ida e volta |
| 6 | “Que número a pessoa da frente devolveu para ela?” | superior | A fila vista de cima com a pessoa da frente da Debinha segurando um cartão em branco; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Debinha `pensar`, boca em repouso | tudo | seguir a volta |
| 7 | “Quatro, e ela somou 1.” | detalhe | O cartão em branco vira 4, e o da Debinha vira 5. | Helena `apresentar`; Debinha `comemorar` | fila | confirmar o aquecimento |
| 8 | “E se cada pessoa só repassasse o número que recebeu,” | comparação | Lado a lado: a fila com mais 1 em cada pessoa e uma fila igual em que os cartões voltam sem conta nenhuma; a casa da Debinha fica vazia nas duas. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar a volta |
| 9 | “Chegaria um.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: Chegaria um. Se ninguém acrescentar a própria posição, a fila inteira repete a resposta da primeira pessoa. | Helena `apresentar` | tela | conferir a hipótese |
| 10 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; ao fundo, o palco da feira com fileiras de cadeiras vazias e a instalação de luz apagada. | Helena `apresentar` | palco | passar a vez |

**Voz da Debinha:** “Ei, você sabe a sua posição na fila?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Termina em:** as duas filas lado a lado com a casa da Debinha vazia e o palco da feira ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `debinha-arquiteto`; cenário `corredor-da-escola`; objetos `fila-do-show`, `colegas-na-fila`, `balao-da-pergunta`, `primeiro-da-fila`, `numeros-de-volta`, `pilha-de-perguntas`, `repassar-sem-somar`, `fileiras-do-palco`.
