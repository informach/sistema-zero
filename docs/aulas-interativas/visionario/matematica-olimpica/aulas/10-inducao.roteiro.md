# Aula 10 · Passar de exemplos para uma prova

**Objetivo observável:** Mostrar, pelo quadrado montado camada por camada, que 1 + 3 + … + (2n − 1) = n², escrever o passo da indução k² + (2k + 1) = (k + 1)², explicar por que conferir muitos casos não prova e comparar uma prova direta com uma prova por indução, com base e passo explícitos.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O painel de azulejos

**Clipe:** `video-10-ideia`

**Na tela:** No "Para a feira de ciências, a Debinha monta um painel quadrado de azulejos, camada por camada: um azulejo, depois uma camada em L com três, depois uma com cinco.", bancada de projeto; Debinha encaixando azulejos coloridos num painel; o quadrado 3 × 3 com as camadas 1, 3 e 5 em cores diferentes. Helena à esquerda. No "Um é um ao quadrado; um mais três é dois ao quadrado; um mais três mais cinco é três ao quadrado.", ao lado do painel, a lista: 1 = 1², 1 + 3 = 2², 1 + 3 + 5 = 3², …, 1 + 3 + 5 + 7 + 9 = 25 = 5². No "Que padrão a lista mostra?", pausa de 3 s: a lista parada, com os quadrados à direita contornados. No "Vale até cinco camadas, então vale para cem também?", o Zappy pousa sobre o painel, olhando a lista; Helena e Debinha olham para ele. No "Boa pergunta, Zappy!", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Toda soma de ímpares seguidos é um quadrado.”. No "Um mais três mais cinco dá nove, três ao quadrado: confirma.", na área Casos: “1 + 3 + 5 = 9 = 3²” com um visto verde; “3 + 5 = 8” com um x vermelho. No "A afirmação cai.", na área Condição: “a soma começa no 1”; embaixo, “para todo n: uma prova”. No "O painel dá o passo.", o painel k × k com a camada nova em L: os dois braços com “k” e o canto com “1”; embaixo, k² + (2k + 1) = (k + 1)². No "Diga em voz alta qual ímpar é a camada que leva o quadrado de lado sete ao de lado oito, e por quê.", pausa de 3 s: volta ao painel com a camada em L e ao quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a feira de ciências, a Debinha monta um painel quadrado de azulejos, camada por camada: um azulejo, depois uma camada em L com três, depois uma com cinco. [engaging, energetic, conversational voice] Um é um ao quadrado; um mais três é dois ao quadrado; um mais três mais cinco é três ao quadrado. Ela conferiu até cinco camadas: vinte e cinco, cinco ao quadrado. [curious] Que padrão a lista mostra? [short pause] Vale até cinco camadas, então vale para cem também? [thoughtful] Boa pergunta, Zappy! Casos que dão certo sugerem, mas não provam, e uma regra parecida pode enganar. No quadro de fronteira, a Debinha escreveu: toda soma de ímpares seguidos é um quadrado. [confident, clear, unhurried voice] Um mais três mais cinco dá nove, três ao quadrado: confirma. Mas três mais cinco dá oito, que não é o quadrado de nenhum inteiro. [pleased, lively voice] A afirmação cai. Ela vale quando a soma começa no um. E, para garantir isso para todo n, os casos não bastam: é preciso uma prova. [confident, clear, unhurried voice] O painel dá o passo. A camada nova abraça o quadrado com dois braços iguais e um canto: o quadrado de lado k ganha k mais k mais um, isto é, dois k mais um, e vira o de lado k mais um. [upbeat, encouraging voice] Diga em voz alta qual ímpar é a camada que leva o quadrado de lado sete ao de lado oito, e por quê. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Duas provas para a pirâmide de latas

**Clipe:** `video-10-ideia-1`

