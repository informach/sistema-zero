# Aula 31 · Contar chances sem supor igualdade indevida

**Objetivo observável:** Calcular a chance de duas retiradas seguidas sem reposição atualizando o total e os casos favoráveis depois da primeira, multiplicar as duas chances e justificar por que contar categorias como se fossem igualmente prováveis, ou manter a composição do começo, não serve.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-31.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Casos com a mesma chance

**Clipe:** `video-31-ideia`

**Na tela:** No "No escritório, a Débora vai sortear uma nota fiscal da pasta do mês para a auditoria: são cinco notas de serviço e dez de produto.", escritório de contabilidade; Débora diante da pasta aberta, com as notas em duas pilhas etiquetadas “serviço: 5” e “produto: 10”. Helena à esquerda. No "Qual é a chance de a nota sorteada ser de serviço?", pausa de 3 s: as duas pilhas paradas; um ponto de interrogação sobre a pasta. No "Se faz tempo que você não mexe com frações: o número de cima conta o que interessa, e o de baixo, o total.", embaixo das pilhas aparece P(serviço) = favoráveis / possíveis; sob cada parte, o nome escrito: “o que interessa”, “o total”. No "Cinco favoráveis em quinze possíveis: cinco quinze avos, um terço.", p(serviço) = 5/15 = 1/3; embaixo, a etiqueta “cada nota com a mesma chance”. No "Sem essa condição, contar casos engana.", o quadro de decisão aparece com as três áreas fixas; na área Situação, a roleta: um setor de meia volta e três pequenos, com “Chance de cair no grande?”. No "Três caminhos: contar setores e dizer um em quatro; comparar o pedaço da volta que o setor ocupa; ou ver qual prêmio vale mais.", na área Caminhos, três cartões: “Contar setores: 1 em 4”, “Comparar o pedaço da volta”, “Ver o prêmio que vale mais”. No "Qual caminho responde à pergunta, e por quê?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "Comparar o pedaço da volta: o setor grande ocupa metade, então a chance é um meio.", o cartão “Comparar o pedaço da volta” ganha contorno; na área Razão: “setores de tamanhos diferentes não têm a mesma chance”; o “1 em 4” fica riscado. No "Diga em voz alta a chance de sair uma nota de produto na pasta da Débora, e a condição que a conta usa.", pausa de 3 s: volta ao quadro completo, parado, com a pasta ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora vai sortear uma nota fiscal da pasta do mês para a auditoria: são cinco notas de serviço e dez de produto. [curious] Qual é a chance de a nota sorteada ser de serviço? [short pause] [confident, clear, unhurried voice] Se faz tempo que você não mexe com frações: o número de cima conta o que interessa, e o de baixo, o total. Chance é casos favoráveis sobre casos possíveis, quando cada resultado tem a mesma chance. Cinco favoráveis em quinze possíveis: cinco quinze avos, um terço. A condição está no sorteio: toda nota tem a mesma chance de sair. [thoughtful] Sem essa condição, contar casos engana. Ponha uma decisão à prova: uma roleta de promoção tem um setor grande, de meia volta, e três setores pequenos. [engaging, energetic, conversational voice] Três caminhos: contar setores e dizer um em quatro; comparar o pedaço da volta que o setor ocupa; ou ver qual prêmio vale mais. [curious] Qual caminho responde à pergunta, e por quê? [short pause] [pleased, lively voice] Comparar o pedaço da volta: o setor grande ocupa metade, então a chance é um meio. Contar setores trata como iguais resultados que não têm a mesma chance, e o prêmio responde a outra pergunta. [upbeat, encouraging voice] Diga em voz alta a chance de sair uma nota de produto na pasta da Débora, e a condição que a conta usa. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A caixinha que muda

**Clipe:** `video-31-ideia-1`

