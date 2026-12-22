# Aula 25 · Lados, cantos e decomposições de polígonos

**Objetivo observável:** Achar a soma dos ângulos de um polígono traçando as diagonais de um só canto e contando triângulos de cento e oitenta graus.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-25.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Três cantos, meia volta

**Clipe:** `video-25-ideia`

**Na tela:** No "A Debinha está fazendo um mosaico na aula de artes e recortou um triângulo de papel colorido.", mesa de artes; Debinha de uniforme segura um triângulo de papel laranja; na parede, o mosaico começado. Helena à esquerda. No "Cada canto do triângulo tem uma abertura, que a gente chama de ângulo.", um ponteiro desenhado dá uma volta inteira, com 360° escrito, e depois meia volta, com 180°; em seguida, os três cantos do triângulo ganham arquinhos de três cores. No "Os três cantos juntos dão mais ou menos que meia volta?", pausa de 3 s: nada se mexe. No "A Debinha rasgou as três pontas do triângulo e juntou as três, uma do lado da outra, com as pontinhas no mesmo lugar.", as três pontas, cada uma com o seu arquinho, se soltam do triângulo e deslizam até se encostar num ponto. No "Olha só: os três cantos formam uma linha reta, que é meia volta.", as três pontas formam uma linha reta e um arco de meia volta com 180° aparece por cima. No "E num triângulo bem comprido e fininho, também dá meia volta?", o Zappy aparece no canto da mesa, longe da linha reta, segurando um triângulo de papel comprido, e fala. No "Boa pergunta, Zappy!", um triângulo comprido e outro pontudo repetem a mesma junção, rapidinho; as pontas de cada um formam a mesma linha reta, com 180° por cima. No "É como dar meia volta no lugar: você estava de frente e fica de costas, girando cento e oitenta graus.", desenho de 2 a 3 s: uma seta no chão gira meia volta, de frente para trás. No "Quantos graus somam os quatro cantos do cartão?", pausa de 3 s: volta à mesa: um cartão quadrado com uma linha de canto a canto, dividido em dois triângulos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha está fazendo um mosaico na aula de artes e recortou um triângulo de papel colorido. [engaging, energetic, conversational voice] Cada canto do triângulo tem uma abertura, que a gente chama de ângulo. E o ângulo se mede em graus: uma volta inteira tem trezentos e sessenta graus, e meia volta tem cento e oitenta. [curious] Os três cantos juntos dão mais ou menos que meia volta? [short pause] [engaging, energetic, conversational voice] A Debinha rasgou as três pontas do triângulo e juntou as três, uma do lado da outra, com as pontinhas no mesmo lugar. [pleased, lively voice] Olha só: os três cantos formam uma linha reta, que é meia volta. [curious] E num triângulo bem comprido e fininho, também dá meia volta? [pleased, lively voice] Boa pergunta, Zappy! Comprido ou pontudo, os três cantos de um triângulo juntos fazem meia volta, cento e oitenta graus, em qualquer triângulo. [engaging, energetic, conversational voice] É como dar meia volta no lugar: você estava de frente e fica de costas, girando cento e oitenta graus. [curious] E um cartão quadrado? A Debinha cortou o cartão com uma linha de um canto até o canto do outro lado. Quantos graus somam os quatro cantos do cartão? [short pause] [upbeat, encouraging voice] Agora clique em Próxima parte.
```

## Parte 2 · De um canto só

**Clipe:** `video-25-aplicar`

**Na tela:** No "Lembra do cartão quadrado?", quintal; o cartão dividido em dois triângulos, cada um com 180° dentro, sobre um banquinho; Debinha e Dedé ao lado. Helena à esquerda. No "Agora o Dedé achou um ladrilho de seis lados e quer saber quanto somam os ângulos dele.", Dedé mostra um ladrilho de seis lados. No "Ele traçou linhas de todos os cantos para todos os cantos, e o ladrilho virou uma estrela cheia de pedacinhos, impossível de contar.", o ladrilho se enche de linhas cruzadas, com muitos pedacinhos pequenos. No "A Debinha escolheu um canto só e traçou dali as diagonais, que são as linhas até os cantos que não são vizinhos.", ao lado do ladrilho cheio de linhas, outro ladrilho igual: de um canto amarelo saem as diagonais, uma de cada vez, e aparecem triângulos de cores diferentes. No "Quantos triângulos apareceram no ladrilho da Debinha, e quanto somam os ângulos dele?", pausa de 3 s: os triângulos coloridos parados, sem nenhum número. No "Quatro triângulos de cento e oitenta graus: setecentos e vinte graus.", cada triângulo acende com 180°, um de cada vez; embaixo, 720° grande. No "Agora é a sua vez.", fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "O polígono tem nove lados, e o canto amarelo já está marcado.", visual do jogo: o polígono de 9 lados com um canto amarelo, sem nenhuma diagonal. No "Quanto somam os ângulos dele?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Lembra do cartão quadrado? A linha de canto a canto fez dois triângulos, então os cantos somam duas vezes cento e oitenta: trezentos e sessenta graus. [engaging, energetic, conversational voice] Agora o Dedé achou um ladrilho de seis lados e quer saber quanto somam os ângulos dele. Ele traçou linhas de todos os cantos para todos os cantos, e o ladrilho virou uma estrela cheia de pedacinhos, impossível de contar. A Debinha escolheu um canto só e traçou dali as diagonais, que são as linhas até os cantos que não são vizinhos. Saíram triângulos certinhos, sem nenhum cruzar o outro. [curious] Quantos triângulos apareceram no ladrilho da Debinha, e quanto somam os ângulos dele? [short pause] [pleased, lively voice] Quatro triângulos de cento e oitenta graus: setecentos e vinte graus. De um canto só, as diagonais dividem o polígono em triângulos, e cada triângulo vale meia volta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta para cada um. [engaging, energetic, conversational voice] O polígono tem nove lados, e o canto amarelo já está marcado. [curious] Quanto somam os ângulos dele? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos.

1. **Como no vídeo:** Qual é a soma dos ângulos de um polígono de 9 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um canto só, as diagonais dividem o polígono em triângulos, e cada triângulo vale meia volta.”
2. **Agora outro caso:** Agora um polígono de 7 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos. Rever: “No vídeo: os três cantos de um triângulo juntos fazem meia volta, cento e oitenta graus.”

**Verificação da apostila:** Qual é a soma dos ângulos internos de um polígono convexo com 9 lados? Referência para quem acompanha: São 7 triângulos de 180°: 1260°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
