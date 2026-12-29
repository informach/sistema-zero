# Aula 8 · Estrutura algébrica para economizar contas

**Objetivo observável:** Achar o resto da divisão de um polinômio por x − a sem fazer a divisão, escrevendo P(x) = (x − a) · Q(x) + r e trocando x por a, explicar por que o resto é um número quando o divisor tem grau 1 e dizer quando valores iguais em alguns pontos não garantem o mesmo polinômio.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-08.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A divisão que vira substituição

**Clipe:** `video-8-ideia`

**Na tela:** No "A Debinha treina para a OBMEP e encontra uma divisão comprida: x ao cubo menos dois x mais quatro, dividido por x menos três.", quarto da Debinha; ela à escrivaninha com o caderno do treino: (x³ − 2x + 4) ÷ (x − 3). Helena à esquerda. No "Ela fez a divisão pelo dispositivo de Briot-Ruffini e achou resto vinte e cinco.", o dispositivo de Briot-Ruffini com 1, 0, −2, 4 e o 3 do divisor, terminando no resto 25; ao lado, P(3) = 27 − 6 + 4 = 25. No "Coincidência, ou vale sempre?", pausa de 3 s: os dois 25 lado a lado, com um ponto de interrogação entre eles. No "Toda divisão se escreve assim: P de x é igual a x menos a, vezes Q de x, mais r.", p(x) = (x − a) · Q(x) + r; embaixo de cada parte, o nome escrito: “dividendo”, “divisor”, “quociente”, “resto”. No "Como o divisor tem grau um, o resto tem grau zero: é um número.", embaixo: P(a) = (a − a) · Q(a) + r = 0 · Q(a) + r = r; a parcela (a − a) · Q(a) fica cinza. No "Então o resto da divisão por x menos a é o valor do polinômio em a, para qualquer polinômio e qualquer número a.", um cartão: “resto de P por (x − a) = P(a)”. No "Repare na condição que a prova usou: o divisor tem grau um, da forma x menos a.", Helena de frente; ao lado dela, o cartão do resto com “divisor de grau 1” sublinhado. No "Calcule de cabeça o resto de x ao cubo menos dois x mais quatro por x menos um e diga em voz alta como chegou.", pausa de 3 s: volta à identidade e ao cartão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha treina para a OBMEP e encontra uma divisão comprida: x ao cubo menos dois x mais quatro, dividido por x menos três. [engaging, energetic, conversational voice] Ela fez a divisão pelo dispositivo de Briot-Ruffini e achou resto vinte e cinco. Depois, por curiosidade, trocou x por três no polinômio: vinte e sete menos seis mais quatro, vinte e cinco de novo. [curious] Coincidência, ou vale sempre? [short pause] [confident, clear, unhurried voice] Toda divisão se escreve assim: P de x é igual a x menos a, vezes Q de x, mais r. O P é o dividendo, x menos a é o divisor, o Q é o quociente e o r é o resto. Como o divisor tem grau um, o resto tem grau zero: é um número. Agora troque x por a. Em x igual a a, a parcela com o quociente vale zero e sobra o resto. [pleased, lively voice] Então o resto da divisão por x menos a é o valor do polinômio em a, para qualquer polinômio e qualquer número a. A divisão comprida virou uma substituição. [thoughtful] Repare na condição que a prova usou: o divisor tem grau um, da forma x menos a. Foi ela que deixou o resto ser um número só. [upbeat, encouraging voice] Calcule de cabeça o resto de x ao cubo menos dois x mais quatro por x menos um e diga em voz alta como chegou. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Parcela por parcela ou encaixado

**Clipe:** `video-8-ideia-1`

