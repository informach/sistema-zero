# Aula 27 · Somar linhas, colunas e diagonais sem tentar às cegas

**Objetivo observável:** Achar a soma de cada linha de um quadrado mágico somando todos os números e repartindo pelas três linhas, explicar por que isso vale para todas as linhas e prever como a soma muda quando cada número cresce igual.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-27.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A soma de todos, repartida

**Clipe:** `video-27-ideia`

**Na tela:** No "No mural do intervalo, o desafio da semana é um quadrado mágico: os números de zero a oito, cada um uma vez, numa grade de três por três.", corredor da escola; Debinha de caneta na mão diante do mural com a grade vazia; Dedé ao lado, com a cartela dos números de 0 a 8. Helena à esquerda. No "A regra é que todas as linhas, todas as colunas e as duas diagonais tenham a mesma soma.", a grade vazia; as linhas, as colunas e as diagonais acendem, uma família de cada vez. No "Antes de preencher, quanto você aposta que cada linha vai somar?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação pulsa. No "Vou chutando números até encaixar, uma hora dá certo.", Debinha fala, destampando a caneta diante da grade; nada mais se mexe. No "Só que cada troca desmanchava outra linha.", Debinha escreve e apaga números na grade; uma linha fica certa e outra fica errada. No "Então o Dedé sugeriu olhar só as linhas.", as três linhas da grade ganham cores diferentes; os nove números da cartela caem, cada um numa linha, sem sobrar nenhum. No "De zero a oito, a soma de todos é trinta e seis.", ao lado da grade, 0 + 1 + … + 8 = 36 e, embaixo, 36 ÷ 3 = 12, com os rótulos “soma de todos” e “linhas”. No "A Debinha testou numa linha: sete, zero e cinco somam doze.", a primeira linha da grade recebe 7, 0 e 5; o 12 aparece ao lado dela. No "Mas uma linha certa é só um caso.", Helena de volta; atrás dela, a grade com uma linha preenchida e a conta 36 ÷ 3 = 12. No "Explique do seu jeito por que a conta da soma de todos vale para as três linhas ao mesmo tempo.", pausa de 3 s: o mural parado, com a linha preenchida e a conta ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No mural do intervalo, o desafio da semana é um quadrado mágico: os números de zero a oito, cada um uma vez, numa grade de três por três. [engaging, energetic, conversational voice] A regra é que todas as linhas, todas as colunas e as duas diagonais tenham a mesma soma. [curious] Antes de preencher, quanto você aposta que cada linha vai somar? [short pause] [confident, clear, unhurried voice] Vou chutando números até encaixar, uma hora dá certo. [thoughtful] Só que cada troca desmanchava outra linha. [confident, clear, unhurried voice] Então o Dedé sugeriu olhar só as linhas. As três linhas usam todos os números, uma vez cada, então a soma de todos se reparte igualmente entre elas. De zero a oito, a soma de todos é trinta e seis. Repartido em três linhas iguais, dá doze para cada uma. [pleased, lively voice] A Debinha testou numa linha: sete, zero e cinco somam doze. [thoughtful] Mas uma linha certa é só um caso. O que garante as três é a conta da soma de todos. [upbeat, encouraging voice] Explique do seu jeito por que a conta da soma de todos vale para as três linhas ao mesmo tempo. [short pause] As três linhas repartem a mesma soma em três partes iguais.
```

## Parte 2 · Se cada número cresce

**Clipe:** `video-27-aplicar`

**Na tela:** No "No clube de programação, o Dedé e a Debinha querem um quadrado mágico com os números de quatro a doze.", sala do clube; no notebook, uma grade três por três vazia e a cartela 4, 5, …, 12. Dedé e Debinha sentados. Helena à esquerda. No "A Debinha somou tudo de novo: de quatro a doze dá setenta e dois, e setenta e dois dividido por três são vinte e quatro.", na metade esquerda, a folha de contas da Debinha: 4 + 5 + … + 12 = 72 e 72 ÷ 3 = 24. No "O Dedé comparou com o quadrado do mural: cada número cresceu quatro.", na metade direita, na mesma altura, uma linha 7, 0, 5 do mural vira 11, 4, 9; um +4 aparece em cima de cada número e um +12 no fim da linha. No "Por que o atalho do Dedé é seguro? Por que a linha não cresce só quatro?", pausa de 3 s: as duas metades paradas. No "Porque cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso.", os três +4 da linha do Dedé se juntam num +12; o 24 acende ao mesmo tempo nas duas metades. No "A conta da Debinha funciona para qualquer lista de números.", volta ao clube: Debinha e Dedé comparam as folhas e concordam com a cabeça. No "Agora é a sua vez.", fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”. No "Os números vão de um a nove.", visual do jogo: a grade três por três vazia e os números de 1 a 9 ao lado, aparecendo quando falados. No "Antes de completar, aposte: a soma de cada linha passa de dez?", pausa de 3 s: nenhum número entra na grade.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de programação, o Dedé e a Debinha querem um quadrado mágico com os números de quatro a doze. [engaging, energetic, conversational voice] A Debinha somou tudo de novo: de quatro a doze dá setenta e dois, e setenta e dois dividido por três são vinte e quatro. O Dedé comparou com o quadrado do mural: cada número cresceu quatro. Então cada linha cresce três vezes quatro, e doze mais doze são vinte e quatro. [curious] Por que o atalho do Dedé é seguro? Por que a linha não cresce só quatro? [short pause] [confident, clear, unhurried voice] Porque cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso. [pleased, lively voice] A conta da Debinha funciona para qualquer lista de números. O atalho do Dedé é mais rápido quando todos os números cresceram igual. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: somar todos, repartir em três e completar. [engaging, energetic, conversational voice] Os números vão de um a nove. [curious] Antes de completar, aposte: a soma de cada linha passa de dez? [short pause] [upbeat, encouraging voice] Some as cartas e confira cada linha.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 1 a 9. Rever: “No vídeo: as três linhas usam todos os números, uma vez cada, então a soma de todos se reparte igualmente entre elas.”
2. **Agora outro caso:** Agora os números vão de 2 a 10. Quanto soma cada linha? Use o teclado. Rever: “No vídeo: cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso.”

**Verificação da apostila:** Usando os números de 1 a 9 uma vez em um quadrado mágico 3×3, qual é a soma de cada linha? Referência para quem acompanha: A soma de todos é 45; as três linhas têm a mesma soma: 45/3=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
