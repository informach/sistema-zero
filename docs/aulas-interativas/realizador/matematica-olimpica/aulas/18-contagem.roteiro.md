# Aula 18 · Listar, separar e contar pelo complementar

**Objetivo observável:** Contar os pares de uma tabela pela multiplicação, tirar só os pares proibidos (cada um uma vez), comparar a contagem pelo complementar com a lista e justificar por que linhas vezes colunas conta cada par uma vez.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-18.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Todos os pares, menos os proibidos

**Clipe:** `video-18-ideia`

**Na tela:** No "O André monta o mostruário de tintas da loja: seis cores e quatro acabamentos: fosco, acetinado, semibrilho e brilho.", loja de materiais; André diante da prateleira vazia com seis amostras de cor e quatro etiquetas de acabamento. Helena à esquerda. No "Uma tabela organiza: uma linha por cor, uma coluna por acabamento.", a tabela 6 por 4 se monta: linhas com as cores, colunas com os acabamentos; cada casa acende quando o par é feito. No "Quantas casas tem a tabela toda, e o que fazer com a do amarelo em brilho?", pausa de 3 s: a tabela cheia parada; a casa do amarelo em brilho com um cadeado. No "Seis vezes quatro, vinte e quatro casas.", embaixo: 6 · 4 = 24; a casa do cadeado fica cinza; 24 − 1 = 23. No "Em geral: com a opções de um lado e b do outro, são a vezes b pares; os que valem são a vezes b menos os proibidos.", embaixo da tabela: válidos = a · b − proibidos; sob a, “linhas”; sob b, “colunas”. No "Por que vale: cada par aparece numa casa só da tabela, então a vezes b não esquece nem repete nenhum.", cada casa ganha um ponto, um por par; ao lado, a condição “cada proibido sai uma vez”. No "Uma decisão da Débora: ela marca reuniões com clientes de segunda a sexta, de manhã, à tarde ou à noite.", o quadro de decisão aparece com as três áreas fixas; em Situação: “5 dias × 3 turnos; sexta à noite e segunda de manhã não podem”. No "Três caminhos: contar todas as combinações e tirar as duas que não podem; tirar a sexta inteira; ou marcar quando o chefe preferir.", pausa de 3 s: em Caminhos: “Todas, 5 × 3, menos as 2”; “Tirar a sexta inteira: 4 × 3”; “Quando o chefe preferir”. No "O primeiro: quinze menos duas, treze combinações.", o primeiro caminho ganha contorno; em Razão: “cada combinação aparece uma vez em 5 × 3; só as 2 que não podem saem”. No "Refaça a conta em voz alta se a quarta-feira à noite também não puder.", pausa de 3 s: o quadro de decisão completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André monta o mostruário de tintas da loja: seis cores e quatro acabamentos: fosco, acetinado, semibrilho e brilho. Mas a fábrica não faz o amarelo em brilho. Quantas latas diferentes vão para a prateleira? [engaging, energetic, conversational voice] Uma tabela organiza: uma linha por cor, uma coluna por acabamento. Cada cor vai com cada acabamento, então cada linha tem quatro casas. [curious] Quantas casas tem a tabela toda, e o que fazer com a do amarelo em brilho? [short pause] [pleased, lively voice] Seis vezes quatro, vinte e quatro casas. Só a do cadeado sai: vinte e três latas. [confident, clear, unhurried voice] Em geral: com a opções de um lado e b do outro, são a vezes b pares; os que valem são a vezes b menos os proibidos. Contar o que falta e tirar é contar pelo complementar. [thoughtful] Por que vale: cada par aparece numa casa só da tabela, então a vezes b não esquece nem repete nenhum. A condição é tirar cada proibido uma vez só. [engaging, energetic, conversational voice] Uma decisão da Débora: ela marca reuniões com clientes de segunda a sexta, de manhã, à tarde ou à noite. Mas sexta à noite e segunda de manhã não podem. [curious] Três caminhos: contar todas as combinações e tirar as duas que não podem; tirar a sexta inteira; ou marcar quando o chefe preferir. Qual responde quantas combinações de dia e turno ela tem? [short pause] [pleased, lively voice] O primeiro: quinze menos duas, treze combinações. Tirar a sexta inteira jogaria fora a sexta de manhã e a sexta à tarde, que podem. [upbeat, encouraging voice] Refaça a conta em voz alta se a quarta-feira à noite também não puder. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar e riscar ou multiplicar e tirar

**Clipe:** `video-18-ideia-1`

