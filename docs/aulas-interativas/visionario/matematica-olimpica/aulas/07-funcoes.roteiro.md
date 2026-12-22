# Aula 7 · Ligar tabelas, expressões e gráficos

**Objetivo observável:** Achar a entrada em que duas funções afins têm a mesma saída pela tabela, pelo gráfico e pela equação ax + b = cx + d, explicar pela distância entre as saídas por que o empate é x = (d − b)/(a − c) quando a ≠ c, responder com a entrada (não com a saída) e dizer quando o empate cai num x inteiro e quando a tabela não basta para vê-lo.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-07.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois aplicativos, um empate

**Clipe:** `video-7-ideia`

**Na tela:** No "A Debinha compara dois aplicativos de transporte.", quarto da Debinha; ela à escrivaninha com o celular e o notebook; na tela, os dois apps: A, “R$ 5 + R$ 3 por km”; B, “R$ 9 + R$ 2 por km”. Helena à esquerda. No "Em linguagem de função: A de x é três x mais cinco, e B de x é dois x mais nove.", a(x) = 3x + 5 e B(x) = 2x + 9; embaixo do x, “km”; embaixo de A(x) e de B(x), “preço em R$”. No "Em que distância os dois cobram o mesmo?", pausa de 3 s: uma tabela deitada de x = 0 a 6, só com a coluna x = 0 preenchida: 5 e 9. No "Na tabela da Debinha, a distância entre os preços começa em quatro e cai um a cada quilômetro: quatro, três, dois, um, zero.", as colunas x = 1, 2, 3 e 4 entram uma a uma; embaixo de cada uma, a diferença B − A: 4, 3, 2, 1, 0; na coluna x = 4, 17 e 17 acendem. No "Por que cai um?", b(x) − A(x) = 4 − x; ao lado, “+3” sobre A e “+2” sobre B, com a seta “−1 por km”. No "Em geral, a x mais b igual a c x mais d dá x igual a d menos b sobre a menos c, se a é diferente de c.", ax + b = cx + d ⇒ x = (d − b)/(a − c), com “a ≠ c” embaixo; no gráfico, as duas retas se cruzam em (4, 17). No "No quadro de fronteira, a Debinha põe à prova uma frase comum: quem cobra menos na saída cobra menos em qualquer corrida.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Quem cobra menos na saída cobra menos sempre.”. No "Com um quilômetro, A dá oito reais e B dá onze: confirma.", na área Casos: “1 km: A = 8, B = 11” com um visto verde; “10 km: A = 35, B = 29” com um x vermelho. No "A afirmação cai.", na área Condição: “até o empate: x < 4”. No "Diga em voz alta a partir de quantos quilômetros o app B fica mais barato, e explique pela distância entre os preços.", pausa de 3 s: volta ao quadro de fronteira e ao gráfico, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha compara dois aplicativos de transporte. O app A cobra cinco reais de saída e três por quilômetro; o app B, nove de saída e dois por quilômetro. [confident, clear, unhurried voice] Em linguagem de função: A de x é três x mais cinco, e B de x é dois x mais nove. O x é a distância em quilômetros, e a saída é o preço em reais. [curious] Em que distância os dois cobram o mesmo? [short pause] [engaging, energetic, conversational voice] Na tabela da Debinha, a distância entre os preços começa em quatro e cai um a cada quilômetro: quatro, três, dois, um, zero. [confident, clear, unhurried voice] Por que cai um? A cada quilômetro, A sobe três e B sobe dois: B menos A é quatro menos x. A distância entre as duas saídas cai um tanto fixo a cada passo, a diferença das taxas. [pleased, lively voice] Em geral, a x mais b igual a c x mais d dá x igual a d menos b sobre a menos c, se a é diferente de c. Aqui, quatro quilômetros, e os dois cobram dezessete reais. [thoughtful] No quadro de fronteira, a Debinha põe à prova uma frase comum: quem cobra menos na saída cobra menos em qualquer corrida. [confident, clear, unhurried voice] Com um quilômetro, A dá oito reais e B dá onze: confirma. Com dez, A dá trinta e cinco e B, vinte e nove. [pleased, lively voice] A afirmação cai. Quem sobe mais depressa alcança e passa. Ela só vale antes do empate, para x menor que quatro. [upbeat, encouraging voice] Diga em voz alta a partir de quantos quilômetros o app B fica mais barato, e explique pela distância entre os preços. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Onde a tabela termina

