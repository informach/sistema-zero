# Aula 6 · Compor sem perder a geometria

**Objetivo observável:** Contar os cubinhos de um bloco por camadas, sem esquecer os escondidos, e cobrir um tabuleiro com peças de dois quadradinhos sem buraco.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-06.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Contar por camadas

**Clipe:** `video-6-ideia`

**Na tela:** No "Na cantina da escola, o Dedé ajudou a guardar as caixinhas de suco, que chegaram empilhadas num bloco.", cantina; Dedé de uniforme ao lado de um bloco de caixinhas de suco sobre o balcão. Helena à esquerda. No "De frente, ele vê cinco caixinhas em cada fileira e duas fileiras, uma em cima da outra.", vista de frente do bloco: duas fileiras de 5 caixinhas. No "Então o bloco tem só dez caixinhas?", pausa de 3 s: nada se mexe. No "Olhando de cima, aparece o que a frente escondia: atrás da primeira fila tem mais duas filas iguais.", vista de cima desenhada para isso: três filas de 5 caixinhas; as duas filas de trás acendem. No "Contando fila por fila: cinco, dez, quinze.", as filas acendem uma de cada vez, com 5, 10 e 15; o 15 fica grande. No "E quantas camadas iguais o bloco tem?", pausa de 3 s: volta ao bloco de frente; as duas camadas parecem iguais. No "Duas.", as duas camadas se separam um pouco, cada uma com 15, e o 30 aparece grande. No "É como contar os apartamentos de um prédio: você conta os de um andar e depois quantos andares iguais ele tem.", desenho de 2 a 3 s: um prédio de quatro andares com três janelas em cada; um andar acende e depois os outros, um por um. No "Com as duas mãos, uma em cima da outra, mostre as camadas do bloco do Dedé.", pausa de 3 s: volta à cantina; as duas camadas do bloco pulsam.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na cantina da escola, o Dedé ajudou a guardar as caixinhas de suco, que chegaram empilhadas num bloco. [engaging, energetic, conversational voice] De frente, ele vê cinco caixinhas em cada fileira e duas fileiras, uma em cima da outra. [curious] Então o bloco tem só dez caixinhas? [short pause] [engaging, energetic, conversational voice] Olhando de cima, aparece o que a frente escondia: atrás da primeira fila tem mais duas filas iguais. Cada camada tem três filas de cinco. [confident, clear, unhurried voice] Contando fila por fila: cinco, dez, quinze. São quinze caixinhas numa camada. [curious] E quantas camadas iguais o bloco tem? [short pause] [pleased, lively voice] Duas. Quinze embaixo e quinze em cima: trinta caixinhas. Conte uma camada e depois quantas camadas iguais o bloco tem. [engaging, energetic, conversational voice] É como contar os apartamentos de um prédio: você conta os de um andar e depois quantos andares iguais ele tem. [upbeat, encouraging voice] Com as duas mãos, uma em cima da outra, mostre as camadas do bloco do Dedé. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Cobrir sem buraco

**Clipe:** `video-6-ideia-1`

