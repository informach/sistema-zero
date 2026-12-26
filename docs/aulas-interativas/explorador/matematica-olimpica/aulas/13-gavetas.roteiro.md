# Aula 13 · Garantir exige olhar o pior caso

**Objetivo observável:** Pensar no caso mais azarado para ter certeza: espalhar o máximo antes de repetir.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-13.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Mais bolas do que caixas

**Clipe:** `video-13-ideia`

**Na tela:** No "O Dedé vai guardar quatro bolas em três caixas.", quarto do Dedé; três caixas abertas em fila e quatro bolas no chão. Helena à esquerda. No "Será que ele consegue guardar sem pôr duas bolas na mesma caixa?", pausa de 3 s: nada se mexe. No "Vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta.", uma bola vai para cada caixa, uma de cada vez, com a origem marcada. No "Agora sobrou a quarta bola, e não tem mais caixa vazia.", a quarta bola pulsa fora das caixas. No "Então alguma caixa vai ficar com duas.", a quarta bola entra numa caixa qualquer, que ganha contorno. No "É como quatro amigos querendo sentar num sofá de três lugares: alguém vai dividir o lugar.", desenho de 2 a 3 s: quatro amigos e um sofá de três lugares, dois deles apertados num lugar. No "Mostre com os dedos: três caixas, e uma bola a mais.", pausa de 3 s: volta ao quarto; as caixas paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai guardar quatro bolas em três caixas. [curious] Será que ele consegue guardar sem pôr duas bolas na mesma caixa? [short pause] [confident, clear, unhurried voice] Vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta. [engaging, energetic, conversational voice] Agora sobrou a quarta bola, e não tem mais caixa vazia. [pleased, lively voice] Então alguma caixa vai ficar com duas. Não tem como fugir. [engaging, energetic, conversational voice] É como quatro amigos querendo sentar num sofá de três lugares: alguém vai dividir o lugar. [upbeat, encouraging voice] Mostre com os dedos: três caixas, e uma bola a mais. [short pause] Três caixas e quatro bolas. Uma caixa vai ter que receber duas.
```

## Parte 2 · O caso mais azarado

**Clipe:** `video-13-ideia-1`

**Na tela:** No "Quando tem mais bolas do que caixas, alguma caixa fica com duas.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A luz do quarto da Debinha apagou, e ela precisa pegar meias na gaveta sem enxergar.", quarto à noite, em tons azulados sem escurecer o conteúdo; Debinha de pijama diante da gaveta aberta. Helena à esquerda, iluminada. No "Quantas meias ela precisa tirar para ter certeza de pegar duas da mesma cor?", pausa de 3 s: nada se mexe. No "Para ter certeza, pense no caso mais azarado.", um ponto de interrogação desenhado sobre a gaveta. No "A primeira meia sai azul.", uma meia azul e depois uma branca saem da gaveta, lado a lado. No "A terceira, seja azul ou branca, combina com uma delas.", a terceira meia sai e as duas opções aparecem lado a lado, cada uma formando par. No "Para ter certeza, pense no pior caso: espalhar o máximo antes de repetir.", a Debinha comemora com o par na mão. No "Agora é a sua vez.", fusão para o palco do jogo da aula 13: cinco caixas vazias e seis peças fora delas. No "Será que dá?", pausa de 3 s: nenhuma peça entra nas caixas.

**Fala para ElevenLabs:**

```text
[thoughtful] Quando tem mais bolas do que caixas, alguma caixa fica com duas. [upbeat, welcoming voice] A luz do quarto da Debinha apagou, e ela precisa pegar meias na gaveta sem enxergar. Na gaveta tem meias azuis e meias brancas, todas misturadas. [curious] Quantas meias ela precisa tirar para ter certeza de pegar duas da mesma cor? [short pause] [engaging, energetic, conversational voice] Para ter certeza, pense no caso mais azarado. [confident, clear, unhurried voice] A primeira meia sai azul. A segunda sai branca: ainda não tem par. [pleased, lively voice] A terceira, seja azul ou branca, combina com uma delas. Com três meias, o par está garantido. [engaging, energetic, conversational voice] Para ter certeza, pense no pior caso: espalhar o máximo antes de repetir. [upbeat, encouraging voice] Agora é a sua vez. São seis peças e cinco caixas. Tente não deixar duas peças na mesma caixa. [curious] Será que dá? [short pause] [upbeat, encouraging voice] Experimente colocar uma peça em cada caixa. Observe o que acontece com a última.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Ponha todas as peças nas caixas. Dá para não ter duas na mesma caixa? Rever: “No vídeo: vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta.”
2. **Agora outro caso:** Ponha o máximo de peças sem deixar 3 em nenhuma caixa. Rever: “No vídeo: para ter certeza, pense no pior caso: espalhar o máximo antes de repetir.”

**Verificação da apostila:** Numa gaveta há meias de 3 cores, todas misturadas. Quantas meias é preciso tirar, sem olhar, para ter certeza de pegar duas da mesma cor? Referência para quem acompanha: No caso mais azarado, as 3 primeiras saem de cores diferentes. A quarta repete uma delas.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: deu certo não é certeza

**Clipe:** `video-13-conferir`

**Na tela:** No "Agora é o Dedé que tira meias da mesma gaveta, no escuro.", o mesmo quarto à noite; Dedé de pijama diante da gaveta. Helena à esquerda, iluminada. No "Ele tirou duas, e as duas saíram azuis.", duas meias azuis saem da gaveta. No "Duas meias já garantem um par!", Dedé fala, erguendo as duas meias azuis; nada mais se mexe. No "Duas meias garantem?", pausa de 3 s: nada se mexe. No "Dessa vez deu certo, mas não é certeza.", lado a lado, na mesma escala: a jogada do Dedé com duas azuis e outra jogada possível com uma azul e uma branca. No "Pode dar certo é quando às vezes dá e às vezes não.", o Dedé faz cara de descoberta. No "Diga em voz alta: pode dar certo com duas meias. Com certeza dá certo com três.", pausa de 3 s: as duas jogadas paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Agora é o Dedé que tira meias da mesma gaveta, no escuro. [thoughtful] Ele tirou duas, e as duas saíram azuis. [interested, animated voice] Duas meias já garantem um par! [curious] Duas meias garantem? [short pause] [reassuring, encouraging voice] Dessa vez deu certo, mas não é certeza. Se a segunda saísse branca, ainda não teria par. [engaging, energetic, conversational voice] Pode dar certo é quando às vezes dá e às vezes não. Ter certeza é dar certo até no caso mais azarado. [upbeat, encouraging voice] Diga em voz alta: pode dar certo com duas meias. Com certeza dá certo com três. [short pause] Com três meias e só duas cores, uma cor vai aparecer de novo.
```
