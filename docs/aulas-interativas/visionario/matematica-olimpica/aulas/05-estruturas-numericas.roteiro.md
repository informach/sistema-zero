# Aula 5 · Fatores, primos, representações e relações

**Objetivo observável:** Achar o primeiro encontro de dois ciclos como o mínimo múltiplo comum, calculá-lo pela decomposição em primos, justificar que todo encontro é múltiplo dele e reconhecer quando o encontro é o produto dos períodos ou o período maior.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-05.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Os LEDs que piscam juntos

**Clipe:** `video-5-ideia`

**Na tela:** No "No projeto da feira de ciências, o Dedé ligou dois LEDs: o verde pisca a cada dez segundos, e o azul, a cada catorze.", bancada de projeto; Dedé com a placa e os dois LEDs acesos, verde e azul, e um cronômetro no notebook. Helena à esquerda. No "Listando os múltiplos, ele achou o primeiro encontro aos setenta segundos, e o seguinte aos cento e quarenta.", duas listas no notebook: 10, 20, …, 70, …, 140 e 14, 28, …, 70, …, 140; o 70 e o 140 acendem nas duas. No "Decomponha em primos: dez é dois vezes cinco, e catorze é dois vezes sete.", embaixo: 10 = 2 · 5 e 14 = 2 · 7; “t é múltiplo de 10 e de 14”, com o 2, o 5 e o 7 contornados dentro de t. No "Logo t é múltiplo de dois vezes cinco vezes sete, setenta, o mínimo múltiplo comum, o MMC.", ao lado: MMC(10, 14) = 2 · 5 · 7 = 70 e “todo encontro é múltiplo do MMC”, com contorno verde. No "Por que o primeiro encontro não é dez vezes catorze?", pausa de 3 s: o produto 10 · 14 = 140 aparece ao lado do 70, com um ponto de interrogação. No "O produto conta o dois duas vezes.", embaixo: MDC(10, 14) = 2 e 70 · 2 = 10 · 14 = 140. No "No quadro, outra afirmação: o primeiro encontro é sempre maior que os dois períodos.", o quadro de fronteira aparece com as três áreas fixas; na área Afirmação: “O primeiro encontro é sempre maior que os dois períodos.”. No "Dez e catorze dão setenta: confirma.", na área Casos: “10 e 14 → 70” com um visto; “6 e 12 → 12” com um X sobre a afirmação. No "Que condição salva a afirmação?", pausa de 3 s: a área Condição vazia, tracejada. No "Nenhum período pode ser múltiplo do outro.", na área Condição: “nenhum período é múltiplo do outro”. No "Diga em voz alta o primeiro encontro de LEDs de oito e de doze segundos, pela decomposição.", pausa de 3 s: volta ao quadro de fronteira completo, parado, com a decomposição ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No projeto da feira de ciências, o Dedé ligou dois LEDs: o verde pisca a cada dez segundos, e o azul, a cada catorze. Agora piscaram juntos. [thoughtful] Listando os múltiplos, ele achou o primeiro encontro aos setenta segundos, e o seguinte aos cento e quarenta. A conjectura: todo encontro é múltiplo do primeiro. [confident, clear, unhurried voice] Decomponha em primos: dez é dois vezes cinco, e catorze é dois vezes sete. Um encontro t é múltiplo dos dois, então tem o dois, o cinco e o sete na sua decomposição. [pleased, lively voice] Logo t é múltiplo de dois vezes cinco vezes sete, setenta, o mínimo múltiplo comum, o MMC. Todo encontro é múltiplo do mínimo múltiplo comum, para quaisquer períodos inteiros positivos. [curious] Por que o primeiro encontro não é dez vezes catorze? [short pause] [confident, clear, unhurried voice] O produto conta o dois duas vezes. Por isso o MMC vezes o MDC, que é dois, dá o produto: setenta vezes dois é dez vezes catorze. [thoughtful] No quadro, outra afirmação: o primeiro encontro é sempre maior que os dois períodos. [confident, clear, unhurried voice] Dez e catorze dão setenta: confirma. Mas seis e doze piscam juntos aos doze, que não é maior que doze. [curious] Que condição salva a afirmação? [short pause] [pleased, lively voice] Nenhum período pode ser múltiplo do outro. Se um é múltiplo do outro, o encontro é o próprio período maior. [upbeat, encouraging voice] Diga em voz alta o primeiro encontro de LEDs de oito e de doze segundos, pela decomposição. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar ou decompor

**Clipe:** `video-5-ideia-1`

