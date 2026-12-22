# Aula 30 · Conjuntos que se sobrepõem

**Objetivo observável:** Separar dois grupos que se sobrepõem em só A, os dois e só B, escrever n de A união B como n de A mais n de B menos n de A interseção B, justificar por que o meio sai uma vez e reconhecer quando a fórmula não se aplica: dados já exclusivos e um grupo dentro do outro.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-30.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A lista que não fechava com a soma

**Clipe:** `video-30-ideia`

**Na tela:** No "O grêmio fez uma pesquisa: vinte e oito estudantes vão à oficina de robótica, vinte e dois ao clube de leitura, e nove vão aos dois.", sala da 2ª série; Dedé e Debinha de uniforme diante do notebook com a planilha do grêmio: robótica 28, leitura 22, os dois 9. Helena à esquerda. No "Vinte e oito mais vinte e dois: cinquenta estudantes no total.", Dedé fala, apontando na planilha a soma 28 + 22 = 50; nada mais se mexe. No "A Debinha contou a lista de nomes sem repetir e achou quarenta e um.", ao lado da soma, a lista de nomes; a contagem da lista para em 41. No "De onde vem a diferença de nove?", pausa de 3 s: o 50 e o 41 lado a lado; a diferença 9 pulsa. No "Escreva n de A para quantos estão em A, n de B para quantos estão em B, e A interseção B para quem está nos dois.", dois aros que se cruzam, A robótica e B leitura; embaixo, n(A), n(B) e A ∩ B, cada símbolo com o nome escrito: “quantos em A”, “quantos em B”, “nos dois”. No "Quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez.", o 9 do meio acende duas vezes, uma em cada aro; as regiões só A, 19, e só B, 13, acendem uma vez. No "Então n de A união B é igual a n de A mais n de B menos n de A interseção B, para quaisquer dois grupos finitos.", embaixo dos aros: n(A ∪ B) = n(A) + n(B) − n(A ∩ B); 28 + 22 − 9 = 41 com um visto. No "Agora a afirmação no quadro: a fórmula vale com qualquer dado da pesquisa.", quadro de fronteira: em Afirmação, “A fórmula vale com qualquer dado”; em Casos, o caso dos totais com um visto e o caso 19, 13 e 9 com 19 + 13 − 9 = 23 riscado ao lado de 41. No "A condição que a salva: n de A e n de B são os totais de cada grupo, com o meio dentro.", em Condição: “n(A) e n(B) são os totais, com o meio dentro”; ao lado, 19 + 9 + 13 = 41. No "Explique em voz alta, como se fosse para o Dedé, por que o menos nove aparece na conta.", pausa de 3 s: volta à cena com os aros, a notação e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio fez uma pesquisa: vinte e oito estudantes vão à oficina de robótica, vinte e dois ao clube de leitura, e nove vão aos dois. [confident, clear, unhurried voice] Vinte e oito mais vinte e dois: cinquenta estudantes no total. [engaging, energetic, conversational voice] A Debinha contou a lista de nomes sem repetir e achou quarenta e um. [curious] De onde vem a diferença de nove? [short pause] [confident, clear, unhurried voice] Escreva n de A para quantos estão em A, n de B para quantos estão em B, e A interseção B para quem está nos dois. [pleased, lively voice] Quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez. Quem está só em A aparece uma vez, e quem está só em B também. [confident, clear, unhurried voice] Então n de A união B é igual a n de A mais n de B menos n de A interseção B, para quaisquer dois grupos finitos. [thoughtful] Agora a afirmação no quadro: a fórmula vale com qualquer dado da pesquisa. Num caso com os totais, ela confirma. Mas se a planilha já disser só robótica dezenove, só leitura treze e os dois nove, a fórmula dá vinte e três, e a lista tem quarenta e um. [pleased, lively voice] A condição que a salva: n de A e n de B são os totais de cada grupo, com o meio dentro. Com grupos exclusivos, só se soma. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que o menos nove aparece na conta. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Dois jeitos de contar o simulado