**Clipe:** `video-7-ideia-1`

**Na tela:** No "O canal do Dedé tem cento e vinte inscritos e ganha cinco por dia.", bancada de projeto; Dedé com o notebook aberto no painel do canal; Debinha ao lado. No painel: “Dedé: 120 + 5 por dia” e “Colega: 150 + 2 por dia”. Helena à esquerda. No "A Debinha fez a tabela da semana, do dia zero ao dia sete.", na metade esquerda: a tabela deitada de x = 0 a 7, com as duas linhas; na coluna 7, 155 e 164. No "Não empatou até o dia sete, então nunca vai empatar?", o Zappy pousa na ponta da tabela, olhando a coluna 7; Helena e a dupla olham para ele. No "Boa pergunta, Zappy.", na metade direita, na mesma altura: 120 + 5x = 150 + 2x; 3x = 30; x = 10. No "Quem tem razão sobre o empate?", pausa de 3 s: as duas metades paradas, lado a lado. No "A distância começa em trinta e cai três por dia: no dia sete ainda faltam nove.", embaixo da tabela, a distância 30, 27, …, 9 e uma seta para a direita até “dia 10”; a tabela ganha uma moldura com o rótulo “a janela da tabela”. No "A tabela da Debinha mostra os valores e a tendência, dia a dia.", embaixo da tabela, “Valores e tendência”; embaixo da equação, “Qualquer x, se a ≠ c”; um cartão “x inteiro e ≥ 0”. No "Agora é a sua vez, com duas regras.", fusão para o palco do jogo da aula 7; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Avançar x”, “Achar o empate”, “Pela regra”. No "Em x igual a zero, f dá um e g dá sete.", visual do jogo: a tabela deitada só com a coluna x = 0 (f dá 1, g dá 7) e o gráfico vazio, com f(x) = 2x + 1 e g(x) = x + 7 no alto. No "Antes de avançar, aposte: quando as saídas empatarem, elas vão passar de dez?", pausa de 3 s: nenhuma coluna nova.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O canal do Dedé tem cento e vinte inscritos e ganha cinco por dia. O canal de um colega tem cento e cinquenta e ganha dois por dia. [engaging, energetic, conversational voice] A Debinha fez a tabela da semana, do dia zero ao dia sete. No dia sete, o Dedé tem cento e cinquenta e cinco inscritos, e o colega, cento e sessenta e quatro. [curious] Não empatou até o dia sete, então nunca vai empatar? [engaging, energetic, conversational voice] Boa pergunta, Zappy. O Dedé resolveu com a equação: cento e vinte mais cinco x igual a cento e cinquenta mais dois x. Tirou dois x e cento e vinte dos dois lados: três x igual a trinta, x igual a dez. [curious] Quem tem razão sobre o empate? [short pause] [pleased, lively voice] A distância começa em trinta e cai três por dia: no dia sete ainda faltam nove. O empate existe, no dia dez, fora da semana. A tabela só mostra o empate que cai dentro dela. A tabela da Debinha mostra os valores e a tendência, dia a dia. A equação do Dedé acha o x em qualquer lugar, mas pede taxas diferentes e um x que faça sentido: dia inteiro e não negativo. [upbeat, encouraging voice] Agora é a sua vez, com duas regras. O plano tem três passos: avançar x, achar o empate e conferir pela regra. [engaging, energetic, conversational voice] Em x igual a zero, f dá um e g dá sete. A regra f é dois x mais um, e a g é x mais sete. [curious] Antes de avançar, aposte: quando as saídas empatarem, elas vão passar de dez? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Em x = 0, f dá 1 e g dá 7. Avance x, um passo por vez. Rever: “No vídeo: a distância entre as duas saídas cai um tanto fixo a cada passo.”
2. **Agora outro caso:** Agora f(x) = 2x + 4 e g(x) = x + 9. Avance x e ache o empate. Rever: “No vídeo: a tabela só mostra o empate que cai dentro dela.”

