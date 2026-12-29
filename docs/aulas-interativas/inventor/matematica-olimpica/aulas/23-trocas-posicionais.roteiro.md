# Aula 23 · Somar e subtrair entendendo as trocas

**Objetivo observável:** Subtrair com trocas em cadeia quando há casas vazias, explicando por que a troca muda a escrita sem mudar a quantidade, e conferir o resultado pela soma.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-23.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A troca não muda a quantidade

**Clipe:** `video-23-ideia`

**Na tela:** No "No jogo do Dedé, o personagem juntou três mil e quatro moedas e quer comprar uma armadura que custa mil quinhentas e vinte e oito.", quarto do Dedé; no notebook, a loja do jogo com a armadura e o preço 1528, e o saldo 3004 no canto. Helena à esquerda. No "Para saber quanto sobra, ele montou a conta num quadro de ordens: milhar, centena, dezena e unidade.", um quadro de ordens com quatro colunas; em cima, 3004 em fichas: três de mil, nenhuma de cem, nenhuma de dez e quatro de um; embaixo, 1528. No "Nas unidades, quatro menos oito não dá, e as casas da centena e da dezena estão vazias. De onde vem a troca?", pausa de 3 s: as colunas vazias da centena e da dezena pulsam. No "Quando falta numa casa, troque uma ficha da casa da esquerda por dez.", uma ficha de mil se abre em dez de cem; uma de cem se abre em dez de dez; uma de dez se abre em dez de um; as colunas ficam com 2, 9, 9 e 14. No "Depois de tantas trocas, o personagem ficou com menos moedas?", pausa de 3 s: nada se mexe. No "Não: dois mil, mais novecentos, mais noventa, mais catorze continua dando três mil e quatro.", embaixo do quadro, 2000 + 900 + 90 + 14 = 3004, cada parcela debaixo da sua coluna. No "Agora dá para tirar por ordem: catorze menos oito, nove menos dois, nove menos cinco e dois menos um.", as colunas perdem fichas, uma de cada vez, e ficam com 1, 4, 7 e 6; 1476 aparece embaixo. No "Com o dedo no ar, mostre o caminho da troca: do milhar até as unidades.", pausa de 3 s: Helena de volta; atrás dela, o quadro de ordens parado, com as setas das trocas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, o personagem juntou três mil e quatro moedas e quer comprar uma armadura que custa mil quinhentas e vinte e oito. [engaging, energetic, conversational voice] Para saber quanto sobra, ele montou a conta num quadro de ordens: milhar, centena, dezena e unidade. [curious] Nas unidades, quatro menos oito não dá, e as casas da centena e da dezena estão vazias. De onde vem a troca? [short pause] [confident, clear, unhurried voice] Quando falta numa casa, troque uma ficha da casa da esquerda por dez. Aqui, a troca vem lá do milhar: um milhar vira dez centenas, uma centena vira dez dezenas, e uma dezena vira dez unidades. [curious] Depois de tantas trocas, o personagem ficou com menos moedas? [short pause] [pleased, lively voice] Não: dois mil, mais novecentos, mais noventa, mais catorze continua dando três mil e quatro. A troca muda o jeito de escrever, não a quantidade. [confident, clear, unhurried voice] Agora dá para tirar por ordem: catorze menos oito, nove menos dois, nove menos cinco e dois menos um. Sobram mil quatrocentas e setenta e seis moedas. [upbeat, encouraging voice] Com o dedo no ar, mostre o caminho da troca: do milhar até as unidades. [short pause] Uma troca alimenta a próxima, até chegar às unidades.
```

## Parte 2 · Conferir somando

**Clipe:** `video-23-aplicar`

**Na tela:** No "No campeonato de jogos da escola, o time da Debinha tem cinco mil e dois pontos, e o do Dedé, dois mil setecentos e trinta e seis.", sala do clube; no telão, o ranking com 5002 e 2736; Dedé e Debinha de uniforme diante dos notebooks. Helena à esquerda. No "Vou no atalho: em cada casa, tiro o menor do maior.", Dedé fala, já com a conta armada na metade esquerda; nada mais se mexe. No "Com esse atalho, ele chegou a três mil setecentos e trinta e quatro.", na metade esquerda, a conta armada do Dedé, coluna por coluna: 4, 3, 7 e 3; 3734 embaixo. No "A Debinha fez com as trocas, como no jogo das moedas, e chegou a dois mil duzentos e sessenta e seis.", na metade direita, na mesma altura, a conta da Debinha com as trocas marcadas em cima das colunas: 2266. No "As duas respostas não podem estar certas. Como decidir sem refazer tudo?", pausa de 3 s: as duas contas paradas, lado a lado. No "Some o resultado com o que foi tirado: tem de voltar ao número de cima.", embaixo de cada conta, a soma de conferência: 3734 + 2736 = 6470, com um x vermelho; 2266 + 2736 = 5002, com um visto verde. No "O atalho do Dedé esqueceu que, em três casas, o número de cima era o menor.", Helena de volta; Dedé olha a conta e faz cara de descoberta; Debinha aponta a coluna das unidades. No "Agora é a sua vez.", fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "A conta é cinco mil e sete menos mil trezentos e oitenta e dois. Antes de começar, aposte: o resultado dá mais ou menos que quatro mil?", pausa de 3 s: visual do jogo: o quadro de ordens com 5007 em fichas e a conta 5007 menos 1382, sem resultado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No campeonato de jogos da escola, o time da Debinha tem cinco mil e dois pontos, e o do Dedé, dois mil setecentos e trinta e seis. Quanto falta para o time do Dedé empatar? [confident, clear, unhurried voice] Vou no atalho: em cada casa, tiro o menor do maior. [thoughtful] Com esse atalho, ele chegou a três mil setecentos e trinta e quatro. [engaging, energetic, conversational voice] A Debinha fez com as trocas, como no jogo das moedas, e chegou a dois mil duzentos e sessenta e seis. [curious] As duas respostas não podem estar certas. Como decidir sem refazer tudo? [short pause] [confident, clear, unhurried voice] Some o resultado com o que foi tirado: tem de voltar ao número de cima. Com o resultado do Dedé, a soma passa de seis mil. Com o da Debinha, volta exatamente a cinco mil e dois. [reassuring, encouraging voice] O atalho do Dedé esqueceu que, em três casas, o número de cima era o menor. Ali precisava de troca, e não de inverter a conta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando. [curious] A conta é cinco mil e sete menos mil trezentos e oitenta e dois. Antes de começar, aposte: o resultado dá mais ou menos que quatro mil? [short pause] [upbeat, encouraging voice] Comece pelas unidades e registre as trocas.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** Comece pelas unidades: 7 − 2. Escreva o resultado embaixo da conta. Rever: “No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez.”
2. **Agora outro caso:** Agora 7003 − 2468, sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: some o resultado com o que foi tirado: tem de voltar ao número de cima.”

**Verificação da apostila:** Calcule 4006−1756 e confira pela operação inversa. Referência para quem acompanha: Reagrupe pelas ordens e subtraia. O resultado é 2250; somando o que foi retirado, reconstrói 4006.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
