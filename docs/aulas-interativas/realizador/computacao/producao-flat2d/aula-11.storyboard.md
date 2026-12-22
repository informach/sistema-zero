# Aula 11 · Um carrinho na oficina

Objetivo observável: Programar trajetos e ajustar o comportamento de um robô simulado diante de uma barreira. · BNCC: EM13CO16 · EM13CO02 · EM13CO01 · Faça você: Levar o carrinho até a bancada em três movimentos, sem atravessar o bloqueio; depois, programar a resposta ao sensor nas casas livres e diante da caixa.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-11.md). Voz da professora: [aulas-realizador.elevenlabs.txt](../vozes/aulas-realizador.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-realizador-a11-p01 · Uma rota antes de soltar o robô

Duração estimada: 65 s (pela fala) · Elenco: Helena, André adulto · Cenário: `sala-do-andre`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O André ganhou um robô aspirador.” | conjunto | Sala do André: um robô aspirador redondo perto da porta, um sofá no meio e uma janela do outro lado; o André com o celular. | Helena `apresentar`; André `apresentar` | sala | situar |
| 2 | “ele monta a rota numa planta da sala, em quadradinhos:” | superior | Vista de cima desenhada: a sala vira uma grade de quadradinhos, com a porta, o sofá ocupando três quadradinhos e a janela. | Helena `apontar-d`, câmera parada na planta | grade | a representação |
| 3 | “o sofá ocupa o caminho reto.” | superior | Um contorno marca a linha reta da porta à janela, passando por cima do sofá. | Helena `apontar-d` | grade | o obstáculo |
| 4 | “o robô chega?” | superior | A planta com a linha reta marcada e o robô na porta; câmera parada. **Pausa de 4 s.** | Helena `escuta`; André `pensar`, boca em repouso | tudo | prever a execução |
| 5 | “Não chega: bate no sofá.” | superior | O robô anda reto e para, com um xis redondo, na borda do sofá. | Helena `apresentar` e `joinha-baixo` | janela | confirmar o aquecimento |
| 6 | “A rota é um programa,” | comparação | Ao lado da planta, uma fita de cartões de movimento (seta para a frente e seta de virar), ainda sem ordem definida. | Helena `apresentar` | planta | nomear o programa |
| 7 | “Os mesmos movimentos, em outra ordem, contornam o sofá.” | comparação | Os cartões trocam de ordem na fita; um trajeto pontilhado contorna o sofá, sem chegar a ser executado. | Helena `apontar-e` | planta | a ordem decide |
| 8 | “O que você ganha testando na planta,” | comparação | A planta e a sala lado a lado, com o robô parado na porta das duas; câmera parada. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | justificar a simulação |
| 9 | “Guarde essa ideia,” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, uma grade de seis casas com um carrinho na saída e uma bancada no canto. | Helena `apresentar` | tela | passar a vez |

**Termina em:** a grade de seis casas com o carrinho na saída e a bancada no canto; Helena olha para quem assiste.

**Acervo usado:** `helena`, `andre`; cenário `sala-do-andre`; objetos `sala-do-andre`, `planta-da-sala`, `fita-de-movimentos`, `carrinho-da-oficina`.

## Clipe computacao-realizador-a11-p02 · O sensor decide

Duração estimada: 69 s (pela fala) · Elenco: Helena, Débora adulta · Cenário: `garagem-do-predio`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No prédio da Débora, o portão da garagem fecha sozinho.” | conjunto | Entrada da garagem do prédio: um portão de correr meio aberto, com um sensor pequeno perto do chão; a Débora na calçada, com sacolas. | Helena `apresentar`; Débora `repouso` | garagem | situar |
| 2 | “a cada movimento, confere se tem algo no caminho.” | detalhe | O portão anda um pedaço de cada vez; a cada pedaço, um feixe pontilhado sai do sensor e volta. | Helena `apontar-d`, câmera parada no portão | calçada | o sensor |
| 3 | “Desliga esse sensor, ele vive parando o portão à toa.” | próximo | A Débora fala, apontando para o sensor; o portão fica parado no meio do caminho. | Débora `falando` | portão | o atalho tentador |
| 4 | “Com o sensor ligado, o que o portão faz?” | detalhe | Um carro desenhado na frente do portão, que está parado no meio do movimento; câmera parada. **Pausa de 4 s.** | Helena `escuta`, boca em repouso | tudo | aplicar a regra |
| 5 | “Para.” | detalhe | O feixe do sensor encontra o carro, e o portão para; depois, volta um pedaço. | Helena `apresentar` e `joinha-cima` | carro | confirmar o aquecimento |
| 6 | “É uma regra com decisão:” | comparação | A cena vira esquema: um losango de decisão com duas saídas, uma seta cheia e um sinal de parar, cada uma com a sua forma. | Helena `apresentar`, câmera parada no esquema | portão | nomear a regra |
| 7 | “a conferência acontece de novo a cada movimento,” | detalhe | Uma seta circular volta da ação para o losango, uma vez por movimento. | Helena `apontar-d` | portão | repetir a conferência |
| 8 | “Uma lista fixa de movimentos não percebe isso.” | comparação | Ao lado, uma fita de movimentos fixa, sem losango, que segue reto mesmo com o carro desenhado em traço no caminho. | Helena `apontar-e` | esquema | por que a lista não basta |
| 9 | “Por que o portão confere o sensor a cada movimento,” | comparação | O esquema com o losango e a seta circular, e a fita fixa ao lado; câmera parada. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | justificar a repetição |
| 10 | “Agora é a sua vez:” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, a grade com o carrinho e uma pista reta com uma caixa no fim. | Helena `apresentar` | tela | passar a vez |

**Voz da Débora:** “Desliga esse sensor, ele vive parando o portão à toa.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Termina em:** a grade com o carrinho e a pista reta com a caixa no fim; Helena olha para quem assiste.

**Acervo usado:** `helena`, `debora`; cenário `garagem-do-predio`; objetos `portao-da-garagem`, `sensor-do-portao`, `regra-do-sensor`, `lista-fixa`, `carrinho-da-oficina`.
