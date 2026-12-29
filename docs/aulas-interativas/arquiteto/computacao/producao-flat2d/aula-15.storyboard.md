# Aula 15 · Resgate na Estação

Objetivo observável: Integrar um mapa, uma regra de energia e eventos em um jogo com duas estratégias, testar e documentar a solução. · BNCC: EF09CO01 · EF09CO02 · EF09CO03 · EF08CO04 · Faça você: Entregar a bateria ao palco com um portão que recuse a chegada sem bateria; depois, criar uma fase possível e protegida.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-15.md). Voz da professora: [aulas-arquiteto.elevenlabs.txt](../vozes/aulas-arquiteto.elevenlabs.txt). Acervo e poses: [README](README.md).

## Clipe computacao-arquiteto-a15-p01 · Mapa, carga e portão

Duração estimada: 76 s (pela fala) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto, Zappy · Cenário: `sala-de-projetos`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha e o Dedé estão juntando tudo num jogo só:” | conjunto | Sala de projetos: a dupla lado a lado na bancada, com o jogo novo na tela grande. | Helena `apresentar`; Debinha `apresentar`; Dedé `apresentar` | sala | situar |
| 2 | “O mapa é um grafo de lugares.” | superior | Vista de cima do mapa do jogo: quatro pontos com ícone, quadra, tomada, secretaria e pódio, ligados por linhas. | Helena `apontar-d`, câmera parada no mapa | tela | o mapa |
| 3 | “o patinete sai da quadra com 7,” | superior | Ao lado do patinete, uma barra de carga em escala fixa marca 7. | Helena `apresentar` | mapa | a carga |
| 4 | “ir direto à secretaria custa 4, e de lá ao pódio, 2.” | superior | Os trechos quadra–secretaria e secretaria–pódio ganham contorno, com os custos 4 e 2 escritos ao lado. | Helena `contar-dedos` | carga | custos |
| 5 | “Também dá para passar pela tomada,” | superior | O caminho quadra–tomada–secretaria ganha contorno, com o custo 2, um mais 3 na tomada e o custo 2. | Helena `contar-dedos` | rota direta | outra estratégia |
| 6 | “só abre com o troféu.” | detalhe | O portão do pódio com um cadeado e o ícone do troféu; um patinete com troféu chega e o portão abre. | Helena `apresentar` | mapa | a regra do portão |
| 7 | “E se eu chegar sem o troféu?” | próximo | O Zappy fala, pousado longe do portão, com as mãos vazias; o mapa fica parado. | Zappy `falando` | mapa e portão | o caso de fronteira |
| 8 | “Pela rota direta, quanto de carga sobra no pódio?” | superior | O mapa com a rota direta em contorno e a barra de carga em 7; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | calcular a carga |
| 9 | “Sobra 1: 7, menos 4, menos 2.” | superior | O patinete percorre a rota direta; a barra desce de 7 para 3 e de 3 para 1. | Helena `apresentar`; Debinha `comemorar` | mapa | confirmar o aquecimento |
| 10 | “Por que testar também uma chegada sem ele,” | comparação | Lado a lado: um patinete sem troféu parado diante do portão e um patinete com a barra vazia no meio de um trecho; nada se move. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | testar casos diferentes |
| 11 | “Vencer uma vez só testa um caminho.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: Vencer uma vez só testa um caminho. Sem troféu, o portão deve ficar fechado. Sem carga, o patinete precisa parar. | Helena `apresentar` | tela | conferir a hipótese |
| 12 | “Na Estação Aberta, você vai” | médio da professora | Helena volta ao primeiro plano; ao fundo, o mapa da Estação Aberta com a estação, um painel solar, a oficina e o palco, sem rota marcada. | Helena `apresentar` | mapa | passar a vez |