**Verificação da apostila:** As regras f(x)=2x+4 e g(x)=x+8 têm a mesma saída para qual x? Referência para quem acompanha: 2x+4=x+8; x=4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: a poupança que sempre ganha

**Clipe:** `video-7-conferir`

**Na tela:** No "A Debinha e o Dedé juntam dinheiro para a viagem de formatura.", sala do Ensino Médio; Debinha de uniforme com a planilha no notebook: D(x) = 3x + 2 e B(x) = x + 12; Dedé ao lado. Helena à esquerda. No "Comecei bem na frente do Dedé: aposto que fico na frente sempre.", Debinha fala, virando o notebook para o Dedé; nada mais se mexe. No "Ela escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. D(x) = 3x + 2 e B(x) = x + 12 são afins. 2. B(0) > D(0) e B(3) > D(3). 3. B − D é afim: não troca de sinal entre 0 e 3. 4. Logo, B(x) > D(x) para todo x. No "Que semana derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "A semana seis, por exemplo: o Dedé tem vinte reais, e a Debinha, dezoito.", ao lado: D(6) = 20 e B(6) = 18; a linha 3 ganha contorno, com o intervalo de 0 a 3 marcado numa reta numérica. No "A linha quatro levou a conclusão para fora dos pontos testados.", b(x) − D(x) = 10 − 2x; na reta numérica, o trecho x < 5 aceso e “x = 5: empate”. No "A Debinha reescreveu a linha quatro: ela tem mais que ele enquanto x é menor que cinco.", Debinha risca a linha 4 e escreve “4. Logo, B(x) > D(x) para 0 ≤ x < 5.”; Dedé confere na planilha. No "Complete a prova em voz alta: a partir de que semana o Dedé passa a ter mais, e como a fórmula da diferença mostra isso?", pausa de 3 s: a cena parada na prova corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha e o Dedé juntam dinheiro para a viagem de formatura. O Dedé começou com dois reais e guarda três por semana; a Debinha começou com doze e guarda um por semana. [confident, clear, unhurried voice] Comecei bem na frente do Dedé: aposto que fico na frente sempre. [engaging, energetic, conversational voice] Ela escreveu a prova em linhas. Linha um: as duas poupanças são funções afins de x, o número de semanas. Linha dois: na semana zero e na semana três, ela tem mais que o Dedé. Linha três: a diferença entre as duas é afim, então não troca de sinal entre zero e três. Linha quatro: logo, ela tem mais que ele em qualquer semana. [curious] Que semana derruba a linha quatro? [short pause] [reassuring, encouraging voice] A semana seis, por exemplo: o Dedé tem vinte reais, e a Debinha, dezoito. A linha três está certa, mas fala só do intervalo de zero a três. [thoughtful] A linha quatro levou a conclusão para fora dos pontos testados. A diferença B menos D é dez menos dois x: fica positiva só enquanto x é menor que cinco. [pleased, lively voice] A Debinha reescreveu a linha quatro: ela tem mais que ele enquanto x é menor que cinco. A conclusão vale no intervalo que a prova cobre. [upbeat, encouraging voice] Complete a prova em voz alta: a partir de que semana o Dedé passa a ter mais, e como a fórmula da diferença mostra isso? [short pause] Quando terminar, clique em Concluir aula.
```
