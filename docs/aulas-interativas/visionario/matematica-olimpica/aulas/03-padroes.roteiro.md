# Aula 3 · Do desenho à generalização

**Objetivo observável:** Achar o símbolo de uma posição num padrão que se repete escrevendo a posição como n = 3q + r, provar que somar blocos inteiros não muda o símbolo e reconhecer que resto zero corresponde ao último símbolo do bloco.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-03.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O cronograma que se repete

**Clipe:** `video-3-ideia`

**Na tela:** No "A Debinha montou um cronograma que se repete: matemática, física, química e redação, uma matéria por dia, começando pela matemática no dia um.", quarto da Debinha; ela diante do mural de cortiça com o cronograma de quatro cores: M, F, Q, R. Helena à esquerda. No "Ela quer saber a matéria do dia vinte e três sem contar dia a dia.", no calendário do mês, os dias 3, 7 e 11 acendem em verde-química, com arcos “+4” entre eles; o dia 23 tem um ponto de interrogação. No "Escreva o dia como n igual a quatro q mais r: q é o número de blocos inteiros de quatro dias, e r, o resto, entre zero e três.", embaixo do calendário aparece n = 4q + r; sob cada letra, o nome: “o dia”, “blocos inteiros”, “o resto, de 0 a 3”. No "Somar um bloco inteiro troca q por q mais um e não muda r: o dia n e o dia n mais quatro têm a mesma matéria.", ao lado: 4q + r → 4(q + 1) + r, com o r contornado e o rótulo “o mesmo resto, a mesma matéria”. No "Pelo resto, que matéria cai no dia vinte e três?", pausa de 3 s: o dia 23 pisca no calendário; a notação parada. No "Vinte e três é quatro vezes cinco, mais três: o resto é três, o mesmo do dia três.", 23 = 4 · 5 + 3 aparece sob o calendário; o dia 23 acende em verde-química. No "No quadro, uma afirmação que parece valer: dias com o mesmo último algarismo têm a mesma matéria.", o quadro de fronteira aparece com as três áreas fixas; na área Afirmação: “Dias com o mesmo último algarismo têm a mesma matéria.”. No "Três e vinte e três: as duas são química, confirma.", na área Casos: “3 e 23: Q e Q” com um visto; “13 e 23: M e Q” com um X sobre a afirmação. No "Que condição deixa a afirmação verdadeira?", pausa de 3 s: a área Condição vazia, tracejada. No "A diferença entre os dias tem de ser múltiplo de quatro.", na área Condição: “a diferença é múltiplo de 4”; ao lado, “23 − 3 = 20 ✓, 23 − 13 = 10 ✗”. No "Diga em voz alta a matéria do dia cinquenta, pelo resto, sem contar dia a dia.", pausa de 3 s: volta ao quadro de fronteira completo, parado, com o calendário ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha montou um cronograma que se repete: matemática, física, química e redação, uma matéria por dia, começando pela matemática no dia um. [thoughtful] Ela quer saber a matéria do dia vinte e três sem contar dia a dia. Os testes dão uma pista: química nos dias três, sete e onze. A conjectura: os dias da química andam de quatro em quatro. [confident, clear, unhurried voice] Escreva o dia como n igual a quatro q mais r: q é o número de blocos inteiros de quatro dias, e r, o resto, entre zero e três. [pleased, lively voice] Somar um bloco inteiro troca q por q mais um e não muda r: o dia n e o dia n mais quatro têm a mesma matéria. Blocos inteiros não mudam o símbolo; só o resto decide. [curious] Pelo resto, que matéria cai no dia vinte e três? [short pause] [confident, clear, unhurried voice] Vinte e três é quatro vezes cinco, mais três: o resto é três, o mesmo do dia três. Química. [thoughtful] No quadro, uma afirmação que parece valer: dias com o mesmo último algarismo têm a mesma matéria. [confident, clear, unhurried voice] Três e vinte e três: as duas são química, confirma. Treze e vinte e três: treze é quatro vezes três, mais um, matemática. [curious] Que condição deixa a afirmação verdadeira? [short pause] [pleased, lively voice] A diferença entre os dias tem de ser múltiplo de quatro. O último algarismo igual só garante uma diferença múltipla de dez. [upbeat, encouraging voice] Diga em voz alta a matéria do dia cinquenta, pelo resto, sem contar dia a dia. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O passo quarenta e quatro

**Clipe:** `video-3-ideia-1`

