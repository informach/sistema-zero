# O desenho que se repete

Programar um caso de parada e uma chamada menor, observando a ida e a volta da recursão.

EF08CO01 · EF08CO04

## A regra que chama a si mesma

computacao-arquiteto-a03-p01

[engaging, energetic, conversational voice] O Dedé está desenhando a estampa da camiseta da feira: um triângulo com triângulos menores nos cantos, e esses com outros ainda menores. Ele escreveu uma regra só: se o nível ainda não chegou a zero, desenha o triângulo e chama a mesma regra três vezes, uma por canto, com o nível menos 1. No nível zero, não desenha nada e para. [interested, animated voice] Uma regra que chama a si mesma num problema menor se chama recursão, e o zero é o caso de parada. Na primeira versão, sem a parada, o notebook ficou desenhando até o limite de segurança cortar. [curious] Com nível 2, quantos triângulos aparecem? Mostre com os dedos. [short pause] [pleased, lively voice] Quatro: o grande e os três do nível 1. [thoughtful] E se cada chamada recebesse o mesmo nível, o desenho terminaria? Por quê? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai programar a árvore de luz da feira.

**Na tela.** No "O Dedé está desenhando a estampa da camiseta da feira", sala de projetos: o Dedé na bancada, de moletom, com o notebook; na área do objeto, à esquerda, uma camiseta lisa. No "um triângulo com triângulos menores nos cantos", na camiseta, a estampa pronta: um triângulo grande com três menores nos cantos, e cada um deles com três ainda menores. No "se o nível ainda não chegou a zero", no quadro de hipótese, à direita, a regra em três linhas curtas: nível zero, parar; senão, desenhar; chamar três vezes com nível menos 1. No "chama a mesma regra três vezes", no painel de estado, um triângulo grande ganha três cópias menores nos cantos, cada uma com a etiqueta "nível 1"; o original fica. No "No nível zero, não desenha nada e para.", a linha "nível zero, parar" acende, e as chamadas do nível zero aparecem como cantos vazios. No "se chama recursão", Helena ao lado do quadro de hipótese, com a etiqueta "recursão" sobre a regra. No "o notebook ficou desenhando até o limite de segurança cortar.", na tela do notebook, triângulos cada vez menores até virarem um borrão; a ventoinha sopra o cabelo do Dedé; um aviso de limite de segurança aparece. No "Com nível 2, quantos triângulos aparecem?", a regra e uma área de desenho vazia com a etiqueta "nível 2"; câmera parada, e a cena espera. No "Quatro: o grande e os três do nível 1.", o triângulo grande aparece e, em seguida, os três do nível 1, cada um acendendo na contagem; os cantos do nível zero ficam vazios. No "E se cada chamada recebesse o mesmo nível", lado a lado: a regra com "nível menos 1" e a mesma regra com "mesmo nível", cada uma sobre uma área de desenho vazia; nada é desenhado, e a cena espera. No "Guarde essa ideia", Helena volta ao primeiro plano; ao fundo, na tela grande, a instalação de luz da feira apagada, só com o tronco. Plano a plano em [aula-3.storyboard.md](../producao-flat2d/aula-3.storyboard.md).

**Faça você.** A árvore de luz precisa de três níveis de ramos. Programe a parada e o nível que cada ponta recebe.

**Pistas.** Teste e conte os níveis desenhados. São três? Escreva o nível que cada chamada recebe, a partir do 3. Em qual delas não sobra nada para desenhar?

## A volta das chamadas

computacao-arquiteto-a03-p02

[curious] Na fila do show da escola, a Debinha queria saber a posição dela, mas a fila dobrava o corredor. [playful] Ei, você sabe a sua posição na fila? [curious] A pessoa da frente também não sabia e perguntou adiante, até o primeiro da fila, que respondeu: um, não tem ninguém na minha frente. [engaging, energetic, conversational voice] Aí a resposta voltou: cada pessoa pegou o número que recebeu, somou 1 e devolveu para trás. Na ida, as perguntas só se empilham; o cálculo acontece na volta, quando cada chamada devolve a sua parte. [interested, animated voice] A Debinha era a quinta. Que número a pessoa da frente devolveu para ela? Diga em voz alta. [short pause] [pleased, lively voice] Quatro, e ela somou 1. [thoughtful] E se cada pessoa só repassasse o número que recebeu, que resposta chegaria à Debinha? Por quê? [short pause] [upbeat, encouraging voice] Agora é a sua vez: programe a árvore de luz e, depois, some as cadeiras do palco por recursão.

**Na tela.** No "Na fila do show da escola", corredor da escola com uma fila que dobra a esquina; a Debinha no meio dela, olhando para a frente, e colegas em silhueta. No "Ei, você sabe a sua posição na fila?", a Debinha fala com a pessoa da frente; um balão com um ponto de interrogação sai dela, e a pessoa da frente passa outro balão adiante, de cabeça em cabeça. No "um, não tem ninguém na minha frente.", na frente da fila, um colega em silhueta ao lado da porta do auditório levanta um cartão com o número 1. No "cada pessoa pegou o número que recebeu, somou 1 e devolveu para trás.", vista de cima da fila: os cartões voltam de pessoa em pessoa, com 1, 2 e 3 aparecendo um de cada vez; a casa da Debinha ainda fica vazia. No "as perguntas só se empilham", no canto, uma pilha de cartões de pergunta cresce na ida e começa a encolher na volta, um cartão por vez. No "Que número a pessoa da frente devolveu para ela?", a fila vista de cima com a pessoa da frente da Debinha segurando um cartão em branco; câmera parada, e a cena espera. No "Quatro, e ela somou 1.", o cartão em branco vira 4, e o da Debinha vira 5. No "E se cada pessoa só repassasse o número que recebeu", lado a lado: a fila com mais 1 em cada pessoa e uma fila igual em que os cartões voltam sem conta nenhuma; a casa da Debinha fica vazia nas duas, e a cena espera. No "Agora é a sua vez", Helena volta ao primeiro plano; ao fundo, o palco da feira com fileiras de cadeiras vazias e a instalação de luz apagada. Plano a plano em [aula-3.storyboard.md](../producao-flat2d/aula-3.storyboard.md).

**Faça você.** Some as quatro fileiras por recursão.

**Pistas.** Que número a próxima chamada deve receber para não pular nenhuma fileira? Execute e confira quanto soma(4) devolveu. Ele conta as cadeiras de todas as fileiras?

## Para observar

Desenhem as chamadas para dois níveis e troquem os papéis. Uma pessoa executa as chamadas e a outra devolve os resultados.
