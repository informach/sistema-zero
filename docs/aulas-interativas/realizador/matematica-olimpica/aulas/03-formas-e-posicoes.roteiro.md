# Aula 3 · Reconhecer formas em qualquer posição

**Objetivo observável:** Contar os blocos de uma construção a partir de vistas fixas, explicar o que a vista de cima e a de frente mostram e escondem e somar as alturas das colunas, sem contar nenhum bloco duas vezes nem deixar bloco escondido de fora.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-03.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O que a vista de cima esconde

**Clipe:** `video-3-ideia`

**Na tela:** No "No estoque, o André confere as latas de tinta de dezoito litros, empilhadas em três pilhas encostadas na parede.", estoque da loja; três pilhas de latas iguais, de alturas 5, 2 e 4; André com a prancheta. Helena à esquerda. No "Uma forma continua a mesma quando muda de posição: a lata vista de cima vira um círculo; de frente, um retângulo.", uma lata sozinha gira: de cima, um círculo; de frente, um retângulo; os dois desenhos lado a lado com o nome da vista. No "De cima aparece só o topo de cada pilha: três tampas.", vista de cima: três círculos lado a lado. Vista de frente: as três pilhas com as alturas 5, 2 e 4 escritas embaixo. No "Quantas latas há nas três pilhas?", pausa de 3 s: as duas vistas paradas; um ponto de interrogação ao lado. No "Na notação, o total é h um mais h dois mais h três, em que cada h é a altura de uma pilha, em latas: cinco mais duas mais quatro, onze latas.", embaixo: total = h₁ + h₂ + h₃; sob cada h, “altura da pilha”; ao lado, 5 + 2 + 4 = 11. No "Somar as alturas conta cada lata uma vez, porque cada lata está numa pilha só.", as pilhas acendem uma de cada vez com o número dela; embaixo, a condição: “apoiadas no chão, sem lata escondida atrás”. No "No quadro de decisão, um palete de cimento que chegou: de cima, o André vê uma camada de cinco sacos, e a nota diz que o palete tem seis camadas iguais.", o quadro de decisão com as três áreas fixas; na área Situação: “De cima: 5 sacos. Seis camadas iguais. Quantos sacos?”. No "Os caminhos: contar os sacos que aparecem de cima; multiplicar a camada de cima pelo número de camadas; ou pesar o palete na balança.", na área Caminhos, três cartões: “Contar o que aparece de cima”, “Camada × camadas”, “Pesar o palete”. No "Qual caminho conta todos os sacos?", pausa de 3 s: os três cartões parados. No "Camada vezes camadas: cinco vezes seis, trinta sacos.", o cartão do meio ganha um visto; na área Razão: “De cima só aparece a camada de cima; as outras ficam embaixo.”. No "Diga em voz alta o que a vista de cima e a de frente mostrariam de três pilhas com uma, três e seis latas.", pausa de 3 s: volta ao quadro de decisão completo, parado, com as duas vistas ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No estoque, o André confere as latas de tinta de dezoito litros, empilhadas em três pilhas encostadas na parede. [thoughtful] Uma forma continua a mesma quando muda de posição: a lata vista de cima vira um círculo; de frente, um retângulo. Cada vista mostra uma parte e esconde outra. [confident, clear, unhurried voice] De cima aparece só o topo de cada pilha: três tampas. De frente aparece a altura de cada pilha: cinco, duas e quatro latas. [curious] Quantas latas há nas três pilhas? [short pause] [confident, clear, unhurried voice] Na notação, o total é h um mais h dois mais h três, em que cada h é a altura de uma pilha, em latas: cinco mais duas mais quatro, onze latas. [pleased, lively voice] Somar as alturas conta cada lata uma vez, porque cada lata está numa pilha só. A condição: as pilhas ficam apoiadas no chão, sem lata solta atrás nem buraco no meio. [thoughtful] No quadro de decisão, um palete de cimento que chegou: de cima, o André vê uma camada de cinco sacos, e a nota diz que o palete tem seis camadas iguais. [engaging, energetic, conversational voice] Os caminhos: contar os sacos que aparecem de cima; multiplicar a camada de cima pelo número de camadas; ou pesar o palete na balança. [curious] Qual caminho conta todos os sacos? [short pause] [pleased, lively voice] Camada vezes camadas: cinco vezes seis, trinta sacos. De cima aparece só a primeira camada; embaixo de cada saco há uma coluna de seis. Pesar daria uma estimativa, e a pergunta pede o número exato. [upbeat, encouraging voice] Diga em voz alta o que a vista de cima e a de frente mostrariam de três pilhas com uma, três e seis latas. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Tocar uma a uma ou somar as alturas

**Clipe:** `video-3-ideia-1`

