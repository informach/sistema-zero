# Aula 65 · Retas, planos e distâncias em três dimensões

**Objetivo observável:** Achar o ponto em que uma reta P = t · v fura um plano, substituindo as coordenadas da reta na equação do plano e resolvendo a equação em t, conferir no desenho, reconhecer quando há um ponto, nenhum ou a reta inteira e medir a distância no espaço pela raiz da soma dos quadrados.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-65.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Da reta para uma equação só

**Clipe:** `video-65-ideia`

**Na tela:** No "O André estuda para o Enem com o vídeo de um drone de vistoria: saindo da origem, a cada segundo ele anda dois metros para o leste, um para o norte e dois para cima.", quarto e sala do André; no notebook, o vídeo do drone subindo ao lado de um galpão. André à escrivaninha; Helena à esquerda. No "Se faz tempo que você não usa coordenadas: um ponto do espaço tem três números, x, y e z, quanto ele anda em cada direção.", eixos x, y, z em perspectiva; P(t) = t · (2, 1, 2) = (2t, t, 2t), t ≥ 0; a legenda: t = segundos; (2, 1, 2) = o vetor direção, não nulo; x, y, z = leste, norte, altura. No "Em um segundo, o drone anda a raiz de dois ao quadrado mais um ao quadrado mais dois ao quadrado, a raiz de nove, três metros.", |v| = √(2² + 1² + 2²) = √9 = 3; o segmento de um segundo acende na reta. No "A cobertura inclinada de um galpão está no plano x mais y mais z igual a trinta e cinco.", o plano x + y + z = 35 aparece como um triângulo cortando os três eixos; a reta do drone sobe em direção a ele. No "Em que segundo o drone toca a cobertura?", pausa de 3 s: o ponto do drone para antes do plano, com um ponto de interrogação. No "Troque x, y e z da equação do plano pelas coordenadas da reta: dois t mais t mais dois t é cinco t, igual a trinta e cinco.", 2t + t + 2t = 5t = 35 ⇒ t = 7; P = (14, 7, 14), e 14 + 7 + 14 = 35; o ponto acende no plano. No "E se as coordenadas da direção somassem zero?", ao lado: “0t = 35: nenhum ponto” e “0t = 0: a reta inteira no plano”, com uma reta paralela ao plano e outra deitada nele. No "Explique do seu jeito por que substituir a reta no plano deixa uma equação com uma letra só.", pausa de 3 s: volta ao quarto com o desenho e a equação, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André estuda para o Enem com o vídeo de um drone de vistoria: saindo da origem, a cada segundo ele anda dois metros para o leste, um para o norte e dois para cima. [confident, clear, unhurried voice] Se faz tempo que você não usa coordenadas: um ponto do espaço tem três números, x, y e z, quanto ele anda em cada direção. A posição do drone no segundo t é P igual a t vezes dois, um, dois: x é dois t, y é t e z é dois t, com t maior ou igual a zero. [thoughtful] Em um segundo, o drone anda a raiz de dois ao quadrado mais um ao quadrado mais dois ao quadrado, a raiz de nove, três metros. A distância no espaço é a raiz da soma dos quadrados das três diferenças. [engaging, energetic, conversational voice] A cobertura inclinada de um galpão está no plano x mais y mais z igual a trinta e cinco. [curious] Em que segundo o drone toca a cobertura? [short pause] [confident, clear, unhurried voice] Troque x, y e z da equação do plano pelas coordenadas da reta: dois t mais t mais dois t é cinco t, igual a trinta e cinco. Então t é sete segundos, e o drone toca a cobertura no ponto catorze, sete, catorze. A substituição transforma três coordenadas numa equação só, em t. [thoughtful] E se as coordenadas da direção somassem zero? Viraria zero t igual a um número: nenhum ponto, ou a reta inteira no plano, quando o número é zero. [upbeat, encouraging voice] Explique do seu jeito por que substituir a reta no plano deixa uma equação com uma letra só. [short pause] Confira o ponto nas duas descrições.
```

## Parte 2 · Andar na reta ou substituir

**Clipe:** `video-65-aplicar`

**Na tela:** No "Na mesa de estudo, a Débora traz uma questão de simulado: a reta t vezes um, um, dois fura o plano x mais y mais z igual a vinte e oito.", mesa de estudo; no caderno, a questão: P = t · (1, 1, 2) e x + y + z = 28. André e Débora sentados; Helena à esquerda. No "A Débora andou na reta, um t de cada vez: a soma das coordenadas dá quatro, oito, doze, até chegar a vinte e oito, em t igual a sete.", metade esquerda: a reta com marcas em t = 1, 2, 3…, e ao lado de cada uma a soma 4, 8, 12, … até 28 em t = 7. No "O André substituiu: t mais t mais dois t é quatro t, igual a vinte e oito, então t é sete.", metade direita, a mesma reta de partida: t + t + 2t = 4t = 28 ⇒ t = 7. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "O passeio da Débora mostra o ponto chegando ao plano, mas só serve com t inteiro e pequeno.", embaixo da Débora, o rótulo “Mostra o ponto chegando”; embaixo do André, “Qualquer t, de uma vez”. No "No quadro, a mesma equação: torneiras de sete e de treze litros por minuto enchem uma caixa de cento e oitenta.", quadro de decisão. Situação: “Caixa de 180 L; torneiras de 7 e de 13 L por minuto.” Caminhos: “180 ÷ 13, a maior”; “Somar as duas em t minutos”; “Ver o preço da água”. Razão: vazia. No "Qual caminho dá o tempo para encher?", pausa de 3 s: os três caminhos pulsam, um de cada vez. No "Somar as duas, no mesmo t: vinte t igual a cento e oitenta, nove minutos.", na área Razão: 7t + 13t = 20t = 180 ⇒ t = 9, com “o mesmo t” sob as duas parcelas, como em t + t + 2t = 28; “180 ÷ 13” riscado. No "Agora é a sua vez.", fusão para o palco do jogo da aula 65; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Substituir”, “Achar t”, “Conferir no desenho”. No "No jogo, P anda na reta t vezes um, dois, três, e o plano é x mais y mais z igual a dezoito.", visual do jogo: os eixos em perspectiva, o plano x + y + z = 18 e a reta t · (1, 2, 3) com P na origem. No "Faça a sua aposta: o t que leva P ao plano é igual a dezoito, perto de nove, ou abaixo de cinco?", pausa de 3 s: p não sai da origem.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, a Débora traz uma questão de simulado: a reta t vezes um, um, dois fura o plano x mais y mais z igual a vinte e oito. Qual é o t? [engaging, energetic, conversational voice] A Débora andou na reta, um t de cada vez: a soma das coordenadas dá quatro, oito, doze, até chegar a vinte e oito, em t igual a sete. [confident, clear, unhurried voice] O André substituiu: t mais t mais dois t é quatro t, igual a vinte e oito, então t é sete. [curious] Os dois acharam sete. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] O passeio da Débora mostra o ponto chegando ao plano, mas só serve com t inteiro e pequeno. A substituição do André vale para qualquer t real. [thoughtful] No quadro, a mesma equação: torneiras de sete e de treze litros por minuto enchem uma caixa de cento e oitenta. Os caminhos: dividir só pela maior; somar as duas em t minutos; ou ver o preço da água. [curious] Qual caminho dá o tempo para encher? [short pause] [pleased, lively voice] Somar as duas, no mesmo t: vinte t igual a cento e oitenta, nove minutos. Dividir só pela maior esquece a outra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, substituir; depois, achar t; e, por fim, conferir no desenho. [engaging, energetic, conversational voice] No jogo, P anda na reta t vezes um, dois, três, e o plano é x mais y mais z igual a dezoito. [curious] Faça a sua aposta: o t que leva P ao plano é igual a dezoito, perto de nove, ou abaixo de cinco? [short pause] [upbeat, encouraging voice] Confira sua hipótese na prática.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 18? Substitua primeiro. Rever: “No vídeo: troque x, y e z da equação do plano pelas coordenadas da reta.”
2. **Agora outro caso:** Agora o plano é x + y + z = 12. Qual t põe P nele? Rever: “No vídeo: a substituição transforma três coordenadas numa equação só, em t.”

**Verificação da apostila:** Na reta (x,y,z)=(0,0,0)+t(1,2,3), qual t produz um ponto no plano x+y+z=36? Referência para quem acompanha: t+2t+3t=36; t=6.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
