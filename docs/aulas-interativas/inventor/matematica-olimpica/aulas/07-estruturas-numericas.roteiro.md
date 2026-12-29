# Aula 7 · Quando dois ritmos se encontram

**Objetivo observável:** Achar quando dois ritmos voltam a coincidir como o menor número que está nas duas listas de múltiplos e explicar por que o produto dos dois intervalos também é um encontro, mas nem sempre o primeiro.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-07.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O primeiro número das duas listas

**Clipe:** `video-7-ideia`

**Na tela:** No "No ensaio da banda da escola, há um trecho em que o prato do Dedé soa a cada seis segundos e o gongo da Debinha, a cada dez.", sala de música; Dedé atrás da bateria com as baquetas, Debinha ao lado do gongo. Helena à esquerda. No "Depois de quantos segundos eles voltam a soar juntos?", pausa de 3 s: o quadro de investigação; na área Problema, um prato com “a cada 6 s” e um gongo com “a cada 10 s”. No "Aposto em seis vezes dez: sessenta segundos.", Dedé fala, atrás da bateria, girando uma baqueta; ao lado, na área Hipótese, aparece 6 × 10 = 60?; nada mais se mexe. No "Para testar, a Debinha fez as duas listas.", na área Teste, duas faixas do tempo na mesma escala, uma sobre a outra: as marcas do prato acendem em 6, 12, 18, 24 e 30; as do gongo, em 10, 20 e 30. No "Os dois aparecem juntos no trinta, antes do sessenta.", a marca 30 acende nas duas faixas, e uma linha vertical une as duas; a hipótese do Dedé ganha um ponto de interrogação. No "Esse número tem nome: mínimo múltiplo comum.", embaixo das faixas, MMC(6, 10) = 30; cada palavra ganha um rótulo quando é falada: mínimo, múltiplo, comum. No "Agora uma luz pisca a cada dois tempos e outra a cada três. Quando vão piscar juntas de novo?", pausa de 3 s: duas faixas numeradas de 1 a 6. Um pulso azul marca os pares, outro laranja os múltiplos de três. Só depois da pausa, acender ambos no sexto tempo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No ensaio da banda da escola, há um trecho em que o prato do Dedé soa a cada seis segundos e o gongo da Debinha, a cada dez. No começo do trecho, os dois soam juntos. [curious] Depois de quantos segundos eles voltam a soar juntos? [short pause] [confident, clear, unhurried voice] Aposto em seis vezes dez: sessenta segundos. Para testar, a Debinha fez as duas listas. O prato soa aos seis, doze, dezoito, vinte e quatro e trinta segundos. O gongo, aos dez, vinte e trinta. [pleased, lively voice] Os dois aparecem juntos no trinta, antes do sessenta. O primeiro encontro é o menor número que está nas duas listas. [confident, clear, unhurried voice] Esse número tem nome: mínimo múltiplo comum. Múltiplo, porque está na lista de cada um; comum, porque está nas duas; e mínimo, porque é o primeiro. [upbeat, encouraging voice] Agora uma luz pisca a cada dois tempos e outra a cada três. Quando vão piscar juntas de novo? [short pause] No sexto tempo, as duas luzes acendem juntas.
```

## Parte 2 · As duas listas ou só a do maior

**Clipe:** `video-7-ideia-1`

**Na tela:** No "Duas linhas de ônibus saem juntas do terminal às sete da manhã: a azul passa a cada quinze minutos, e a amarela, a cada vinte.", terminal de ônibus; o ônibus azul e o amarelo lado a lado; Dedé e Debinha com mochila diante do painel de horários. Helena à esquerda. No "A Debinha escreveu as duas listas: quinze, trinta, quarenta e cinco, sessenta; e vinte, quarenta, sessenta.", na metade esquerda, as duas listas da Debinha, uma linha de cada vez; o 60 aparece nas duas. No "O Dedé andou só pela lista da amarela, a de intervalo maior, e em cada número perguntou se cabia um número exato de intervalos de quinze.", na metade direita, na mesma altura, a lista 20, 40, 60 do Dedé; o 20 e o 40 ganham um x, o 60 ganha um visto. No "As duas estratégias acharam sessenta minutos. Qual dá menos trabalho quando os números crescem, e por quê?", pausa de 3 s: as duas metades paradas. No "A do Dedé: a lista do maior pula mais rápido, e basta conferir um número de cada vez.", embaixo das listas da Debinha, o rótulo “Mostra tudo”; embaixo da lista do Dedé, “Menos passos”; o painel de horários marca 8h nos dois ônibus. No "E quinze vezes vinte?", as duas listas se estendem até 300, que também acende, bem depois do 60. No "Agora é a sua vez, com dois sinais.", fusão para o palco do jogo da aula 7; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”. No "O sino A toca a cada doze segundos, e o apito B, a cada dezoito. Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto?", pausa de 3 s: visual do jogo: as duas trilhas de toques vazias, com o sino A e o apito B no começo; nenhum toque marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Duas linhas de ônibus saem juntas do terminal às sete da manhã: a azul passa a cada quinze minutos, e a amarela, a cada vinte. [engaging, energetic, conversational voice] A Debinha escreveu as duas listas: quinze, trinta, quarenta e cinco, sessenta; e vinte, quarenta, sessenta. O Dedé andou só pela lista da amarela, a de intervalo maior, e em cada número perguntou se cabia um número exato de intervalos de quinze. Vinte, não; quarenta, não; sessenta, sim. [curious] As duas estratégias acharam sessenta minutos. Qual dá menos trabalho quando os números crescem, e por quê? [short pause] [pleased, lively voice] A do Dedé: a lista do maior pula mais rápido, e basta conferir um número de cada vez. A da Debinha mostra tudo, mas fica comprida. Os ônibus voltam a sair juntos às oito. [thoughtful] E quinze vezes vinte? Dá trezentos minutos, cinco horas depois. O produto também é um encontro, mas nem sempre é o primeiro. [upbeat, encouraging voice] Agora é a sua vez, com dois sinais. O plano tem três passos: os toques de A, os toques de B e o primeiro encontro. [curious] O sino A toca a cada doze segundos, e o apito B, a cada dezoito. Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto? [short pause] [upbeat, encouraging voice] Marque os toques e procure o primeiro encontro.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** O sino A toca a cada 12 s e o apito B a cada 18 s. Toque em +12 s para marcar A. Rever: “No vídeo: o primeiro encontro é o menor número que está nas duas listas.”
2. **Agora outro caso:** Agora 16 s e 24 s, sem o registro do meio. Marque os toques de A. Rever: “No vídeo: o produto também é um encontro, mas nem sempre é o primeiro.”

**Verificação da apostila:** Dois sinais repetem a cada 16 e 24 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir? Referência para quem acompanha: MMC(16,24)=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: somar os intervalos

**Clipe:** `video-7-conferir`

**Na tela:** No "Na pista de atletismo, a Debinha completa uma volta a cada quatro minutos, e o Dedé, a cada seis.", pista de atletismo; Debinha e Dedé de camiseta de time na linha de largada; o cronômetro grande no poste marca 0. Helena à esquerda. No "A Debinha calculou: quatro mais seis, então os dois vão passar juntos pela largada daqui a dez minutos.", um balão de pensamento sobre a Debinha: 4 + 6 = 10 min. No "O que há de errado nessa conta?", pausa de 3 s: nada se mexe. No "Somar os intervalos não dá um encontro.", vista de cima da pista: o marcador da Debinha para no meio do lado oposto à largada, com 10 min ao lado. No "Pelas listas: a Debinha passa pela largada aos quatro, oito e doze minutos; o Dedé, aos seis e doze.", duas listas, uma sobre a outra: 4, 8, 12 e 6, 12; o 12 acende nas duas. No "A soma parecia uma boa ideia, mas o encontro precisa estar nas duas listas.", o balão da Debinha some; ela sorri e mostra o cronômetro; Dedé ri. No "Como você explicaria à Debinha por que o encontro precisa estar nas duas listas?", pausa de 3 s: a cena parada nas duas listas, com o 12 aceso.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na pista de atletismo, a Debinha completa uma volta a cada quatro minutos, e o Dedé, a cada seis. Os dois largam juntos. [thoughtful] A Debinha calculou: quatro mais seis, então os dois vão passar juntos pela largada daqui a dez minutos. [curious] O que há de errado nessa conta? [short pause] [reassuring, encouraging voice] Somar os intervalos não dá um encontro. Aos dez minutos, a Debinha está no meio da terceira volta, porque dez não está na lista dos múltiplos de quatro. [confident, clear, unhurried voice] Pelas listas: a Debinha passa pela largada aos quatro, oito e doze minutos; o Dedé, aos seis e doze. Os dois se encontram na largada aos doze. [pleased, lively voice] A soma parecia uma boa ideia, mas o encontro precisa estar nas duas listas. [upbeat, encouraging voice] Como você explicaria à Debinha por que o encontro precisa estar nas duas listas? [short pause] O primeiro encontro é o que importa aqui.
```