**Na tela:** No "No jogo do Dedé, o personagem anda com uma animação de quatro quadros, A, B, C e D, que se repete.", quarto do Dedé; ele no notebook com a animação do personagem em quatro quadros A, B, C, D; Debinha ao lado com o caderno. Helena à esquerda. No "O Dedé pula de quatro em quatro na linha do tempo: o décimo bloco termina no passo quarenta, então o quarenta e um é o A.", na metade esquerda, a linha do tempo do Dedé: blocos de quatro se acendendo até 40; o 41 recebe o quadro A. No "A Debinha usa o resto: quarenta e um é quatro vezes dez, mais um.", na metade direita, na mesma altura: 41 = 4 · 10 + 1 e “resto 1 → A”. No "E o passo quarenta e quatro, que quadro mostra?", pausa de 3 s: as duas metades paradas; o 44 pisca nas duas. No "Resto zero, então é o quadro zero?", o Zappy aparece no canto da metade direita, apontando para 44 = 4 · 11 + 0. No "Boa pergunta, Zappy.", na direita, “resto 0 → D, o último”; na esquerda, o 44 fecha o 11º bloco e recebe o D. No "A linha do tempo mostra cada bloco e nunca erra, mas cresce com o passo.", embaixo da esquerda, o rótulo “Mostra cada bloco”; embaixo da direita, “Vale para qualquer passo, se o bloco começa no 1”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 3; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "Círculo, estrela, quadrado, e a pergunta é a posição quarenta e sete.", visual do jogo: a fila com círculo, estrela, quadrado repetidos e o cartão da posição 47 coberto ao longe. No "Antes de pular, aposte: a posição quarenta e sete cai no começo, no meio ou no fim de um bloco?", pausa de 3 s: nenhum bloco é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, o personagem anda com uma animação de quatro quadros, A, B, C e D, que se repete. Ele precisa saber o quadro do passo quarenta e um e do passo quarenta e quatro. [engaging, energetic, conversational voice] O Dedé pula de quatro em quatro na linha do tempo: o décimo bloco termina no passo quarenta, então o quarenta e um é o A. A Debinha usa o resto: quarenta e um é quatro vezes dez, mais um. Resto um, o primeiro quadro. [curious] E o passo quarenta e quatro, que quadro mostra? [short pause] Resto zero, então é o quadro zero? [reassuring, encouraging voice] Boa pergunta, Zappy. Não existe quadro zero. Resto zero quer dizer que o passo fecha um bloco inteiro: resto zero não é posição zero; é o último símbolo do bloco, o D. [pleased, lively voice] A linha do tempo mostra cada bloco e nunca erra, mas cresce com o passo. O resto vale para o passo mil, se o bloco começa no passo um e o resto zero conta como o último. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] Círculo, estrela, quadrado, e a pergunta é a posição quarenta e sete. [curious] Antes de pular, aposte: a posição quarenta e sete cai no começo, no meio ou no fim de um bloco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Qual símbolo fica na posição 47? Primeiro toque no bloco que se repete. Rever: “No vídeo: blocos inteiros não mudam o símbolo; só o resto decide.”
2. **Agora outro caso:** Agora a posição 51. O bloco já está marcado: pule blocos até lá. Rever: “No vídeo: resto zero não é posição zero; é o último símbolo do bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o aniversário que anda um dia

**Clipe:** `video-3-conferir`

**Na tela:** No "O aniversário do Dedé caiu numa quarta-feira este ano.", sala do Ensino Médio; Dedé de uniforme com o calendário do ano aberto na carteira; Debinha ao lado. Helena à esquerda. No "Quero prever o dia dos próximos aniversários sem abrir o calendário.", Dedé fala, fechando o calendário sobre a carteira; nada mais se mexe. No "Ele escreveu em linhas.", prova em linhas numeradas, uma de cada vez: 1. “Um ano tem 365 dias.” 2. “365 = 7 · 52 + 1.” 3. “Blocos de 7 não mudam o dia; sobra 1.” 4. “Logo, todo ano o aniversário anda 1 dia.”. No "Procure um ano em que a linha quatro falha.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Se um vinte e nove de fevereiro fica entre um aniversário e o próximo, são trezentos e sessenta e seis dias: sete vezes cinquenta e dois, mais dois.", o 29 de fevereiro acende no calendário; embaixo, 366 = 7 · 52 + 2 e “anda 2 dias”; a linha 4 ganha um X. No "Mas o furo está antes, na linha um: ela usou, sem dizer, que o intervalo não passa por um vinte e nove de fevereiro.", uma seta volta da linha 4 para a linha 1, que ganha contorno e o rótulo “sem 29 de fevereiro no caminho”. No "O Dedé reescreveu a linha um: um ano tem trezentos e sessenta e cinco dias, ou trezentos e sessenta e seis se passar por um vinte e nove de fevereiro.", Dedé risca a linha 1 e escreve “365 dias, ou 366 se passar por um 29 de fevereiro.”; Debinha confere. No "Com a linha um corrigida, a linha quatro também muda.", pausa de 3 s: a prova reescrita parada, com as duas contas embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O aniversário do Dedé caiu numa quarta-feira este ano. [confident, clear, unhurried voice] Quero prever o dia dos próximos aniversários sem abrir o calendário. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: um ano tem trezentos e sessenta e cinco dias. Dois: trezentos e sessenta e cinco é sete vezes cinquenta e dois, mais um. Três: blocos de sete dias não mudam o dia da semana, e sobra um. Quatro: então, todo ano, o aniversário anda exatamente um dia da semana. [curious] Procure um ano em que a linha quatro falha. [short pause] [reassuring, encouraging voice] Se um vinte e nove de fevereiro fica entre um aniversário e o próximo, são trezentos e sessenta e seis dias: sete vezes cinquenta e dois, mais dois. O aniversário anda dois dias, e a linha quatro cai. [confident, clear, unhurried voice] Mas o furo está antes, na linha um: ela usou, sem dizer, que o intervalo não passa por um vinte e nove de fevereiro. O argumento vale nesse domínio, e o resto da divisão por sete faz o resto do trabalho. [pleased, lively voice] O Dedé reescreveu a linha um: um ano tem trezentos e sessenta e cinco dias, ou trezentos e sessenta e seis se passar por um vinte e nove de fevereiro. [upbeat, encouraging voice] Com a linha um corrigida, a linha quatro também muda. Enuncie em voz alta a linha quatro, com a condição. [short pause] Quando terminar, clique em Concluir aula.
```
