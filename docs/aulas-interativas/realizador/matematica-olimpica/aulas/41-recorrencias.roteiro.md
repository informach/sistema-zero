# Aula 41 · Sequências definidas pelo próximo passo

**Objetivo observável:** Gerar os termos de uma sequência em que cada termo é a soma dos dois anteriores a partir das duas condições iniciais, contar os passos do primeiro ao enésimo termo (n − 1) e prever, escrevendo cada termo pelos dois iniciais, como uma mudança no começo muda um termo adiante.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-41.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A regra do próximo termo

**Clipe:** `video-41-ideia`

**Na tela:** No "O André testa uma regra de treino na bicicleta: os quilômetros de cada semana são os das duas semanas anteriores somados.", quarto e sala do André; ele ao lado da bicicleta, com a planilha de treino no celular. Helena à esquerda. No "Na notação, a índice n é o termo da posição n: a índice um é a primeira semana, a índice dois, a segunda.", embaixo: aₙ₊₂ = aₙ₊₁ + aₙ; sob cada símbolo, o nome: “a semana nova”, “a de trás”, “a de antes dela”. No "Para calcular um termo, a regra precisa dos dois de trás.", a tabela de termos com a₁ e a₂ preenchidos e a₃ ligado aos dois por setas; com só a₁, as setas não fecham. No "Pela regra, quantos quilômetros por dia ele faz na quinta semana?", pausa de 3 s: a tabela com a₁ = 1 e a₂ = 2; a₃, a₄ e a₅ vazios. No "Três, cinco e oito: um mais dois, dois mais três, três mais cinco.", a tabela se completa: 1, 2, 3, 5, 8, com cada soma embaixo. No "Agora uma decisão no quadro, com outra regra, de soma fixa.", o quadro de decisão com as três áreas fixas; na área Situação, “mês 1: R$ 90; sobe R$ 5 por mês; mês 10?”. No "Três caminhos: noventa mais dez vezes cinco; somar cinco por mês, do mês um ao dez, nove passos; ou comparar com outra academia.", na área Caminhos, três cartões: “90 + 10 × 5”, “+ 5 por mês: 9 passos”, “Outra academia”. No "Qual caminho dá o valor do mês dez?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "O segundo.", na área Razão: “do mês 1 ao 10: 9 passos”; embaixo, 90 + 9 × 5 = 135; o cartão “90 + 10 × 5” ganha o rótulo “um passo a mais”. No "Diga em voz alta quantos passos há do terceiro ao oitavo termo de uma sequência.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a tabela de termos ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André testa uma regra de treino na bicicleta: os quilômetros de cada semana são os das duas semanas anteriores somados. Na primeira semana, um quilômetro por dia; na segunda, dois. [confident, clear, unhurried voice] Na notação, a índice n é o termo da posição n: a índice um é a primeira semana, a índice dois, a segunda. A regra: a índice n mais dois é igual a a índice n mais um, mais a índice n. [pleased, lively voice] Para calcular um termo, a regra precisa dos dois de trás. Por isso ela precisa de duas condições iniciais: com só a primeira semana, a regra não anda. [curious] Pela regra, quantos quilômetros por dia ele faz na quinta semana? [short pause] [confident, clear, unhurried voice] Três, cinco e oito: um mais dois, dois mais três, três mais cinco. Oito na quinta semana. [thoughtful] Agora uma decisão no quadro, com outra regra, de soma fixa. A academia do André cobra noventa reais no primeiro mês, e a mensalidade sobe cinco reais por mês. Quanto ele paga no mês dez? [engaging, energetic, conversational voice] Três caminhos: noventa mais dez vezes cinco; somar cinco por mês, do mês um ao dez, nove passos; ou comparar com outra academia. [curious] Qual caminho dá o valor do mês dez? [short pause] [pleased, lively voice] O segundo. Cada mês vem do anterior mais cinco, e do mês um ao mês dez são nove passos, não dez: o mês um já começa com noventa. Noventa mais quarenta e cinco, cento e trinta e cinco reais. [upbeat, encouraging voice] Diga em voz alta quantos passos há do terceiro ao oitavo termo de uma sequência. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Termo a termo ou pelos dois do começo

**Clipe:** `video-41-ideia-1`

