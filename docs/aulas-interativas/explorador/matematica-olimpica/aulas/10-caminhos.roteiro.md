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

**Na tela:** No "O Dedé vai da casa dele até a padaria.", Dedé na porta de casa, com a padaria lá no fundo. Helena à esquerda. No "No mapa do bairro, ele pode andar dois quarteirões para a direita e um para cima, ou subir primeiro e depois ir para a direita.", vista de cima desenhada para isso: as ruas em malha, a casa num canto e a padaria no outro; um caminho azul e depois um caminho laranja. No "Qual dos dois caminhos é mais curto?", pausa de 3 s: os dois caminhos parados. No "Vamos contar os quarteirões.", cada trecho acende no número falado, primeiro no azul, depois no laranja. No "Os dois têm três quarteirões!", o 3 aparece em cada caminho. No "Fazer curva não deixa o caminho mais longo.", volta à rua; Dedé chega à padaria. No "E para explicar um caminho, diga por onde você passa: primeiro a praça, depois a padaria.", no mapa, a praça e a padaria acendem quando são faladas, com o caminho parado. No "Desenhe no ar o caminho que tem curva.", pausa de 3 s: o caminho laranja acende de novo, devagar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai da casa dele até a padaria. [engaging, energetic, conversational voice] No mapa do bairro, ele pode andar dois quarteirões para a direita e um para cima, ou subir primeiro e depois ir para a direita. [curious] Qual dos dois caminhos é mais curto? [short pause] [confident, clear, unhurried voice] Vamos contar os quarteirões. No azul: um, dois, três. No laranja: um, dois, três. [pleased, lively voice] Os dois têm três quarteirões! [engaging, energetic, conversational voice] Fazer curva não deixa o caminho mais longo. O que conta é quantos quarteirões você anda. E para explicar um caminho, diga por onde você passa: primeiro a praça, depois a padaria. [upbeat, encouraging voice] Desenhe no ar o caminho que tem curva. [short pause] No caminho com curva também dá para contar um passo de cada vez.
```

## Parte 2 · Todos os caminhos, sem esquecer nenhum

**Clipe:** `video-10-ideia-1`

**Na tela:** No "Fazer curva não deixa o caminho mais longo.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A Debinha vai até a praça, andando dois quarteirões para a direita e um para cima, em qualquer ordem.", vista de cima do bairro: a casa da Debinha num canto e a praça no outro. Helena fala em voz. No "Quantos caminhos diferentes ela pode fazer?", pausa de 3 s: nada se mexe. No "Para não esquecer nenhum, eu penso em quando ela sobe: logo no começo, no meio ou no fim.", três caminhos aparecem um de cada vez, cada um de uma cor: sobe no começo, sobe no meio, sobe no fim. No "E cada caminho que eu já testei fica guardado aqui do lado, para eu não repetir.", cada caminho vira uma miniatura numa galeria ao lado do mapa. No "São três caminhos, e todos têm três quarteirões.", as três miniaturas lado a lado, com o 3 em cada uma. No "Agora é a sua vez.", fusão para o palco do jogo da aula 10: a malha de pontos com o lápis num canto e a estrela no outro. No "Quantos passos tem o seu caminho?", pausa de 3 s: nenhum risco desenhado.

**Fala para ElevenLabs:**

```text
[thoughtful] Fazer curva não deixa o caminho mais longo. [upbeat, welcoming voice] A Debinha vai até a praça, andando dois quarteirões para a direita e um para cima, em qualquer ordem. [curious] Quantos caminhos diferentes ela pode fazer? [short pause] [engaging, energetic, conversational voice] Para não esquecer nenhum, eu penso em quando ela sobe: logo no começo, no meio ou no fim. E cada caminho que eu já testei fica guardado aqui do lado, para eu não repetir. [pleased, lively voice] São três caminhos, e todos têm três quarteirões. [upbeat, encouraging voice] Agora é a sua vez. Leve o lápis até a estrela, só para a direita ou para cima. [curious] Quantos passos tem o seu caminho? [short pause] [upbeat, encouraging voice] Conte cada vez que o lápis passa de uma casa para outra.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Desenhe um caminho do lápis até a estrela. Rever: “No vídeo: fazer curva não deixa o caminho mais longo.”
2. **Agora outro caso:** Ache todos os caminhos diferentes até a estrela. Cada um vai para a galeria. Rever: “No vídeo: para não esquecer nenhum, eu penso em quando ela sobe: logo no começo, no meio ou no fim.”
3. **Agora crie o seu:** Trace o caminho da entrada até a saída da escola. Passe pelo bebedouro. Rever: “No vídeo: para explicar um caminho, diga por onde você passa.”

**Verificação da apostila:** Para chegar à praça são 3 quarteirões para a direita e 1 para cima, em qualquer ordem. Quantos caminhos diferentes existem? Referência para quem acompanha: Pense em quando você sobe: antes do primeiro quarteirão, depois do primeiro, depois do segundo ou no fim. São 4 caminhos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: bolinhas ou riscos?

**Clipe:** `video-10-conferir`

**Na tela:** No "O Dedé desenhou um caminho na malha de pontos e contou os passos.", Dedé à mesa com uma folha de malha de pontos e um caminho desenhado. Helena à esquerda. No "Um, dois, três, quatro, cinco: cinco passos!", Dedé fala, tocando com o dedo cada bolinha do caminho na folha; as cinco bolinhas acendem, uma a cada número. No "O que o Dedé contou?", pausa de 3 s: nada se mexe. No "Ele contou as bolinhas, até a bolinha de onde saiu.", as bolinhas apagam e os riscos entre elas ganham contorno. No "Um, dois, três, quatro: quatro passos.", cada risco acende com o numeral. No "Então, num caminho, conte os riscos, e não as bolinhas.", a folha parada; o Dedé sorri. No "Conte em voz alta os riscos do caminho do Dedé.", pausa de 3 s: os quatro riscos pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé desenhou um caminho na malha de pontos e contou os passos. [interested, animated voice] Um, dois, três, quatro, cinco: cinco passos! [curious] O que o Dedé contou? [short pause] [reassuring, encouraging voice] Ele contou as bolinhas, até a bolinha de onde saiu. Um passo é o risco entre duas bolinhas. [confident, clear, unhurried voice] Um, dois, três, quatro: quatro passos. [engaging, energetic, conversational voice] Então, num caminho, conte os riscos, e não as bolinhas. [upbeat, encouraging voice] Conte em voz alta os riscos do caminho do Dedé. [short pause] [pleased, lively voice] Quatro riscos, quatro passos!
```