**Na tela:** No "Na gincana do grêmio, a dupla empilha latas em pirâmide: uma no topo, duas embaixo, três na fileira seguinte, até n na base.", sala do Ensino Médio; uma pirâmide de latas sobre a mesa do professor; Dedé e Debinha de uniforme ao lado. Helena à esquerda. No "Quantas latas tem uma pirâmide com n fileiras?", pausa de 3 s: a pirâmide com a fileira de baixo marcada “n” e um ponto de interrogação no topo. No "O Dedé escreveu a soma duas vezes, uma de trás para a frente.", na metade esquerda: S = 1 + 2 + … + n e, embaixo, S = n + … + 2 + 1; cada coluna com (n + 1); 2S = n(n + 1). No "A Debinha provou por indução.", na metade direita, na mesma altura: Base: n = 1: 1 = 1 · 2/2. Passo: k(k + 1)/2 + (k + 1) = (k + 1)(k + 2)/2. No "O que cada prova mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "O emparelhamento do Dedé explica de onde sai a fórmula, mas depende de a soma formar pares iguais.", embaixo da metade esquerda, “Explica a fórmula”; embaixo da direita, “Prova muitos tipos”; embaixo das duas, uma corrente com o primeiro elo “base” e as setas “passo”. No "Agora é a sua vez, com camadas de verdade.", fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Camada nova em L”, “Até o lado 6”, “Somar tudo”. No "Os cartões são os seis primeiros ímpares, embaralhados, cada um com a sua camada.", visual do jogo: o quadrado vazio e a bandeja com os cartões 9, 3, 11, 1, 7 e 5, cada um com o seu L. No "Antes de montar, aposte: somando os seis primeiros ímpares, o total passa de quarenta?", pausa de 3 s: nenhuma camada no quadrado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na gincana do grêmio, a dupla empilha latas em pirâmide: uma no topo, duas embaixo, três na fileira seguinte, até n na base. [curious] Quantas latas tem uma pirâmide com n fileiras? [short pause] [engaging, energetic, conversational voice] O Dedé escreveu a soma duas vezes, uma de trás para a frente. Cada coluna soma n mais um, e são n colunas: duas vezes a soma é n vezes n mais um. A Debinha provou por indução. A base: com uma fileira, uma lata, e um vezes dois sobre dois é um. O passo: se k fileiras têm k vezes k mais um sobre dois latas, a fileira k mais um soma k mais um, e a conta dá k mais um vezes k mais dois sobre dois. [curious] O que cada prova mostra que a outra não mostra? [short pause] [pleased, lively voice] O emparelhamento do Dedé explica de onde sai a fórmula, mas depende de a soma formar pares iguais. A indução da Debinha precisa da fórmula pronta e prova muitos tipos de afirmação, também desigualdades. A base começa a corrente e o passo garante cada elo seguinte. [upbeat, encouraging voice] Agora é a sua vez, com camadas de verdade. O plano tem três passos: camada nova em L, até o lado seis e somar tudo. [engaging, energetic, conversational voice] Os cartões são os seis primeiros ímpares, embaralhados, cada um com a sua camada. [curious] Antes de montar, aposte: somando os seis primeiros ímpares, o total passa de quarenta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado. Rever: “No vídeo: a camada nova abraça o quadrado com dois braços iguais e um canto.”
2. **Agora outro caso:** O quadrado antigo tem lado k = 6. Qual camada leva ao lado k + 1? Rever: “No vídeo: a base começa a corrente e o passo garante cada elo seguinte.”

**Verificação da apostila:** Prove o passo de indução da soma dos primeiros n ímpares: suponha que a soma até k é k² e mostre a soma até k+1. Referência para quem acompanha: O termo novo é 2k+1. A soma fica k²+2k+1=(k+1)².

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o passo sem a base

**Clipe:** `video-10-conferir`

**Na tela:** No "Na gincana, cada rodada vale o dobro do número dela: dois, quatro, seis pontos.", quarto do Dedé; ele ao notebook com a planilha da gincana: rodadas 1, 2, 3 com 2, 4, 6 pontos e a fórmula n² + n + 1; Debinha ao lado. Helena à esquerda. No "Meu chute para essa soma: n ao quadrado mais n mais um.", Dedé fala, digitando a fórmula na planilha; nada mais se mexe. No "Ele escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. Suponha 2 + 4 + … + 2k = k² + k + 1. 2. Somando 2k + 2: k² + 3k + 3. 3. (k + 1)² + (k + 1) + 1 = k² + 3k + 3. 4. Logo, vale para todo n. No "Que caso derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "O primeiro.", ao lado das linhas: n = 1: soma 2; fórmula 1 + 1 + 1 = 3; o 3 ganha contorno vermelho. No "As linhas um a três estão certas: o passo funciona.", a linha 4 ganha contorno; ao lado, “falta a base: n = 1”. No "O Dedé trocou a fórmula por n ao quadrado mais n, conferiu a base, dois igual a um mais um, refez o passo e escreveu a linha quatro: logo, vale para todo n inteiro positivo.", Dedé risca a fórmula e escreve n² + n; embaixo, “Base: 2 = 1² + 1” e a linha 4 nova: “Logo, vale para todo n inteiro positivo.”; Debinha confere. No "Diga em voz alta as duas partes de uma prova por indução e o que cada uma garante.", pausa de 3 s: a cena parada na prova corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na gincana, cada rodada vale o dobro do número dela: dois, quatro, seis pontos. [confident, clear, unhurried voice] Meu chute para essa soma: n ao quadrado mais n mais um. [engaging, energetic, conversational voice] Ele escreveu a prova em linhas. Linha um: suponha que até a rodada k a soma é k ao quadrado mais k mais um. Linha dois: somando a rodada k mais um, que vale dois k mais dois, dá k ao quadrado mais três k mais três. Linha três: e k mais um ao quadrado, mais k mais um, mais um, também dá k ao quadrado mais três k mais três. Linha quatro: logo, a fórmula vale para todo n. [curious] Que caso derruba a linha quatro? [short pause] [reassuring, encouraging voice] O primeiro. Com uma rodada, a soma é dois, e a fórmula dá um mais um mais um, três. [thoughtful] As linhas um a três estão certas: o passo funciona. Mas a linha quatro não conferiu a base. Sem o primeiro elo, a corrente não começa, e o passo certo só empurra uma fórmula errada. [pleased, lively voice] O Dedé trocou a fórmula por n ao quadrado mais n, conferiu a base, dois igual a um mais um, refez o passo e escreveu a linha quatro: logo, vale para todo n inteiro positivo. [upbeat, encouraging voice] Diga em voz alta as duas partes de uma prova por indução e o que cada uma garante. [short pause] Quando terminar, clique em Concluir aula.
```
