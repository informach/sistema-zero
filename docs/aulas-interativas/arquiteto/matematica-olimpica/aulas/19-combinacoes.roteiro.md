# Aula 19 · Ordem, repetição e restrições

**Objetivo observável:** Representar cada distribuição de objetos iguais em caixas, com caixa vazia valendo, por uma fila de objetos e separadores, contar as filas escolhendo as posições dos separadores sem contar a mesma fila duas vezes, e revisar uma contagem que corta filas que o problema permite.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-19.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Bolas iguais, turmas com nome

**Clipe:** `video-19-ideia`

**Na tela:** No "O grêmio tem bolas de vôlei iguais para emprestar às turmas no intervalo, e alguma turma pode ficar sem nenhuma.", sala do grêmio; um saco de bolas de vôlei iguais na mesa e caixas com o nome das turmas; Dedé e Debinha de uniforme. Helena à esquerda. No "A hipótese do Dedé: cada bola escolhe uma turma, então com duas bolas e duas turmas são dois vezes dois, quatro jeitos.", no quadro de investigação, área Problema: 2 bolas iguais, 2 turmas (8º A e 8º B); área Hipótese: “cada bola escolhe: 2 × 2 = 4?”. No "Liste os jeitos antes de confiar na conta: quantos são de verdade?", pausa de 3 s: nada se mexe; a área Teste, vazia, pulsa. No "A Debinha listou: duas para o oitavo A; uma para cada; duas para o oitavo B.", na área Teste, três linhas: (2, 0), (1, 1), (0, 2); a conta 2 × 2 = 4 ganha um traço; o (1, 1) aparece duas vezes na conta do Dedé, com as bolas trocadas, e as duas cópias se juntam numa só. No "Então a Debinha trocou a representação: bolas em fila e um separador entre as turmas.", três filas, uma embaixo da outra: ● ● | ; ● | ● ; | ● ●; ao lado de cada uma, a distribuição (2, 0), (1, 1), (0, 2). No "Cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só.", setas de ida e volta ligam cada fila à sua distribuição. No "Com k objetos e c caixas, a fila tem c menos um separadores e k mais c menos um posições.", embaixo das filas: c − 1 separadores; k + c − 1 posições; sob o k, “objetos iguais”; sob o c − 1, “separadores entre as caixas”. No "E se cada bola fosse de uma cor diferente?", o Zappy aparece no canto da mesa, longe das filas, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", Helena de frente; ao lado, duas bolas de cores diferentes e um ponto de interrogação. No "Com três bolas e as mesmas duas turmas, diga em voz alta uma fila e a distribuição que ela representa.", pausa de 3 s: volta às filas, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio tem bolas de vôlei iguais para emprestar às turmas no intervalo, e alguma turma pode ficar sem nenhuma. [thoughtful] A hipótese do Dedé: cada bola escolhe uma turma, então com duas bolas e duas turmas são dois vezes dois, quatro jeitos. [curious] Liste os jeitos antes de confiar na conta: quantos são de verdade? [short pause] [confident, clear, unhurried voice] A Debinha listou: duas para o oitavo A; uma para cada; duas para o oitavo B. São três. A hipótese contou duas vezes o jeito uma para cada, porque trocar duas bolas iguais não muda nada. [engaging, energetic, conversational voice] Então a Debinha trocou a representação: bolas em fila e um separador entre as turmas. Duas bolas e o separador; uma bola, o separador e outra bola; o separador e as duas bolas. [pleased, lively voice] Cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só. Contar distribuições é contar filas. [confident, clear, unhurried voice] Com k objetos e c caixas, a fila tem c menos um separadores e k mais c menos um posições. O k conta os objetos; o c menos um, os separadores entre as caixas. [curious] E se cada bola fosse de uma cor diferente? [thoughtful] Boa pergunta, Zappy! Aí a fila não diz qual bola foi para onde, e a conta é outra. O limite: isso vale porque as bolas são iguais. [upbeat, encouraging voice] Com três bolas e as mesmas duas turmas, diga em voz alta uma fila e a distribuição que ela representa. [short pause] Duas bolas, uma divisória e outra bola. São duas para uma turma e uma para a outra.
```

## Parte 2 · Listar ou escolher posições

**Clipe:** `video-19-ideia-1`

**Na tela:** No "A Debinha vai levar cinco camisetas iguais da formatura em três malas, e uma mala pode ir sem camiseta.", quarto da Debinha; 5 camisetas iguais dobradas na cama e 3 malas abertas com etiquetas; Dedé na porta. Helena à esquerda. No "Vou listar todas as filas, uma por uma, sem pular nenhuma.", Dedé fala, sentado na cama com o caderno; na metade esquerda, a lista dele começa: ● ● ● ● ● | | ; ● ● ● ● | ● | ; … e continua descendo depois da fala. No "A Debinha escreveu em linhas.", na metade direita, na mesma altura, a solução em linhas da Debinha: “1. 5 camisetas + 2 separadores: 7 posições.” “2. 1º separador: 7 lugares; 2º: 6.” “3. Trocar os dois dá a mesma fila: ÷ 2.” “4. 7 × 6 ÷ 2 = 21.”. No "A linha três precisa estar ali?", pausa de 3 s: nada se mexe; a linha 3 pulsa. No "O critério: uma fila não pode ser contada duas vezes.", duas filas idênticas aparecem, uma com os separadores marcados 1 e 2, outra com 2 e 1; as marcas somem e as duas se sobrepõem; a linha 3 ganha um visto verde. No "A lista do Dedé mostra cada distribuição e ajuda a conferir casos pequenos, mas cresce rápido.", embaixo da lista, “vê cada caso”; embaixo das linhas, “conta sem listar”; as condições “objetos iguais” e “caixa vazia vale” aparecem como etiquetas. No "Agora é a sua vez.", fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar todas”, “Contar sem listar”. No "No jogo, são dois objetos iguais e três caixas: a fila tem quatro posições.", visual do jogo: a fila de 4 posições vazias e os 2 separadores na bandeja. No "Antes de pôr, faça a sua aposta: dois objetos iguais em três caixas dão menos de nove distribuições, nove ou mais?", pausa de 3 s: nenhum separador sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai levar cinco camisetas iguais da formatura em três malas, e uma mala pode ir sem camiseta. [confident, clear, unhurried voice] Vou listar todas as filas, uma por uma, sem pular nenhuma. [engaging, energetic, conversational voice] A Debinha escreveu em linhas. Um: cinco camisetas e dois separadores, sete posições. Dois: o primeiro separador tem sete lugares, e o segundo, seis. Três: trocar os dois separadores de lugar dá a mesma fila, então a conta divide por dois. Quatro: sete vezes seis, dividido por dois, vinte e um. [curious] A linha três precisa estar ali? Que critério confere? [short pause] [reassuring, encouraging voice] O critério: uma fila não pode ser contada duas vezes. Separadores na segunda e na quinta posição, ou na quinta e na segunda, é a mesma fila, e a conta de sete vezes seis pega as duas ordens. [pleased, lively voice] A lista do Dedé mostra cada distribuição e ajuda a conferir casos pequenos, mas cresce rápido. A escolha de posições da Debinha conta sem listar e vale para qualquer número de objetos, desde que sejam iguais e caixa vazia valha. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: pôr os separadores, listar todas as filas e contar sem listar. [engaging, energetic, conversational voice] No jogo, são dois objetos iguais e três caixas: a fila tem quatro posições. [curious] Antes de pôr, faça a sua aposta: dois objetos iguais em três caixas dão menos de nove distribuições, nove ou mais? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Ponha os 2 separadores na fila: toque num separador e depois numa posição. Rever: “No vídeo: cada fila de objetos e separadores é uma distribuição, e cada distribuição vira uma fila só.”
2. **Agora outro caso:** Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores. Rever: “No vídeo: trocar os dois separadores de lugar dá a mesma fila, então a conta divide por dois.”

**Verificação da apostila:** Distribua 4 objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem? Referência para quem acompanha: Objetos e dois separadores: escolher duas posições em 6, total 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: o que o problema proíbe

**Clipe:** `video-19-conferir`

**Na tela:** No "No laboratório, o Dedé vai distribuir seis medalhas iguais de participação entre as três equipes de robótica, e o regulamento diz que uma equipe pode ficar sem medalha.", laboratório; 6 medalhas iguais na bancada e 3 mesas com a placa de cada equipe; Dedé com o tablet, Debinha ao lado; na parede, o regulamento. Helena à esquerda. No "Linha um: seis medalhas iguais e três equipes.", o tablet do Dedé; a solução em linhas: “1. 6 medalhas iguais, 3 equipes.” “2. 6 medalhas + 2 separadores: 8 posições.” “3. Separador na ponta ou colado: equipe vazia, corta.” “4. Sobram 10.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja; no regulamento da parede, a frase “uma equipe pode ficar sem medalha” se acende; uma fila com um separador em cada ponta, | ● ● ● ● ● ● |, aparece com um visto. No "O Dedé refez: escolher duas posições em oito, oito vezes sete, dividido por dois, vinte e oito distribuições.", ao lado da linha 3 riscada, a conta 8 × 7 ÷ 2 = 28, com contorno verde. No "Responda em voz alta: se o regulamento mandasse cada equipe ganhar pelo menos uma medalha, a linha três do Dedé passaria a estar certa?", pausa de 3 s: a cena parada na solução corrigida, com o regulamento ao fundo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No laboratório, o Dedé vai distribuir seis medalhas iguais de participação entre as três equipes de robótica, e o regulamento diz que uma equipe pode ficar sem medalha. Ele escreveu a contagem em linhas. [confident, clear, unhurried voice] Linha um: seis medalhas iguais e três equipes. Linha dois: seis medalhas e dois separadores, oito posições. Linha três: separador na ponta ou colado no outro deixa equipe sem medalha, então essas filas saem. Linha quatro: sobram dez filas. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. O corte seria certo se toda equipe tivesse de ganhar. O critério é reler o problema antes de cortar: o regulamento permite equipe sem medalha, então essas filas são distribuições que valem. [confident, clear, unhurried voice] O Dedé refez: escolher duas posições em oito, oito vezes sete, dividido por dois, vinte e oito distribuições. [upbeat, encouraging voice] Responda em voz alta: se o regulamento mandasse cada equipe ganhar pelo menos uma medalha, a linha três do Dedé passaria a estar certa? Por quê? [short pause] Sim. Nesse caso, os separadores precisam deixar pelo menos uma medalha para cada equipe.
```