**Na tela:** No "A Debinha vai forrar um canto do quarto com placas de borracha.", quarto da Debinha; um canto do chão quadriculado em três linhas de 6; Debinha e Dedé sentados com uma pilha de placas de dois quadradinhos. Helena à esquerda. No "Quantas placas ela vai usar?", pausa de 3 s: nada se mexe. No "A Debinha foi encaixando placa por placa, umas deitadas e outras em pé, sem deixar buraco e sem pôr uma em cima da outra.", vista de cima do canto: as placas entram uma de cada vez, algumas deitadas e outras em pé, até cobrir tudo; um 9 aparece. No "O Dedé nem encaixou: contou os quadradinhos, três linhas de seis, dezoito, e repartiu de dois em dois.", lado a lado: o canto coberto da Debinha e a folha do Dedé com 3 linhas de 6, 18, e 18 em grupos de 2, 9. No "Isso muda quantas placas cabem?", pausa de 3 s: uma placa deitada e uma em pé lado a lado, paradas. No "Não muda.", a placa deitada gira e fica em pé; os dois quadradinhos que ela cobre ganham contorno nas duas posições. No "Agora é a sua vez, com cubinhos.", fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Uma camada”, “Quantas camadas”, “O bloco todo”. No "O bloco tem seis cubinhos de comprimento, dois de largura e dois de altura.", visual do jogo: o bloco de cubinhos visto de frente, com as medidas 6, 2 e 2 aparecendo nos lados quando nomeadas. No "Quantos cubinhos tem uma camada?", pausa de 3 s: nenhum número aparece sobre o bloco.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai forrar um canto do quarto com placas de borracha. O canto tem três linhas de seis quadradinhos, e cada placa cobre dois quadradinhos. [curious] Quantas placas ela vai usar? [short pause] [engaging, energetic, conversational voice] A Debinha foi encaixando placa por placa, umas deitadas e outras em pé, sem deixar buraco e sem pôr uma em cima da outra. No fim, contou nove placas. O Dedé nem encaixou: contou os quadradinhos, três linhas de seis, dezoito, e repartiu de dois em dois. Também deu nove. [curious] A Debinha usou placas em pé e deitadas. Isso muda quantas placas cabem? [short pause] [pleased, lively voice] Não muda. Deitada ou em pé, a peça cobre dois quadradinhos: girar não muda o tamanho dela. Por isso a conta do Dedé funciona, desde que dê para cobrir sem buraco. [upbeat, encouraging voice] Agora é a sua vez, com cubinhos. O plano tem três passos: primeiro, uma camada; depois, quantas camadas; e, por fim, o bloco todo. [engaging, energetic, conversational voice] O bloco tem seis cubinhos de comprimento, dois de largura e dois de altura. [curious] Quantos cubinhos tem uma camada? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Um bloco de 6, por 2, por 2. Quantos cubinhos tem uma camada? Use as vistas. Rever: “No vídeo: conte uma camada e depois quantas camadas iguais o bloco tem.”
2. **Agora outro caso:** Cubra o tabuleiro 4 por 6 com dominós. Toque numa casa para pôr uma peça. Rever: “No vídeo: deitada ou em pé, a peça cobre dois quadradinhos.”

**Verificação da apostila:** De um retângulo 7 por 6, retira-se um retângulo 3 por 2, sem sobreposição adicional. Qual área sobra? Referência para quem acompanha: Área total 42, menos 6: 36.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: as caixas de trás também contam

**Clipe:** `video-6-conferir`

**Na tela:** No "A Debinha está arrumando a despensa, e as caixas de leite formam uma pilha bem certinha.", despensa; Debinha diante de uma pilha de caixas de leite vista de frente: duas fileiras de 3. Helena à esquerda. No "De frente, ela vê três caixas em cada fileira e duas fileiras.", Debinha conta com o dedo as caixas da frente, fileira por fileira. No "Pronto, contei tudo: são seis caixas de leite!", Debinha fala, apontando a pilha; um balão de pensamento sobre ela com o numeral 6; nada mais se mexe. No "Será que são só seis?", pausa de 3 s: nada se mexe. No "A Debinha contou só as caixas que aparecem.", vista de cima da pilha: três filas de 3; as duas filas de trás acendem. No "Então cada camada tem três filas de três, nove caixas.", as filas acendem com 3, 6 e 9; depois as duas camadas, com 9 e 18. No "Por isso, antes de contar um bloco, olhe também de cima: as filas de trás não aparecem de frente, mas estão lá.", o balão da Debinha some; ela faz cara de descoberta. No "Explique em voz alta, como se fosse para a Debinha, por que a pilha tem mais do que seis caixas.", pausa de 3 s: a cena parada na pilha, com a vista de cima ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha está arrumando a despensa, e as caixas de leite formam uma pilha bem certinha. [thoughtful] De frente, ela vê três caixas em cada fileira e duas fileiras. [interested, animated voice] Pronto, contei tudo: são seis caixas de leite! [curious] Será que são só seis? [short pause] [reassuring, encouraging voice] A Debinha contou só as caixas que aparecem. A pilha vai até o fundo da prateleira, e atrás da primeira fila tem mais duas filas iguais, escondidas. [confident, clear, unhurried voice] Então cada camada tem três filas de três, nove caixas. Com duas camadas, são dezoito caixas de leite. [engaging, energetic, conversational voice] Por isso, antes de contar um bloco, olhe também de cima: as filas de trás não aparecem de frente, mas estão lá. [upbeat, encouraging voice] Explique em voz alta, como se fosse para a Debinha, por que a pilha tem mais do que seis caixas. [short pause] Quando terminar, clique em Concluir aula.
```
