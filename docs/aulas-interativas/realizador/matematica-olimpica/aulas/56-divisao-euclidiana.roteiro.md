# Aula 56 · Dividir em etapas e interpretar o resto

**Objetivo observável:** Dividir um número de quatro algarismos tirando grupos de cem, de dez e de um, escrever o registro a = b · q + r com 0 ≤ r < b, justificar por que o resto é menor que o divisor e decidir, pelo contexto, o que fazer com o resto.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-56.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Parafusos em pacotes de seis

**Clipe:** `video-56-ideia`

**Na tela:** No "Chegaram à loja mil cento e trinta parafusos soltos, e o André vai montar pacotes de seis para vender.", estoque da loja; André de uniforme diante de uma caixa com 1130 parafusos e saquinhos vazios. Helena à esquerda. No "Se faz tempo que você não divide à mão: dividir é perguntar quantos grupos completos cabem e o que sobra.", a caixa esvazia em três etapas: 100 pacotes (− 600, restam 530); 8 tiradas de 10 pacotes (− 480, restam 50); 8 tiradas de 1 pacote (− 48, restam 2). No "Poderiam sobrar seis parafusos no fim?", pausa de 3 s: a caixa com 2 parafusos; ao lado, um espaço vazio com “6?”. No "Não: seis parafusos fazem mais um pacote.", seis parafusos se juntam num saquinho a mais; o selo “resto < divisor”. No "O registro: mil cento e trinta é igual a seis vezes cento e oitenta e oito, mais dois.", embaixo: 1130 = 6 × 188 + 2; e a = b · q + r, com a legenda: a = total, b = tamanho do grupo, q = grupos, r = resto; e 0 ≤ r < b. No "No quadro de decisão, um caso da Débora: cento e quarenta pessoas de um treinamento vão em vans de quinze lugares.", quadro de decisão. Situação: “140 pessoas, vans de 15 lugares”. Caminhos: “Grupos de 15 e o resto”, “Só o quociente: 9 vans”, “Alugar um ônibus”. No "Qual caminho decide quantas vans contratar?", pausa de 3 s: os três caminhos parados, sem marca. No "Grupos de quinze e o resto: cento e quarenta é quinze vezes nove, mais cinco.", em Razão: 140 = 15 × 9 + 5, e uma van a mais para os 5; o quociente sozinho com as 5 pessoas de fora riscado. No "Diga em voz alta por que o resto dos parafusos não pode chegar a seis.", pausa de 3 s: volta ao estoque com as tiradas, o registro e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Chegaram à loja mil cento e trinta parafusos soltos, e o André vai montar pacotes de seis para vender. Quantos pacotes saem, e quantos parafusos sobram? [engaging, energetic, conversational voice] Se faz tempo que você não divide à mão: dividir é perguntar quantos grupos completos cabem e o que sobra. Tire primeiro os grupos de cem, depois os de dez, depois os de um. Cem pacotes levam seiscentos parafusos; oito vezes dez pacotes, mais quatrocentos e oitenta; e oito pacotes, mais quarenta e oito. Na caixa ficam dois. [curious] Poderiam sobrar seis parafusos no fim? [short pause] [pleased, lively voice] Não: seis parafusos fazem mais um pacote. O resto é sempre menor que o divisor, senão caberia mais um grupo. [confident, clear, unhurried voice] O registro: mil cento e trinta é igual a seis vezes cento e oitenta e oito, mais dois. Em geral, a igual a b vezes q mais r: a é o total, b o tamanho do grupo, q o número de grupos e r o resto, maior ou igual a zero e menor que b. [engaging, energetic, conversational voice] No quadro de decisão, um caso da Débora: cento e quarenta pessoas de um treinamento vão em vans de quinze lugares. Os caminhos: grupos de quinze e o resto; só o quociente, nove vans; ou um ônibus grande. [curious] Qual caminho decide quantas vans contratar? [short pause] [pleased, lively voice] Grupos de quinze e o resto: cento e quarenta é quinze vezes nove, mais cinco. As nove vans lotam, e as cinco pessoas de fora pedem mais uma. O contexto decide o que fazer com o resto. [upbeat, encouraging voice] Diga em voz alta por que o resto dos parafusos não pode chegar a seis. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A vírgula da calculadora e o estoque