**Na tela:** No "Na loja de materiais, o André pega dois parafusos de uma caixinha sem olhar e sem devolver: são três de inox e três comuns.", loja de materiais; André no balcão com a caixinha aberta: 3 parafusos de inox, brilhantes, e 3 comuns, escuros. Débora do outro lado do balcão. Helena à esquerda. No "A pergunta: qual é a chance de os dois serem de inox?", na metade esquerda, a árvore do André: 6 galhos e, de cada um, 5; embaixo, 6 × 5 = 30 pares, com os 6 pares inox-inox destacados: 6/30. No "A Débora multiplica chances: o primeiro de inox, três em seis; com um inox fora da caixinha, sobram dois em cinco.", na metade direita, na mesma altura: 3/6 e depois 2/5, com a caixinha atualizada ao lado (2 inox, 3 comuns); embaixo, 3/6 × 2/5. No "As duas contas chegam ao mesmo número?", pausa de 3 s: as duas metades paradas; um sinal de igual com interrogação entre elas. No "Chegam: seis trinta avos, um quinto.", nas duas metades, = 1/5; a caixinha atualizada da direita ganha contorno, com a etiqueta “sem reposição: muda”. No "A lista mostra cada par e serve para conferir, mas, com sessenta parafusos, ela fica enorme.", embaixo da esquerda, o rótulo “Mostra cada par”; embaixo da direita, “Cabe numa linha, com a caixinha atualizada”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A 1ª retirada”, “A 2ª retirada”, “As duas”. No "Na urna há três peças A e seis peças B.", visual do jogo: a urna transparente com 3 peças A amarelas e 6 peças B azuis, e a fração vazia “1ª ser A: ☐/☐”. No "Antes de começar, aposte: três A em nove peças, sem devolver.", pausa de 3 s: nenhuma peça sai da urna.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja de materiais, o André pega dois parafusos de uma caixinha sem olhar e sem devolver: são três de inox e três comuns. [engaging, energetic, conversational voice] A pergunta: qual é a chance de os dois serem de inox? O André lista os pares em ordem: seis escolhas para o primeiro e cinco para o segundo dão trinta pares, e seis deles são inox com inox. A Débora multiplica chances: o primeiro de inox, três em seis; com um inox fora da caixinha, sobram dois em cinco. Três sextos vezes dois quintos. [curious] As duas contas chegam ao mesmo número? [short pause] [pleased, lively voice] Chegam: seis trinta avos, um quinto. Depois de cada retirada sem reposição, o total e os favoráveis mudam, e a conta da Débora usa a caixinha já mudada. [thoughtful] A lista mostra cada par e serve para conferir, mas, com sessenta parafusos, ela fica enorme. A multiplicação cabe numa linha, com uma condição: a segunda chance é a da caixinha depois da primeira retirada. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: a primeira retirada, a segunda retirada e as duas. [engaging, energetic, conversational voice] Na urna há três peças A e seis peças B. [curious] Antes de começar, aposte: três A em nove peças, sem devolver. A chance de duas A seguidas passa de um nono? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração. Rever: “No vídeo: chance é casos favoráveis sobre casos possíveis, quando cada resultado tem a mesma chance.”
2. **Agora outro caso:** Agora 4 A e 6 B. A 1ª ser A: 4/10. Tire uma A da urna. Rever: “No vídeo: depois de cada retirada sem reposição, o total e os favoráveis mudam.”

**Verificação da apostila:** Uma urna tem 4 peças A e 4 peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A? Referência para quem acompanha: Primeira A: 4/8. Segunda A, após A: 3/7. Multiplique.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a segunda chance que não mudou

**Clipe:** `video-31-conferir`

**Na tela:** No "No estoque, o André separa dois disjuntores de uma caixa de sete para um cliente, sem olhar e sem devolver.", loja de materiais, estoque; André com a caixa de 7 disjuntores, 2 com etiqueta vermelha “defeito”. Débora ao lado, com o celular. Helena à esquerda. No "Cada disjuntor tem dois em sete de chance de defeito; multiplico e pronto.", André fala, com a caixa na mão; nada mais se mexe. No "A solução está em linhas.", solução em linhas numeradas, uma de cada vez: 1. “7 disjuntores, 2 com defeito.” 2. “Chance de dois defeitos = produto das chances.” 3. “2/7 × 2/7 = 4/49.” 4. “Menos de 1 em 10: mando sem testar.”. No "Qual linha não se sustenta?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha três.", ao lado da linha 3, a caixa atualizada: 6 disjuntores, 1 etiqueta vermelha; o segundo 2/7 ganha contorno e o rótulo “a caixa mudou”. No "Dois sétimos vezes um sexto dá dois quarenta e dois avos, um vinte e um avos.", embaixo: 2/7 × 1/6 = 2/42 = 1/21; ao lado, “chance, não garantia”. No "O André reescreveu a linha três: dois sétimos vezes um sexto, com a caixa atualizada depois da primeira retirada.", André risca a linha 3 e escreve “2/7 × 1/6 = 2/42 = 1/21 (a caixa mudou)”; Débora confere. No "Diga em voz alta como fica a conta se o André devolver o primeiro disjuntor antes de pegar o segundo.", pausa de 3 s: a solução reescrita parada, com a caixa ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No estoque, o André separa dois disjuntores de uma caixa de sete para um cliente, sem olhar e sem devolver. Dois dos sete vieram com defeito. [confident, clear, unhurried voice] Cada disjuntor tem dois em sete de chance de defeito; multiplico e pronto. [engaging, energetic, conversational voice] A solução está em linhas. Um: sete disjuntores, dois com defeito. Dois: a chance de dois defeitos é o produto das chances. Três: dois sétimos vezes dois sétimos, quatro quarenta e nove avos. Quatro: é menos de um em dez, então dá para mandar os dois sem testar. [curious] Qual linha não se sustenta? [short pause] [reassuring, encouraging voice] A linha três. Depois que o primeiro disjuntor com defeito sai, a caixa fica com seis, e só um com defeito: a segunda chance é um sexto. A conta usou, sem dizer, que a caixa continua igual, e isso só vale se o primeiro voltar para a caixa. [confident, clear, unhurried voice] Dois sétimos vezes um sexto dá dois quarenta e dois avos, um vinte e um avos. O limite da resposta: é a chance antes de testar, e não diz qual disjuntor tem defeito. [pleased, lively voice] O André reescreveu a linha três: dois sétimos vezes um sexto, com a caixa atualizada depois da primeira retirada. [upbeat, encouraging voice] Diga em voz alta como fica a conta se o André devolver o primeiro disjuntor antes de pegar o segundo. [short pause] Quando terminar, clique em Concluir aula.
```
