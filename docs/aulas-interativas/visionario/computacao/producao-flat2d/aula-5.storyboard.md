# Aula 5 · Robô de inspeção

Objetivo observável: Programar um robô simulado com deslocamento, sensor e condição de segurança. · BNCC: EM13CO16 · EM13CO02 · EM13CO11 · Faça você: Levar o robô até o sensor sem passar pelo centro, por uma das duas rotas; depois, programar a resposta ao sensor para parar diante da caixa.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-5.md). Voz da professora: [aulas-visionario.elevenlabs.txt](../vozes/aulas-visionario.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-visionario-a05-p01 · Mais de um caminho

Duração estimada: 68 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-de-robotica`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O Dedé entrou na equipe de robótica da escola.” | conjunto | Sala de robótica: uma arena de treino no chão e um notebook com o simulador; o Dedé com o crachá da equipe, a Debinha ao lado com o robô nas mãos. | Helena `apresentar`; Dedé `apresentar`; Debinha `repouso` | sala | situar |
| 2 | “No simulador, o robô anda numa grade de 4 por 4,” | superior | Vista de cima da grade de 4 por 4 no simulador, com uma rosa dos ventos no canto: norte, sul, leste e oeste. | Helena `apontar-d`, câmera parada na grade | arena | o modelo |
| 3 | “A largada fica no canto de baixo, à esquerda,” | superior | Uma bandeira de largada acende no canto de baixo à esquerda, e uma de chegada no canto de cima à direita. | Helena `apontar-d` | grade | os pontos |
| 4 | “e duas casas do meio têm caixas.” | superior | Duas caixas aparecem em casas do meio da grade, com textura listrada de obstáculo. | Helena `apresentar` | bandeiras | o obstáculo |
| 5 | “O Dedé escreveu o programa de cabeça.” | superior | Uma fila de setas surge de uma vez ao lado da grade; o robô espera na largada. | Dedé `apresentar`; Debinha `pensar` | caixas | o plano |
| 6 | “Pode rodar, esse vai direto na chegada.” | próximo | O Dedé fala, confiante, com o dedo no botão de rodar; a grade fica parada. | Dedé `falando` | grade | a aposta |
| 7 | “No terceiro comando, o robô bateu numa caixa.” | superior | O robô sai da largada seguindo uma fila de setas; no terceiro passo, encosta numa caixa e para com um pequeno solavanco. | Dedé `surpresa` | caixas | o erro |
| 8 | “Quantos movimentos, no mínimo, separam a largada da chegada?” | superior | A grade com as duas bandeiras e as duas caixas, sem caminho desenhado; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | contar a distância |
| 9 | “Seis: três para cima e três para a direita,” | superior | Ao lado da grade, três setas para cima e três para a direita acendem uma a uma, soltas, sem formar caminho. | Helena `contar-dedos`; Dedé `comemorar` | grade | confirmar o aquecimento |
| 10 | “Só que a ordem dos comandos muda as casas visitadas,” | comparação | Duas grades iguais lado a lado, cada uma com as mesmas seis setas soltas embaixo, em ordens diferentes; nenhum caminho é traçado. | Helena `apresentar` | setas | ordem e caminho |
| 11 | “Por que simular casa por casa antes de mandar o programa para o robô de verdade?” | comparação | As duas grades paradas e, ao fundo, o robô de verdade na arena; câmera parada. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar a simulação |
| 12 | “Guarde essa ideia,” | médio da professora | Corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande, uma grade pequena da horta com o centro interditado e o sensor num canto, sem caminho. | Helena `apresentar` | tela | passar a vez |

**Voz do Dedé:** “Pode rodar, esse vai direto na chegada.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** as duas grades com as setas soltas e, ao fundo, a grade da horta sem caminho; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`; cenário `sala-de-robotica`; objetos `simulador-de-robotica`, `grade-quatro-por-quatro`, `largada-e-chegada`, `caixas-do-meio`, `programa-de-cabeca`, `seis-movimentos`, `simulacao-casa-a-casa`, `grade-da-horta`.

## Clipe computacao-visionario-a05-p02 · O sensor decide

Duração estimada: 67 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário, Zappy · Cenário: `sala-de-robotica`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na prova de robótica, a pista muda de lugar a cada rodada,” | conjunto | A arena de treino: as faixas coloridas da pista trocam de lugar de uma rodada para outra; a Debinha e o Dedé ajoelhados na borda. | Helena `apresentar`; Debinha `apresentar`; Dedé `repouso` | arena | situar |
| 2 | “A equipe pôs um sensor de cor no robô” | detalhe | Close no robô: um sensor de cor embaixo, apontado para o chão, com uma luz acesa. | Debinha `apontar-d` | arena | o sensor |
| 3 | “no chão branco, avança; na faixa amarela, avança devagar;” | detalhe | No quadro da direita da bancada, a tabela da regra: branco com seta cheia, amarelo com seta tracejada, vermelho com sinal de parar; cada linha tem forma própria, além da cor. | Helena `contar-dedos`, câmera parada na tabela | robô | a regra |
| 4 | “Sensor, regra, ação:” | comparação | Esquema em três áreas: o sensor à esquerda, a tabela da regra no meio e o motor à direita; uma bolinha de leitura viaja da esquerda para a direita. | Helena `apresentar` | tabela | nomear a ideia |
| 5 | “As leituras foram branco, amarelo e vermelho.” | detalhe | Uma fileira de três leituras, branco, amarelo e vermelho, cada uma com a sua forma, acende ao lado da tabela; a coluna de ações fica vazia. | Helena `contar-dedos`, câmera parada nas leituras | tabela | os dados |
| 6 | “Em qual delas o robô para?” | detalhe | As três leituras e a coluna de ações vazia; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | aplicar a regra |
| 7 | “Na terceira, a vermelha,” | detalhe | A coluna de ações se preenche: avança, avança devagar, para; o robô na arena para diante da faixa vermelha. | Helena `apontar-d`; Dedé `comemorar` | tabela | confirmar o aquecimento |
| 8 | “O Zappy aparece com uma dúvida.” | próximo | O Zappy aparece no canto oposto à tabela, longe da arena. | Zappy `pensando`; Helena `repouso` | tabela e arena | contraponto |
| 9 | “E se o sensor estiver sujo e ler vermelho sem motivo?” | próximo | O Zappy fala, segurando um paninho; o sensor do robô ganha uma mancha cinza, e a arena continua parada. | Zappy `falando`; Debinha `pensar` | arena | o engano possível |
| 10 | “Que teste mostraria se o robô parou por causa da pista ou por causa do sensor?” | comparação | Duas arenas lado a lado, uma com a faixa vermelha e outra sem nenhuma faixa, e uma ficha de teste vazia pulsando entre elas; o Zappy já saiu pelo canto. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | planejar o teste |
| 11 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; na tela grande, a grade da horta com o centro interditado e uma pista reta com uma caixa no fim, sem leituras. | Helena `apresentar` | tela | passar a vez |

**Voz do Zappy:** “E se o sensor estiver sujo e ler vermelho sem motivo?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** as duas arenas com a ficha de teste vazia e, ao fundo, a grade e a pista da horta sem leituras; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, `zappy`; cenário `sala-de-robotica`; objetos `pista-que-muda`, `sensor-de-cor`, `regra-das-cores`, `sensor-regra-acao`, `tres-leituras`, `teste-do-sensor`, `pista-da-horta`.
