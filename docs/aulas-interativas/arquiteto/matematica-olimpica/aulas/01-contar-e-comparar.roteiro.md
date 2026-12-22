# Aula 1 · Contar, comparar e transformar quantidades

**Objetivo observável:** Formar o maior número de três algarismos com três cartões, escrevê-lo como cem vezes a centena mais dez vezes a dezena mais a unidade e justificar, pelo valor de cada casa, por que nenhuma troca o aumenta, também com algarismos repetidos.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-01.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena sem voz própria; todo adolescente ilustrado é um dos dois. O Zappy não aparece nem fala no vídeo: ele acompanha o Faça você na página.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A regra que o robô precisa seguir

**Clipe:** `video-1-ideia`

**Na tela:** No "Na equipe de robótica, o Dedé programa o robô para uma prova: pegar três cartões numerados e montar o maior número possível.", bancada do laboratório; Dedé sentado diante do notebook, com o robô da equipe ao lado e três cartões virados na mesa. Helena à esquerda. No "O programa precisa de uma regra que valha para quaisquer três cartões.", o quadro de investigação aparece ao lado da bancada com as três áreas fixas: Problema, Hipótese e Teste; na área Problema, três cartões com um ponto de interrogação em cada. No "A hipótese do Dedé: o maior cartão vai na centena, o segundo na dezena e o menor na unidade.", na área Hipótese, três casas tracejadas com os rótulos “maior”, “segundo” e “menor”. No "Ele testou com três, oito e um e chegou a oitocentos e trinta e um.", na área Teste, os cartões 3, 8 e 1 entram nas casas na ordem 8, 3 e 1; embaixo, 831 grande. No "Um teste que deu certo prova que a regra vale sempre?", pausa de 3 s: o 831 parado; um ponto de interrogação aparece entre a área Hipótese e a área Teste. No "Escreva o número como cem vezes a mais dez vezes b mais c: o a é o algarismo da centena, o b, o da dezena, e o c, o da unidade.", embaixo do 831 aparece 100a + 10b + c; sob cada letra, o nome escrito: “centena”, “dezena”, “unidade”. No "Agora troque a e b de lugar.", lado a lado: 100a + 10b e 100b + 10a; embaixo, a subtração das duas dá 90(a − b), com uma seta para cima quando a > b. No "Com a dezena e a unidade, a conta é a mesma, com nove no lugar de noventa.", ao lado, 10b + c contra 10c + b, com 9(b − c) embaixo; a área Teste ganha um contorno verde. No "E a regra espelhada, para o menor número?", Helena de frente; ao lado dela, 038 riscado e, embaixo, 308 com o rótulo “a centena não pode ser zero”. No "Escolha três cartões com um zero e diga em voz alta o maior e o menor número que eles formam.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na equipe de robótica, o Dedé programa o robô para uma prova: pegar três cartões numerados e montar o maior número possível. [engaging, energetic, conversational voice] O programa precisa de uma regra que valha para quaisquer três cartões. [thoughtful] A hipótese do Dedé: o maior cartão vai na centena, o segundo na dezena e o menor na unidade. [confident, clear, unhurried voice] Ele testou com três, oito e um e chegou a oitocentos e trinta e um. [curious] Um teste que deu certo prova que a regra vale sempre? [short pause] [confident, clear, unhurried voice] Ainda não. Escreva o número como cem vezes a mais dez vezes b mais c: o a é o algarismo da centena, o b, o da dezena, e o c, o da unidade. Agora troque a e b de lugar. A diferença entre os dois números é noventa vezes a menos b. Se a é maior que b, pôr a na centena ganha noventa vezes a diferença. [pleased, lively voice] Com a dezena e a unidade, a conta é a mesma, com nove no lugar de noventa. Por isso a regra vale para quaisquer cartões. [thoughtful] E a regra espelhada, para o menor número? Com zero, três e oito, ela põe o zero na centena, e o número fica sem três algarismos. Falta uma condição: a centena não pode ser zero. O menor é trezentos e oito. [upbeat, encouraging voice] Escolha três cartões com um zero e diga em voz alta o maior e o menor número que eles formam. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Dois cartões iguais

**Clipe:** `video-1-ideia-1`

