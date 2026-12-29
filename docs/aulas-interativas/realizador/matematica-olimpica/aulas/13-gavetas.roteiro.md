# Aula 13 · Garantir exige olhar o pior caso

**Objetivo observável:** Montar o pior caso de uma distribuição (o máximo de peças sem chegar à meta em nenhuma caixa), escrever a quantidade que garante como n vezes k menos um, mais um, e justificar por que uma situação de sorte não prova garantia.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-13.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Sorte não é garantia

**Clipe:** `video-13-ideia`

**Na tela:** No "O André separa tampas de lata de tinta no estoque da loja.", loja de materiais; André no balcão com uma caixa de papelão fechada e um furo por onde passa a mão. Helena à esquerda. No "Um cliente quer quatro tampas da mesma cor, e ele vai tirar sem olhar.", ao lado da caixa, três rótulos de cor: branca, cinza e azul; embaixo, “quero 4 iguais”. No "Tirei quatro tampas da mesma cor de primeira. Quatro já bastam, então?", o Zappy entra voando pelo lado do balcão, longe da caixa, e pousa numa prateleira. No "Boa tentativa, Zappy.", quatro tampas brancas aparecem com o rótulo “uma vez”; ao lado, um ponto de interrogação sobre “sempre?”. No "O pior caso é o sorteio mais teimoso: ele espalha as tampas sem deixar nenhuma cor chegar a quatro.", três colunas, uma por cor; as tampas entram uma de cada vez, em rodízio, até três em cada; contador “9”. No "E a próxima tampa, o que ela faz?", pausa de 3 s: as três colunas cheias até três, paradas; uma tampa solta acima delas. No "Qualquer cor que ela tenha, completa quatro.", a tampa cai na coluna cinza, que acende com “4”; o contador passa a “10”. No "Em geral, com n caixas e a meta k: o pior caso põe k menos um em cada caixa, n vezes k menos um; mais um garante.", embaixo das colunas: n · (k − 1) + 1; sob n, “caixas”; sob k, “a meta”; sob o + 1, “a que garante”. No "Por que vale: se nenhuma caixa chegasse à meta, cada uma teria no máximo k menos um, e o total não passaria do pior caso.", a desigualdade “total ≤ n · (k − 1)” aparece riscada quando o total é n · (k − 1) + 1; ao lado, “pelo menos k”. No "Na portaria do prédio do escritório, os visitantes chegam de quatro empresas, e a recepção quer garantir dois visitantes da mesma empresa para dividir um táxi.", o quadro de decisão aparece com as três áreas fixas; em Situação: “visitantes de 4 empresas; garantir 2 da mesma”. No "Três caminhos: esperar dois visitantes, porque podem ser da mesma empresa; pensar no pior caso, um de cada empresa, e mais um; ou perguntar qual empresa manda mais gente.", pausa de 3 s: em Caminhos: “Dois: podem ser da mesma”; “Pior caso: 1 de cada, e mais 1”; “Ver qual empresa manda mais”. No "O do pior caso.", o segundo caminho ganha contorno; em Razão: “com 4, pode ser 1 de cada; o 5º repete”. O primeiro caminho fica com a etiqueta “só com sorte”. No "Identifique o que muda se forem seis empresas.", pausa de 3 s: o quadro de decisão completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André separa tampas de lata de tinta no estoque da loja. Numa caixa fechada há tampas de três cores misturadas: branca, cinza e azul. [thoughtful] Um cliente quer quatro tampas da mesma cor, e ele vai tirar sem olhar. Quantas precisa tirar para ter certeza? [curious] Tirei quatro tampas da mesma cor de primeira. Quatro já bastam, então? [reassuring, encouraging voice] Boa tentativa, Zappy. A sorte mostra que é possível; garantir é dar certo até no pior caso. [engaging, energetic, conversational voice] O pior caso é o sorteio mais teimoso: ele espalha as tampas sem deixar nenhuma cor chegar a quatro. Cabem três de cada cor, nove tampas, e ainda nenhuma cor tem quatro. [curious] E a próxima tampa, o que ela faz? [short pause] [pleased, lively voice] Qualquer cor que ela tenha, completa quatro. Dez tampas garantem. [confident, clear, unhurried voice] Em geral, com n caixas e a meta k: o pior caso põe k menos um em cada caixa, n vezes k menos um; mais um garante. [thoughtful] Por que vale: se nenhuma caixa chegasse à meta, cada uma teria no máximo k menos um, e o total não passaria do pior caso. Garante pelo menos k, não exatamente k. [engaging, energetic, conversational voice] Na portaria do prédio do escritório, os visitantes chegam de quatro empresas, e a recepção quer garantir dois visitantes da mesma empresa para dividir um táxi. [curious] Três caminhos: esperar dois visitantes, porque podem ser da mesma empresa; pensar no pior caso, um de cada empresa, e mais um; ou perguntar qual empresa manda mais gente. Qual responde? [short pause] [pleased, lively voice] O do pior caso. Com quatro, ainda pode ser um de cada empresa; o quinto repete uma delas. Dois visitantes só dão certo com sorte. [upbeat, encouraging voice] Identifique o que muda se forem seis empresas. [short pause] Procure o último caso sem garantia.
```

## Parte 2 · Mais caixas, a mesma meta

**Clipe:** `video-13-ideia-1`

**Na tela:** No "No escritório, a Débora confere notas fiscais de oito fornecedores, misturadas numa pasta.", escritório de contabilidade; Débora à mesa com uma pasta grossa; André em pé ao lado. Helena à esquerda. No "A auditoria pede três notas do mesmo fornecedor, tiradas sem escolher.", na tela da Débora: “8 fornecedores; garantir 3 do mesmo”. No "O André desenha oito colunas e distribui duas notas em cada, sem chegar a três: dezesseis notas.", na metade esquerda, o método do André: oito colunas com duas marcas cada, contador 16, e a 17ª marca acesa numa coluna. No "A Débora não desenha.", na metade direita, na mesma altura: 8 · (3 − 1) + 1 = 17, com “caixas = fornecedores” embaixo. No "E se a pasta tivesse notas de trinta fornecedores?", pausa de 3 s: as duas metades paradas; o 8 pisca e vira 30. No "O desenho funciona, mas trinta colunas cansam e convidam ao erro.", na esquerda, as colunas ficam pequenas demais, com reticências; na direita, 30 · 2 + 1 = 61. No "O desenho mostra por que o pior caso é aquele; a conta generaliza para qualquer número de caixas.", embaixo da esquerda, “mostra o porquê”; embaixo da direita, “vale para qualquer n e k”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 2 em cada”, “Mais uma”, “Contar”. No "São três caixas e um montinho de nove peças.", visual do jogo: três caixas abertas e as peças no montinho, aparecendo quando nomeadas. No "Antes de pôr a primeira peça, aposte: com três caixas, bastam quatro peças para garantir três numa caixa?", pausa de 3 s: nenhuma peça entra nas caixas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora confere notas fiscais de oito fornecedores, misturadas numa pasta. O André passou para buscá-la depois do trabalho. [engaging, energetic, conversational voice] A auditoria pede três notas do mesmo fornecedor, tiradas sem escolher. Quantas notas ela precisa separar para garantir? O André desenha oito colunas e distribui duas notas em cada, sem chegar a três: dezesseis notas. A seguinte completa três numa coluna: dezessete. A Débora não desenha. Oito caixas, meta três: oito vezes dois, mais um. Também dá dezessete. [curious] E se a pasta tivesse notas de trinta fornecedores? Qual dos dois métodos você usaria? [short pause] [reassuring, encouraging voice] O desenho funciona, mas trinta colunas cansam e convidam ao erro. A conta da Débora chega na hora: trinta vezes dois, mais um, sessenta e um. [pleased, lively voice] O desenho mostra por que o pior caso é aquele; a conta generaliza para qualquer número de caixas. O pior caso espalha o máximo, sem chegar à meta em nenhuma caixa. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: pior caso, duas em cada caixa; mais uma; contar. [engaging, energetic, conversational voice] São três caixas e um montinho de nove peças. [curious] Antes de pôr a primeira peça, aposte: com três caixas, bastam quatro peças para garantir três numa caixa? [short pause] [upbeat, encouraging voice] Faça o teste e confira.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Quantas peças garantem 3 numa caixa, com 3 caixas? Monte o pior caso: 2 em cada. Rever: “No vídeo: garantir é dar certo até no pior caso.”
2. **Agora outro caso:** Agora 6 caixas e a mesma meta, 3 numa. Monte o pior caso, uma peça por vez. Rever: “No vídeo: o pior caso espalha o máximo, sem chegar à meta em nenhuma caixa.”

**Verificação da apostila:** Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas? Referência para quem acompanha: Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o parafuso que faltava

**Clipe:** `video-13-conferir`

**Na tela:** No "Na loja, uma caixa fechada tem parafusos de três tamanhos: muitos pequenos, muitos médios e um só grande.", loja de materiais; André com a caixa de parafusos no balcão; Débora encostada no balcão. Helena à esquerda. No "O André escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “3 tamanhos, meta 3.” 2. “Pior caso: 2 de cada.” 3. “3 · 2 + 1 = 7.” 4. “Com 6, posso não ter 3 iguais: o menor é 7.”. No "Procure a linha que não se sustenta nesta caixa.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha dois supõe dois parafusos grandes, mas só existe um.", ao lado, três colunas: pequenos 2, médios 2, grande 1 (com “só existe 1”); a linha 2 ganha contorno; embaixo, “6 → 1 grande + 5 → um tamanho com 3”. No "A conta n vezes k menos um, mais um, vale quando cada caixa pode receber k menos um.", embaixo das linhas: “n · (k − 1) + 1 vale se cada tipo tem pelo menos k − 1”. No "O André reescreveu a linha dois e a quatro: pior caso, dois, dois e um; o menor número que garante é seis.", André risca as linhas 2 e 4 e escreve “Pior caso: 2, 2 e 1.” e “O menor que garante é 6.”; Débora confere. No "Pense no seguinte: se a caixa tivesse dois parafusos grandes, quantos garantiriam três iguais?", pausa de 3 s: a solução reescrita parada, com as colunas ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, uma caixa fechada tem parafusos de três tamanhos: muitos pequenos, muitos médios e um só grande. Um cliente quer três do mesmo tamanho, tirados sem olhar. [engaging, energetic, conversational voice] O André escreveu em linhas. Um: três tamanhos, meta três. Dois: pior caso, dois de cada tamanho. Três: três vezes dois, mais um, sete. Quatro: com seis, ainda posso não ter três iguais; então o menor número que garante é sete. [curious] Procure a linha que não se sustenta nesta caixa. [short pause] [reassuring, encouraging voice] A linha dois supõe dois parafusos grandes, mas só existe um. O pior caso de verdade é dois pequenos, dois médios e o único grande: cinco. Com seis, sobram cinco entre pequenos e médios, e um deles chega a três. [confident, clear, unhurried voice] A conta n vezes k menos um, mais um, vale quando cada caixa pode receber k menos um. O pior caso só põe numa caixa o que existe dela. [pleased, lively voice] O André reescreveu a linha dois e a quatro: pior caso, dois, dois e um; o menor número que garante é seis. [upbeat, encouraging voice] Pense no seguinte: se a caixa tivesse dois parafusos grandes, quantos garantiriam três iguais? [short pause] Que detalhe decidiu o caso?
```
