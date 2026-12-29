# Aula 10 · Caminhos possíveis, curtos e permitidos

**Objetivo observável:** Contar os passos de um caminho curto e achar todos os caminhos, guardando cada um que já testou.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A curva não deixa mais longe

**Clipe:** `video-10-ideia`

**Na tela:** No "Oi!", Dedé na porta de casa, com a padaria lá no fundo. Helena à esquerda. No "Neste mapa, cada quarteirão mede o mesmo.", vista de cima desenhada para isso: as ruas em malha, a casa num canto e a padaria no outro; um caminho azul e depois um caminho laranja. No "Será que ele anda mais por algum dos dois caminhos?", pausa de 3 s: os dois caminhos parados. No "Vamos contar os quarteirões.", cada trecho acende no número falado, primeiro no azul, depois no laranja. No "Os dois têm três quarteirões!", o 3 aparece em cada caminho. No "O Dedé fez a curva em lugares diferentes e andou a mesma distância.", volta à rua; Dedé chega à padaria. No "Para explicar um caminho, diga por onde você passa.", no mapa, a praça e a padaria acendem quando são faladas, com o caminho parado. No "Com o dedo, siga o caminho laranja junto com o Dedé. Suba um e vá dois para a direita.", pausa de 3 s: o caminho laranja acende de novo, devagar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! Hoje o Dedé vai comprar pão. Aqui é a casa dele, e ali fica a padaria. [engaging, energetic, conversational voice] Neste mapa, cada quarteirão mede o mesmo. De uma esquina até a próxima é um quarteirão. Pelo caminho azul, o Dedé anda dois para a direita e sobe um. Pelo laranja, ele sobe primeiro e depois anda dois para a direita. [curious] Será que ele anda mais por algum dos dois caminhos? [short pause] [confident, clear, unhurried voice] Vamos contar os quarteirões. No azul: um, dois, três. No laranja: um, dois, três. [pleased, lively voice] Os dois têm três quarteirões! [engaging, energetic, conversational voice] O Dedé fez a curva em lugares diferentes e andou a mesma distância. Para explicar um caminho, diga por onde você passa. Pelo laranja, o Dedé passa primeiro pela praça e depois chega à padaria. [upbeat, encouraging voice] Com o dedo, siga o caminho laranja junto com o Dedé. Suba um e vá dois para a direita. [short pause] Chegamos à padaria!
```

## Parte 2 · Todos os caminhos, sem esquecer nenhum

**Clipe:** `video-10-ideia-1`

**Na tela:** No "No mapa do Dedé, dava para ir à padaria por dois caminhos do mesmo tamanho.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A Debinha vai investigar.", vista de cima do bairro: a casa da família num canto e a padaria no outro. Helena fala em voz. No "Quantos caminhos diferentes ela pode fazer?", pausa de 3 s: nada se mexe. No "Ela pode subir logo no começo, no meio ou no fim.", três caminhos aparecem um de cada vez, cada um de uma cor: sobe no começo, sobe no meio, sobe no fim. No "E cada caminho que eu já testei fica guardado aqui do lado, para eu não repetir.", cada caminho vira uma miniatura numa galeria ao lado do mapa. No "São três caminhos, e todos têm três quarteirões.", as três miniaturas lado a lado, com o 3 em cada uma. No "Agora é a sua vez.", fusão para o palco do jogo da aula 10: a malha de pontos com o lápis num canto e a estrela no outro. No "Para contar os passos, você vai contar os pontos ou os risquinhos?", pausa de 3 s: o primeiro risco fica visível com seus dois pontos.

**Fala para ElevenLabs:**

```text
[thoughtful] No mapa do Dedé, dava para ir à padaria por dois caminhos do mesmo tamanho. Será que existe mais um? [upbeat, welcoming voice] A Debinha vai investigar. Ela também sai de casa e vai até a padaria. Só pode dar dois passos para a direita e um para cima. [curious] Quantos caminhos diferentes ela pode fazer? [short pause] [engaging, energetic, conversational voice] Ela pode subir logo no começo, no meio ou no fim. Olha o do meio! Primeiro ela vai para a direita, depois sobe, depois vai para a direita outra vez. E cada caminho que eu já testei fica guardado aqui do lado, para eu não repetir. [pleased, lively voice] São três caminhos, e todos têm três quarteirões. [upbeat, encouraging voice] Agora é a sua vez. O mapa do jogo tem uma rua a mais. Veja onde está o lápis. Toque no ponto vizinho, à direita ou acima. O lápis anda até lá. Continue assim até chegar à estrela. [curious] Para contar os passos, você vai contar os pontos ou os risquinhos? [short pause] [upbeat, encouraging voice] Cada risquinho entre dois pontos vale um passo. Escolha o número de passos e faça outro caminho, mudando a ordem. Na outra rodada, cada caminho novo ocupa uma vaga na galeria. Se repetir, olhe os que já fez e mude a hora de subir. O último mapa é da escola. Comece na seta verde. Toque num quadradinho vizinho por vez. Passe pelo bebedouro, onde tem a gota de água, e siga até a seta vermelha. Desvie das árvores e das mesas. Quando chegar, toque em Conferir.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Do lápis até a estrela, toque no ponto vizinho à direita ou acima. Rever: “No vídeo: neste mapa, cada quarteirão mede o mesmo.”
2. **Agora outro caso:** Complete as seis vagas da galeria com caminhos diferentes até a estrela. Rever: “No vídeo: ela pode subir logo no começo, no meio ou no fim.”
3. **Agora crie o seu:** Da seta verde, passe pela gota de água e chegue à seta vermelha. Toque em um quadradinho vizinho por vez. Rever: “No vídeo: para explicar um caminho, diga por onde você passa.”

