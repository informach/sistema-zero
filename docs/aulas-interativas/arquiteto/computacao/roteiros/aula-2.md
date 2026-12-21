# Em busca do crachá

Ordenar identificadores e justificar o descarte de parte de uma lista em uma busca binária.

EF08CO02 · EF08CO03

## Ordenação por seleção

computacao-arquiteto-a02-p01

Na recepção, recebemos cinco crachás fora de ordem. Para ordenar por seleção, procure o menor código entre os que ainda estão na bandeja e leve esse código ao fim da fila pronta. Repita com o restante. No teste, acompanhe o primeiro par que sair de ordem.

**Na tela.** Mover um crachá real para a fila a cada seleção. Deixar o restante na bandeja.

**Faça você.** Organize os códigos do menor para o maior.

**Pistas.** O primeiro código tem um só algarismo. Na fila pronta, o vizinho da direita deve ser maior.

## Metade de cada vez

computacao-arquiteto-a02-p02

Em uma lista ordenada, compare o alvo com o item do meio. Se o alvo for menor, descarte o meio e todos os maiores. Se for maior, descarte o meio e os menores. Quando sobrarem dois itens, nossa regra escolhe o da esquerda primeiro.

**Na tela.** Mostrar o intervalo ativo, a comparação e os cartões descartados, sem pular etapas.

**Faça você.** Ache o código 12 pela busca binária.

**Pistas.** Trabalhe com a posição central, mesmo se já enxergou o alvo. Dos dois códigos que sobraram, compare primeiro o da esquerda.

## Para observar

Compare uma busca linear e a busca pelo meio em outra coleção. Pergunte o que daria errado se ela estivesse desordenada.
