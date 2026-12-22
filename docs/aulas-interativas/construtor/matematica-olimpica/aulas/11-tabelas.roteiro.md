# Aula 11 · Ler dados antes de calcular

**Objetivo observável:** Pôr medidas em ordem antes de escolher a do meio e chamar esse valor de mediana, explicando por que a fila precisa estar em ordem.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-11.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Primeiro, pôr em ordem

**Clipe:** `video-11-ideia`

**Na tela:** No "Na horta da escola, a Debinha mediu três mudas de feijão: uma com catorze centímetros, outra com oito e outra com dez.", horta da escola; Debinha agachada ao lado de três mudas, na ordem 14, 8 e 10 cm, com a régua de madeira fincada na terra; as etiquetas com as medidas aparecem quando faladas. Helena à esquerda. No "Qual das três mudas tem a altura do meio, nem a maior nem a menor?", pausa de 3 s: nada se mexe. No "Olhando a horta do jeito que está, a do meio do canteiro é a de oito.", cada muda vira uma barra vertical com a sua medida embaixo, na mesma ordem do canteiro: 14, 8, 10; a barra do meio, a de 8, pisca e ganha um traço. No "Por isso, primeiro a gente põe as medidas em ordem: a menor à esquerda e a maior à direita.", as barras deslizam e trocam de lugar até ficar em ordem: 8, 10 e 14. No "Agora sim, a do meio é a de dez centímetros.", a barra de 10, no meio da fila ordenada, acende. No "É como as bonecas russas enfileiradas da menor para a maior: só depois da fila arrumada dá para apontar a boneca do meio.", desenho de 2 a 3 s: cinco bonecas russas de tamanhos diferentes, misturadas, que se arrumam da menor para a maior; a terceira ganha contorno. No "Diga em voz alta as três medidas das mudas, da menor para a maior.", pausa de 3 s: volta às três barras em ordem, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta da escola, a Debinha mediu três mudas de feijão: uma com catorze centímetros, outra com oito e outra com dez. [curious] Qual das três mudas tem a altura do meio, nem a maior nem a menor? [short pause] [engaging, energetic, conversational voice] Olhando a horta do jeito que está, a do meio do canteiro é a de oito. Mas ela é a menor de todas, então não pode ser a altura do meio. [confident, clear, unhurried voice] Por isso, primeiro a gente põe as medidas em ordem: a menor à esquerda e a maior à direita. Oito, dez, catorze. [pleased, lively voice] Agora sim, a do meio é a de dez centímetros. O do meio só vale com a fila em ordem. [engaging, energetic, conversational voice] É como as bonecas russas enfileiradas da menor para a maior: só depois da fila arrumada dá para apontar a boneca do meio. [upbeat, encouraging voice] Diga em voz alta as três medidas das mudas, da menor para a maior. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · O valor do meio se chama mediana

**Clipe:** `video-11-ideia-1`

