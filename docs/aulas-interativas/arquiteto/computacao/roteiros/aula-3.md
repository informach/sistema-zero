# O desenho que se repete

Programar um caso de parada e uma chamada menor, observando a ida e a volta da recursão.

EF08CO01 · EF08CO04

## Árvore de luz

computacao-arquiteto-a03-p01

Uma instalação de luz desenha um ramo. Se ainda há níveis, a função chama uma cópia de si para cada uma das duas pontas. A cópia recebe um nível a menos. No nível zero, nada é desenhado. Isso é recursão. Um limite de segurança interrompe testes que não avançam.

**Na tela.** Desenhar um segmento, dois e depois quatro. Mostrar o caso de nível zero sem segmento.

**Faça você.** Desenhe três níveis e encerre no zero.

**Pistas.** O último ramo visível ainda precisa ser desenhado no nível 1. A chamada seguinte deve chegar mais perto de zero sem pular etapas.

## A volta das chamadas

computacao-arquiteto-a03-p02

O palco terá fileiras com quatro, três, duas e uma cadeira. Para calcular o total, defina soma de zero como zero. Para um número positivo, combine a fileira atual com a resposta do problema menor. Na volta, cada chamada devolve um subtotal.

**Na tela.** Empilhar cartões de 4 a 0. Subir mostrando 1, 3, 6 e 10.

**Faça você.** Some as quatro fileiras por recursão.

**Pistas.** A cada chamada retire apenas uma fileira. Na volta ainda faltam as cadeiras da fileira atual.

## Para observar

Desenhem as chamadas para dois níveis e troquem os papéis. Uma pessoa executa as chamadas e a outra devolve os resultados.
