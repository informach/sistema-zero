# Aula 9 · Sequências definidas pelo próximo passo

**Objetivo observável:** Gerar os termos de uma recorrência de dois termos, como aₙ₊₂ = aₙ₊₁ + aₙ, justificar a regra pelo último passo, explicar por que dois valores iniciais decidem a sequência inteira e prever, escrevendo os termos em função de a₁ e a₂, quanto um termo muda quando um valor inicial muda.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-09.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Os jeitos de subir a escada

**Clipe:** `video-9-ideia`

**Na tela:** No "Na escada da escola, o Dedé sobe um ou dois degraus por passada.", a escada da escola com os degraus numerados de 1 a 6; Dedé de uniforme no pé da escada. Helena à esquerda. No "Contando à mão: um jeito para o primeiro degrau, dois para o segundo, três para o terceiro e cinco para o quarto.", ao lado da escada, os caminhos em setas curtas e longas; embaixo, a tabela com n = 1, 2, 3, 4 e os jeitos 1, 2, 3, 5. No "Quantos jeitos há para o quinto degrau, sem desenhar todos?", pausa de 3 s: a coluna n = 5 com um ponto de interrogação. No "O Dedé olhou para a última passada.", o degrau n aceso, com uma seta curta vinda de n − 1 e uma longa vinda de n − 2. No "Então a índice n é a índice n menos um mais a índice n menos dois: cada termo novo usa os dois termos logo antes dele.", aₙ = aₙ₋₁ + aₙ₋₂; embaixo do aₙ, “jeitos de chegar ao degrau n”; embaixo dos outros dois, “o de antes” e “o de dois antes”. No "O quinto degrau tem cinco mais três, oito jeitos.", na tabela, a coluna 5 recebe 8; o rótulo “n ≥ 3; começo: a₁ = 1 e a₂ = 2”. No "Com só o a um, a regra não anda: para o terceiro termo faltaria o vizinho de trás.", Helena de frente; ao lado, a₁ e a₂ contornados e uma corrente de setas saindo deles até a₆. No "Diga em voz alta por que a regra da escada precisa de dois valores para começar, e quais são eles.", pausa de 3 s: volta à tabela e à regra, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na escada da escola, o Dedé sobe um ou dois degraus por passada. Ele quer saber de quantos jeitos dá para chegar ao degrau n. [engaging, energetic, conversational voice] Contando à mão: um jeito para o primeiro degrau, dois para o segundo, três para o terceiro e cinco para o quarto. [curious] Quantos jeitos há para o quinto degrau, sem desenhar todos? [short pause] [thoughtful] O Dedé olhou para a última passada. Para chegar ao degrau n, ela foi de um degrau ou de dois. Se foi de um, antes ele estava no degrau n menos um; se foi de dois, no n menos dois. [confident, clear, unhurried voice] Então a índice n é a índice n menos um mais a índice n menos dois: cada termo novo usa os dois termos logo antes dele. O a índice n conta os jeitos de chegar ao degrau n. [pleased, lively voice] O quinto degrau tem cinco mais três, oito jeitos. A regra vale para n a partir de três; para começar, ela precisa de dois valores, a um e a dois. [thoughtful] Com só o a um, a regra não anda: para o terceiro termo faltaria o vizinho de trás. Com os dois, cada termo sai do anterior: os dois primeiros termos decidem a sequência inteira. [upbeat, encouraging voice] Diga em voz alta por que a regra da escada precisa de dois valores para começar, e quais são eles. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O peso de cada começo

**Clipe:** `video-9-ideia-1`