**Na tela:** No "A Débora testa na planilha uma regra de estoque: o pedido de cada semana é a soma dos pedidos das duas semanas anteriores.", sala do apartamento da Débora; ela com o notebook e a planilha de estoque; André sentado à mesa. Helena à esquerda. No "O André segue a regra termo a termo na tabela: sete, doze e dezenove.", na metade esquerda, a tabela do André: 2, 5, 7, 12, 19, com cada soma embaixo. No "Se eu mudar só a primeira semana, lá na frente quase nada muda.", André fala, apontando a primeira célula da tabela; nada mais se mexe. No "A Débora escreve cada termo pelos dois do começo: a três é a um mais a dois; a quatro, a um mais duas vezes a dois; a cinco, duas vezes a um mais três vezes a dois.", na metade direita, na mesma altura: a₃ = a₁ + a₂, a₄ = a₁ + 2a₂, a₅ = 2a₁ + 3a₂, com os coeficientes contornados. No "Se a semana um passar de dois para três pacotes, quanto muda a semana cinco?", pausa de 3 s: as duas metades paradas; o 2 da semana um pisca e vira 3. No "Muda dois: a semana um entra duas vezes na semana cinco.", na direita, o coeficiente 2 de a₁ ganha a seta “+1 aqui, +2 no a₅”; na esquerda, a tabela refeita: 3, 5, 8, 13, 21. No "A tabela mostra cada termo e nunca erra a regra, mas exige calcular tudo.", embaixo da esquerda, “Mostra cada termo”; embaixo da direita, “Mostra o peso de cada começo, se a regra é a soma dos dois”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 41; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Gerar o a₃”, “Gerar o a₄”, “Gerar o a₅”. No "O jogo começa com a índice um igual a quatro e a índice dois igual a sete.", visual do jogo: a tabela de estados a₁ … a₅ com 4 e 7 preenchidos e a máquina de duas entradas vazia. No "Antes de levar os termos à máquina, aposte: com a índice um igual a quatro e a índice dois igual a sete, a índice cinco vai passar de trinta?", pausa de 3 s: nenhum termo vai à máquina.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora testa na planilha uma regra de estoque: o pedido de cada semana é a soma dos pedidos das duas semanas anteriores. Semana um, dois pacotes; semana dois, cinco. [engaging, energetic, conversational voice] O André segue a regra termo a termo na tabela: sete, doze e dezenove. Dezenove pacotes na quinta semana. [confident, clear, unhurried voice] Se eu mudar só a primeira semana, lá na frente quase nada muda. A Débora escreve cada termo pelos dois do começo: a três é a um mais a dois; a quatro, a um mais duas vezes a dois; a cinco, duas vezes a um mais três vezes a dois. Escreva cada termo pelos dois do começo e veja quantas vezes cada um entra. [curious] Se a semana um passar de dois para três pacotes, quanto muda a semana cinco? [short pause] [reassuring, encouraging voice] Muda dois: a semana um entra duas vezes na semana cinco. Na tabela do André, é preciso refazer tudo para ver; na escrita da Débora, o dois já está lá. Mudar o começo mexe na sequência toda. [pleased, lively voice] A tabela mostra cada termo e nunca erra a regra, mas exige calcular tudo. A escrita pelos dois do começo mostra quanto cada um pesa lá na frente, para quaisquer números de partida, desde que a regra seja a soma dos dois anteriores. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: gerar o a três, gerar o a quatro e gerar o a cinco. [engaging, energetic, conversational voice] O jogo começa com a índice um igual a quatro e a índice dois igual a sete. [curious] Antes de levar os termos à máquina, aposte: com a índice um igual a quatro e a índice dois igual a sete, a índice cinco vai passar de trinta? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** a₁ = 4 e a₂ = 7. Leve à máquina os dois termos que geram o próximo. Rever: “No vídeo: para calcular um termo, a regra precisa dos dois de trás.”
2. **Agora outro caso:** Agora a₁ = 6 e a₂ = 7, sem as entradas da máquina. Digite a₃, a₄ e a₅. Rever: “No vídeo: escreva cada termo pelos dois do começo e veja quantas vezes cada um entra.”

**Verificação da apostila:** Uma sequência tem a1=1, a2=4; depois cada termo é a soma dos dois anteriores. Qual é a5? Referência para quem acompanha: a3=5; a4=9; a5=14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: os minutos de estudo

**Clipe:** `video-41-conferir`

**Na tela:** No "Para o Enem, o André fez um plano: estudar quarenta minutos no dia um e aumentar cinco minutos por dia.", sala do cursinho; André com o plano de estudo no caderno; Débora na carteira ao lado. Helena à esquerda. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Dia 1: 40 min.” 2. “Cada dia: + 5 min.” 3. “Até o dia 10: 10 aumentos, 10 × 5 = 50.” 4. “Dia 10: 90 min.”. No "Conte os aumentos numa tabela curta e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Do dia um ao dia dois há um aumento; do dia um ao dia três, dois.", ao lado da linha 3, a tabela dos dias 1, 2 e 3 com setas “+5” entre eles: 2 setas para 3 dias; a linha 3 ganha contorno e o rótulo “n − 1 passos”. No "O André reescreveu a linha três: do dia um ao dez são nove aumentos, nove vezes cinco, quarenta e cinco.", André risca as linhas 3 e 4 e escreve “9 aumentos: 9 × 5 = 45. Dia 10: 85 min.”; Débora confere. No "O limite: a conta de cinco por dia vale enquanto o plano for de soma fixa.", embaixo, “+ 5 por dia: soma fixa”. No "Diga em voz alta quantos minutos ele estuda no dia sete, contando os passos.", pausa de 3 s: a solução reescrita parada, com a tabela dos dias ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para o Enem, o André fez um plano: estudar quarenta minutos no dia um e aumentar cinco minutos por dia. Ele quer saber quanto estuda no dia dez. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: dia um, quarenta minutos. Dois: cada dia, mais cinco minutos. Três: até o dia dez são dez aumentos, dez vezes cinco, cinquenta. Quatro: no dia dez, noventa minutos. [curious] Conte os aumentos numa tabela curta e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] Do dia um ao dia dois há um aumento; do dia um ao dia três, dois. Do primeiro ao enésimo termo existem n menos um passos: do dia um ao dez, nove aumentos. A linha três contou o dia um como se ele também tivesse aumento. [pleased, lively voice] O André reescreveu a linha três: do dia um ao dez são nove aumentos, nove vezes cinco, quarenta e cinco. No dia dez, oitenta e cinco minutos. [confident, clear, unhurried voice] O limite: a conta de cinco por dia vale enquanto o plano for de soma fixa. Se ele dobrasse o tempo a cada dia, a regra seria outra. [upbeat, encouraging voice] Diga em voz alta quantos minutos ele estuda no dia sete, contando os passos. [short pause] Quando terminar, clique em Concluir aula.
```
