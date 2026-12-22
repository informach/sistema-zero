# Aula 7 · Contar com organização

**Objetivo observável:** Contar os pares de duas listas pela tabela de linhas e colunas, escrever o total como m vezes n menos os proibidos, justificar que cada par ocupa uma casa só e reconhecer quantas casas uma restrição risca de verdade.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-07.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Torneiras, acabamentos e a casa que não existe

**Clipe:** `video-7-ideia`

**Na tela:** No "Na loja, o André monta o mostruário de torneiras: são três modelos e sete acabamentos, mas o modelo de parede não sai no dourado.", loja de materiais; André de uniforme diante do catálogo aberto: 3 modelos de torneira e 7 amostras de acabamento. Helena à esquerda. No "De memória, é fácil repetir uma combinação e esquecer outra.", a tabela aparece: 3 linhas (os modelos) e 7 colunas (os acabamentos); as casas se acendem linha a linha. No "Antes da conta: quantas casas tem a linha de um modelo?", pausa de 3 s: a primeira linha pisca; as outras paradas. No "Sete, uma por acabamento.", ao lado da tabela: 3 × 7 = 21; a casa “parede e dourado” ganha um X com cadeado; embaixo, 21 − 1 = 20. No "Em símbolos: com m opções de um tipo e n de outro, a tabela tem m vezes n casas; tirando p casas proibidas, sobram m vezes n menos p pares.", embaixo da tabela: pares = m · n − p; sob cada letra, o nome: “opções de um tipo”, “opções do outro”, “casas proibidas”. No "Vale quando qualquer opção de um tipo pode ir com qualquer opção do outro, e quando cada proibido é uma casa da tabela.", a fórmula ganha a etiqueta “cada um com cada um; cada proibido, uma casa”. No "No quadro de decisão: cinco candidatos disputam presidente e vice da formatura do cursinho, e ninguém ocupa os dois cargos.", quadro de decisão. Situação: “5 candidatos, presidente e vice, ninguém nos dois”. Caminhos: “Tabela 5 por 5 sem a mesma pessoa”, “5 × 5 e pronto”, “Contar duplas sem cargo”. No "Qual caminho conta as chapas possíveis?", pausa de 3 s: os três caminhos parados, sem marca. No "A tabela: vinte e cinco casas, menos as cinco da diagonal, a mesma pessoa nos dois cargos.", em Razão: a tabela 5 por 5 com a diagonal de cadeados e 25 − 5 = 20; o “5 × 5” riscado; “duplas sem cargo” com a etiqueta “outra pergunta”. No "Diga em voz alta quantas chapas haveria com seis candidatos.", pausa de 3 s: volta ao balcão com a tabela das torneiras, a fórmula e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André monta o mostruário de torneiras: são três modelos e sete acabamentos, mas o modelo de parede não sai no dourado. Quantas torneiras diferentes cabem no mostruário? [engaging, energetic, conversational voice] De memória, é fácil repetir uma combinação e esquecer outra. Na tabela, cada linha é um modelo, cada coluna um acabamento, e cada casa um par. [curious] Antes da conta: quantas casas tem a linha de um modelo? [short pause] [confident, clear, unhurried voice] Sete, uma por acabamento. Se faz tempo que você não multiplica assim: três linhas de sete são três vezes sete, vinte e uma casas. A casa do modelo de parede com o dourado ganha cadeado: sobram vinte. Em símbolos: com m opções de um tipo e n de outro, a tabela tem m vezes n casas; tirando p casas proibidas, sobram m vezes n menos p pares. Cada par aparece numa casa só: nenhum se repete, nenhum fica de fora. [thoughtful] Vale quando qualquer opção de um tipo pode ir com qualquer opção do outro, e quando cada proibido é uma casa da tabela. [engaging, energetic, conversational voice] No quadro de decisão: cinco candidatos disputam presidente e vice da formatura do cursinho, e ninguém ocupa os dois cargos. Os caminhos: a tabela de presidente por vice, sem a mesma pessoa; cinco vezes cinco; ou contar duplas sem cargo. [curious] Qual caminho conta as chapas possíveis? [short pause] [pleased, lively voice] A tabela: vinte e cinco casas, menos as cinco da diagonal, a mesma pessoa nos dois cargos. Sobram vinte chapas. Cinco vezes cinco conta a diagonal; as duplas sem cargo respondem outra pergunta. [upbeat, encouraging voice] Diga em voz alta quantas chapas haveria com seis candidatos. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar um por um ou contar pela tabela

**Clipe:** `video-7-ideia-1`

