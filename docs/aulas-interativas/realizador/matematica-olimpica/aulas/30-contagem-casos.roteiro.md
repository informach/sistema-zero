# Aula 30 · Contagem em etapas e por casos

**Objetivo observável:** Contar combinações numa tabela de linhas e colunas pelo princípio multiplicativo, contar pelo complementar tirando só os pares proibidos e reconhecer quando o produto em etapas conta cada caso duas vezes, como na dupla em que a ordem não importa.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-30.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Cada cor com cada acabamento

**Clipe:** `video-30-ideia`

**Na tela:** No "Na loja, o André monta o mostruário de uma tinta que sai em sete cores e três acabamentos: fosco, acetinado e brilho.", loja de materiais; André diante da prateleira vazia do mostruário, com o catálogo da tinta: sete cores e três acabamentos. Helena à esquerda. No "Quantas latas diferentes o mostruário precisa ter?", pausa de 3 s: a prateleira vazia; um ponto de interrogação sobre ela. No "Ele faz uma tabela: uma linha por cor, uma coluna por acabamento.", a tabela aparece: sete linhas com as cores, três colunas, “fosco”, “acetinado”, “brilho”; as casas se acendem linha a linha. No "Se faz tempo que você não pensa assim: multiplicar é contar linhas iguais.", ao lado da tabela: 7 · 3 = 21, com as sete linhas contornadas. No "Na notação: se a primeira escolha tem a opções e cada uma combina com as mesmas b opções da segunda, o total é a vezes b.", embaixo: total = a · b; sob a, “opções da 1ª escolha”; sob b, “opções da 2ª, para cada uma”. No "Por que vale: cada casa da tabela é uma combinação, e nenhuma se repete nem fica de fora.", uma casa acende de cada vez, sem repetir; embaixo, a condição: “toda cor em todo acabamento”. No "No quadro, uma decisão da Débora: ela compara planos de celular de três operadoras, e cada operadora tem quatro planos de dados.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “3 operadoras, 4 planos em cada. Quantas escolhas?”. No "Três caminhos: três linhas de quatro, três vezes quatro; somar, três mais quatro; ou escolher logo o mais barato.", na área Caminhos, três cartões: “3 linhas de 4”, “3 + 4”, “O mais barato”. No "Quantas escolhas a Débora tem, e qual caminho garante isso?", pausa de 3 s: a área Razão vazia, tracejada. No "Doze: cada operadora abre quatro planos, sem repetir.", na área Razão: “3 linhas de 4: 12 escolhas”; o cartão “3 + 4” ganha “soma coisas diferentes”. No "Diga em voz alta quantas latas o mostruário teria se a tinta ganhasse mais um acabamento.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a tabela das tintas ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André monta o mostruário de uma tinta que sai em sete cores e três acabamentos: fosco, acetinado e brilho. [curious] Quantas latas diferentes o mostruário precisa ter? [short pause] [engaging, energetic, conversational voice] Ele faz uma tabela: uma linha por cor, uma coluna por acabamento. Cada casa é uma lata, com uma cor e um acabamento. [confident, clear, unhurried voice] Se faz tempo que você não pensa assim: multiplicar é contar linhas iguais. Sete linhas de três casas: sete vezes três, vinte e uma latas. Na notação: se a primeira escolha tem a opções e cada uma combina com as mesmas b opções da segunda, o total é a vezes b. [thoughtful] Por que vale: cada casa da tabela é uma combinação, e nenhuma se repete nem fica de fora. A condição: toda cor existe nos três acabamentos. No quadro, uma decisão da Débora: ela compara planos de celular de três operadoras, e cada operadora tem quatro planos de dados. [engaging, energetic, conversational voice] Três caminhos: três linhas de quatro, três vezes quatro; somar, três mais quatro; ou escolher logo o mais barato. [curious] Quantas escolhas a Débora tem, e qual caminho garante isso? [short pause] [pleased, lively voice] Doze: cada operadora abre quatro planos, sem repetir. Três mais quatro soma operadoras e planos, coisas diferentes; o mais barato responde a outra pergunta. [upbeat, encouraging voice] Diga em voz alta quantas latas o mostruário teria se a tinta ganhasse mais um acabamento. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Contar o que pode ou tirar o que não pode

**Clipe:** `video-30-ideia-1`