**Na tela:** No "No treino da olimpíada, a professora deu à dupla três cartões: quatro, quatro e um.", sala do 9º ano; Dedé e Debinha de uniforme, sentados lado a lado, com três cartões grandes na carteira: 4, 4 e 1. Helena à esquerda. No "O Dedé listou todas as ordens e achou só três números diferentes: cento e quarenta e quatro, quatrocentos e catorze e quatrocentos e quarenta e um.", na metade esquerda do quadro, a lista do Dedé cresce linha a linha: 144, 414 e 441; as ordens repetidas aparecem riscadas ao lado de cada uma. No "A Debinha escreveu cem vezes a mais dez vezes b mais c e foi casa por casa: um quatro na centena, o outro na dezena e o um na unidade.", na metade direita, na mesma altura, 100a + 10b + c sobre três casas tracejadas; um 4 entra na centena, o outro 4 na dezena e o 1 na unidade. No "Por que a lista do Dedé tem só três números, e não seis?", pausa de 3 s: as duas metades paradas; as ordens riscadas da lista pulsam. No "Porque trocar os dois quatros de lugar não muda nada.", sob os dois 4 da Debinha aparecem 400 e 40, em barras na mesma escala; na lista, as ordens repetidas somem. No "A Debinha escreveu a solução em três linhas.", solução em linhas numeradas: 1. “Um 4 na centena.” 2. “O outro 4 na dezena.” 3. “O 1 na unidade: 441.” A linha 2 ganha contorno, com 40 contra 10 ao lado. No "A lista mostra que nenhum candidato ficou de fora, porque olhou todos.", embaixo da lista, o rótulo “Olhou todos”; embaixo das casas, “Explica o porquê”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 1; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Maior na centena”, “Depois a dezena”, “Ler o número”. No "Os cartões são zero, cinco e nove.", visual do jogo: três casas vazias e os cartões 5, 0 e 9 fora delas, aparecendo quando nomeados. No "Antes de montar, aposte: no maior número, em que casa o zero vai ficar?", pausa de 3 s: nenhum cartão entra nas casas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino da olimpíada, a professora deu à dupla três cartões: quatro, quatro e um. A pergunta era o maior número de três algarismos. [engaging, energetic, conversational voice] O Dedé listou todas as ordens e achou só três números diferentes: cento e quarenta e quatro, quatrocentos e catorze e quatrocentos e quarenta e um. A Debinha escreveu cem vezes a mais dez vezes b mais c e foi casa por casa: um quatro na centena, o outro na dezena e o um na unidade. [curious] Por que a lista do Dedé tem só três números, e não seis? [short pause] [pleased, lively voice] Porque trocar os dois quatros de lugar não muda nada. Mas o mesmo algarismo vale cem vezes ele na centena e dez vezes ele na dezena: quatrocentos de um lado, quarenta do outro. [confident, clear, unhurried voice] A Debinha escreveu a solução em três linhas. Confira a linha dois pelo valor da casa: na dezena, o quatro vale quarenta, e o um valeria só dez. [pleased, lively voice] A lista mostra que nenhum candidato ficou de fora, porque olhou todos. A regra da Debinha explica por que o maior vence e vale com cartões repetidos ou não. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: maior na centena, depois a dezena e ler o número. [engaging, energetic, conversational voice] Os cartões são zero, cinco e nove. [curious] Antes de montar, aposte: no maior número, em que casa o zero vai ficar? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Forme o maior número com 0, 5 e 9. Siga o plano: comece pela centena. Rever: “No vídeo: se a é maior que b, pôr a na centena ganha noventa vezes a diferença.”
2. **Agora outro caso:** Agora sem registro: forme o maior número com 0, 7 e 7. Rever: “No vídeo: o mesmo algarismo vale cem vezes ele na centena e dez vezes ele na dezena.”

**Verificação da apostila:** Forme o maior número de três algarismos usando uma vez cada um: 0, 4, 5. Referência para quem acompanha: A maior ordem recebe 5, depois 4; zero fica na unidade.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: o zero não guarda a casa

**Clipe:** `video-1-conferir`

**Na tela:** No "O grêmio vai numerar as rifas da festa junina, e o Dedé quer saber o maior número que dá para formar com os cartões seis, zero e dois.", sala do grêmio; Dedé à mesa com um bloco de rifas e três cartões, 6, 0 e 2; Debinha separando cartazes. Helena à esquerda. No "Ele escreveu a solução em linhas.", solução em linhas numeradas, uma de cada vez: 1. “O 6 na centena.” 2. “O 0 na dezena: número redondo é maior.” 3. “O 2 na unidade.” Resposta: 602. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha dois.", a linha 2 ganha contorno; ao lado, o rótulo “o critério: o valor da casa”. No "Na dezena, o zero vale zero vezes dez, e o dois valeria dois vezes dez, vinte.", embaixo da linha 2, duas barras na mesma escala: 0 × 10 = 0 e 2 × 10 = 20. No "O Dedé refez a linha dois: o dois vai na dezena, e o zero fica na unidade.", Dedé risca a linha 2 e escreve “O 2 na dezena”; a resposta troca 602 por 620; Debinha olha por cima do ombro. No "Explique em voz alta, como se fosse para o Dedé, por que o zero vai para a unidade quando se quer o maior número.", pausa de 3 s: a cena parada na solução corrigida, com 620 embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai numerar as rifas da festa junina, e o Dedé quer saber o maior número que dá para formar com os cartões seis, zero e dois. [engaging, energetic, conversational voice] Ele escreveu a solução em linhas. Linha um: o seis vai na centena. Linha dois: o zero vai na dezena, porque número redondo é maior. Linha três: o dois fica na unidade. Resposta: seiscentos e dois. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha dois. Deixar o número com cara de redondo é uma intuição de leitura, mas não decide qual é o maior. O critério é o valor de cada casa: quanto o cartão vale ali. [confident, clear, unhurried voice] Na dezena, o zero vale zero vezes dez, e o dois valeria dois vezes dez, vinte. Então o dois rende mais na dezena. [pleased, lively voice] O Dedé refez a linha dois: o dois vai na dezena, e o zero fica na unidade. O maior é seiscentos e vinte. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que o zero vai para a unidade quando se quer o maior número. [short pause] Quando terminar, clique em Concluir aula.
```