**Na tela:** No "Na equipe de robótica, a dupla calibra um sensor pela curva P de x igual a dois x ao cubo menos três x ao quadrado mais quatro x menos um.", bancada de projeto; o robô da equipe com um sensor aberto; no notebook, P(x) = 2x³ − 3x² + 4x − 1 e “÷ (x − 3)”. Dedé e Debinha nas banquetas. Helena à esquerda. No "O resto é P de três.", pausa de 3 s: embaixo do polinômio: “resto = P(3) = ?”. No "O Dedé trocou x por três em cada parcela: cinquenta e quatro menos vinte e sete mais doze menos um, trinta e oito.", na metade esquerda: 2 · 27 − 3 · 9 + 4 · 3 − 1 = 54 − 27 + 12 − 1 = 38. No "A Debinha usou a forma encaixada: dois vezes três, menos três; vezes três, mais quatro; vezes três, menos um.", na metade direita, na mesma altura: ((2 · 3 − 3) · 3 + 4) · 3 − 1 = 38; embaixo, a linha de Briot-Ruffini 2, 3, 13 e o resto 38, com “quociente 2x² + 3x + 13”. No "As parcelas do Dedé mostram de onde vem cada pedaço.", embaixo das parcelas, “Cada pedaço”; embaixo da forma encaixada, “Quociente junto, qualquer grau”. No "No quadro de fronteira, uma afirmação sobre raízes: todo polinômio de grau três tem três raízes reais.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Todo polinômio de grau 3 tem 3 raízes reais.”. No "O x ao cubo menos x é x vezes x menos um vezes x mais um: três raízes, confirma.", na área Casos: “x³ − x = x(x − 1)(x + 1): três raízes” com um visto verde; “x³ + x = x(x² + 1): só o 0” com um x vermelho. No "A afirmação cai.", na área Condição: “se fatora em três fatores (x − a)”. No "Agora é a sua vez, com uma tabela de valores.", fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Zerar o divisor”, “Somar as parcelas”, “Ler o resto”. No "O polinômio é x ao cubo mais três x mais nove, dividido por x menos dois.", visual do jogo: P(x) = x³ + 3x + 9 dividido por x − 2, a linha P(x) = (x − 2) · Q(x) + r e a tabela de x = −2 a 3, com x − 2 ainda escondido. No "Antes de tocar a tabela, aposte: o resto vai passar de vinte?", pausa de 3 s: nenhum x tocado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na equipe de robótica, a dupla calibra um sensor pela curva P de x igual a dois x ao cubo menos três x ao quadrado mais quatro x menos um. Eles precisam do resto por x menos três. [curious] O resto é P de três. Como fazer essa conta com menos esforço? [short pause] [engaging, energetic, conversational voice] O Dedé trocou x por três em cada parcela: cinquenta e quatro menos vinte e sete mais doze menos um, trinta e oito. A Debinha usou a forma encaixada: dois vezes três, menos três; vezes três, mais quatro; vezes três, menos um. Também trinta e oito, e os números do meio formam o quociente. [pleased, lively voice] As parcelas do Dedé mostram de onde vem cada pedaço. A forma encaixada da Debinha usa só multiplicações e somas, dá o quociente junto e serve para qualquer grau. [thoughtful] No quadro de fronteira, uma afirmação sobre raízes: todo polinômio de grau três tem três raízes reais. [confident, clear, unhurried voice] O x ao cubo menos x é x vezes x menos um vezes x mais um: três raízes, confirma. Já x ao cubo mais x é x vezes x ao quadrado mais um, que nunca zera. [pleased, lively voice] A afirmação cai. Ela vale quando o polinômio se fatora em três fatores de grau um. [upbeat, encouraging voice] Agora é a sua vez, com uma tabela de valores. O plano tem três passos: zerar o divisor, somar as parcelas e ler o resto. [engaging, energetic, conversational voice] O polinômio é x ao cubo mais três x mais nove, dividido por x menos dois. [curious] Antes de tocar a tabela, aposte: o resto vai passar de vinte? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Qual é o resto de x³ + 3x + 9 por x − 2? Toque no x que zera o divisor. Rever: “No vídeo: em x igual a a, a parcela com o quociente vale zero e sobra o resto.”
2. **Agora outro caso:** Agora x³ + 7x + 2 por x − 2, sem as parcelas. Ache o x e o resto. Rever: “No vídeo: o resto da divisão por x menos a é o valor do polinômio em a.”

**Verificação da apostila:** Qual é o resto de x³+4x+4 na divisão por x−2? Referência para quem acompanha: Pelo teorema do resto, P(2)=8+8+4=20.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: a curva que zera em dois pontos

**Clipe:** `video-8-conferir`

**Na tela:** No "No jogo que o Dedé publica no Estúdio, uma plataforma segue a curva de um polinômio P, que vale zero em x igual a dois e em x igual a três.", quarto do Dedé; ele ao notebook com o editor do jogo, a curva da plataforma tocando o eixo em 2 e em 3; Debinha olhando por cima do ombro. Helena à esquerda. No "Zera em dois e em três, então já sei a fórmula da curva.", Dedé fala, apontando os dois pontos em que a curva toca o eixo; nada mais se mexe. No "Ele escreveu a prova em linhas.", prova em linhas numeradas, uma de cada vez: 1. P(2) = 0: P(x) = (x − 2) · Q(x). 2. P(3) = 0 e 3 − 2 ≠ 0: Q(3) = 0. 3. Q(x) = (x − 3) · R(x). 4. Logo, P(x) = (x − 2)(x − 3). No "Que polinômio zera em dois e em três e derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "Por exemplo, x vezes x menos dois vezes x menos três.", ao lado das linhas: x(x − 2)(x − 3), com P(2) = 0 e P(3) = 0 conferidos e “≠ (x − 2)(x − 3)” em vermelho. No "As linhas um a três estão certas.", a linha 4 ganha contorno; ao lado, “R(x) = 1 só se P tem grau 2 e coeficiente líder 1”. No "O Dedé reescreveu a linha quatro: logo, P de x é x menos dois vezes x menos três vezes R de x, para algum polinômio R.", Dedé risca a linha 4 e escreve “4. Logo, P(x) = (x − 2)(x − 3) · R(x).”; Debinha confere. No "Responda em voz alta: se P tem grau dois, zera em dois e em três, e P de zero é doze, quem é R?", pausa de 3 s: a cena parada na prova corrigida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé publica no Estúdio, uma plataforma segue a curva de um polinômio P, que vale zero em x igual a dois e em x igual a três. [confident, clear, unhurried voice] Zera em dois e em três, então já sei a fórmula da curva. [engaging, energetic, conversational voice] Ele escreveu a prova em linhas. Linha um: P de dois é zero, então P de x é x menos dois vezes Q de x. Linha dois: P de três é zero, e três menos dois não é zero, então Q de três é zero. Linha três: Q de x é x menos três vezes R de x. Linha quatro: logo, P de x é x menos dois vezes x menos três. [curious] Que polinômio zera em dois e em três e derruba a linha quatro? [short pause] [reassuring, encouraging voice] Por exemplo, x vezes x menos dois vezes x menos três. Ele zera em dois e em três, tem grau três e não é x menos dois vezes x menos três. [thoughtful] As linhas um a três estão certas. A linha quatro fez R de x igual a um sem dizer. Isso só vale quando P tem grau dois e o coeficiente de x ao quadrado é um. [pleased, lively voice] O Dedé reescreveu a linha quatro: logo, P de x é x menos dois vezes x menos três vezes R de x, para algum polinômio R. Vale para qualquer grau. [upbeat, encouraging voice] Responda em voz alta: se P tem grau dois, zera em dois e em três, e P de zero é doze, quem é R? [short pause] Quando terminar, clique em Concluir aula.
```
