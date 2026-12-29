# Aula 24 · Multiplicar com a ajuda de um retângulo

**Objetivo observável:** Multiplicar cortando os dois lados do retângulo em dezenas e unidades, somar as quatro áreas e explicar por que elas formam o produto inteiro.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-24.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Cortar os lados

**Clipe:** `video-24-ideia`

**Na tela:** No "O Dedé está no grupo do grêmio que vai cobrir o piso do palco do teatro com placas quadradas: vinte e três placas de comprimento por dezesseis de largura.", teatro da escola; Dedé de uniforme no palco, ao lado de uma pilha de placas quadradas; o piso do palco marcado por uma malha. Helena à esquerda. No "Quantas placas são? Como você contaria sem contar uma por uma?", pausa de 3 s: vista de cima do palco com a malha de 23 por 16 e os dois lados rotulados. No "Corte cada lado em dezenas e unidades: vinte e três vira vinte mais três, e dezesseis vira dez mais seis.", uma linha corta o lado de 23 depois da coluna 20, e outra corta o lado de 16 depois da linha 10; os rótulos 20, 3, 10 e 6 aparecem. No "Os dois cortes fazem quatro pedaços, e cada um é uma conta fácil: vinte vezes dez são duzentas, vinte vezes seis são cento e vinte, três vezes dez são trinta, e três vezes seis são dezoito.", os quatro retângulos acendem um de cada vez, com 200, 120, 30 e 18 no meio de cada um. No "Juntando os quatro, são trezentas e sessenta e oito placas.", o 368 aparece embaixo da malha. No "Mas por que somar os quatro pedaços dá exatamente o palco todo?", pausa de 3 s: nada se mexe. No "Porque os cortes não tiram nem repetem nenhuma placa: cada placa fica em um pedaço, e só em um.", uma placa qualquer pisca dentro do pedaço dela; depois outra, em outro pedaço. No "Na conta, o desenho vira vinte e três vezes dezesseis igual a vinte vezes dez, mais vinte vezes seis, mais três vezes dez, mais três vezes seis.", embaixo da malha, 23 × 16 = 20 × 10 + 20 × 6 + 3 × 10 + 3 × 6, cada produto ligado por uma linha ao pedaço dele. No "Com o dedo no ar, faça os dois cortes no palco e aponte o menor dos quatro pedaços.", pausa de 3 s: Helena de volta; atrás dela, a malha com os quatro pedaços e a expressão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está no grupo do grêmio que vai cobrir o piso do palco do teatro com placas quadradas: vinte e três placas de comprimento por dezesseis de largura. [curious] Quantas placas são? Como você contaria sem contar uma por uma? [short pause] [confident, clear, unhurried voice] Corte cada lado em dezenas e unidades: vinte e três vira vinte mais três, e dezesseis vira dez mais seis. Os dois cortes fazem quatro pedaços, e cada um é uma conta fácil: vinte vezes dez são duzentas, vinte vezes seis são cento e vinte, três vezes dez são trinta, e três vezes seis são dezoito. [pleased, lively voice] Juntando os quatro, são trezentas e sessenta e oito placas. [curious] Mas por que somar os quatro pedaços dá exatamente o palco todo? [short pause] [reassuring, encouraging voice] Porque os cortes não tiram nem repetem nenhuma placa: cada placa fica em um pedaço, e só em um. [interested, animated voice] Na conta, o desenho vira vinte e três vezes dezesseis igual a vinte vezes dez, mais vinte vezes seis, mais três vezes dez, mais três vezes seis. Cada produto é um pedaço do piso. [upbeat, encouraging voice] Com o dedo no ar, faça os dois cortes no palco e aponte o menor dos quatro pedaços. [short pause] O menor mede três por seis. São dezoito placas.
```

## Parte 2 · Os quatro pedaços

**Clipe:** `video-24-aplicar`

**Na tela:** No "Na horta da escola, a Debinha e o Dedé vão plantar alface num canteiro de dezessete covas por treze.", horta da escola; Dedé e Debinha de luvas e chapéu diante de um canteiro marcado por barbante em malha de 17 por 13. Helena à esquerda. No "A Debinha cortou os lados e fez dez vezes dez, cem, mais sete vezes três, vinte e um: cento e vinte e uma mudas.", na metade esquerda, a malha da Debinha com os cortes e só dois pedaços pintados, o de 10 por 10 e o de 7 por 3; 121 embaixo. No "O Dedé fez os quatro pedaços: cem, mais trinta, mais setenta, mais vinte e um.", na metade direita, na mesma escala, a malha do Dedé com os quatro pedaços pintados: 100, 30, 70 e 21; 221 embaixo. No "Os dois cortaram os lados do mesmo jeito. Que parte do canteiro a conta da Debinha deixou de fora?", pausa de 3 s: as duas malhas paradas; na da Debinha, dois retângulos sem cor. No "Os outros dois pedaços, dez por três e sete por dez.", os dois retângulos sem cor da malha da Debinha se acendem com 30 e 70; agora as duas malhas ficam iguais. No "Uma estimativa também avisa: dezessete por treze fica perto de quinze por quinze, que dá duzentos e vinte e cinco.", Helena de volta; a Debinha refaz a conta na prancheta e sorri; o Dedé faz sinal de positivo. No "Agora é a sua vez.", fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Cortar os lados”, “Quatro áreas”, “Somar”. No "O retângulo mede quarenta e três por dezesseis. Antes de cortar, aposte: a área passa de seiscentos?", pausa de 3 s: visual do jogo: o retângulo de 43 por 16 sobre a malha, sem nenhum corte.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta da escola, a Debinha e o Dedé vão plantar alface num canteiro de dezessete covas por treze. [thoughtful] A Debinha cortou os lados e fez dez vezes dez, cem, mais sete vezes três, vinte e um: cento e vinte e uma mudas. [engaging, energetic, conversational voice] O Dedé fez os quatro pedaços: cem, mais trinta, mais setenta, mais vinte e um. Duzentas e vinte e uma mudas. [curious] Os dois cortaram os lados do mesmo jeito. Que parte do canteiro a conta da Debinha deixou de fora? [short pause] [reassuring, encouraging voice] Os outros dois pedaços, dez por três e sete por dez. Os quatro pedaços cobrem o retângulo inteiro, sem sobrar nem repetir, por isso todos entram na soma. [pleased, lively voice] Uma estimativa também avisa: dezessete por treze fica perto de quinze por quinze, que dá duzentos e vinte e cinco. Cento e vinte e um estava longe demais. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: cortar os lados, fazer as quatro áreas e somar. [curious] O retângulo mede quarenta e três por dezesseis. Antes de cortar, aposte: a área passa de seiscentos? [short pause] [upbeat, encouraging voice] Corte o retângulo e confira as quatro áreas.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** O retângulo mede 43 por 16. Corte cada lado em dezenas e unidades. Rever: “No vídeo: corte cada lado em dezenas e unidades.”
2. **Agora outro caso:** Agora 27 por 13, sem nenhuma área pronta. Corte os lados. Rever: “No vídeo: os quatro pedaços cobrem o retângulo inteiro, sem sobrar nem repetir.”

**Verificação da apostila:** Um retângulo mede 26 por 15. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas? Referência para quem acompanha: As parcelas são 200, 100, 60 e 30; a soma é 390.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
