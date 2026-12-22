# Aula 13 · Garantir exige olhar o pior caso

**Objetivo observável:** Garantir que alguma caixa receba pelo menos r objetos montando o pior caso, escrever a quantidade como k vezes r menos um, mais um, provar que ela basta e que uma a menos não basta, e distinguir pelo menos de exatamente.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-13.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Camisetas de quatro tamanhos

**Clipe:** `video-13-ideia`

**Na tela:** No "O grêmio vai distribuir camisetas da turma em quatro tamanhos: P, M, G e GG.", sala do grêmio; Debinha diante de quatro caixas de papelão com as etiquetas P, M, G e GG e uma pilha de camisetas dobradas. Helena à esquerda. No "Quantas pessoas garantem cinco do mesmo tamanho, sem saber quem vai pedir o quê?", pausa de 3 s: as quatro caixas vazias, com um ponto de interrogação sobre elas. No "Ela montou o pior caso: quatro camisetas em cada caixa, e ainda nenhuma com cinco.", quatro camisetas entram em cada caixa, uma de cada vez; o contador marca 16; a 17ª cai na caixa M, que ganha contorno. No "Com k caixas e a meta de r numa caixa, N é igual a k vezes r menos um, mais um.", embaixo das caixas: N = k(r − 1) + 1; sob o k, “caixas”; sob o r, “a meta numa caixa”; ao lado, 4 · 4 + 1 = 17. No "Por que basta?", ao lado, a prova curta em duas linhas: “sem r em nenhuma: total ≤ k(r − 1) < N” e “com k(r − 1), o pior caso ainda não tem r”. No "E se a meta fosse uma camiseta só, de qualquer tamanho?", o Zappy aparece ao lado das caixas, com uma camiseta dobrada. No "Boa pergunta, Zappy!", a notação vira 4 · 0 + 1 = 1; uma única camiseta numa caixa ganha contorno. No "No quadro de fronteira, a afirmação: dezessete é sempre o menor número que garante.", o quadro de fronteira aparece; Afirmação: “17 é sempre o menor que garante.”; Casos: “camisetas de sobra: 17”, com um visto, e “só 2 GG: 4 + 4 + 4 + 2 + 1 = 15”, com um X. No "A condição que salva a fórmula: toda caixa pode receber pelo menos r menos um.", na área Condição: “toda caixa aceita r − 1”. No "Refaça em voz alta para cinco tamanhos, com a mesma meta de cinco pessoas.", pausa de 3 s: o quadro de fronteira e a notação, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai distribuir camisetas da turma em quatro tamanhos: P, M, G e GG. A Debinha quer garantir cinco pessoas com o mesmo tamanho, para a foto do time. [curious] Quantas pessoas garantem cinco do mesmo tamanho, sem saber quem vai pedir o quê? [short pause] [engaging, energetic, conversational voice] Ela montou o pior caso: quatro camisetas em cada caixa, e ainda nenhuma com cinco. São dezesseis. A próxima pessoa faz cinco numa caixa: dezessete. [confident, clear, unhurried voice] Com k caixas e a meta de r numa caixa, N é igual a k vezes r menos um, mais um. O k conta as caixas, e o r, quantos se quer na mesma. [thoughtful] Por que basta? Se nenhuma caixa tivesse r, cada uma teria no máximo r menos um. O total seria no máximo k vezes r menos um, menos que N. E uma pessoa a menos não basta: o pior caso mostra. [curious] E se a meta fosse uma camiseta só, de qualquer tamanho? [pleased, lively voice] Boa pergunta, Zappy! Então r é um, e a conta dá k vezes zero, mais um: uma pessoa basta. A fórmula aguenta o caso de fronteira. [thoughtful] No quadro de fronteira, a afirmação: dezessete é sempre o menor número que garante. Com camiseta de sobra, confirma. Mas se só existem duas camisetas GG, o pior caso é quatro, quatro, quatro e duas, e quinze já garantem. [pleased, lively voice] A condição que salva a fórmula: toda caixa pode receber pelo menos r menos um. [upbeat, encouraging voice] Refaça em voz alta para cinco tamanhos, com a mesma meta de cinco pessoas. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Aniversários: a lista ou o pior caso

**Clipe:** `video-13-ideia-1`