**Na tela:** No "No jogo do Dedé, uma fábrica de robôs segue uma regra: a próxima rodada tem os robôs da última mais o dobro dos da penúltima.", bancada de projeto; Dedé e Debinha diante do notebook com o jogo; na tela, a fábrica e a regra aₙ₊₂ = aₙ₊₁ + 2aₙ. Helena à esquerda. No "Se a primeira rodada tiver um robô a mais, quanto muda a quinta?", pausa de 3 s: a tabela de a₁ a a₅ vazia, com o a₁ contornado e “+1?”. No "A Debinha gerou os termos duas vezes: com a um e a dois iguais a um, o a cinco dá onze; com a um igual a dois, dá dezessete.", na metade esquerda: duas linhas da tabela, 1, 1, 3, 5, 11 e 2, 1, 5, 7, 17; o “+6” embaixo do a₅. No "O Dedé gerou com letras.", na metade direita, na mesma altura: a₃ = a₂ + 2a₁; a₄ = 3a₂ + 2a₁; a₅ = 5a₂ + 6a₁; o 6 de 6a₁ contornado. No "A tabela da Debinha mostra os valores, mas é refeita a cada começo.", embaixo da tabela, “Valores, um começo por vez”; embaixo das letras, “O peso de cada começo”. No "No quadro de fronteira, uma afirmação que parece natural: somar um aos dois começos soma um a todos os termos.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “+1 nos dois começos ⇒ +1 em todos os termos”. No "No a um e no a dois, confirma.", na área Casos: “a₁ e a₂: +1” com um visto verde; “a₃ = a₂ + 2a₁: +3” com um x vermelho. No "Ela vale quando os pesos da regra somam um, como na média dos dois anteriores.", na área Condição: “pesos que somam 1, como aₙ₊₂ = (aₙ₊₁ + aₙ)/2”. No "Agora é a sua vez, com a regra dos dois anteriores.", fusão para o palco do jogo da aula 9; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Gerar o a₃”, “Gerar o a₄”, “Gerar o a₅”. No "Agora cada termo é a soma dos dois anteriores, com a um igual a dois e a dois igual a cinco.", visual do jogo: a tabela de estados com a₁ = 2 e a₂ = 5 e o a₃, o a₄ e o a₅ vazios, com a máquina de duas entradas. No "Antes de gerar, aposte: o a cinco vai passar de vinte?", pausa de 3 s: nenhum termo gerado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, uma fábrica de robôs segue uma regra: a próxima rodada tem os robôs da última mais o dobro dos da penúltima. [curious] Se a primeira rodada tiver um robô a mais, quanto muda a quinta? [short pause] [engaging, energetic, conversational voice] A Debinha gerou os termos duas vezes: com a um e a dois iguais a um, o a cinco dá onze; com a um igual a dois, dá dezessete. Subiu seis. O Dedé gerou com letras. A três é a dois mais dois a um; a quatro é três a dois mais dois a um; a cinco é cinco a dois mais seis a um. [pleased, lively voice] A tabela da Debinha mostra os valores, mas é refeita a cada começo. As letras do Dedé mostram o peso de cada começo em qualquer termo: um robô a mais no a um vira seis no a cinco, seja qual for o a dois. [thoughtful] No quadro de fronteira, uma afirmação que parece natural: somar um aos dois começos soma um a todos os termos. [confident, clear, unhurried voice] No a um e no a dois, confirma. No a três, sobe um mais duas vezes um, três: a afirmação cai. [pleased, lively voice] Ela vale quando os pesos da regra somam um, como na média dos dois anteriores. [upbeat, encouraging voice] Agora é a sua vez, com a regra dos dois anteriores. O plano tem três passos: gerar o a três, gerar o a quatro e gerar o a cinco. [engaging, energetic, conversational voice] Agora cada termo é a soma dos dois anteriores, com a um igual a dois e a dois igual a cinco. [curious] Antes de gerar, aposte: o a cinco vai passar de vinte? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** a₁ = 2 e a₂ = 5. Leve à máquina os dois termos que geram o próximo. Rever: “No vídeo: cada termo novo usa os dois termos logo antes dele.”
2. **Agora outro caso:** Agora a₁ = 3 e a₂ = 5, sem as entradas da máquina. Digite a₃, a₄ e a₅. Rever: “No vídeo: os dois primeiros termos decidem a sequência inteira.”

**Verificação da apostila:** Uma sequência tem a1=1, a2=4; depois cada termo é a soma dos dois anteriores. Qual é a5? Referência para quem acompanha: a3=5; a4=9; a5=14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: um par a cada três

**Clipe:** `video-9-conferir`

**Na tela:** No "No clube de olimpíada, a Debinha estuda a paridade das sequências em que cada termo é a soma dos dois anteriores.", sala do Ensino Médio; Debinha ao quadro branco com 1, 1, 2, 3, 5, 8 e as letras I, I, P, I, I, P embaixo; Dedé na carteira. Helena à esquerda. No "Ela escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. aₙ₊₂ = aₙ₊₁ + aₙ. 2. I + I = P; I + P = I. 3. A paridade: I, I, P, I, I, P, … 4. Logo, em toda sequência da regra, um termo a cada três é par. No "Que começo derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "Dois e quatro, por exemplo: dois, quatro, seis, dez, dezesseis.", ao lado das linhas: 2, 4, 6, 10, 16 com P, P, P, P, P embaixo, em vermelho; a linha 4 ganha um X. No "As linhas um e dois estão certas.", uma seta volta da linha 4 para a linha 3, que ganha contorno; ao lado, “começa com I e I”; embaixo, “P + P = P”. No "A Debinha reescreveu a linha três: se a um e a dois não são os dois pares, a paridade repete um bloco de três com um par só.", Debinha risca a linha 3 e escreve “3. Se a₁ e a₂ não são os dois pares, o bloco de três tem um par só; se são, todos são pares.”; na linha 4, acrescenta “se a₁ e a₂ não são os dois pares”; Dedé confere. No "Complete em voz alta: com a um par e a dois ímpar, em que posições ficam os termos pares?", pausa de 3 s: a cena parada na prova corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de olimpíada, a Debinha estuda a paridade das sequências em que cada termo é a soma dos dois anteriores. [engaging, energetic, conversational voice] Ela escreveu a prova em linhas. Linha um: a índice n mais dois é a índice n mais um mais a índice n. Linha dois: ímpar mais ímpar é par, e ímpar mais par é ímpar. Linha três: a paridade segue ímpar, ímpar, par, e o bloco se repete. Linha quatro: logo, em toda sequência dessa regra, um termo a cada três é par. [curious] Que começo derruba a linha quatro? [short pause] [reassuring, encouraging voice] Dois e quatro, por exemplo: dois, quatro, seis, dez, dezesseis. Todos os termos são pares, e não um a cada três: a linha quatro cai. [thoughtful] As linhas um e dois estão certas. O furo está na linha três: ela começou, sem dizer, por dois ímpares. Par mais par dá par, e aí a sequência fica par para sempre. A conclusão vale quando a um e a dois não são os dois pares. [pleased, lively voice] A Debinha reescreveu a linha três: se a um e a dois não são os dois pares, a paridade repete um bloco de três com um par só. Se forem os dois pares, todos os termos são pares. A linha quatro ganha a mesma condição. [upbeat, encouraging voice] Complete em voz alta: com a um par e a dois ímpar, em que posições ficam os termos pares? [short pause] Quando terminar, clique em Concluir aula.
```
