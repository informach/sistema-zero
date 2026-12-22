# Aula 3 · Uma máquina de programas

Objetivo observável: Gerar instruções executáveis, distinguir dados de programa e testar uma alteração. · BNCC: EM13CO04 · EM13CO01 · EM13CO02 · Faça você: Gerar um programa, e não uma etiqueta, que leve o robô a ler dois canteiros; depois, corrigir o gerador para registrar 1, 2 e 3 sem ler na base.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-3.md). Voz da professora: [aulas-visionario.elevenlabs.txt](../vozes/aulas-visionario.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-visionario-a03-p01 · Código ou etiqueta?

Duração estimada: 67 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quadra-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Debinha joga no time de vôlei da escola” | conjunto | Quadra da escola: a Debinha de uniforme de vôlei, sentada no banco com o celular; o Dedé ao lado, com o notebook no colo. | Helena `apresentar`; Debinha `apresentar`; Dedé `repouso` | quadra | situar |
| 2 | “Você diz quantas séries quer, e ele escreve os comandos:” | detalhe | A cena vira esquema na bancada: à esquerda, uma caixa "gerador" com uma entrada para o número de séries; dela sai uma fita de comandos, CORRER 30 e DESCANSAR 15, um par por vez. | Helena `apontar-d`, câmera parada no esquema | gerador | o gerador |
| 3 | “O cronômetro executa esses comandos sozinho.” | detalhe | A fita de comandos entra no cronômetro do celular, no meio da bancada; o ponteiro anda e um sino de apito pisca a cada troca. | Debinha `comemorar` | fita | executar |
| 4 | “Já a primeira versão do Dedé só escrevia na tela: 3 séries.” | comparação | Ao lado da fita, uma etiqueta lisa com "3 séries"; ela entra no cronômetro e o ponteiro não se mexe. | Dedé `surpresa` | fita | dado e programa |
| 5 | “Mas o meu também está certo, são 3 séries.” | próximo | O Dedé fala, apontando a etiqueta; o ponteiro do cronômetro continua parado. | Dedé `falando` | cronômetro | a objeção |
| 6 | “Era uma etiqueta, um dado, e não um programa.” | comparação | A etiqueta vai para a gaveta "dados" e a fita para a gaveta "programas", lado a lado na bancada. | Helena `apresentar` | cronômetro | distinguir |
| 7 | “Qual das duas saídas o cronômetro consegue executar?” | comparação | A etiqueta e a fita lado a lado, diante do cronômetro parado; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | distinguir |
| 8 | “A da Debinha, com os comandos.” | detalhe | Um contorno percorre a fita de comandos até o cronômetro, que volta a andar. | Helena `apontar-d`; Debinha `comemorar` | etiqueta | confirmar o aquecimento |
| 9 | “Quando um programa escreve outro programa, isso se chama metaprogramação.” | médio da professora | Helena ao lado do esquema, com a etiqueta "metaprogramação" sobre a seta que liga o gerador à fita. | Helena `apresentar` | esquema | nomear a ideia |
| 10 | “Por que isso ainda não garante um treino certo?” | detalhe | A fita gerada parada diante do cronômetro e, ao lado, um quadro de teste vazio pulsando. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar o teste |
| 11 | “Guarde essa ideia,” | médio da professora | Corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande, um robozinho na base da horta e três canteiros numerados, parados. | Helena `apresentar` | tela | passar a vez |

**Voz do Dedé:** “Mas o meu também está certo, são 3 séries.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** a fita gerada diante do cronômetro, com o quadro de teste vazio, e o robô da horta parado ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`; cenário `quadra-da-escola`; objetos `gerador-de-treino`, `comandos-do-treino`, `cronometro`, `etiqueta-tres-series`, `duas-saidas`, `teste-do-gerado`, `robo-da-horta`.

## Clipe computacao-visionario-a03-p02 · Tamanho certo, treino errado

Duração estimada: 68 s (pela fala) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quadra-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O gerador da Debinha ganhou uma versão nova,” | conjunto | A mesma quadra, no fim do treino: o Dedé roda a versão nova no notebook; a Debinha se alonga ao lado. | Helena `apresentar`; Dedé `apresentar`; Debinha `repouso` | quadra | situar |
| 2 | “Saíram seis comandos, o número certo.” | detalhe | Na bancada, a fita gerada com seis comandos; cada um acende quando é contado, e um contador marca 6. | Helena `contar-dedos`, câmera parada na fita | fita | o tamanho |
| 3 | “Só que o treino começou com 15 segundos parada” | detalhe | A fita mostra DESCANSAR antes de CORRER em cada par; a Debinha fica parada no começo do cronômetro e termina ofegante, sem o descanso final, quando o apito toca. | Debinha `surpresa` | contador | o erro de ordem |
| 4 | “Contar os comandos não pega esse erro.” | comparação | Lado a lado, a fita certa e a fita trocada, as duas com o contador 6; os dois contadores são iguais. | Helena `apresentar` | fitas | o limite da contagem |
| 5 | “você roda o programa que ele escreveu e confere o registro da execução:” | detalhe | A fita trocada roda no cronômetro e, ao lado, uma linha do tempo de registro se preenche: parada, correndo, parada, correndo, parada, correndo. | Helena `apontar-d` | fita | nomear o teste |
| 6 | “Ele estava certo?” | comparação | A fita trocada, o contador 6 e o registro da execução lado a lado; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | julgar pelo registro |
| 7 | “Tamanho certo com ordem errada é outro treino.” | detalhe | O primeiro DESCANSAR da fita trocada ganha um contorno de forma diferente, quadrado em vez de redondo. | Helena `apresentar` e `joinha-baixo`; Dedé `comemorar` | registro | confirmar o aquecimento |
| 8 | “que casos de teste você rodaria,” | comparação | Uma ficha de casos de teste com três linhas vazias pulsando ao lado do gerador; nenhuma linha é preenchida. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | planejar os testes |
| 9 | “Agora é a sua vez:” | médio da professora | Corte para a sala de projetos: Helena volta ao primeiro plano; na tela grande, o robô na base da horta e uma lista de leituras vazia. | Helena `apresentar` | tela | passar a vez |

**Termina em:** a ficha de casos de teste vazia ao lado do gerador e, ao fundo, o robô da horta com a lista de leituras vazia; Helena em escuta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`; cenário `quadra-da-escola`; objetos `gerador-de-treino`, `fita-trocada`, `registro-de-execucao`, `contagem-enganosa`, `casos-de-teste`, `gerador-da-horta`.