**Na tela:** No "A Debinha organiza a agenda: a aula de violão é a cada oito dias, e o plantão do estágio, a cada catorze.", quarto da Debinha; ela com a agenda no notebook e o violão no suporte; Dedé sentado na cama com o caderno. Helena à esquerda. No "O Dedé lista: oito, dezesseis, vinte e quatro, até cinquenta e seis; catorze, vinte e oito, quarenta e dois, cinquenta e seis.", na metade esquerda, as listas do Dedé crescendo: 8, 16, 24, 32, 40, 48, 56 e 14, 28, 42, 56; o 56 acende nas duas. No "A Debinha decompõe: oito é dois ao cubo, e catorze é dois vezes sete.", na metade direita, na mesma altura: 8 = 2³, 14 = 2 · 7 e MMC = 2³ · 7 = 56, com o maior expoente de cada primo contornado. No "Qual dos dois métodos você usaria para períodos de oitenta e quatro e de cem dias?", pausa de 3 s: as duas metades paradas; embaixo, “84 e 100?”. No "A lista mostra cada encontro e não erra, mas cresce até o MMC.", embaixo da esquerda, o rótulo “Mostra cada encontro”; embaixo da direita, “Chega direto, se fatorar”. No "E o maior período só é o encontro quando é múltiplo do menor: catorze não é múltiplo de oito, então o encontro vem depois do catorze.", na direita, “14 é múltiplo de 8? não → o encontro vem depois”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. No "O sino A toca a cada dezoito segundos e o apito B, a cada trinta.", visual do jogo: as duas trilhas vazias, A e B, com os botões +18 s e +30 s. No "Antes de marcar, aposte: com dezoito e trinta segundos, o primeiro encontro vem antes de dois minutos?", pausa de 3 s: nenhum toque é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha organiza a agenda: a aula de violão é a cada oito dias, e o plantão do estágio, a cada catorze. Hoje os dois caíram no mesmo dia. [engaging, energetic, conversational voice] O Dedé lista: oito, dezesseis, vinte e quatro, até cinquenta e seis; catorze, vinte e oito, quarenta e dois, cinquenta e seis. Coincidem no cinquenta e seis. A Debinha decompõe: oito é dois ao cubo, e catorze é dois vezes sete. O MMC leva cada primo com o maior expoente: dois ao cubo vezes sete, cinquenta e seis. [curious] Qual dos dois métodos você usaria para períodos de oitenta e quatro e de cem dias? [short pause] [pleased, lively voice] A lista mostra cada encontro e não erra, mas cresce até o MMC. A decomposição chega direto, para quaisquer inteiros positivos, desde que se saiba fatorar. [thoughtful] E o maior período só é o encontro quando é múltiplo do menor: catorze não é múltiplo de oito, então o encontro vem depois do catorze. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: toques de A, toques de B e o primeiro encontro. [engaging, energetic, conversational voice] O sino A toca a cada dezoito segundos e o apito B, a cada trinta. [curious] Antes de marcar, aposte: com dezoito e trinta segundos, o primeiro encontro vem antes de dois minutos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** O sino A toca a cada 18 s e o apito B a cada 30 s. Toque em +18 s para marcar A. Rever: “No vídeo: todo encontro é múltiplo do mínimo múltiplo comum.”
2. **Agora outro caso:** Agora 15 s e 20 s, sem o registro do meio. Marque os toques de A. Rever: “No vídeo: o maior período só é o encontro quando é múltiplo do menor.”

**Verificação da apostila:** Dois sinais repetem a cada 16 e 24 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir? Referência para quem acompanha: MMC(16,24)=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: produto, MDC e MMC com três números

**Clipe:** `video-5-conferir`

**Na tela:** No "No treino para a OBMEP, o Dedé lembrou que, para dois números, o produto é o MDC vezes o MMC.", sala do Ensino Médio; Dedé de uniforme com a folha do simulado; Debinha ao lado. Helena à esquerda. No "Se vale para dois números, tenho certeza que vale para três.", Dedé fala, batendo a caneta na folha do simulado; nada mais se mexe. No "Ele escreveu em linhas.", prova em linhas numeradas, uma de cada vez: 1. “a · b = MDC · MMC.” 2. “2, 3, 5: produto 30, MDC 1, MMC 30.” 3. “Logo, para três números, produto = MDC · MMC.”. No "Procure três números que derrubam a linha três.", pausa de 3 s: nada se mexe; as três linhas paradas. No "Dois, quatro e seis: o produto é quarenta e oito, o MDC é dois e o MMC é doze.", ao lado da linha 3: 2 · 4 · 6 = 48, MDC = 2, MMC = 12 e 2 · 12 = 24 ≠ 48, com um X. No "Com dois números, cada primo entra com o menor expoente no MDC e com o maior no MMC, e os dois somam os expoentes do produto.", embaixo, os expoentes do 2 em 2, 4 e 6: 1, 2 e 1; “mín + máx = 1 + 2”, mas o produto soma 1 + 2 + 1; o do meio fica contornado. No "O Dedé reescreveu a linha três: para três números primos entre si, dois a dois, o produto é o MDC vezes o MMC.", Dedé risca a linha 3 e escreve “Se forem primos entre si, dois a dois, produto = MDC · MMC.”; Debinha confere. No "Explique em voz alta, pelos expoentes de cada primo, por que com dois números a igualdade vale sempre.", pausa de 3 s: a prova reescrita parada, com os expoentes embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino para a OBMEP, o Dedé lembrou que, para dois números, o produto é o MDC vezes o MMC. [confident, clear, unhurried voice] Se vale para dois números, tenho certeza que vale para três. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: para dois números, a vezes b é o MDC vezes o MMC. Dois: testei com dois, três e cinco; o produto é trinta, o MDC é um e o MMC é trinta. Três: então, para três números, o produto também é o MDC vezes o MMC. [curious] Procure três números que derrubam a linha três. [short pause] [reassuring, encouraging voice] Dois, quatro e seis: o produto é quarenta e oito, o MDC é dois e o MMC é doze. Dois vezes doze dá vinte e quatro, e não quarenta e oito. [confident, clear, unhurried voice] Com dois números, cada primo entra com o menor expoente no MDC e com o maior no MMC, e os dois somam os expoentes do produto. Com três, o expoente do meio fica de fora. O teste do Dedé usou, sem dizer, números sem nenhum primo em comum. [pleased, lively voice] O Dedé reescreveu a linha três: para três números primos entre si, dois a dois, o produto é o MDC vezes o MMC. [upbeat, encouraging voice] Explique em voz alta, pelos expoentes de cada primo, por que com dois números a igualdade vale sempre. [short pause] Quando terminar, clique em Concluir aula.
```