**Verificação da apostila:** Para chegar à praça são 3 quarteirões para a direita e 1 para cima, em qualquer ordem. Quantos caminhos diferentes existem? Referência para quem acompanha: Pense em quando você sobe: antes do primeiro quarteirão, depois do primeiro, depois do segundo ou no fim. São 4 caminhos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: bolinhas ou riscos?

**Clipe:** `video-10-conferir`

**Na tela:** No "O Dedé desenhou um caminho na malha de pontos e contou os passos.", Dedé à mesa com uma folha de malha de pontos e um caminho desenhado. Helena à esquerda. No "Um, dois, três, quatro, cinco: cinco passos!", Dedé fala, tocando com o dedo cada bolinha do caminho na folha; as cinco bolinhas acendem, uma a cada número. No "O Dedé contou os passos ou contou outra coisa?", pausa de 3 s: nada se mexe. No "Ele contou as bolinhas, até a bolinha de onde saiu.", as bolinhas apagam e os riscos entre elas ganham contorno. No "Um, dois, três, quatro: quatro passos.", cada risco acende com o numeral. No "Então, num caminho, conte os riscos, e não as bolinhas.", a folha parada; o Dedé sorri. No "Conte em voz alta os riscos do caminho do Dedé.", pausa de 3 s: os quatro riscos pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé desenhou um caminho na malha de pontos e contou os passos. [interested, animated voice] Um, dois, três, quatro, cinco: cinco passos! [curious] O Dedé contou os passos ou contou outra coisa? [short pause] [reassuring, encouraging voice] Ele contou as bolinhas, até a bolinha de onde saiu. Um passo é o risco entre duas bolinhas. [confident, clear, unhurried voice] Um, dois, três, quatro: quatro passos. [engaging, energetic, conversational voice] Então, num caminho, conte os riscos, e não as bolinhas. [upbeat, encouraging voice] Conte em voz alta os riscos do caminho do Dedé. [short pause] [pleased, lively voice] Quatro riscos, quatro passos!
```
