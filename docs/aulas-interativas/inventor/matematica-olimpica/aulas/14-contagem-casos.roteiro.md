# Aula 14 · Contagem em etapas e por casos

**Objetivo observável:** Contar todos os pares de duas listas como as casas de uma tabela, linhas vezes colunas, tirar só o par proibido e explicar por que a tabela não repete nem esquece nenhum par.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-14.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Uniformes numa tabela

**Clipe:** `video-14-ideia`

**Na tela:** No "O time de vôlei da Debinha tem três camisetas, rosa, branca e azul, e quatro shorts de cores diferentes.", quadra da escola; Debinha de roupa de time ao lado de um cabideiro com 3 camisetas e 4 shorts. Helena à esquerda. No "Só que o regulamento proíbe uma combinação: a camiseta azul com o short azul, porque é o uniforme do outro time.", a camiseta azul e o short azul lado a lado com um cadeado entre eles. No "Quantos uniformes diferentes o time pode usar?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação pulsa. No "Monte uma tabela: as camisetas nas linhas, os shorts nas colunas.", uma tabela com 3 linhas (as camisetas) e 4 colunas (os shorts); as casas se acendem uma linha de cada vez. No "Cada camiseta vai com quatro shorts, e são três camisetas: três vezes quatro, doze casas.", cada linha ganha o rótulo 4; ao lado, 3 × 4 = 12, com “linhas” embaixo do 3 e “colunas” embaixo do 4. No "Conte todos os pares numa tabela e depois tire o proibido: ele é uma casa só, a do cadeado.", a casa camiseta azul com short azul ganha o cadeado e fica cinza; 12 − 1 = 11 aparece embaixo. No "A tabela também é uma prova: cada uniforme tem uma casa só, então nenhum é contado duas vezes, e nenhum fica de fora.", Helena de volta; atrás dela, a tabela inteira com o cadeado. No "Aponte na tela a linha da camiseta rosa e conte em voz alta quantos uniformes ela faz.", pausa de 3 s: a tabela parada, com o cadeado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O time de vôlei da Debinha tem três camisetas, rosa, branca e azul, e quatro shorts de cores diferentes. [engaging, energetic, conversational voice] Só que o regulamento proíbe uma combinação: a camiseta azul com o short azul, porque é o uniforme do outro time. [curious] Quantos uniformes diferentes o time pode usar? [short pause] [confident, clear, unhurried voice] Monte uma tabela: as camisetas nas linhas, os shorts nas colunas. Cada casa é o encontro de uma camiseta com um short, ou seja, um uniforme. Cada camiseta vai com quatro shorts, e são três camisetas: três vezes quatro, doze casas. O vezes aqui quer dizer três linhas de quatro. [pleased, lively voice] Conte todos os pares numa tabela e depois tire o proibido: ele é uma casa só, a do cadeado. Tirando ela, sobram onze uniformes. [engaging, energetic, conversational voice] A tabela também é uma prova: cada uniforme tem uma casa só, então nenhum é contado duas vezes, e nenhum fica de fora. [upbeat, encouraging voice] Aponte na tela a linha da camiseta rosa e conte em voz alta quantos uniformes ela faz. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A lista e a tabela

**Clipe:** `video-14-ideia-1`