**Na tela:** No "No escritório, a Débora prepara a planilha de serviços: seis clientes e quatro serviços, folha, impostos, abertura e auditoria.", escritório de contabilidade; Débora sentada diante da planilha: 6 clientes e 4 serviços; André de pé, ao lado. Helena à esquerda. No "O André lista uma por uma: cliente um com folha, cliente um com impostos, e assim por diante, riscando a auditoria do cliente pequeno.", metade esquerda: a lista do André crescendo, linha a linha, com a auditoria do cliente pequeno riscada; embaixo, “23 linhas”. No "A Débora faz a tabela de clientes por serviços: seis linhas de quatro, vinte e quatro casas, e tira a casa do cadeado.", metade direita, os mesmos dados: a tabela 6 por 4, a casa “pequeno e auditoria” com cadeado; ao lado, 6 × 4 − 1 = 23. No "E se o escritório ganhar mais dez clientes?", pausa de 3 s: as duas metades paradas; embaixo, “16 clientes?”. No "A lista mostra cada combinação e serve para conferir uma a uma, mas cresce junto com a planilha, e é nela que se esquece ou se repete uma linha.", embaixo da esquerda, o rótulo “Mostra cada par”; embaixo da direita, “Conta tudo de uma vez: m · n − p”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 7; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”. No "São dois símbolos e seis molduras, e a casa do cadeado é proibida.", visual do jogo: a tabela com 2 símbolos (lua e raio) e 6 molduras, as casas vazias e o cadeado no raio com o triângulo. No "Antes de montar, aposte: com dois símbolos, seis molduras e um par proibido, passa de dez pares?", pausa de 3 s: nenhuma casa é preenchida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora prepara a planilha de serviços: seis clientes e quatro serviços, folha, impostos, abertura e auditoria. O cliente pequeno não contrata auditoria. O André, de passagem, ajuda a contar as linhas da planilha. [engaging, energetic, conversational voice] O André lista uma por uma: cliente um com folha, cliente um com impostos, e assim por diante, riscando a auditoria do cliente pequeno. No fim, conta vinte e três linhas. A Débora faz a tabela de clientes por serviços: seis linhas de quatro, vinte e quatro casas, e tira a casa do cadeado. Também dá vinte e três. [curious] E se o escritório ganhar mais dez clientes? Qual dos dois jeitos você usaria? [short pause] [pleased, lively voice] A lista mostra cada combinação e serve para conferir uma a uma, mas cresce junto com a planilha, e é nela que se esquece ou se repete uma linha. A tabela conta tudo de uma vez: a tabela inteira menos os proibidos dá os pares que podem. Conte a tabela inteira e tire só as casas com cadeado. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: todos os pares, tirar o proibido e contar. [engaging, energetic, conversational voice] São dois símbolos e seis molduras, e a casa do cadeado é proibida. [curious] Antes de montar, aposte: com dois símbolos, seis molduras e um par proibido, passa de dez pares? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** 2 símbolos e 6 molduras. Toque num símbolo para testar cada moldura. A casa do cadeado é proibida. Rever: “No vídeo: cada par aparece numa casa só: nenhum se repete, nenhum fica de fora.”
2. **Agora outro caso:** Agora 4 símbolos e 2 molduras. Um par é proibido. Faça a tabela. Rever: “No vídeo: conte a tabela inteira e tire só as casas com cadeado.”

**Verificação da apostila:** Há 4 símbolos e 4 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos? Referência para quem acompanha: 16 pares totais menos um proibido: 15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o kit de pintura

**Clipe:** `video-7-conferir`

**Na tela:** No "A loja vai montar kits de pintura: um rolo e uma tinta.", loja de materiais; André de uniforme no balcão com 4 rolos (2 de espuma) e 6 latas de tinta; Débora apoiada no balcão. Helena à esquerda. No "Uma restrição, um kit a menos: faço o cartaz ainda hoje.", André fala, com o cartaz em branco na mão; nada mais se mexe. No "Ele escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “4 rolos e 6 tintas.” 2. “Óleo não vai com espuma.” 3. “4 × 6 = 24; 24 − 1 = 23.” 4. “Cartaz: 23 kits.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", ao lado da linha 3, a tabela 4 por 6: na coluna da tinta a óleo, as duas linhas dos rolos de espuma ganham cadeado; a linha 3 ganha contorno. No "O que sai da conta é o número de casas que a regra risca, não o número de frases da regra.", embaixo: 24 − 2 = 22, e a etiqueta “proibidos = casas riscadas”. No "O André reescreveu a linha três: a regra risca duas casas, então são vinte e quatro menos dois, vinte e dois kits.", André risca a linha 3 e escreve “24 − 2 = 22: a regra risca 2 casas.”; Débora confere. No "Diga em voz alta quantos kits haveria se a tinta a óleo não fosse com nenhum dos quatro rolos.", pausa de 3 s: a solução reescrita parada, com a tabela embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A loja vai montar kits de pintura: um rolo e uma tinta. São quatro rolos, dois deles de espuma, e seis tintas. A tinta a óleo não vai com rolo de espuma. [confident, clear, unhurried voice] Uma restrição, um kit a menos: faço o cartaz ainda hoje. [engaging, energetic, conversational voice] Ele escreveu em linhas. Um: quatro rolos e seis tintas. Dois: a tinta a óleo não vai com rolo de espuma. Três: quatro vezes seis, vinte e quatro, menos o par proibido, vinte e três. Quatro: o cartaz anuncia vinte e três kits. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha três. Na tabela de rolos por tintas, a regra risca a tinta a óleo com cada rolo de espuma, e são dois rolos de espuma: duas casas com cadeado. A linha três usou, sem dizer, que uma regra é uma casa só. [confident, clear, unhurried voice] O que sai da conta é o número de casas que a regra risca, não o número de frases da regra. Vinte e quatro menos dois: vinte e dois kits. [pleased, lively voice] O André reescreveu a linha três: a regra risca duas casas, então são vinte e quatro menos dois, vinte e dois kits. [upbeat, encouraging voice] Diga em voz alta quantos kits haveria se a tinta a óleo não fosse com nenhum dos quatro rolos. [short pause] Quando terminar, clique em Concluir aula.
```
