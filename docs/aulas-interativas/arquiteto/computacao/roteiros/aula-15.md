# Resgate na Estação

Integrar um mapa, uma regra de energia e eventos em um jogo com duas estratégias, testar e documentar a solução.

EF09CO01 · EF09CO02 · EF09CO03 · EF08CO04

## Mapa, carga e portão

computacao-arquiteto-a15-p01

[engaging, energetic, conversational voice] A Debinha e o Dedé estão juntando tudo num jogo só: um patinete elétrico precisa levar o troféu da secretaria até o pódio. O mapa é um grafo de lugares. A carga é um valor que cada trecho gasta: o patinete sai da quadra com 7, ir direto à secretaria custa 4, e de lá ao pódio, 2. Também dá para passar pela tomada, que custa 2 e devolve 3, e de lá à secretaria são mais 2. E o portão do pódio tem uma regra: só abre com o troféu. [playful] E se eu chegar sem o troféu? [interested, animated voice] Guarde esse teste, Zappy. Pela rota direta, quanto de carga sobra no pódio? Diga em voz alta. [short pause] [pleased, lively voice] Sobra 1: 7, menos 4, menos 2. [thoughtful] O jogo funcionou com o troféu. Por que testar também uma chegada sem ele, e uma carga que acaba no meio do caminho? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai programar uma entrega na Estação Aberta.

**Na tela.** No "A Debinha e o Dedé estão juntando tudo num jogo só", sala de projetos: a dupla lado a lado na bancada, com o jogo novo na tela grande. No "O mapa é um grafo de lugares.", vista de cima do mapa do jogo: quatro pontos com ícone, quadra, tomada, secretaria e pódio, ligados por linhas. No "o patinete sai da quadra com 7", ao lado do patinete, uma barra de carga em escala fixa marca 7. No "ir direto à secretaria custa 4, e de lá ao pódio, 2.", os trechos quadra–secretaria e secretaria–pódio ganham contorno, com os custos 4 e 2 escritos ao lado. No "Também dá para passar pela tomada", o caminho quadra–tomada–secretaria ganha contorno, com o custo 2, um mais 3 na tomada e o custo 2. No "só abre com o troféu.", o portão do pódio com um cadeado e o ícone do troféu; um patinete com troféu chega e o portão abre. No "E se eu chegar sem o troféu?", o Zappy fala, pousado longe do portão, com as mãos vazias; o mapa fica parado. No "Pela rota direta, quanto de carga sobra no pódio?", o mapa com a rota direta em contorno e a barra de carga em 7; câmera parada, e a cena espera. No "Sobra 1: 7, menos 4, menos 2.", o patinete percorre a rota direta; a barra desce de 7 para 3 e de 3 para 1. No "Por que testar também uma chegada sem ele", lado a lado: um patinete sem troféu parado diante do portão e um patinete com a barra vazia no meio de um trecho; nada se move, e a cena espera. No "Guarde essa ideia", Helena volta ao primeiro plano; ao fundo, o mapa da Estação Aberta com a estação, um painel solar, a oficina e o palco, sem rota marcada. Plano a plano em [aula-15.storyboard.md](../producao-flat2d/aula-15.storyboard.md).

**Faça você.** Entregue a bateria ao Palco com cinco unidades iniciais.

**Pistas.** Calcule quanto de energia sobra em cada rota antes de testar. Teste também uma chegada sem a bateria. O portão deixa entrar?

## Uma fase possível

computacao-arquiteto-a15-p02

[curious] Agora o Dedé fez a versão dele, mais difícil: o patinete sai com 3 de carga, e a tomada devolve só 1. Ele testou, e o patinete parou antes da secretaria em todas as rotas. Uma fase que ninguém consegue vencer não é difícil, é impossível. [engaging, energetic, conversational voice] [playful] Calma, Dedé: muda uma coisa só e testa de novo. [engaging, energetic, conversational voice] A carga ficou em 3, e a tomada subiu. E registraram a previsão, a tentativa que falhou e a mudança que resolveu, com um manual para outra dupla jogar e tentar quebrar. [interested, animated voice] Com 3 de carga, gasta 2 até a tomada e mais 2 até a secretaria. Quanto a tomada precisa devolver para chegar lá com 2? Diga em voz alta. [short pause] [pleased, lively voice] 3. [thoughtful] Por que mudar uma coisa de cada vez ajuda a saber o que resolveu? [short pause] [upbeat, encouraging voice] Agora é a sua vez: entregue a bateria ao palco da Estação e, depois, crie uma fase possível que barre entregas sem bateria.

**Na tela.** No "Agora o Dedé fez a versão dele, mais difícil", sala de projetos: o Dedé na bancada, com ar de vilão de desenho, mexendo nos números do jogo; a Debinha ao lado. No "o patinete sai com 3 de carga, e a tomada devolve só 1.", no mapa do patinete, a barra de carga marca 3, e a etiqueta da tomada muda para mais 1. No "e o patinete parou antes da secretaria em todas as rotas.", o patinete tenta a rota direta e para no meio; tenta a da tomada e para de novo antes da secretaria. O Dedé cai para trás na cadeira. No "não é difícil, é impossível.", Helena ao lado do mapa, com as duas rotas paradas. No "Calma, Dedé: muda uma coisa só e testa de novo.", a Debinha fala; a barra de carga fica travada em 3, com um cadeado pequeno, e a etiqueta da tomada vira um espaço vazio pulsando. No "a previsão, a tentativa que falhou e a mudança que resolveu", uma ficha de registro com três linhas acende uma a uma: um balão de previsão, um x e uma seta de mudança; ao lado, o manual do jogo. No "Quanto a tomada precisa devolver para chegar lá com 2?", o mapa com a rota da tomada em contorno, a carga em 3 e a etiqueta da tomada vazia; câmera parada, e a cena espera. No "3.", a etiqueta da tomada vira mais 3, e o patinete chega à secretaria com a barra em 2. No "Por que mudar uma coisa de cada vez ajuda a saber o que resolveu?", a ficha de registro e o manual lado a lado, com as três linhas acesas; nada se escreve, e a cena espera. No "Agora é a sua vez", Helena volta ao primeiro plano; ao fundo, o mapa da Estação Aberta com a estação, o painel solar, a oficina, o palco e um portão fechado, sem números. Plano a plano em [aula-15.storyboard.md](../producao-flat2d/aula-15.storyboard.md).

**Faça você.** Crie uma fase possível que bloqueie entregas sem bateria.

**Pistas.** Antes de testar, siga uma rota no mapa. A energia dá para todos os trechos? A energia resolve o deslocamento. O que resolve a entrega sem bateria?

## Para observar

Uma pessoa cria e outra tenta vencer e perder. Compare duas versões com o mesmo mapa e explique como a regra de energia mudou a estratégia. O relatório pode ser oral ou registrado na ficha local.