**Na tela:** No "No escritório, a Débora precisa informar quantas caixas de arquivo morto vão para o depósito.", escritório de contabilidade; três pilhas de caixas de arquivo encostadas na parede; Débora de blazer e André de camisa azul diante delas. Helena à esquerda. No "O André toca caixa por caixa, de cima para baixo, pilha por pilha, e conta em voz alta até a última.", na metade esquerda, a mão do André passa por cada caixa, que acende ao ser contada, pilha por pilha. No "A Débora olha de frente, lê a altura de cada pilha e soma: seis mais quatro mais cinco, quinze caixas.", na metade direita, na mesma altura: a vista de frente com 6, 4 e 5 embaixo e a soma 6 + 4 + 5 = 15. No "E se o armário fosse fundo, com uma caixa atrás de cada caixa da frente?", pausa de 3 s: as duas metades paradas; atrás das pilhas, um contorno tracejado de uma segunda fileira, com um ponto de interrogação. No "O André, tocando, acha as caixas de trás.", na esquerda, a mão alcança a fileira de trás, que acende; na direita, a soma ganha a etiqueta “só a fileira da frente”. No "Tocar uma a uma sempre funciona, mas demora e erra com muitas caixas.", embaixo da esquerda, o rótulo “Sempre funciona, devagar”; embaixo da direita, “Rápido, se cada pilha é uma coluna só”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 3; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ver de frente”, “Contar as colunas”, “Somar”. No "Três colunas de cubinhos, apoiadas na mesa, e três vistas para escolher.", visual do jogo: as três colunas em 3D e os botões das vistas, sem nenhuma escolhida. No "Antes de escolher a vista, aposte: olhando de cima, o que você vai ver?", pausa de 3 s: nenhuma vista é escolhida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora precisa informar quantas caixas de arquivo morto vão para o depósito. Elas estão em três pilhas, de seis, quatro e cinco caixas. O André passou para ajudar. [engaging, energetic, conversational voice] O André toca caixa por caixa, de cima para baixo, pilha por pilha, e conta em voz alta até a última. A Débora olha de frente, lê a altura de cada pilha e soma: seis mais quatro mais cinco, quinze caixas. A vista de frente mostra a altura de cada pilha. [curious] E se o armário fosse fundo, com uma caixa atrás de cada caixa da frente? Os dois métodos ainda dão certo? [short pause] [reassuring, encouraging voice] O André, tocando, acha as caixas de trás. A soma da Débora, só pela frente, deixa a fileira de trás de fora: a vista de frente esconde a profundidade. [pleased, lively voice] Tocar uma a uma sempre funciona, mas demora e erra com muitas caixas. Somar as alturas é rápido e explica a conta, com uma condição: cada pilha é uma coluna só, sem nada escondido atrás. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ver de frente, contar as colunas e somar. [engaging, energetic, conversational voice] Três colunas de cubinhos, apoiadas na mesa, e três vistas para escolher. [curious] Antes de escolher a vista, aposte: olhando de cima, o que você vai ver? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Três colunas de cubinhos, apoiadas na mesa. Quantos cubinhos há? Escolha uma vista. Rever: “No vídeo: de cima aparece só o topo de cada pilha.”
2. **Agora outro caso:** Agora colunas de 4, 6 e 3. Quantos cubinhos há ao todo? Use as vistas e o teclado. Rever: “No vídeo: a vista de frente mostra a altura de cada pilha.”

**Verificação da apostila:** Uma construção tem três colunas de alturas 4, 5 e 6, todas apoiadas na mesa e completas. Quantos cubinhos há? Referência para quem acompanha: Somando as alturas: 4+5+6=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: as caixas do fundo da prateleira

**Clipe:** `video-3-conferir`

**Na tela:** No "Um cliente quer quinze caixas de porcelanato para a obra.", loja de materiais; André diante de uma prateleira funda, com três colunas de três caixas na frente; Débora no balcão. Helena à esquerda. No "Pela frente já deu para contar tudo; vou pedir mais ao fornecedor.", André fala, já pegando o telefone do balcão; nada mais se mexe. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “De frente, vejo todas.” 2. “3 colunas de 3.” 3. “3 · 3 = 9.” 4. “9 < 15: pedir ao fornecedor.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha um usou, sem dizer, que a prateleira tem uma caixa de fundo.", a linha 1 ganha contorno; a prateleira aparece vista de cima, com duas fileiras de três colunas, a de trás tracejada. No "São duas fileiras de nove: dezoito caixas.", embaixo: 2 · 9 = 18 e 18 − 15 = 3; o “pedir ao fornecedor” da linha 4 é riscado. No "O André reescreveu a linha um: de frente, vejo as alturas; a profundidade eu confiro de lado ou de cima.", André risca a linha 1 e escreve “De frente: alturas. Fundo: conferir de lado.”; Débora confere da escada. No "Diga em voz alta como conferir, sem tirar nada da prateleira, se há caixas atrás das que você vê.", pausa de 3 s: a solução reescrita parada, com as duas fileiras embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Um cliente quer quinze caixas de porcelanato para a obra. Na prateleira, o André vê três colunas de três caixas. [confident, clear, unhurried voice] Pela frente já deu para contar tudo; vou pedir mais ao fornecedor. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: de frente, vejo todas as caixas. Dois: são três colunas de três. Três: três vezes três, nove caixas. Quatro: nove é menos que quinze; peço o resto ao fornecedor. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha um usou, sem dizer, que a prateleira tem uma caixa de fundo. Ela é funda: atrás de cada caixa da frente há outra, e a vista de frente esconde essa fileira. [confident, clear, unhurried voice] São duas fileiras de nove: dezoito caixas. Dá para atender o cliente sem pedir nada, e ainda sobram três. [pleased, lively voice] O André reescreveu a linha um: de frente, vejo as alturas; a profundidade eu confiro de lado ou de cima. [upbeat, encouraging voice] Diga em voz alta como conferir, sem tirar nada da prateleira, se há caixas atrás das que você vê. [short pause] Quando terminar, clique em Concluir aula.
```
