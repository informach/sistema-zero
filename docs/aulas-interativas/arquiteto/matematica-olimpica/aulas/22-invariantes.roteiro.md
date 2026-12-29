# Aula 22 · O que uma transformação não consegue mudar

**Objetivo observável:** Achar o que uma jogada nunca muda (a sobra de um monte dividido em pares, a soma de dois montes), mostrar que isso vale para qualquer jogada e usar esse invariante para provar que um alvo é impossível, em vez de concluir pelas tentativas.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-22.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Moedas de duas em duas

**Clipe:** `video-22-ideia`

**Na tela:** No "No jogo que o Dedé está fazendo no Estúdio, o personagem começa com nove moedas, e cada fase dá duas moedas ou tira duas.", quarto do Dedé; no notebook, o jogo com o contador “9 moedas” e uma loja com um item de 20 moedas; Debinha jogando, Dedé ao lado. Helena à esquerda. No "É só jogar bastante, uma hora eu chego lá.", Debinha fala, com o controle na mão; no quadro de investigação, área Problema: “de 9, com +2 e −2, chegar a 20?”; área Hipótese: “jogar bastante”; nada mais se mexe. No "Ela jogou: nove, onze, treze, onze, nove, sete, nove.", na área Teste, o histórico cresce número a número: 9, 11, 13, 11, 9, 7, 9. No "O que todos os números do histórico têm em comum?", pausa de 3 s: nada se mexe; o histórico parado. No "Todos são ímpares.", o histórico se pinta de amarelo; embaixo, n = 2q + 1; sob o 2q, “q pares de moedas”; sob o + 1, “a sobra”; ao lado, 9 moedas agrupadas em 4 pares e 1 sobrando. No "Pôr ou tirar dois mexe só em pares: a sobra nunca muda.", um par entra no desenho e se junta aos outros pares; a moeda da sobra fica no lugar; embaixo, 2q + 1 + 2 = 2(q + 1) + 1; o 20 aparece em 10 pares, sem sobra. No "O limite: o invariante depende da jogada.", Helena de frente; ao lado, uma jogada “+3” e a sobra mudando de lugar, com um ponto de interrogação. No "Explique em voz alta, para a Debinha, por que jogar mais não resolve.", pausa de 3 s: volta ao histórico pintado e à notação, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé está fazendo no Estúdio, o personagem começa com nove moedas, e cada fase dá duas moedas ou tira duas. A Debinha está testando e quer chegar a vinte moedas para comprar um item. [confident, clear, unhurried voice] É só jogar bastante, uma hora eu chego lá. [engaging, energetic, conversational voice] Ela jogou: nove, onze, treze, onze, nove, sete, nove. [curious] O que todos os números do histórico têm em comum? [short pause] [confident, clear, unhurried voice] Todos são ímpares. Um número ímpar é n igual a dois q mais um: q pares de moedas e uma sobrando. O q conta os pares; o um é a sobra. [pleased, lively voice] Pôr ou tirar dois mexe só em pares: a sobra nunca muda. Dois q mais um, mais dois, é dois vezes q mais um, mais um. Isso vale para qualquer jogada, não só para as testadas. E vinte não tem sobra. [thoughtful] O limite: o invariante depende da jogada. Se uma fase desse três moedas, a sobra mudaria, e o argumento cairia. [upbeat, encouraging voice] Explique em voz alta, para a Debinha, por que jogar mais não resolve. [short pause] Ganhar ou perder duas moedas conserva a quantidade ímpar.
```

## Parte 2 · Tentar ou achar o que não muda

**Clipe:** `video-22-ideia-1`

**Na tela:** No "No grêmio, os ingressos do festival estão em duas caixas: sete na do oitavo e doze na do nono.", sala do grêmio; duas caixas com as etiquetas a (8º), com 7 ingressos, e b (9º), com 12; Dedé e Debinha de uniforme na mesa. Helena à esquerda. No "A Debinha foi tentando: passou um, depois outro, e anotou sete e doze, oito e onze, nove e dez, dez e nove.", na metade esquerda, o histórico da Debinha: (7, 12), (8, 11), (9, 10), (10, 9), e uma seta voltando. No "O Dedé escreveu em linhas.", na metade direita, a solução em linhas do Dedé: “1. Passar 1: a + 1 e b − 1.” “2. (a + 1) + (b − 1) = a + b.” “3. Começo: 7 + 12 = 19. Alvo: 10 + 10 = 20.” “4. Não dá.”. No "A linha dois vale só para as passadas que a Debinha fez?", pausa de 3 s: nada se mexe; a linha 2 pulsa. No "O critério: a conta da linha dois usa letras, então vale para qualquer a e qualquer b.", na linha 2, o a e o b ganham etiquetas “qualquer”; um ingresso sai de b e entra em a, e o total 19 fica parado em cima das caixas; a linha 2 ganha um visto verde. No "As tentativas da Debinha mostram o caminho e fazem desconfiar, mas não provam que nenhuma sequência chega.", embaixo do histórico, “mostra tentativas”; embaixo das linhas, “prova para todas”, com contorno verde. No "Agora é a sua vez.", fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. No "No jogo, o monte começa com onze peças, e a bandeira está no seis.", visual do jogo: o monte de 11 peças soltas e a bandeira com o 6; os botões +2 e −2. No "Antes de jogar, faça a sua aposta: começando em onze, pondo ou tirando duas, dá para chegar a seis?", pausa de 3 s: nenhuma jogada acontece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grêmio, os ingressos do festival estão em duas caixas: sete na do oitavo e doze na do nono. Só dá para passar ingressos de uma caixa para a outra, e a Debinha quer deixar dez em cada. [engaging, energetic, conversational voice] A Debinha foi tentando: passou um, depois outro, e anotou sete e doze, oito e onze, nove e dez, dez e nove. Passou do ponto e voltou. O Dedé escreveu em linhas. Um: cada passada faz a mais um e b menos um. Dois: a mais um, mais b menos um, é a mais b. Três: o começo soma dezenove, e dez e dez somam vinte. Quatro: não dá. [curious] A linha dois vale só para as passadas que a Debinha fez? Que critério confere? [short pause] [reassuring, encouraging voice] O critério: a conta da linha dois usa letras, então vale para qualquer a e qualquer b. O que entra em a é o que sai de b, então a soma não muda. [pleased, lively voice] As tentativas da Debinha mostram o caminho e fazem desconfiar, mas não provam que nenhuma sequência chega. O invariante do Dedé prova para todas de uma vez. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: jogar, olhar o histórico e concluir. [engaging, energetic, conversational voice] No jogo, o monte começa com onze peças, e a bandeira está no seis. Cada jogada põe duas ou tira duas. [curious] Antes de jogar, faça a sua aposta: começando em onze, pondo ou tirando duas, dá para chegar a seis? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Começando com 11 peças, cada jogada põe ou tira 2. Tente chegar a 6. Rever: “No vídeo: pôr ou tirar dois mexe só em pares: a sobra nunca muda.”
2. **Agora outro caso:** Agora dois montes: a = 4 e b = 11. Passe 1 de b para a, 3 vezes. Alvo: (6, 10). Rever: “No vídeo: o que entra em a é o que sai de b, então a soma não muda.”

**Verificação da apostila:** Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique. Referência para quem acompanha: Não. Todas as quantidades alcançadas são ímpares; 12 é par.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: só jogadas permitidas

**Clipe:** `video-22-conferir`

**Na tela:** No "A Debinha inventou um jogo de tabuleiro: o peão começa na casa zero e, em cada vez, anda duas casas para a frente ou duas para trás.", quarto da Debinha; na escrivaninha, um tabuleiro de casas numeradas de 0 a 12 e um peão na casa 0; Dedé sentado na cama. Helena à esquerda. No "Linha um: começa no zero e anda duas para a frente ou para trás.", o caderno da Debinha; a solução em linhas: “1. Começa no 0; anda +2 ou −2.” “2. Do 0 ao 7: faltam 7.” “3. 3 × (+2) = 6; no fim, +1.” “4. Chega ao 7.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja no “+1”; no tabuleiro, as casas pares se acendem uma a uma: 0, 2, 4, 6, 8; o 7 fica apagado. No "A Debinha corrigiu: a sobra da divisão por dois começa zero e nunca muda, e o sete tem sobra um.", ao lado da linha 3 riscada: 0 = 2 × 0 + 0 e 7 = 2 × 3 + 1; a conclusão “Não chega ao 7” com contorno verde. No "Justifique em voz alta, como se fosse a Debinha: por que nenhuma sequência de jogadas leva o peão à casa sete?", pausa de 3 s: a cena parada no tabuleiro com as casas pares acesas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha inventou um jogo de tabuleiro: o peão começa na casa zero e, em cada vez, anda duas casas para a frente ou duas para trás. Ela quer saber se o peão chega à casa sete e escreveu em linhas. [confident, clear, unhurried voice] Linha um: começa no zero e anda duas para a frente ou para trás. Linha dois: do zero ao sete faltam sete casas. Linha três: três vezes duas para a frente dá seis; no fim, anda mais uma. Linha quatro: chega ao sete. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. A conta das casas está certa, mas andar uma casa não é jogada do jogo. O critério: cada linha só pode usar as jogadas permitidas. Com duas para a frente ou para trás, o peão sai do zero, que é par, e só visita casas pares. [confident, clear, unhurried voice] A Debinha corrigiu: a sobra da divisão por dois começa zero e nunca muda, e o sete tem sobra um. Não dá para chegar, por mais vezes que se jogue. [upbeat, encouraging voice] Justifique em voz alta, como se fosse a Debinha: por que nenhuma sequência de jogadas leva o peão à casa sete? [short pause] Partindo do zero, o peão continua em casas pares. Sete é ímpar.
```