**Clipe:** `video-56-aplicar`

**Na tela:** No "No escritório, a Débora arquiva mil e quinze notas fiscais em pastas de oito.", escritório de contabilidade; Débora sentada com a pilha de 1015 notas fiscais e pastas vazias; André de pé ao lado. Helena à esquerda. No "Na calculadora, o que vem depois da vírgula já é o resto, não é?", Débora fala, com a calculadora na mão: 1015 ÷ 8 = 126,875; nada mais se mexe. No "A calculadora mostra cento e vinte e seis vírgula oito sete cinco.", metade esquerda: a calculadora com 126,875; embaixo, 126 × 8 = 1008 e 1015 − 1008 = 7. No "O André fez como no estoque da loja: tirou cem pastas, oitocentas notas; duas vezes dez pastas, cento e sessenta; e seis pastas, quarenta e oito.", metade direita, o mesmo 1015 de partida: as tiradas de 100, 10, 10 e 6 pastas, e o estoque que cai para 215, 55 e 7. No "O que cada método mostra, e onde cada um pode enganar?", pausa de 3 s: as duas metades paradas, lado a lado. No "A calculadora é rápida com números grandes, mas a vírgula mostra pedaço de pasta, não notas.", embaixo da calculadora, o rótulo “Rápida, pede volta ao inteiro”; embaixo das tiradas, “Mostra cada grupo”; a linha 8 × 126 + 7 = 1015 liga as duas. No "Agora é a sua vez, com o estoque.", fusão para o palco do jogo da aula 56; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. No "Qual é o resto de mil trezentos e noventa dividido por oito?", visual do jogo: o estoque 1390, os botões de 100, 10 e 1 grupo de 8 e o registro vazio. No "Antes de tirar, aposte: o número de grupos passa de duzentos?", pausa de 3 s: nenhum grupo sai do estoque.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora arquiva mil e quinze notas fiscais em pastas de oito. Quantas notas ficam na última pasta, incompleta? [curious] Na calculadora, o que vem depois da vírgula já é o resto, não é? [engaging, energetic, conversational voice] A calculadora mostra cento e vinte e seis vírgula oito sete cinco. Esse oito sete cinco não conta notas: é um pedaço de pasta. Para chegar às notas, volte ao inteiro: cento e vinte e seis pastas cheias guardam mil e oito notas, e mil e quinze menos mil e oito dá sete. O André fez como no estoque da loja: tirou cem pastas, oitocentas notas; duas vezes dez pastas, cento e sessenta; e seis pastas, quarenta e oito. Sobraram sete notas. [curious] Os dois acharam sete. O que cada método mostra, e onde cada um pode enganar? [short pause] [pleased, lively voice] A calculadora é rápida com números grandes, mas a vírgula mostra pedaço de pasta, não notas. As tiradas do André mostram cada grupo e por que o resto fica abaixo de oito. E as duas se conferem: oito vezes cento e vinte e seis, mais sete, volta a mil e quinze. [upbeat, encouraging voice] Agora é a sua vez, com o estoque. O plano tem três passos: grupos grandes, grupos menores e o que sobra. [engaging, energetic, conversational voice] Qual é o resto de mil trezentos e noventa dividido por oito? [curious] Antes de tirar, aposte: o número de grupos passa de duzentos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** Qual é o resto de 1390 dividido por 8? Tire grupos de 8 do estoque. Rever: “No vídeo: tire primeiro os grupos de cem, depois os de dez, depois os de um.”
2. **Agora outro caso:** Agora 2475 dividido por 6. Tire os grupos e digite só o resto. Rever: “No vídeo: o resto é sempre menor que o divisor, senão caberia mais um grupo.”

**Verificação da apostila:** Qual é o resto de 1125 dividido por 7? Referência para quem acompanha: 1125=7×160+5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