**Na tela:** No "Na lanchonete da escola, o combo é um sanduíche com um suco.", lanchonete da escola; Dedé e Debinha de uniforme diante do cardápio de combos, 6 sanduíches numa coluna e 3 sucos na outra; um cadeado no par cachorro-quente e uva. Helena à esquerda. No "A Debinha foi listando os combos um por um numa folha, e a lista foi ficando comprida.", na metade esquerda, a folha da Debinha: os combos aparecem um por linha, em ordem bagunçada; dois parecem iguais e piscam. No "O Dedé fez a tabela: seis linhas de três casas, dezoito combos, e tirou a casa do cadeado.", na metade direita, na mesma altura, a tabela do Dedé, 6 linhas e 3 colunas; a casa do cadeado fica cinza; embaixo, 6 × 3 = 18 e 18 − 1 = 17. No "Qual das duas dá mais segurança de que nenhum combo foi esquecido nem repetido?", pausa de 3 s: as duas metades paradas. No "A tabela, porque cada combo tem uma casa só.", a lista da Debinha se reorganiza em grupos de três e se encaixa nas linhas da tabela do Dedé. No "E repare no proibido: só um par é proibido, então só uma casa sai da tabela, e não uma de cada linha.", o cadeado pulsa na única casa cinza; as outras linhas continuam inteiras. No "Agora é a sua vez, com símbolos e molduras.", fusão para o palco do jogo da aula 14; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”. No "São cinco símbolos e quatro molduras, e a casa do cadeado é proibida.", visual do jogo: a tabela vazia com a estrela, a lua, o coração, a gota e o raio nas linhas, as quatro molduras nas colunas e o cadeado numa casa. No "Antes de testar, aposte: dá mais de nove pares ou até nove?", pausa de 3 s: nenhuma casa se preenche.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na lanchonete da escola, o combo é um sanduíche com um suco. São seis sanduíches e três sucos, e o cachorro-quente com suco de uva saiu do cardápio. [engaging, energetic, conversational voice] A Debinha foi listando os combos um por um numa folha, e a lista foi ficando comprida. O Dedé fez a tabela: seis linhas de três casas, dezoito combos, e tirou a casa do cadeado. [curious] Qual das duas dá mais segurança de que nenhum combo foi esquecido nem repetido? [short pause] [pleased, lively voice] A tabela, porque cada combo tem uma casa só. A lista também funciona, mas precisa de uma ordem, um sanduíche de cada vez com os três sucos, e no fim ela vira a própria tabela. [thoughtful] E repare no proibido: só um par é proibido, então só uma casa sai da tabela, e não uma de cada linha. [upbeat, encouraging voice] Agora é a sua vez, com símbolos e molduras. O plano tem três passos: todos os pares, tirar o proibido e contar. [engaging, energetic, conversational voice] São cinco símbolos e quatro molduras, e a casa do cadeado é proibida. [curious] Antes de testar, aposte: dá mais de nove pares ou até nove? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Toque num símbolo para testar cada moldura. A casa do cadeado é proibida. Rever: “No vídeo: conte todos os pares numa tabela e depois tire o proibido.”
2. **Agora outro caso:** Agora outra tabela, também com um par proibido. Toque num símbolo para testar. Rever: “No vídeo: só um par é proibido, então só uma casa sai da tabela.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: somar não faz pares

**Clipe:** `video-14-conferir`

**Na tela:** No "No jogo do Dedé, o avatar escolhe um boné e uma jaqueta.", quarto do Dedé; no notebook, um avatar com 3 bonés de um lado e 4 jaquetas do outro; Debinha sentada ao lado. Helena à esquerda. No "Três bonés mais quatro jaquetas: sete visuais diferentes para o avatar!", Dedé fala, digitando no grupo da turma pelo celular; um balão sobre ele com 3 + 4 = 7; nada mais se mexe. No "O que a conta do Dedé está contando?", pausa de 3 s: nada se mexe. No "Três mais quatro conta as peças que ele desenhou, e não os visuais.", as 7 peças soltas aparecem enfileiradas; depois uma linha liga um boné a uma jaqueta e forma um avatar. No "Cada boné vai com as quatro jaquetas: são três linhas de quatro, doze visuais.", uma tabela de 3 linhas e 4 colunas se enche de avatares, uma linha de cada vez; embaixo, 3 × 4 = 12. No "A Debinha gostou: com doze visuais, quase ninguém da turma vai ficar igual.", o balão do Dedé some; ele corrige a mensagem no grupo; Debinha faz sinal de positivo. No "Explique em voz alta, como se fosse para o Dedé, por que juntar boné com jaqueta é multiplicar, e não somar.", pausa de 3 s: a cena parada na tabela de avatares.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo do Dedé, o avatar escolhe um boné e uma jaqueta. Ele desenhou três bonés e quatro jaquetas. [interested, animated voice] Três bonés mais quatro jaquetas: sete visuais diferentes para o avatar! [curious] O que a conta do Dedé está contando? [short pause] [reassuring, encouraging voice] Três mais quatro conta as peças que ele desenhou, e não os visuais. Um visual é um par, um boné com uma jaqueta. [confident, clear, unhurried voice] Cada boné vai com as quatro jaquetas: são três linhas de quatro, doze visuais. [pleased, lively voice] A Debinha gostou: com doze visuais, quase ninguém da turma vai ficar igual. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que juntar boné com jaqueta é multiplicar, e não somar. [short pause] Quando terminar, clique em Concluir aula.
```