**Clipe:** `video-30-aplicar`

**Na tela:** No "No simulado do Enem, sessenta e um estudantes acertaram a questão de geometria, cinquenta e quatro a de estatística, e quarenta e seis acertaram as duas.", bancada de projeto; Dedé e Debinha com o resultado do simulado na tela do notebook: geometria 61, estatística 54, as duas 46. Helena à esquerda. No "O Dedé desenhou os dois aros: pôs os quarenta e seis no meio, quinze só em geometria e oito só em estatística, e somou as três regiões.", na metade esquerda, os aros do Dedé se preenchem: 46 no meio, 15 só G, 8 só E; embaixo, a soma das três regiões. No "A Debinha usou a fórmula: sessenta e um mais cinquenta e quatro menos quarenta e seis.", na metade direita, na mesma altura, n(G) + n(E) − n(G ∩ E) com 61 + 54 − 46. No "As duas dão sessenta e nove.", pausa de 3 s: o 69 aparece embaixo das duas metades; elas ficam paradas, lado a lado. No "Os aros mostram cada região e quem acertou só uma.", embaixo dos aros, o rótulo “Cada região”; embaixo da fórmula, “Qualquer número”; as três letras da fórmula acendem: n(G), n(E) e o meio. No "E se todo mundo que acertou estatística também acertou geometria?", o Zappy aparece ao lado dos aros do Dedé, com o aro de estatística deslizando para dentro do de geometria. No "Boa pergunta, Zappy!", o aro E dentro do aro G; a fórmula com n(G ∩ E) = n(E) e o total igual a n(G). No "Agora é a sua vez, com os aros.", fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”. No "Quarenta e sete usam A, trinta e nove usam B e catorze usam os dois.", visual do jogo: os dois aros vazios e o cartão “14 usam A e B” fora deles; 47 e 39 escritos sobre os aros. No "Antes de contar, aposte: quem usa pelo menos um, o total é quarenta e sete mais trinta e nove?", pausa de 3 s: nenhum número entra nos aros.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No simulado do Enem, sessenta e um estudantes acertaram a questão de geometria, cinquenta e quatro a de estatística, e quarenta e seis acertaram as duas. [engaging, energetic, conversational voice] O Dedé desenhou os dois aros: pôs os quarenta e seis no meio, quinze só em geometria e oito só em estatística, e somou as três regiões. A Debinha usou a fórmula: sessenta e um mais cinquenta e quatro menos quarenta e seis. [curious] As duas dão sessenta e nove. O que cada uma mostra que a outra não mostra? [short pause] [pleased, lively voice] Os aros mostram cada região e quem acertou só uma. A fórmula é curta, serve para qualquer número e mostra de que o total depende: dos dois grupos e do meio. Mas a fórmula pede os totais de cada grupo, com o meio dentro. [curious] E se todo mundo que acertou estatística também acertou geometria? [thoughtful] Boa pergunta, Zappy! Aí o meio é o grupo inteiro de estatística, e o total fica do tamanho do grupo de geometria. A fórmula continua valendo, com o meio igual a n de B. [upbeat, encouraging voice] Agora é a sua vez, com os aros. O plano tem três passos: os dois juntos, só A e só B, e todos. [engaging, energetic, conversational voice] Quarenta e sete usam A, trinta e nove usam B e catorze usam os dois. [curious] Antes de contar, aposte: quem usa pelo menos um, o total é quarenta e sete mais trinta e nove? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** 47 usam A, 39 usam B e 14 usam os dois. Onde ficam os 14? Toque na região. Rever: “No vídeo: quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez.”
2. **Agora outro caso:** Agora: 85 usam A, 72 usam B e 38 usam os dois. Quantos usam pelo menos um? Rever: “No vídeo: a fórmula pede os totais de cada grupo, com o meio dentro.”

**Verificação da apostila:** 13 pessoas usam A, 11 usam B e 3 usam ambos. Quantas usam pelo menos um? Referência para quem acompanha: Some e retire a interseção: 13+11−3=21.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
