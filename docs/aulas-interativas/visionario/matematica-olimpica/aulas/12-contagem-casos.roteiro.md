# Aula 12 · Contagem em etapas e por casos

**Objetivo observável:** Contar os pares de duas escolhas pelo princípio multiplicativo, justificando a conta pelas linhas da tabela, tirar só os pares proibidos pelo complementar, dividir em casos quando uma etapa depende de outra e dizer quando linhas vezes colunas não conta os pares.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-12.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O moletom da formatura, linha por linha

**Clipe:** `video-12-ideia`

**Na tela:** No "O grêmio vai montar o moletom da formatura.", sala do grêmio; Dedé diante da mesa com seis amostras de cor e sete cartões de frase. Helena à esquerda. No "Quantos moletons diferentes dá para montar?", pausa de 3 s: as seis cores numa coluna e as sete frases numa linha, sem nada no meio. No "Ele montou uma tabela, uma linha para cada cor e uma coluna para cada frase.", a tabela se preenche linha a linha: seis linhas de sete casas, cada casa com um moletom em miniatura. No "São m linhas de n casas: m vezes n pares.", embaixo da tabela: m · n; sob o m, “cores”; sob o n, “frases”; ao lado, 6 · 7 = 42. No "E se o vinho não combina com a frase dourada?", a casa do vinho com a frase dourada ganha um X e um cadeado; a conta vira 42 − 1 = 41. No "No quadro de fronteira, a afirmação: duas escolhas seguidas dão sempre o número da primeira vezes o da segunda.", o quadro de fronteira aparece ao lado da tabela; Afirmação: “Duas escolhas seguidas: primeira × segunda.”; Casos: “cor e frase: 6 · 7”, com um visto. No "Mas uma frase na frente e outra nas costas, sem repetir, não dão sete vezes sete: depois da primeira, a das costas só tem seis opções.", na área Casos, embaixo: “frente e costas sem repetir: 7 · 7”, riscado, e 7 · 6 ao lado. No "A condição: contar as opções da segunda escolha depois de feita a primeira, e esse número ser o mesmo para toda primeira escolha.", na área Condição: “a 2ª tem o mesmo número de opções depois de qualquer 1ª”. No "Diga em voz alta: com oito frases, quantas escolhas de frase na frente e frase nas costas, sem repetir, existem?", pausa de 3 s: volta à tabela e ao quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai montar o moletom da formatura. O Dedé tem seis cores de moletom e sete frases para estampar. [curious] Quantos moletons diferentes dá para montar? [short pause] [engaging, energetic, conversational voice] Ele montou uma tabela, uma linha para cada cor e uma coluna para cada frase. Cada cor forma uma linha da tabela, e nenhum par se repete. [confident, clear, unhurried voice] São m linhas de n casas: m vezes n pares. O m é o número de cores, e o n, o de frases. Aqui, seis vezes sete, quarenta e dois. [thoughtful] E se o vinho não combina com a frase dourada? Sai só aquela casa: quarenta e um. Contar todos e tirar o que não vale é contar pelo complementar. No quadro de fronteira, a afirmação: duas escolhas seguidas dão sempre o número da primeira vezes o da segunda. A cor e a frase confirmam. [engaging, energetic, conversational voice] Mas uma frase na frente e outra nas costas, sem repetir, não dão sete vezes sete: depois da primeira, a das costas só tem seis opções. [pleased, lively voice] A condição: contar as opções da segunda escolha depois de feita a primeira, e esse número ser o mesmo para toda primeira escolha. [upbeat, encouraging voice] Diga em voz alta: com oito frases, quantas escolhas de frase na frente e frase nas costas, sem repetir, existem? [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Monitorias: somar linhas ou tirar o que falta

**Clipe:** `video-12-ideia-1`

**Na tela:** No "A escola montou as monitorias do simulado: oito monitores e cinco horários.", sala do Ensino Médio; no quadro branco, a tabela das monitorias, oito linhas de monitores e cinco colunas de horários, duas casas com cadeado; Dedé e Debinha de uniforme diante do quadro. Helena à esquerda. No "A Debinha somou linha por linha: seis linhas cheias de cinco e duas linhas de quatro.", na metade esquerda, a soma da Debinha: ao lado de cada linha, 5 ou 4; embaixo, 6 · 5 + 2 · 4 = 38. No "O Dedé contou a tabela toda e tirou os proibidos: oito vezes cinco, quarenta, menos dois, trinta e oito.", na metade direita, na mesma altura: 8 · 5 = 40 e 40 − 2 = 38; as duas casas com cadeado piscam. No "Em símbolos, m vezes n menos k: m monitores, n horários e k encontros proibidos, cada um contado uma vez.", embaixo da conta do Dedé: m · n − k; sob o m, “monitores”; sob o n, “horários”; sob o k, “proibidos, cada um uma vez”. No "Qual dos dois métodos serve melhor numa tabela de cem por cem com três proibidos?", pausa de 3 s: as duas metades paradas, lado a lado. No "A soma por linhas mostra onde estão os proibidos, mas cresce com a tabela.", embaixo da soma, “mostra onde”; embaixo da conta, “qualquer tabela”; entre as duas, “cada proibido, um par diferente”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 12; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”. No "Três símbolos, a lua, a gota e o raio, e três molduras.", visual do jogo: a tabela vazia, com a lua, a gota e o raio nas linhas, o círculo, o losango e o hexágono nas colunas e o cadeado na casa do raio com o círculo. No "Antes de testar: três símbolos, três molduras e um par proibido.", pausa de 3 s: nenhuma casa se preenche.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A escola montou as monitorias do simulado: oito monitores e cinco horários. Dois encontros não podem acontecer, porque o monitor tem aula naquela hora. [engaging, energetic, conversational voice] A Debinha somou linha por linha: seis linhas cheias de cinco e duas linhas de quatro. Trinta mais oito, trinta e oito encontros. O Dedé contou a tabela toda e tirou os proibidos: oito vezes cinco, quarenta, menos dois, trinta e oito. [confident, clear, unhurried voice] Em símbolos, m vezes n menos k: m monitores, n horários e k encontros proibidos, cada um contado uma vez. [curious] Qual dos dois métodos serve melhor numa tabela de cem por cem com três proibidos? [short pause] [pleased, lively voice] A soma por linhas mostra onde estão os proibidos, mas cresce com a tabela. O total menos os proibidos vale para qualquer tabela, desde que cada proibido seja um par diferente. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os pares, tirar o proibido e contar. [engaging, energetic, conversational voice] Três símbolos, a lua, a gota e o raio, e três molduras. O raio no círculo tem o cadeado. [curious] Antes de testar: três símbolos, três molduras e um par proibido. Passa de sete pares? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** 3 símbolos e 3 molduras. Toque num símbolo para testar cada moldura. A casa do cadeado é proibida. Rever: “No vídeo: cada cor forma uma linha da tabela, e nenhum par se repete.”
2. **Agora outro caso:** Agora 5 símbolos e 5 molduras. Um par é proibido. Faça a tabela. Rever: “No vídeo: o total menos os proibidos vale para qualquer tabela, desde que cada proibido seja um par diferente.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: a primeira casa nunca muda

**Clipe:** `video-12-conferir`

**Na tela:** No "Na bancada de projeto, a Debinha programa um sorteio de senhas: números de três algarismos diferentes, terminados em algarismo par.", bancada de projeto; Debinha diante do notebook com três casas vazias de algarismo; Dedé ao lado. Helena à esquerda. No "Etapa por etapa, multiplico as opções e pronto, sem caso especial.", Debinha fala, digitando no notebook; nada mais se mexe. No "Ela escreveu a contagem em linhas.", prova em linhas numeradas, uma de cada vez: 1. “Último: par, 5 opções.” 2. “Primeiro: nem 0 nem o último, 8 opções.” 3. “Meio: 8 opções.” 4. “5 · 8 · 8 = 320.”. No "Que último algarismo derruba a linha dois?", pausa de 3 s: as quatro linhas paradas. No "O zero.", nas casas, o 0 entra na unidade; na centena, os nove algarismos de 1 a 9 acendem; a linha 2 ganha contorno. No "A linha dois supôs, sem dizer, que o último nunca é zero.", ao lado da linha 2, o rótulo “supôs: o último não é 0”; embaixo, “a etapa depende de outra: dividir em casos”. No "A Debinha reescreveu em dois casos: terminado em zero, nove vezes oito; terminado em dois, quatro, seis ou oito, quatro vezes oito vezes oito.", Debinha risca as linhas 2 e 4 e escreve dois casos: “termina em 0: 9 · 8” e “termina em 2, 4, 6 ou 8: 4 · 8 · 8”; Dedé confere. No "Some os dois casos em voz alta e diga por que agora a contagem vale.", pausa de 3 s: a contagem corrigida parada, com os dois casos lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na bancada de projeto, a Debinha programa um sorteio de senhas: números de três algarismos diferentes, terminados em algarismo par. [confident, clear, unhurried voice] Etapa por etapa, multiplico as opções e pronto, sem caso especial. [engaging, energetic, conversational voice] Ela escreveu a contagem em linhas. Linha um: o último algarismo é par, cinco opções. Linha dois: o primeiro não pode ser zero nem repetir o último, oito opções. Linha três: o do meio não repete os outros dois, oito opções. Linha quatro: cinco vezes oito vezes oito, trezentos e vinte, sempre. [curious] Que último algarismo derruba a linha dois? [short pause] [reassuring, encouraging voice] O zero. Se o número termina em zero, o primeiro só não pode ser zero, e tem nove opções, não oito. A linha dois supôs, sem dizer, que o último nunca é zero. Quando as opções de uma etapa dependem da escolha de outra, a conta se divide em casos. [pleased, lively voice] A Debinha reescreveu em dois casos: terminado em zero, nove vezes oito; terminado em dois, quatro, seis ou oito, quatro vezes oito vezes oito. [upbeat, encouraging voice] Some os dois casos em voz alta e diga por que agora a contagem vale. [short pause] Quando terminar, clique em Concluir aula.
```
