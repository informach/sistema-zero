# Aula 28 · Média, mediana e conclusões sustentadas pelos dados

**Objetivo observável:** Pôr três medidas em ordem e achar a mediana, o valor do meio, distinguindo-a da média, a soma repartida; dizer quando a mediana é o termo do meio da lista ordenada; e prever o que muda em cada uma quando uma ponta cresce muito.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-28.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O tempo típico do aplicativo

**Clipe:** `video-28-ideia`

**Na tela:** No "Para o trabalho de estatística, o Dedé anotou quanto o carro do aplicativo levou para chegar em três dias: oito, vinte e cinco e nove minutos.", sala do Ensino Médio; no celular do Dedé, três corridas: 8 min, 25 min e 9 min. Debinha ao lado. Helena à esquerda. No "Ele resumiu com o do meio da lista escrita: vinte e cinco minutos.", três barras na ordem anotada, 8, 25 e 9, com o 25 circulado. No "Vinte e cinco minutos é um tempo típico dessa espera?", pausa de 3 s: nada se mexe. No "A Debinha pôs em ordem: oito, nove, vinte e cinco.", as barras trocam de lugar até ficar 8, 9, 25; a do meio, 9, ganha contorno. No "Em símbolos, com xis índice um menor ou igual a xis índice dois menor ou igual a xis índice três, a mediana é xis índice dois.", embaixo: x₁ ≤ x₂ ≤ x₃, “mediana = x₂”; x̄ = (x₁ + x₂ + x₃) ÷ 3 = 42 ÷ 3 = 14, com “x̄: a média” embaixo; uma linha tracejada na altura 14 cruza as barras. No "Um dia ruim puxou a média para cima, e a mediana nem sentiu.", a barra de 25 pulsa e a linha da média sobe; ao lado, “n ímpar: posição (n + 1) ÷ 2”. No "E se fossem quatro corridas, qual seria o tempo do meio?", o Zappy pousado na ponta da barra de 25. No "Boa pergunta, Zappy!", o quadro de fronteira com as três áreas fixas; na área Afirmação: “A mediana é a medida do meio da lista ordenada.”. No "Com oito, nove e vinte e cinco, confirma.", na área Casos: 8, 9, 25 com um visto; 8, 9, 20, 25 com o meio entre o 9 e o 20 e (9 + 20) ÷ 2 = 14,5, com um x vermelho. No "Que condição deixa a afirmação verdadeira?", pausa de 3 s: nada se mexe; a área Condição, vazia, pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para o trabalho de estatística, o Dedé anotou quanto o carro do aplicativo levou para chegar em três dias: oito, vinte e cinco e nove minutos. [thoughtful] Ele resumiu com o do meio da lista escrita: vinte e cinco minutos. [curious] Vinte e cinco minutos é um tempo típico dessa espera? [short pause] [confident, clear, unhurried voice] A Debinha pôs em ordem: oito, nove, vinte e cinco. A mediana é o valor do meio, com a lista em ordem: nove. Em símbolos, com xis índice um menor ou igual a xis índice dois menor ou igual a xis índice três, a mediana é xis índice dois. A média, xis barra, é a soma dividida por três: oito mais vinte e cinco mais nove dá quarenta e dois, e a média é catorze. [thoughtful] Um dia ruim puxou a média para cima, e a mediana nem sentiu. Para ene medidas, com ene ímpar, a mediana é o termo de posição ene mais um sobre dois, depois de ordenar. [curious] E se fossem quatro corridas, qual seria o tempo do meio? [thoughtful] Boa pergunta, Zappy! O Dedé levou ao quadro de fronteira esta afirmação: com as medidas em ordem, a mediana é a medida do meio da lista. [confident, clear, unhurried voice] Com oito, nove e vinte e cinco, confirma. Com uma quarta corrida de vinte minutos, a lista oito, nove, vinte, vinte e cinco não tem uma medida no meio: a mediana é a média das duas centrais, catorze e meio. [curious] Que condição deixa a afirmação verdadeira? [short pause] [upbeat, encouraging voice] Agora clique em Próxima parte.
```

## Parte 2 · O vídeo que viralizou

**Clipe:** `video-28-aplicar`

**Na tela:** No "A condição do quadro é o número de medidas ser ímpar.", quarto do Dedé; no notebook, três barras de 200, 300 e 400 visualizações, e a de 400 cresce até 1300; Debinha ao lado. Helena à esquerda. No "O Dedé refez tudo: pôs em ordem, somou e dividiu.", na metade esquerda, as contas do Dedé: 200, 300, 1300 em ordem; (200 + 300 + 1300) ÷ 3 = 600. No "A Debinha pensou antes de contar.", na metade direita, na mesma altura: a barra do meio parada com um cadeado; a ponta cresce + 900, e + 900 ÷ 3 = + 300 aparece ao lado da média. No "E se o vídeo de trezentas tivesse perdido quase tudo e ficado com cem?", pausa de 3 s: as duas metades paradas; a barra do meio pisca, encolhendo até 100. No "Aí a ordem muda: o cem vai para a ponta, e a mediana passa a ser outra medida.", a barra de 100 desliza para a esquerda; o cadeado do meio abre; embaixo, “a ordem mudou”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”. No "As medidas são quinze, quatro e onze.", visual do jogo: três barras fora de ordem, 15, 4 e 11, aparecendo quando nomeadas. No "Antes de ordenar, aposte: a média fica acima ou abaixo da mediana?", pausa de 3 s: nenhuma barra se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A condição do quadro é o número de medidas ser ímpar. Agora, no canal do Dedé, três vídeos tiveram duzentas, trezentas e quatrocentas visualizações. Um viralizou, e as quatrocentas viraram mil e trezentas. [engaging, energetic, conversational voice] O Dedé refez tudo: pôs em ordem, somou e dividiu. A mediana ficou trezentas, e a média foi de trezentas para seiscentas. A Debinha pensou antes de contar. Só a maior mudou, e ela continua sendo a maior. Enquanto a ordem não muda, o meio não muda. A soma cresceu novecentas, e, repartida em três, a média sobe trezentas. [curious] E se o vídeo de trezentas tivesse perdido quase tudo e ficado com cem? [short pause] [thoughtful] Aí a ordem muda: o cem vai para a ponta, e a mediana passa a ser outra medida. A conta do Dedé funciona sempre; o jeito da Debinha mostra por que uma ponta mexe tanto na média e nada no meio. [upbeat, encouraging voice] Agora é a sua vez. O plano tem dois passos: pôr em ordem e achar a do meio. [engaging, energetic, conversational voice] As medidas são quinze, quatro e onze. [curious] Antes de ordenar, aposte: a média fica acima ou abaixo da mediana? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** As medidas são 15, 4 e 11. Ponha as barras em ordem: a menor à esquerda. Rever: “No vídeo: A mediana é o valor do meio, com a lista em ordem.”
2. **Agora outro caso:** A fila 2, 12, 13 já está em ordem. Toque em “O 13 virou 34” e veja a barra mudar. Rever: “No vídeo: Enquanto a ordem não muda, o meio não muda.”

**Verificação da apostila:** As medidas são 6, 8 e 13. Qual é a mediana? Referência para quem acompanha: Os valores estão em ordem; a mediana é o central.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
