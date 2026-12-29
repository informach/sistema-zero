# Aula 18 · O que uma transformação não consegue mudar

**Objetivo observável:** Mostrar que um alvo é impossível achando o que nenhuma jogada consegue mudar, como a paridade ou uma soma, e explicar por que muitas tentativas sem sucesso não provam a impossibilidade.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-18.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O que nenhuma jogada muda

**Clipe:** `video-18-ideia`

**Na tela:** No "O grêmio inventou um jogo de tabuleiro: o peão começa na casa sete, e cada carta manda andar duas casas para frente ou duas para trás.", sala do grêmio; o tabuleiro numerado de 1 a 20 na mesa, o peão na casa 7; Dedé com as cartas “+2” e “−2” na mão. Helena à esquerda. No "O Dedé quer cair na casa dez, que dá prêmio. Aposte: com as cartas certas, ele chega lá?", pausa de 3 s: a casa 10 ganha uma estrela; na área Problema do quadro de investigação, 7 → 10?; a área Hipótese pulsa. No "Ele jogou várias vezes e passou pelo nove, pelo onze, voltou ao nove, ao sete, desceu ao cinco.", o peão pula de duas em duas casas; cada casa visitada fica marcada: 9, 11, 9, 7, 5. No "E se ele jogar cem vezes e nunca cair no dez, aí prova?", o Zappy aparece no canto da mesa, longe da casa 10, e fala; nada mais se mexe. No "Boa pergunta, Zappy!", Helena de volta; atrás dela, o tabuleiro com as casas visitadas marcadas. No "Veja o sete como pares de bolinhas: três pares e uma bolinha sozinha.", sete bolinhas: três pares e uma sozinha, destacada; um par entra e o 9 aparece, depois sai e volta o 7; a bolinha sozinha nunca se mexe. No "Ou seja, o peão está sempre numa casa ímpar, e o dez é par.", todas as casas ímpares do tabuleiro acendem; a casa 10 fica apagada, com um cadeado. No "Repare no limite: se existisse uma carta de andar uma casa só, o argumento deixaria de valer.", Helena de frente; ao lado dela, uma carta “+1” com um ponto de interrogação. No "Pense em uma casa onde o peão pode cair e uma onde ele nunca cai, com o porquê.", pausa de 3 s: o tabuleiro parado, com as casas ímpares acesas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio inventou um jogo de tabuleiro: o peão começa na casa sete, e cada carta manda andar duas casas para frente ou duas para trás. [curious] O Dedé quer cair na casa dez, que dá prêmio. Aposte: com as cartas certas, ele chega lá? [short pause] [engaging, energetic, conversational voice] Ele jogou várias vezes e passou pelo nove, pelo onze, voltou ao nove, ao sete, desceu ao cinco. Nunca caiu no dez. [curious] E se ele jogar cem vezes e nunca cair no dez, aí prova? [thoughtful] Boa pergunta, Zappy! Nem cem tentativas provam: talvez a próxima desse certo. Por isso, procure o que nenhuma jogada consegue mudar. [confident, clear, unhurried voice] Veja o sete como pares de bolinhas: três pares e uma bolinha sozinha. Andar duas casas põe ou tira um par inteiro, e a bolinha sozinha continua lá. [pleased, lively voice] Ou seja, o peão está sempre numa casa ímpar, e o dez é par. Nenhuma sequência de cartas leva até lá. Uma propriedade que nenhuma jogada muda se chama invariante. [thoughtful] Repare no limite: se existisse uma carta de andar uma casa só, o argumento deixaria de valer. [upbeat, encouraging voice] Pense em uma casa onde o peão pode cair e uma onde ele nunca cai, com o porquê. [short pause] Da sete, dá para chegar à nove. A dez é par.
```

## Parte 2 · Tentar muito ou achar o que não muda

**Clipe:** `video-18-ideia-1`

**Na tela:** No "No mesmo jogo, cada um tem um monte de fichas: o Dedé tem quatro, a Debinha tem dez, e cada rodada passa uma ficha do monte dela para o dele.", Dedé e Debinha à mesa do grêmio, cada um com o seu monte; uma ficha desliza do monte da Debinha para o do Dedé. Helena à esquerda. No "Dá para os montes ficarem com sete e oito?", pausa de 3 s: nada se mexe. No "A Debinha foi jogando e anotando: cinco e nove, seis e oito, sete e sete, oito e seis.", na metade esquerda, a tabela de tentativas da Debinha, uma linha de cada vez: 5 e 9, 6 e 8, 7 e 7, 8 e 6. No "O Dedé olhou para os dois montes juntos.", na metade direita, na mesma altura, os dois montes juntos numa barra de 14 fichas; a fronteira entre os montes anda uma ficha de cada vez, e a barra não muda de tamanho; ao lado, 7 + 8 com o sinal de diferente de 14. No "As duas estratégias apontam para o mesmo lado. Qual delas garante que nunca vai dar?", pausa de 3 s: as duas metades paradas, lado a lado. No "A soma.", embaixo da tabela, o rótulo “Fez desconfiar”; embaixo da barra, “Vale para toda rodada”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. No "Você começa com cinco peças, e cada jogada põe duas ou tira duas.", visual do jogo: as 5 peças e o alvo 12 ao lado, sem nenhuma jogada feita. No "Antes de jogar, aposte: dá para chegar a doze?", pausa de 3 s: nenhuma peça se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No mesmo jogo, cada um tem um monte de fichas: o Dedé tem quatro, a Debinha tem dez, e cada rodada passa uma ficha do monte dela para o dele. [curious] Dá para os montes ficarem com sete e oito? [short pause] [engaging, energetic, conversational voice] A Debinha foi jogando e anotando: cinco e nove, seis e oito, sete e sete, oito e seis. O sete e oito não apareceu. O Dedé olhou para os dois montes juntos. O que sai de um monte entra no outro, então a soma dos dois nunca muda: começa em catorze e fica em catorze. E sete mais oito não dá catorze. [curious] As duas estratégias apontam para o mesmo lado. Qual delas garante que nunca vai dar? [short pause] [pleased, lively voice] A soma. A tabela mostra só as rodadas que alguém jogou, e a soma vale para qualquer rodada, até as que ninguém jogou. Mas foi a tabela que fez desconfiar, e foi olhando para ela que a soma apareceu. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: jogar, olhar o histórico e concluir. [engaging, energetic, conversational voice] Você começa com cinco peças, e cada jogada põe duas ou tira duas. [curious] Antes de jogar, aposte: dá para chegar a doze? [short pause] [upbeat, encouraging voice] Jogue quatro vezes e observe o que não muda.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Comece com 5 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 12. Rever: “No vídeo: procure o que nenhuma jogada consegue mudar.”
2. **Agora outro caso:** Agora dois montes: a = 3 e b = 9. Passe 1 de b para a, 3 vezes. Alvo: (5, 8). Rever: “No vídeo: o que sai de um monte entra no outro, então a soma dos dois nunca muda.”

**Verificação da apostila:** Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique. Referência para quem acompanha: Não. Todas as quantidades alcançadas são ímpares; 12 é par.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: o invariante errado

**Clipe:** `video-18-conferir`

**Na tela:** No "No celular, o Dedé achou um jogo de números: começa no quatro, e cada jogada soma três.", quarto do Dedé; ele e a Debinha olhando o celular; na tela, o número 4 e a jogada “+3”. Helena à esquerda. No "Fácil: o quatro é par, fica sempre par, e o onze é ímpar.", Dedé fala, mostrando o celular; um balão de pensamento sobre ele: 4 par → sempre par → 11 nunca; nada mais se mexe. No "A conclusão até pode estar certa. Mas onde o argumento do Dedé falha?", pausa de 3 s: nada se mexe. No "Ele não conferiu uma jogada.", a conta 4 + 3 = 7, com o 7 em destaque; no balão, “sempre par” fica riscado. No "Aqui, o que não muda é outra coisa: o resto na divisão por três.", os números 4, 7 e 10 enfileirados, cada um em grupos de 3 bolinhas com uma sobrando; o 11, ao lado, com duas sobrando. No "A resposta do Dedé estava certa, mas o porquê estava errado, e num argumento é o porquê que convence.", o balão some; o Dedé faz cara de descoberta; a Debinha sorri. No "Como você explicaria ao Dedé como conferir se uma propriedade é mesmo um invariante?", pausa de 3 s: a cena parada nos números com os grupos de três.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No celular, o Dedé achou um jogo de números: começa no quatro, e cada jogada soma três. A Debinha quer chegar ao onze. [confident, clear, unhurried voice] Fácil: o quatro é par, fica sempre par, e o onze é ímpar. [curious] A conclusão até pode estar certa. Mas onde o argumento do Dedé falha? [short pause] [reassuring, encouraging voice] Ele não conferiu uma jogada. Quatro mais três dá sete, que é ímpar: somar três troca a paridade. Antes de usar um invariante, teste se cada jogada permitida conserva mesmo a propriedade. [confident, clear, unhurried voice] Aqui, o que não muda é outra coisa: o resto na divisão por três. Quatro deixa resto um, sete deixa resto um, dez deixa resto um. E onze deixa resto dois, por isso nunca aparece. [pleased, lively voice] A resposta do Dedé estava certa, mas o porquê estava errado, e num argumento é o porquê que convence. [upbeat, encouraging voice] Como você explicaria ao Dedé como conferir se uma propriedade é mesmo um invariante? [short pause] Confira se a propriedade resiste a cada jogada possível.
```
