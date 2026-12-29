# Aula 35 · Ligar tabelas, expressões e gráficos

**Objetivo observável:** Montar a tabela de duas regras afins, achar a entrada em que as saídas empatam pela tabela e pela equação, distinguir a entrada da saída e explicar pela diferença das taxas quanto a distância entre as saídas cai a cada passo.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-35.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Entrada, saída e empate

**Clipe:** `video-35-ideia`

**Na tela:** No "A Débora vai alugar uma bicicleta.", apartamento da Débora; no celular, os dois planos: “A: R$ 5 + R$ 2 por hora” e “B: R$ 12 + R$ 1 por hora”. Helena à esquerda. No "Se faz tempo que você não usa função: a regra liga uma entrada a uma saída.", embaixo: f(x) = 2x + 5 e g(x) = x + 12; sob o x, “horas (entrada)”; sob f(x) e g(x), “preço (saída)”. No "Na tabela, a distância entre os preços cai um real por hora.", a tabela deitada: x = 0, 1, 2 com f = 5, 7, 9 e g = 12, 13, 14; embaixo, a distância 7, 6, 5. No "Em quantas horas os dois planos custam igual?", pausa de 3 s: a tabela parada; a coluna seguinte vazia. No "Igualando, dois x mais cinco igual a x mais doze dá x igual a sete, e os dois planos cobram dezenove reais.", embaixo: 2x + 5 = x + 12 → x = 7; f(7) = g(7) = 19; o 7 ganha contorno e a etiqueta “a resposta: a entrada”. No "Esse empate existe porque as taxas são diferentes.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “A: 70 + 6 por m; B: 52 + 6 por m. Empatam em quantos metros?”. No "Três caminhos: igualar as regras; dividir a diferença das visitas pelo preço do metro; ou escolher a empresa mais bem avaliada.", na área Caminhos, três cartões: “Igualar as regras”, “Dividir 18 por 6”, “A mais bem avaliada”. No "Qual caminho decide, e o que ele mostra?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "Igualar: os seis x somem dos dois lados, e sobra setenta igual a cinquenta e dois, falso.", o cartão “Igualar as regras” ganha contorno; na área Razão: “70 = 52 é falso: mesma taxa, distância fixa, nunca empatam”; o “18 ÷ 6” fica riscado. No "Diga em voz alta o que duas regras como estas precisam ter de diferente para empatar.", pausa de 3 s: volta ao quadro completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora vai alugar uma bicicleta. O plano A cobra cinco reais de taxa e dois por hora; o plano B, doze de taxa e um por hora. [confident, clear, unhurried voice] Se faz tempo que você não usa função: a regra liga uma entrada a uma saída. f de x igual a dois x mais cinco: x é a entrada, as horas, e f de x, a saída, o preço do plano A. Para o B, g de x igual a x mais doze. [engaging, energetic, conversational voice] Na tabela, a distância entre os preços cai um real por hora. [curious] Em quantas horas os dois planos custam igual? [short pause] [pleased, lively voice] Igualando, dois x mais cinco igual a x mais doze dá x igual a sete, e os dois planos cobram dezenove reais. No empate, as duas regras dão a mesma saída; a resposta é a entrada: sete horas. [thoughtful] Esse empate existe porque as taxas são diferentes. Agora uma decisão: duas empresas de pintura cobram seis reais por metro, mais a visita, de setenta reais na A e cinquenta e dois na B. Empatam em que metragem? [engaging, energetic, conversational voice] Três caminhos: igualar as regras; dividir a diferença das visitas pelo preço do metro; ou escolher a empresa mais bem avaliada. [curious] Qual caminho decide, e o que ele mostra? [short pause] [pleased, lively voice] Igualar: os seis x somem dos dois lados, e sobra setenta igual a cinquenta e dois, falso. Com a mesma taxa, a distância nunca muda: nunca empatam. Dividir supõe uma distância que encolhe; as avaliações são outra pergunta. [upbeat, encouraging voice] Diga em voz alta o que duas regras como estas precisam ter de diferente para empatar. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A distância que encolhe

**Clipe:** `video-35-ideia-1`

