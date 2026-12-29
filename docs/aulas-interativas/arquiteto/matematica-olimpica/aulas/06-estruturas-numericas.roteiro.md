# Aula 6 · Fatores, primos, representações e relações

**Objetivo observável:** Achar o primeiro encontro de dois ciclos como o mínimo múltiplo comum, pelas listas de múltiplos e pela decomposição em primos, e explicar por que o produto dos dois tempos é um encontro, mas nem sempre o primeiro.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-06.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O produto é um encontro, mas é o primeiro?

**Clipe:** `video-6-ideia`

**Na tela:** No "Na bancada do laboratório, a Debinha montou duas luzes para a feira de ciências: a vermelha pisca a cada oito segundos, e a azul, a cada doze.", bancada do laboratório; uma placa com uma luz vermelha e uma azul ligadas a um cronômetro; Debinha ajusta os fios, Dedé observa. Helena à esquerda. No "Quando elas vão piscar juntas de novo?", o quadro de investigação aparece ao lado com as três áreas fixas: Problema, Hipótese e Teste; na área Problema, “8 s e 12 s: quando juntas de novo?”. No "A hipótese do Dedé: oito vezes doze, noventa e seis segundos.", na área Hipótese, “8 × 12 = 96 s?”. No "Aos noventa e seis segundos, as duas luzes piscam juntas?", pausa de 3 s: nada se mexe; a área Hipótese pulsa. No "Piscam.", embaixo da hipótese, 96 = 8 × 12 = 12 × 8; sob o 8, “luz vermelha”; sob o 12, “luz azul”; o rótulo “múltiplo comum” aparece sob o 96. No "Mas a Debinha listou as piscadas.", na área Teste, uma linha do tempo com as piscadas vermelhas em 8, 16 e 24 e as azuis em 12 e 24; o 24 acende nas duas. No "O primeiro encontro é o menor múltiplo comum, o MMC.", mMC(8, 12) = 24 aparece embaixo da linha do tempo; as letras ganham os nomes “mínimo”, “múltiplo” e “comum”; o 96 fica no fim da linha, apagado. No "O produto só é o primeiro encontro quando os dois tempos não têm nenhum fator em comum, como cinco e sete.", Helena de frente; ao lado dela, o cartão “5 e 7: nenhum fator comum”. No "Teste em voz alta: com luzes de quatro e de seis segundos, o produto é o primeiro encontro?", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na bancada do laboratório, a Debinha montou duas luzes para a feira de ciências: a vermelha pisca a cada oito segundos, e a azul, a cada doze. As duas acendem juntas no começo. [engaging, energetic, conversational voice] Quando elas vão piscar juntas de novo? [thoughtful] A hipótese do Dedé: oito vezes doze, noventa e seis segundos. [curious] Aos noventa e seis segundos, as duas luzes piscam juntas? [short pause] [confident, clear, unhurried voice] Piscam. Noventa e seis é oito vezes doze e também doze vezes oito: está na lista das duas luzes. Um número que está nas duas listas é um múltiplo comum. Mas a Debinha listou as piscadas. Vermelha: oito, dezesseis, vinte e quatro. Azul: doze, vinte e quatro. Aos vinte e quatro segundos, as duas já piscam juntas. [pleased, lively voice] O primeiro encontro é o menor múltiplo comum, o MMC. O produto também é um encontro, mas nem sempre o primeiro: aqui ele é só o quarto. [thoughtful] O produto só é o primeiro encontro quando os dois tempos não têm nenhum fator em comum, como cinco e sete. [upbeat, encouraging voice] Teste em voz alta: com luzes de quatro e de seis segundos, o produto é o primeiro encontro? [short pause] Não. Doze já aparece nas duas listas, antes de vinte e quatro.
```

## Parte 2 · Listar ou decompor

**Clipe:** `video-6-ideia-1`

**Na tela:** No "No grêmio, duas campanhas começaram no mesmo dia: a coleta de pilhas repete a cada vinte dias, e o brechó, a cada trinta.", sala do grêmio; no quadro branco, um calendário com o ícone de pilha e o de cabide marcados no dia 0. Debinha e Dedé de uniforme à mesa. Helena à esquerda. No "A Debinha listou os múltiplos.", na metade esquerda, as duas listas da Debinha, uma embaixo da outra; o 60 acende nas duas. No "O Dedé decompôs em primos: vinte é dois vezes dois vezes cinco, e trinta é dois vezes três vezes cinco.", na metade direita, na mesma altura, a árvore de fatores do Dedé: 20 = 2 × 2 × 5 e 30 = 2 × 3 × 5, com cada primo numa bolinha. No "Que primos o MMC precisa ter, e quantas vezes cada um?", pausa de 3 s: as duas metades paradas; ao lado dos fatores, um produto vazio com quatro lugares. No "Ele escreveu em linhas.", a solução do Dedé em linhas numeradas: “1. 20 = 2 × 2 × 5.” “2. 30 = 2 × 3 × 5.” “3. MMC = 2 × 2 × 3 × 5 = 60.” A linha 3 ganha contorno, e ao lado aparece 60 = 20 × 3 = 30 × 2. No "As listas mostram os dias no calendário; a decomposição explica por que o cinco, que os dois têm, entra uma vez só.", embaixo das listas, “Mostra os dias”; embaixo dos fatores, “Explica e vale para grandes”; atrás das listas, uma lista-fantasma muito comprida desce além do quadro. No "Agora é a sua vez, com dois sinais.", fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. No "O sino A toca a cada dezoito segundos, e o apito B, a cada vinte e quatro.", visual do jogo: as duas trilhas de 0 a 96 s, com as marcas de 6 em 6, sem nenhum toque marcado. No "Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto?", pausa de 3 s: nenhum toque aparece nas trilhas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grêmio, duas campanhas começaram no mesmo dia: a coleta de pilhas repete a cada vinte dias, e o brechó, a cada trinta. Quando as duas caem no mesmo dia de novo? [engaging, energetic, conversational voice] A Debinha listou os múltiplos. Vinte, quarenta, sessenta. Trinta, sessenta. Dia sessenta. O Dedé decompôs em primos: vinte é dois vezes dois vezes cinco, e trinta é dois vezes três vezes cinco. [curious] Que primos o MMC precisa ter, e quantas vezes cada um? [short pause] [confident, clear, unhurried voice] Ele escreveu em linhas. Um: vinte é dois vezes dois vezes cinco. Dois: trinta é dois vezes três vezes cinco. Três: na decomposição, cada primo entra com a maior quantidade de vezes que aparece, então o MMC é dois vezes dois vezes três vezes cinco, sessenta. Para conferir a linha três: sessenta é vinte vezes três e trinta vezes dois. [pleased, lively voice] As listas mostram os dias no calendário; a decomposição explica por que o cinco, que os dois têm, entra uma vez só. E ela vale com números grandes: com oitenta e quatro e noventa, a lista teria quinze números. [upbeat, encouraging voice] Agora é a sua vez, com dois sinais. O plano tem três passos: os toques de A, os toques de B e o primeiro encontro. [engaging, energetic, conversational voice] O sino A toca a cada dezoito segundos, e o apito B, a cada vinte e quatro. [curious] Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** O sino A toca a cada 18 s e o apito B a cada 24 s. Toque em +18 s para marcar A. Rever: “No vídeo: O primeiro encontro é o menor múltiplo comum, o MMC.”
2. **Agora outro caso:** Agora o sino toca a cada 14 s e o apito, a cada 35 s. Marque os toques de A. Rever: “No vídeo: Na decomposição, cada primo entra com a maior quantidade de vezes que aparece.”

**Verificação da apostila:** Dois sinais repetem a cada 16 e 24 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir? Referência para quem acompanha: MMC(16,24)=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: o maior é múltiplo do menor?

**Clipe:** `video-6-conferir`

**Na tela:** No "No trabalho voluntário da horta, a couve é regada a cada quatro dias, e o tomate, a cada dez.", horta comunitária; canteiros de couve e de tomate com plaquinhas “4 dias” e “10 dias”; Debinha com o regador, Dedé com a planilha. Helena à esquerda. No "A Debinha escreveu em linhas quando eles voltam a coincidir.", a solução da Debinha na planilha, em linhas numeradas: “1. Couve: de 4 em 4. Tomate: de 10 em 10.” “2. 10 é múltiplo de 4: no dia 10, os dois.” “3. Resposta: dia 10.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "Na linha dois.", a linha 2 ganha contorno e fica riscada; embaixo, a lista da couve, 4, 8, 12, com um vão onde estaria o 10. No "O critério que pega a falha é conferir o número na lista do menor.", ao lado, 4 = 2 × 2 e 10 = 2 × 5; os primos se juntam em 2 × 2 × 5 = 20, e o 20 acende nas duas listas: 4, 8, 12, 16, 20 e 10, 20. No "A Debinha corrigiu as linhas dois e três: o primeiro dia em que os dois são regados juntos é o dia vinte.", as linhas 2 e 3 são reescritas: “2. MMC(4, 10) = 2 × 2 × 5 = 20.” “3. Resposta: dia 20.”. No "Agora refaça em voz alta, pelos primos, para um canteiro de seis em seis dias e outro de nove em nove.", pausa de 3 s: a solução corrigida parada ao lado das duas listas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No trabalho voluntário da horta, a couve é regada a cada quatro dias, e o tomate, a cada dez. Hoje os dois foram regados juntos. [engaging, energetic, conversational voice] A Debinha escreveu em linhas quando eles voltam a coincidir. Um: couve de quatro em quatro dias, tomate de dez em dez. Dois: dez é múltiplo de quatro, então no dia dez regam os dois. Três: resposta, dia dez. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha dois. Dez é o maior, mas não é múltiplo de quatro: a couve é regada nos dias quatro, oito e doze, e pula o dez. Ser o maior não basta. [confident, clear, unhurried voice] O critério que pega a falha é conferir o número na lista do menor. Pelos primos: quatro é dois vezes dois, e dez é dois vezes cinco. O dois aparece duas vezes no quatro, então o MMC é dois vezes dois vezes cinco, vinte. [pleased, lively voice] A Debinha corrigiu as linhas dois e três: o primeiro dia em que os dois são regados juntos é o dia vinte. [upbeat, encouraging voice] Agora refaça em voz alta, pelos primos, para um canteiro de seis em seis dias e outro de nove em nove. [short pause] O dezoito é o primeiro múltiplo positivo comum a seis e nove.
```