**Na tela:** No "Na mesa de estudo, o André prepara a tabela de brocas da loja: cinco tamanhos de broca e cinco materiais, como madeira, tijolo e azulejo.", mesa de estudo; André com um jogo de brocas e o caderno quadriculado; Débora com o notebook. Helena à esquerda. No "A Débora lista, como faz na planilha: escreve as vinte e cinco combinações, uma por linha, e risca as três que não servem.", na metade esquerda, o método da Débora: uma lista comprida de 25 linhas, três riscadas; embaixo, “22”. No "O André multiplica e tira: cinco vezes cinco, vinte e cinco, menos três.", na metade direita, na mesma altura: a tabela 5 por 5 com três cadeados; 5 · 5 − 3 = 22. No "E se chegar mais um tamanho de broca, que serve em todos os materiais?", pausa de 3 s: as duas metades paradas; uma broca nova aparece acima das duas. No "A lista ganha mais cinco linhas para escrever.", na esquerda, cinco linhas novas no fim da lista; na direita, uma linha nova na tabela, 6 · 5 − 3 = 27. No "A lista mostra cada combinação e ajuda a achar as proibidas; a multiplicação conta sem escrever tudo, com qualquer tamanho de tabela.", embaixo da esquerda, “mostra cada uma”; embaixo da direita, “qualquer tamanho; saber quais saem”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”. No "São três símbolos e seis molduras, e uma casa tem cadeado.", visual do jogo: a tabela vazia com três símbolos nas linhas, seis molduras nas colunas e o cadeado numa casa. No "Antes de montar, aposte: três símbolos, seis molduras e um par proibido.", pausa de 3 s: nenhuma casa feita.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, o André prepara a tabela de brocas da loja: cinco tamanhos de broca e cinco materiais, como madeira, tijolo e azulejo. Três combinações não servem. [engaging, energetic, conversational voice] A Débora lista, como faz na planilha: escreve as vinte e cinco combinações, uma por linha, e risca as três que não servem. Ficam vinte e duas. O André multiplica e tira: cinco vezes cinco, vinte e cinco, menos três. Também vinte e duas. [curious] E se chegar mais um tamanho de broca, que serve em todos os materiais? O que acontece com cada método? [short pause] [reassuring, encouraging voice] A lista ganha mais cinco linhas para escrever. Na tabela, uma linha a mais traz uma linha inteira de pares: seis vezes cinco menos três, vinte e sete. [pleased, lively voice] A lista mostra cada combinação e ajuda a achar as proibidas; a multiplicação conta sem escrever tudo, com qualquer tamanho de tabela. A tabela conta linhas vezes colunas, não linhas mais colunas. Ela vale quando se sabe exatamente quais pares saem. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os pares, tirar o proibido, contar. [engaging, energetic, conversational voice] São três símbolos e seis molduras, e uma casa tem cadeado. [curious] Antes de montar, aposte: três símbolos, seis molduras e um par proibido. Passa de quinze pares? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Toque num símbolo para testar cada moldura. A casa do cadeado é proibida. Rever: “No vídeo: cada par aparece numa casa só da tabela.”
2. **Agora outro caso:** Agora 5 símbolos e 3 molduras. Um par é proibido. Faça a tabela. Rever: “No vídeo: a tabela conta linhas vezes colunas, não linhas mais colunas.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o par tirado duas vezes

**Clipe:** `video-18-conferir`

**Na tela:** No "A Débora monta o catálogo de uniformes de um cliente do escritório: seis camisas e cinco calças.", escritório; Débora com o catálogo aberto no monitor; André ao lado, com amostras de tecido. Helena à esquerda. No "Duas regras, três pares proibidos: é só tirar os três.", Débora fala, contando nos dedos; nada mais se mexe. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “6 camisas, 5 calças, 2 regras.” 2. “Todas menos as proibidas.” 3. “30 − 1 − 2 = 27.” 4. “27 no catálogo.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", a linha 3 ganha contorno; ao lado, a tabela 6 por 5 com cadeados na casa vermelha × bege (marcada pelas duas regras) e na preta × bege. No "Com duas regras, conte as casas proibidas na tabela, não as proibições: o par proibido pelas duas sai uma vez só.", embaixo das linhas: “tirar casas proibidas, cada uma uma vez”. No "A Débora reescreveu a linha três: trinta menos duas casas proibidas, vinte e oito combinações.", Débora risca a linha 3 e escreve “30 − 2 casas = 28.”; André confere na tabela. No "Refaça a conta em voz alta se a regra da calça bege valesse também para a camisa azul.", pausa de 3 s: a solução reescrita parada, com a tabela ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora monta o catálogo de uniformes de um cliente do escritório: seis camisas e cinco calças. Duas regras: a camisa vermelha não vai com a calça bege, e a calça bege não vai com camisas escuras, a vermelha e a preta. [confident, clear, unhurried voice] Duas regras, três pares proibidos: é só tirar os três. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: dados, seis camisas, cinco calças, as duas regras. Dois: método, todas as combinações menos as proibidas. Três: conta, trinta menos um, pela primeira regra, menos dois, pela segunda: vinte e sete. Quatro: vinte e sete combinações no catálogo. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha três. A camisa vermelha com a calça bege é proibida pelas duas regras, e saiu duas vezes. Na tabela, as casas proibidas são só duas: vermelha com bege e preta com bege. [confident, clear, unhurried voice] Com duas regras, conte as casas proibidas na tabela, não as proibições: o par proibido pelas duas sai uma vez só. [pleased, lively voice] A Débora reescreveu a linha três: trinta menos duas casas proibidas, vinte e oito combinações. [upbeat, encouraging voice] Refaça a conta em voz alta se a regra da calça bege valesse também para a camisa azul. [short pause] Quando terminar, clique em Concluir aula.
```
