# Aula 11 · Bases diferentes e porcentagens de trás para frente

**Objetivo observável:** Calcular um aumento seguido de um desconto refazendo a base depois de cada mudança, escrever cada mudança como um fator e usar o fator acumulado para prever o resultado com outro valor inicial e para voltar ao valor de antes.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-11.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Por cento de quê?

**Clipe:** `video-11-ideia`

**Na tela:** No "O ingresso do festival de bandas custava cinquenta reais no primeiro lote.", sala do grêmio; na TV, o cartaz do festival: “1º lote: R$ 50”, “2º lote: +20%”, “Na porta: −20% com carteirinha”. Debinha com o violão nas costas; Dedé ao lado. Helena à esquerda. No "A Debinha escreveu a conta em linhas.", o quadro de investigação; na área Hipótese, a solução da Debinha em linhas numeradas: 1. “2º lote: 50 + 20% de 50 = 60.” 2. “Na porta: 60 − 20% de 50 = 50.” 3. “Resposta: volta a R$ 50.”. No "Subiu vinte e desceu vinte, então volta aos mesmos cinquenta reais.", Debinha fala, ajeitando a alça do violão nas costas; as linhas paradas. No "Por cento quer dizer em cada cem: vinte por cento de uma base B são vinte centésimos de B.", uma barra de R$ 50 em 10 colunas de 5; em cima, “100% = 50”; uma coluna com “10% = 5”; embaixo, “20% de B = 20/100 × B” e “B: a base, o valor antes da mudança”. No "Subir vinte por cento é ganhar duas colunas, dez reais: o segundo lote custou sessenta.", duas colunas novas de 5 se encaixam no fim da barra; o total vira 60. No "E o desconto da porta: vinte por cento de qual barra?", pausa de 3 s: a barra de 50 e a de 60, uma sobre a outra, na mesma escala; nada se mexe. No "Da barra de sessenta, que agora é a base.", a barra de 60 se redivide em 10 colunas de 6; duas saem; 48 aparece; uma linha tracejada no 50 mostra que a barra ficou antes dela. No "A linha dois da Debinha usou a base velha.", na solução em linhas, o “de 50” da linha 2 ganha contorno e vira “de 60”; a resposta vira “R$ 48”. No "Aponte a barra que é a base do desconto e diga quanto vale uma coluna dela.", pausa de 3 s: as duas barras paradas, uma sobre a outra, com a solução corrigida ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O ingresso do festival de bandas custava cinquenta reais no primeiro lote. No segundo lote, subiu vinte por cento, e na porta, com a carteirinha, teve vinte por cento de desconto. [thoughtful] A Debinha escreveu a conta em linhas. [confident, clear, unhurried voice] Subiu vinte e desceu vinte, então volta aos mesmos cinquenta reais. Por cento quer dizer em cada cem: vinte por cento de uma base B são vinte centésimos de B. A barra dos cinquenta reais tem dez colunas de cinco reais, e cada coluna é dez por cento. Subir vinte por cento é ganhar duas colunas, dez reais: o segundo lote custou sessenta. [curious] E o desconto da porta: vinte por cento de qual barra? [short pause] [interested, animated voice] Da barra de sessenta, que agora é a base. Ela tem dez colunas de seis reais; tirar duas é tirar doze, e na porta o ingresso saiu por quarenta e oito, menos que no primeiro lote. [reassuring, encouraging voice] A linha dois da Debinha usou a base velha. Em cada passo, pergunte: por cento de quê? [upbeat, encouraging voice] Aponte a barra que é a base do desconto e diga quanto vale uma coluna dela. [short pause] É a barra de sessenta. Cada coluna vale seis reais.
```

## Parte 2 · Passo a passo ou por fatores

**Clipe:** `video-11-ideia-1`

**Na tela:** No "O Dedé vende camisetas do canal.", quarto do Dedé; no notebook, a loja do canal com a camiseta: “R$ 40”, “+50%” e “promoção −20%”. Debinha sentada na cama. Helena à esquerda. No "A Debinha foi passo a passo: metade de quarenta são vinte, e foi para sessenta; vinte por cento de sessenta são doze, e ficou em quarenta e oito.", na metade esquerda, as contas da Debinha, uma linha de cada vez: 40 + 20 = 60 e 60 − 12 = 48. No "O Dedé escreveu fatores: aumentar cinquenta por cento é multiplicar por um vírgula cinco, o valor todo e mais a metade; tirar vinte por cento é multiplicar por zero vírgula oito.", na metade direita, na mesma altura: 40 × 1,5 × 0,8; embaixo de 1,5, “100% + 50%”; embaixo de 0,8, “100% − 20%”. No "O que o jeito do Dedé mostra que o da Debinha não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "Um vírgula cinco vezes zero vírgula oito dá um vírgula dois: as duas mudanças viram um fator só, que vale para qualquer preço do começo.", 1,5 × 0,8 = 1,2 acende; 40 × 1,2 = 48, o mesmo 48 das contas; uma seta volta de 48 para 40 com “÷ 1,2”; embaixo das contas, “um preço”; embaixo dos fatores, “qualquer preço”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Aumentar 30%”, “Nova base”, “Tirar 25%”. No "A barra toda é cem por cento, igual a quatrocentos.", visual do jogo: a barra de 10 colunas com “100% = 400” e os três lugares de coluna nova vazios. No "Antes de tocar, aposte: aumenta trinta por cento e depois diminui vinte e cinco.", pausa de 3 s: nenhuma coluna nova.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vende camisetas do canal. A camiseta custava quarenta reais; ele aumentou cinquenta por cento e, na promoção, deu vinte por cento de desconto. [engaging, energetic, conversational voice] A Debinha foi passo a passo: metade de quarenta são vinte, e foi para sessenta; vinte por cento de sessenta são doze, e ficou em quarenta e oito. O Dedé escreveu fatores: aumentar cinquenta por cento é multiplicar por um vírgula cinco, o valor todo e mais a metade; tirar vinte por cento é multiplicar por zero vírgula oito. [curious] O que o jeito do Dedé mostra que o da Debinha não mostra? [short pause] [pleased, lively voice] Um vírgula cinco vezes zero vírgula oito dá um vírgula dois: as duas mudanças viram um fator só, que vale para qualquer preço do começo. E ele anda de trás para frente: para voltar ao preço de antes, divida por um vírgula dois. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: aumentar trinta por cento, fazer a nova base e tirar vinte e cinco por cento. [engaging, energetic, conversational voice] A barra toda é cem por cento, igual a quatrocentos. [curious] Antes de tocar, aposte: aumenta trinta por cento e depois diminui vinte e cinco. Volta a quatrocentos? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** A barra toda é 100% = 400. Aumente 30%: toque nas colunas novas. Rever: “No vídeo: em cada passo, pergunte: por cento de quê?”
2. **Agora outro caso:** Agora 200 aumenta 30% e depois perde 25% do novo valor. Use a barra. Rever: “No vídeo: as duas mudanças viram um fator só, que vale para qualquer preço do começo.”

**Verificação da apostila:** Uma quantidade de 400 aumenta 20% e depois diminui 25% do novo valor. Qual é o resultado? Referência para quem acompanha: 400×1,2×0,75=360.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a base do segundo mês

**Clipe:** `video-11-conferir`

**Na tela:** No "Na horta comunitária, a turma colheu oitenta quilos de verduras em março.", horta comunitária; numa lousa de giz, “Março: 80 kg”, “Abril: +25%”, “Maio: −10% em relação a abril”; Debinha com uma caixa de alfaces, Dedé com o regador. Helena à esquerda. No "A Debinha escreveu a solução em quatro linhas.", a solução da Debinha em linhas numeradas: 1. “Abril: 80 + 25% de 80 = 100.” 2. “Maio: 10% de 80 = 8.” 3. “100 − 8 = 92.” 4. “Resposta: 92 kg.”. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe. No "A linha dois.", o “de 80” da linha 2 ganha contorno; uma seta liga a linha 2 ao 100 da linha 1. No "Dez por cento de cem são dez quilos: em maio, a turma colheu noventa.", uma barra de 100 em 10 colunas de 10; uma coluna sai; 90 aparece. No "A Debinha corrigiu a linha dois e conferiu com fatores: oitenta vezes um vírgula vinte e cinco vezes zero vírgula nove dá noventa.", a Debinha troca a linha 2 por “Maio: 10% de 100 = 10” e a resposta por “90 kg”; embaixo, 80 × 1,25 × 0,9 = 90 com visto. No "Justifique em voz alta por que a base do desconto de maio é a colheita de abril.", pausa de 3 s: a solução corrigida parada, com a conferência pelos fatores.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta comunitária, a turma colheu oitenta quilos de verduras em março. Em abril, colheu vinte e cinco por cento a mais, e em maio, dez por cento a menos que em abril. [engaging, energetic, conversational voice] A Debinha escreveu a solução em quatro linhas. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha dois. O critério é perguntar: dez por cento de quê? O enunciado diz dez por cento a menos que em abril, então a base é a colheita de abril, cem quilos, e não os oitenta de março. [confident, clear, unhurried voice] Dez por cento de cem são dez quilos: em maio, a turma colheu noventa. [pleased, lively voice] A Debinha corrigiu a linha dois e conferiu com fatores: oitenta vezes um vírgula vinte e cinco vezes zero vírgula nove dá noventa. [upbeat, encouraging voice] Justifique em voz alta por que a base do desconto de maio é a colheita de abril. [short pause] A redução incide no valor mais recente, o de abril.
```