**Na tela:** No "A turma do Dedé e da Debinha tem trinta e dois alunos.", sala do Ensino Médio; Dedé e Debinha de uniforme, sentados lado a lado; no mural, o calendário do ano. Helena à esquerda. No "O Dedé pegou a lista da turma e achou dois aniversários em março.", na metade esquerda, a lista da turma com dois nomes de março destacados. No "A Debinha montou o pior caso: doze meses, um aniversário em cada, doze alunos sem repetir.", na metade direita, na mesma altura, doze caixas de mês com um aluno em cada; o próximo cai em março, que ganha contorno; embaixo, “32 > 12”. No "Os dois chegaram ao mesmo sim.", pausa de 3 s: as duas metades paradas, lado a lado. No "A lista mostra o que aconteceu; o pior caso mostra o que é garantido.", embaixo da lista, “esta turma”; embaixo do pior caso, “qualquer turma com mais de 12”. No "Agora é a sua vez, com peças e caixas.", fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 3 em cada”, “Mais uma”, “Contar”. No "Três caixas e um montinho de peças.", visual do jogo: as três caixas abertas e vazias e o montinho de peças embaixo. No "Antes de pôr: com três caixas, bastam quatro peças para garantir quatro numa caixa?", pausa de 3 s: nenhuma peça sai do montinho.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A turma do Dedé e da Debinha tem trinta e dois alunos. A dúvida da semana: dá para garantir dois que fazem aniversário no mesmo mês? [engaging, energetic, conversational voice] O Dedé pegou a lista da turma e achou dois aniversários em março. Concluiu que sim. A Debinha montou o pior caso: doze meses, um aniversário em cada, doze alunos sem repetir. O próximo aluno repete um mês, e a turma tem muito mais que isso. [curious] Os dois chegaram ao mesmo sim. O que cada método garante? [short pause] [pleased, lively voice] A lista mostra o que aconteceu; o pior caso mostra o que é garantido. A lista vale para esta turma. O pior caso vale para qualquer turma com mais de doze alunos, enquanto o ano tiver doze meses. [upbeat, encouraging voice] Agora é a sua vez, com peças e caixas. O plano tem três passos: pior caso, três em cada; mais uma; e contar. [engaging, energetic, conversational voice] Três caixas e um montinho de peças. A meta é quatro numa caixa. [curious] Antes de pôr: com três caixas, bastam quatro peças para garantir quatro numa caixa? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Quantas peças garantem 4 numa caixa, com 3 caixas? Monte o pior caso: 3 em cada. Rever: “No vídeo: se nenhuma caixa tivesse r, cada uma teria no máximo r menos um.”
2. **Agora outro caso:** Agora 5 caixas e a meta é 2 numa. Pior caso: ponha sem deixar 2 numa. Toque na caixa para pôr. Rever: “No vídeo: a lista mostra o que aconteceu; o pior caso mostra o que é garantido.”

**Verificação da apostila:** Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas? Referência para quem acompanha: Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: duplas que somam doze

**Clipe:** `video-13-conferir`

**Na tela:** No "Para o treino da olimpíada, o Dedé tem onze cartões, numerados de um a onze.", bancada de projeto; Dedé com onze cartões numerados de 1 a 11; Debinha ao lado. Helena à esquerda. No "Meu palpite: com seis números de um a onze, dois sempre somam doze.", Dedé fala, separando seis cartões ao acaso; nada mais se mexe. No "Ele escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. “Duplas de soma 12: 1 e 11, 2 e 10, 3 e 9, 4 e 8, 5 e 7.” 2. “5 duplas: 5 caixas.” 3. “6 números em 5 caixas: 2 na mesma.” 4. “Sempre há 2 que somam 12.”. No "Procure seis números que derrubam a linha quatro.", pausa de 3 s: as quatro linhas paradas. No "Um, dois, três, quatro, cinco e seis: nenhum par soma doze.", os cartões de 1 a 6 acendem; o 6 fica sozinho, fora das cinco caixas de dupla. No "A linha dois supôs, sem dizer, que as caixas cobrem todos os números.", ao lado da linha 2, o rótulo “supôs: todo número numa caixa”; uma sexta caixa aparece com o 6. No "O Dedé reescreveu: são seis caixas, as cinco duplas e o seis sozinho.", Dedé risca as linhas 2 a 4 e escreve: “6 caixas: as 5 duplas e o 6.” e “7 números: no máximo 1 no 6, e 6 em 5 duplas: 2 na mesma.”; Debinha confere. No "Diga em voz alta a condição que as caixas precisam cumprir para o argumento das gavetas valer.", pausa de 3 s: a prova corrigida parada, com as seis caixas ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para o treino da olimpíada, o Dedé tem onze cartões, numerados de um a onze. [confident, clear, unhurried voice] Meu palpite: com seis números de um a onze, dois sempre somam doze. [engaging, energetic, conversational voice] Ele escreveu a prova em linhas. Linha um: formo duplas que somam doze, um e onze, dois e dez, três e nove, quatro e oito, cinco e sete. Linha dois: são cinco duplas, cinco caixas. Linha três: seis números em cinco caixas, dois caem na mesma dupla. Linha quatro: então sempre há dois que somam doze. [curious] Procure seis números que derrubam a linha quatro. [short pause] [reassuring, encouraging voice] Um, dois, três, quatro, cinco e seis: nenhum par soma doze. O seis não entrou em dupla nenhuma. A linha dois supôs, sem dizer, que as caixas cobrem todos os números. O seis forma uma caixa sozinho: são seis caixas. [pleased, lively voice] O Dedé reescreveu: são seis caixas, as cinco duplas e o seis sozinho. Com sete números, no máximo um fica no seis, e seis caem em cinco duplas: dois na mesma. [upbeat, encouraging voice] Diga em voz alta a condição que as caixas precisam cumprir para o argumento das gavetas valer. [short pause] Quando terminar, clique em Concluir aula.
```