**Voz do Zappy:** “E se eu chegar sem o troféu?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** os dois patinetes parados, um sem troféu diante do portão e outro sem carga no meio do trecho, e o mapa da Estação ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, `zappy`; cenário `sala-de-projetos`; objetos `bancada-tres-areas`, `tela-do-jogo-do-patinete`, `mapa-do-patinete`, `barra-de-carga`, `rota-direta`, `rota-da-tomada`, `portao-do-podio`, `trofeu`, `chegada-sem-trofeu`, `mapa-da-estacao`.

## Clipe computacao-arquiteto-a15-p02 · Uma fase possível

Duração estimada: 78 s (pela fala) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `sala-de-projetos`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo de entrega de patinete, o Dedé mudou a regra de energia:” | conjunto | Sala de projetos: o Dedé na bancada, com ar de vilão de desenho, mexendo nos números do jogo; a Debinha ao lado. | Helena `apresentar`; Dedé `apresentar`; Debinha `repouso` | sala | situar |
| 2 | “o patinete sai com 3 de carga, e a tomada devolve só 1.” | superior | No mapa do patinete, a barra de carga marca 3, e a etiqueta da tomada muda para mais 1. | Helena `contar-dedos`, câmera parada no mapa | mapa | a versão |
| 3 | “e o patinete não chegou ao pódio. Pela rota direta, faltou carga até para chegar à secretaria. Pela tomada, chegou à secretaria com zero.” | superior | O patinete tenta a rota direta e para no meio; pela tomada, chega à secretaria com a barra zerada e não consegue seguir até o pódio. O Dedé cai para trás na cadeira. | Dedé `surpresa` | mapa | o teste que falha |
| 4 | “não é difícil, é impossível.” | médio da professora | Helena ao lado do mapa, com as duas rotas paradas. | Helena `apresentar` | mapa | possível e impossível |
| 5 | “Calma, Dedé: muda uma coisa só e testa de novo.” | detalhe | A Debinha fala; a barra de carga fica travada em 3, com um cadeado pequeno, e a etiqueta da tomada vira um espaço vazio pulsando. | Debinha `falando` | carga | uma mudança por vez |
| 6 | “a previsão, a tentativa que falhou e a mudança que resolveu,” | detalhe | Uma ficha de registro com três linhas acende uma a uma: um balão de previsão, um x e uma seta de mudança; ao lado, o manual do jogo. | Helena `contar-dedos` | mapa | documentar |
| 7 | “Quanto a tomada precisa devolver para chegar lá com 2?” | superior | O mapa com a rota da tomada em contorno, a carga em 3 e a etiqueta da tomada vazia; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | calcular a fase possível |
| 8 | “3.” | superior | A etiqueta da tomada vira mais 3, e o patinete chega à secretaria com a barra em 2. | Helena `apresentar`; Debinha `comemorar` | carga | confirmar o aquecimento |
| 9 | “Por que mudar uma coisa de cada vez ajuda a saber o que resolveu?” | comparação | A ficha de registro e o manual lado a lado, com as três linhas acesas; nada se escreve. **Pausa de 5 s.** | Helena `escuta`, boca em repouso | tudo | justificar o método |
| 10 | “Se eu mudar a rota e a carga juntas, não sei o que fez a diferença.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: Se eu mudar a rota e a carga juntas, não sei o que fez a diferença. Mantendo a rota, consigo testar só o efeito da recarga. | Helena `apresentar` | tela | conferir a hipótese |
| 11 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; ao fundo, o mapa da Estação Aberta com a estação, o painel solar, a oficina, o palco e um portão fechado, sem números. | Helena `apresentar` | mapa | passar a vez |

**Voz da Debinha:** “Calma, Dedé: muda uma coisa só e testa de novo.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Termina em:** a ficha de registro ao lado do manual e o mapa da Estação com o portão fechado e sem números ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`; cenário `sala-de-projetos`; objetos `bancada-tres-areas`, `mapa-do-patinete`, `versao-do-dede`, `barra-de-carga`, `tomada-que-devolve`, `ficha-de-registro`, `manual-do-jogo`, `mapa-da-estacao`.