**Na tela:** No "Na aula de educação física, o Dedé deu três saltos em distância: cento e trinta centímetros, cento e cinquenta e cento e dez.", quadra da escola; Dedé na areia do salto, com três marcas no chão; Debinha segura a fita métrica. Helena à esquerda. No "A professora pediu o salto do meio.", três barras com 130, 150 e 110 deslizam até ficar em ordem: 110, 130, 150; a do meio acende. No "O Dedé fez de outro jeito: riscou o salto maior e riscou o menor.", lado a lado: a fila em ordem da Debinha e a folha do Dedé, com 150 e 110 riscados e o 130 circulado. No "Por que o jeito do Dedé também funciona?", pausa de 3 s: nada se mexe. No "Porque, tirando as duas pontas, a maior e a menor, só sobra quem está no meio da fila em ordem.", na fila da Debinha, as barras das pontas ficam cinza e a do meio continua acesa, igual ao círculo da folha do Dedé. No "Esse valor do meio, com tudo em ordem, tem um nome: mediana.", Helena volta; atrás dela, a fila em ordem com a barra do meio acesa e a palavra mediana embaixo. No "Agora é a sua vez, com barras.", fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”. No "As medidas são nove, dois e quatro, nessa ordem.", visual do jogo: três barras fora de ordem, 9, 2 e 4, aparecendo quando nomeadas. No "Qual delas é a mediana?", pausa de 3 s: nenhuma barra se mexe nem acende.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula de educação física, o Dedé deu três saltos em distância: cento e trinta centímetros, cento e cinquenta e cento e dez. [engaging, energetic, conversational voice] A professora pediu o salto do meio. A Debinha pôs os três em ordem: cento e dez, cento e trinta, cento e cinquenta. O do meio é cento e trinta. O Dedé fez de outro jeito: riscou o salto maior e riscou o menor. O que sobrou foi o do meio, cento e trinta também. [curious] Por que o jeito do Dedé também funciona? [short pause] [pleased, lively voice] Porque, tirando as duas pontas, a maior e a menor, só sobra quem está no meio da fila em ordem. Os dois jeitos chegam ao mesmo valor. [engaging, energetic, conversational voice] Esse valor do meio, com tudo em ordem, tem um nome: mediana. [upbeat, encouraging voice] Agora é a sua vez, com barras. O plano tem dois passos: primeiro, pôr em ordem; depois, achar a do meio. [engaging, energetic, conversational voice] As medidas são nove, dois e quatro, nessa ordem. [curious] Qual delas é a mediana? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** As medidas são 9, 2 e 4. Ponha as barras em ordem: a menor à esquerda. Rever: “No vídeo: o do meio só vale com a fila em ordem.”
2. **Agora outro caso:** Agora 11, 4 e 6. Qual é a mediana? Ponha em ordem e digite. Rever: “No vídeo: esse valor do meio, com tudo em ordem, tem um nome: mediana.”

**Verificação da apostila:** As medidas são 4, 6 e 11. Qual é a mediana? Referência para quem acompanha: Os valores estão em ordem; a mediana é o central.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: o meio da lista bagunçada

**Clipe:** `video-11-conferir`

**Na tela:** No "No quintal, a Debinha jogou três rodadas de basquete e anotou os pontos no quadro: oito, catorze e três.", quintal com a cesta baixa; Debinha com a bola; no quadro de giz, 8, 14 e 3, um embaixo do outro. Dedé ao lado. Helena à esquerda. No "A mediana é catorze, que está no meio da lista!", Dedé fala, apontando o 14 do quadro; um balão de pensamento sobre ele mostra o 14 circulado; nada mais se mexe. No "O Dedé acertou a mediana?", pausa de 3 s: nada se mexe. No "Não acertou.", os três números viram barras na ordem do quadro, 8, 14 e 3; a barra de 14, a mais alta, ganha contorno. No "Em ordem fica assim: três, oito, catorze.", as barras deslizam até ficar em ordem: 3, 8 e 14; a do meio acende. No "Então, antes de procurar o meio, sempre arrume a fila.", o balão do Dedé some; ele faz cara de descoberta. No "Explique em voz alta, como se fosse para o Dedé, por que o catorze não é a mediana.", pausa de 3 s: a cena parada nas barras em ordem.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No quintal, a Debinha jogou três rodadas de basquete e anotou os pontos no quadro: oito, catorze e três. [interested, animated voice] A mediana é catorze, que está no meio da lista! [curious] O Dedé acertou a mediana? [short pause] [reassuring, encouraging voice] Não acertou. O catorze está no meio da lista do jeito que ela foi escrita, mas a lista não estava em ordem. Na verdade, o catorze é o maior de todos. [confident, clear, unhurried voice] Em ordem fica assim: três, oito, catorze. A mediana é oito. [engaging, energetic, conversational voice] Então, antes de procurar o meio, sempre arrume a fila. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que o catorze não é a mediana. [short pause] Quando terminar, clique em Concluir aula.
```