**Na tela:** No "A Débora organiza o almoço de fim de ano do escritório: seis pratos e três sobremesas.", escritório da Débora; ela com o cardápio na tela: seis pratos, três sobremesas e duas combinações riscadas; André de pé ao lado. Helena à esquerda. No "O André conta linha por linha o que cada prato pode: três, três, três, três, dois e dois.", na metade esquerda, a tabela de seis linhas e três colunas com as duas casas proibidas em X; ao lado de cada linha, 3, 3, 3, 3, 2, 2 e a soma 16. No "A Débora conta a tabela toda e tira o que não pode: seis vezes três, dezoito, menos dois, dezesseis.", na metade direita, na mesma altura: 6 · 3 = 18 e 18 − 2 = 16, com as duas casas proibidas contornadas. No "E se fossem vinte pratos e dez sobremesas, com três combinações que a cozinha não serve?", pausa de 3 s: as duas metades paradas; embaixo, “20 pratos, 10 sobremesas, 3 proibidas?”. No "Linha por linha, o André somaria vinte linhas.", na esquerda, a coluna de somas se alonga para fora do quadro; na direita, 20 · 10 − 3 = 197. No "Linha por linha mostra cada caso e serve bem numa tabela pequena.", embaixo da esquerda, o rótulo “Mostra cada caso”; embaixo da direita, “Mais curto, tirando cada proibida uma vez”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Linhas e colunas”, “Contar”. No "São cinco símbolos e três molduras, e aqui todo par vale.", visual do jogo: a tabela vazia com cinco símbolos nas linhas, três molduras nas colunas e nenhum cadeado. No "Antes de tocar, aposte: o total de pares passa de dez?", pausa de 3 s: nenhuma casa é feita.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora organiza o almoço de fim de ano do escritório: seis pratos e três sobremesas. A cozinha não serve duas combinações: a feijoada com o pudim e o peixe com a mousse. [engaging, energetic, conversational voice] O André conta linha por linha o que cada prato pode: três, três, três, três, dois e dois. Somando, dezesseis. A Débora conta a tabela toda e tira o que não pode: seis vezes três, dezoito, menos dois, dezesseis. [curious] E se fossem vinte pratos e dez sobremesas, com três combinações que a cozinha não serve? [short pause] [reassuring, encouraging voice] Linha por linha, o André somaria vinte linhas. A Débora faz uma conta só: vinte vezes dez, duzentos, menos três, cento e noventa e sete. [pleased, lively voice] Linha por linha mostra cada caso e serve bem numa tabela pequena. Tirar o que não pode é mais curto quando as proibidas são poucas, com uma condição: cada combinação proibida está na tabela e é tirada uma vez só. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os pares, linhas e colunas, e contar. [engaging, energetic, conversational voice] São cinco símbolos e três molduras, e aqui todo par vale. [curious] Antes de tocar, aposte: o total de pares passa de dez? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Toque num símbolo para testar cada moldura. Aqui todo par vale. Rever: “No vídeo: cada casa da tabela é uma combinação, e nenhuma se repete nem fica de fora.”
2. **Agora outro caso:** Agora 5 símbolos e 4 molduras. Um par é proibido. Faça a tabela. Rever: “No vídeo: a Débora conta a tabela toda e tira o que não pode.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: as duplas do rodízio

**Clipe:** `video-30-conferir`

**Na tela:** No "No grupo de entregas do fim de semana, são cinco entregadores, e o André quer montar a escala com duplas diferentes, sem repetir dupla.", quarto e sala do André; ele com o celular, a escala do grupo de entregas aberta e cinco nomes desenhados como avatares; Débora sentada ao lado. Helena à esquerda. No "Cinco jeitos e depois quatro: vinte duplas, e monto a escala do mês.", André fala, com o celular na mão; nada mais se mexe. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “1º da dupla: 5 jeitos.” 2. “Parceiro: 4 jeitos.” 3. “5 · 4 = 20 duplas.” 4. “A escala tem 20 duplas diferentes.”. No "Pense na dupla do André com um colega: quantas vezes ela entra na conta?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A dupla do André com um colega aparece duas vezes: André e colega, e colega e André.", a linha 3 ganha contorno; ao lado, os pares “André, colega” e “colega, André” se sobrepõem e viram uma dupla só. No "O produto em etapas conta pares com ordem.", embaixo: “com ordem: 5 · 4 = 20”; “sem ordem: 20 ÷ 2 = 10”; a lista das dez duplas aparece. No "O André reescreveu a linha três: cinco vezes quatro conta cada dupla duas vezes; dividido por dois, dez duplas.", André risca a linha 3 e escreve “5 · 4 conta cada dupla duas vezes: 20 ÷ 2 = 10.”; Débora confere. No "Diga em voz alta como contar as duplas de seis entregadores, sem contar nenhuma duas vezes.", pausa de 3 s: a solução reescrita parada, com a lista das duplas embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grupo de entregas do fim de semana, são cinco entregadores, e o André quer montar a escala com duplas diferentes, sem repetir dupla. [confident, clear, unhurried voice] Cinco jeitos e depois quatro: vinte duplas, e monto a escala do mês. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: escolho o primeiro da dupla, cinco jeitos. Dois: escolho o parceiro, quatro jeitos. Três: cinco vezes quatro, vinte duplas. Quatro: a escala tem vinte duplas diferentes. [curious] Pense na dupla do André com um colega: quantas vezes ela entra na conta? Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A dupla do André com um colega aparece duas vezes: André e colega, e colega e André. A linha três contou cada dupla duas vezes, porque numa dupla a ordem não importa. [confident, clear, unhurried voice] O produto em etapas conta pares com ordem. Quando a ordem não importa, cada dupla aparece duas vezes: vinte dividido por dois, dez duplas. [pleased, lively voice] O André reescreveu a linha três: cinco vezes quatro conta cada dupla duas vezes; dividido por dois, dez duplas. [upbeat, encouraging voice] Diga em voz alta como contar as duplas de seis entregadores, sem contar nenhuma duas vezes. [short pause] Quando terminar, clique em Concluir aula.
```