**Na tela:** No "No fim de semana, o André faz entregas e compara dois aplicativos.", apartamento do André; ele com o celular e os dois apps: “A: R$ 5 + R$ 4 por entrega” e “B: R$ 17 + R$ 2 por entrega”. Débora à escrivaninha com o caderno. Helena à esquerda. No "O André faz a tabela entrega por entrega: com zero, cinco e dezessete; com uma, nove e dezenove; com duas, treze e vinte e um.", na metade esquerda, a tabela do André: 0 → 5 e 17; 1 → 9 e 19; 2 → 13 e 21; … 6 → 29 e 29. No "A Débora olha a distância: no começo, doze reais.", na metade direita, na mesma altura: distância inicial 17 − 5 = 12; cai 4 − 2 = 2 por entrega; 12 ÷ 2 = 6. No "E se o B pagasse dezoito por dia?", pausa de 3 s: as duas metades paradas; o 17 troca por 18, com um ponto de interrogação. No "Dá treze dividido por dois, seis e meio, e não existe meia entrega.", na direita, 13 ÷ 2 = 6,5, com a etiqueta “não é inteiro”; na esquerda, a tabela pula do 6 para o 7 sem empate. No "A tabela mostra cada valor e não erra, mas cresce passo a passo.", embaixo da esquerda, o rótulo “Mostra cada valor”; embaixo da direita, “Chega direto, com taxas diferentes”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 35; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Avançar x”, “Achar o empate”, “Pela regra”. No "Em x igual a zero, f dá três e g dá nove.", visual do jogo: a tabela deitada só com a coluna x = 0 (f = 3, g = 9), o gráfico vazio e o botão “x + 1”. No "Antes de avançar, aposte: f começa em três e g em nove.", pausa de 3 s: nenhuma coluna nova aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No fim de semana, o André faz entregas e compara dois aplicativos. O A paga cinco reais por dia mais quatro por entrega; o B paga dezessete por dia mais dois por entrega. [engaging, energetic, conversational voice] O André faz a tabela entrega por entrega: com zero, cinco e dezessete; com uma, nove e dezenove; com duas, treze e vinte e um. Ele segue até os valores baterem, com seis entregas, vinte e nove reais nos dois. A Débora olha a distância: no começo, doze reais. A cada entrega, o A ganha quatro e o B ganha dois, então a distância cai dois. Doze dividido por dois dá seis entregas. A distância entre as saídas cai pela diferença das taxas a cada passo. [curious] E se o B pagasse dezoito por dia? A conta da Débora ainda dá um número de entregas? [short pause] [reassuring, encouraging voice] Dá treze dividido por dois, seis e meio, e não existe meia entrega. Com seis, o B ainda paga mais; com sete, o A já passou. O empate exato só acontece quando a distância é múltiplo da diferença das taxas. [pleased, lively voice] A tabela mostra cada valor e não erra, mas cresce passo a passo. A conta da distância chega direto, desde que as taxas sejam diferentes e a resposta caiba no problema. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: avançar x, achar o empate e conferir pela regra. [engaging, energetic, conversational voice] Em x igual a zero, f dá três e g dá nove. [curious] Antes de avançar, aposte: f começa em três e g em nove. Quando as saídas empatarem, vão passar de doze? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Em x = 0, f dá 3 e g dá 9. Avance x, um passo por vez. Rever: “No vídeo: no empate, as duas regras dão a mesma saída; a resposta é a entrada.”
2. **Agora outro caso:** Agora f(x) = 2x + 1 e g(x) = x + 6. Avance x e ache o empate. Rever: “No vídeo: a distância entre as saídas cai pela diferença das taxas a cada passo.”

**Verificação da apostila:** As regras f(x)=2x+4 e g(x)=x+8 têm a mesma saída para qual x? Referência para quem acompanha: 2x+4=x+8; x=4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: quem começa mais barato

**Clipe:** `video-35-conferir`

**Na tela:** No "O André vai fazer dez meses de cursinho para o Enem e compara dois.", mesa de estudo, à noite; os dois folhetos: “A: matrícula R$ 100, R$ 120 por mês” e “B: matrícula R$ 250, R$ 90 por mês”. Débora ao lado. Helena à esquerda. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “A = 100 + 120m; B = 250 + 90m.” 2. “1º mês: A mais barato.” 3. “Começou mais barato, continua.” 4. “Vou no A.”. No "Qual linha não se sustenta?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", ao lado, o gráfico das duas retas cruzando em m = 5 (R$ 700); embaixo, “10 meses: A = 1300, B = 1150”. No "A linha três usou, sem dizer, que a mensalidade do A não é maior que a do B.", a linha 3 ganha a etiqueta “só vale se a taxa de A ≤ a de B”. No "O André reescreveu a linha três: o B sobe menos e alcança o A no quinto mês; para dez meses, o B sai mais barato.", André risca a linha 3 e escreve “B sobe menos: empata no 5º mês e depois fica abaixo. 10 meses: B.”; Débora confere. No "Diga em voz alta até quantos meses de curso o A seria a melhor escolha.", pausa de 3 s: a solução reescrita parada, com o gráfico ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André vai fazer dez meses de cursinho para o Enem e compara dois. O A cobra cem reais de matrícula e cento e vinte por mês; o B, duzentos e cinquenta de matrícula e noventa por mês. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: o A custa cem mais cento e vinte vezes os meses; o B, duzentos e cinquenta mais noventa vezes os meses. Dois: no primeiro mês, o A sai mais barato. Três: quem começa mais barato continua mais barato. Quatro: vou no A, para os dez meses. [curious] Qual linha não se sustenta? [short pause] [reassuring, encouraging voice] A linha três. O B sobe menos por mês, então a distância entre os dois preços cai a cada mês. No quinto mês, os dois somam setecentos reais; depois, o B fica abaixo. Nos dez meses, o A dá mil e trezentos, e o B, mil cento e cinquenta. [confident, clear, unhurried voice] A linha três usou, sem dizer, que a mensalidade do A não é maior que a do B. Começar abaixo só garante ficar abaixo quando a regra que começa abaixo também sobe menos ou igual. [pleased, lively voice] O André reescreveu a linha três: o B sobe menos e alcança o A no quinto mês; para dez meses, o B sai mais barato. [upbeat, encouraging voice] Diga em voz alta até quantos meses de curso o A seria a melhor escolha. [short pause] Quando terminar, clique em Concluir aula.
```
