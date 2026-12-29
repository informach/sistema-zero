# Aula 19 · Pistas, certezas e contraexemplos

**Objetivo observável:** Tirar de uma regra com “todo” a conclusão que vale com certeza para um caso do grupo, escrever a regra como ∀x ∈ G, P(x) dizendo o significado de cada símbolo e decidir, com um contraexemplo que respeita a regra, que a volta dela não vale.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-19.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A etiqueta do lote

**Clipe:** `video-19-ideia`

**Na tela:** No "Na loja de materiais, o André confere o estoque de cimento.", loja de materiais; André de uniforme diante da pilha de sacos de cimento, com a prancheta. Na pilha, a etiqueta: “Lote 12 · todo saco vence em março”. Helena à esquerda. No "Uma cliente pega um saco do lote doze com a data apagada.", pausa de 3 s: um saco com “Lote 12” legível e a data borrada; um ponto de interrogação ao lado. No "Sabe, e com certeza: a regra fala de todo saco do lote, e esse saco é do lote.", uma seta liga a etiqueta ao saco; sobre a data borrada aparece “março”, com o rótulo “certeza pela regra”. No "Na notação, escreve-se: para todo x em G, vale P de x.", embaixo: ∀x ∈ G, P(x); sob cada parte, o nome: “para todo”, “um caso qualquer”, “o grupo: lote 12”, “a propriedade: vence em março”. No "A certeza tem duas condições: a regra diz todo, e não a maioria; e o saco é mesmo do grupo.", duas marcas de conferência ao lado da notação: “a regra diz todo” e “o saco é do lote 12”; embaixo, “a maioria → só palpite”. No "No quadro de decisão, outra regra.", o quadro de decisão com as três áreas fixas; na área Situação: “Edital: todo candidato com mais de 60 pontos tem a redação corrigida. Débora: 72 pontos.”. No "Três caminhos: aplicar a regra, porque setenta e dois está no grupo; esperar a lista dos corrigidos, porque pode haver exceção; ou concluir que todo corrigido passou de sessenta.", pausa de 3 s: na área Caminhos, três cartões: “Aplicar a regra: 72 está no grupo”, “Esperar a lista dos corrigidos”, “Todo corrigido passou de 60”. No "Aplicar a regra.", na área Razão: “A regra vale para todo o grupo, e 72 está nele.”; o primeiro cartão ganha contorno; o segundo, “não precisa”; o terceiro, “inverte a regra”. No "Diga em voz alta uma regra do seu trabalho ou do seu estudo que começa com todo, e o que ela garante para um caso do grupo.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja de materiais, o André confere o estoque de cimento. A etiqueta da fábrica diz: todo saco do lote doze vence em março. [curious] Uma cliente pega um saco do lote doze com a data apagada. O André sabe quando ele vence? [short pause] [pleased, lively voice] Sabe, e com certeza: a regra fala de todo saco do lote, e esse saco é do lote. Uma regra com todo vale para cada caso do grupo, sem exceção. [confident, clear, unhurried voice] Na notação, escreve-se: para todo x em G, vale P de x. O símbolo que parece um A de cabeça para baixo quer dizer para todo; x é um caso qualquer; G, o grupo; P de x, a propriedade. [thoughtful] A certeza tem duas condições: a regra diz todo, e não a maioria; e o saco é mesmo do grupo. No quadro de decisão, outra regra. O edital de um concurso diz: todo candidato com mais de sessenta pontos na prova objetiva tem a redação corrigida. A Débora fez setenta e dois. [curious] Três caminhos: aplicar a regra, porque setenta e dois está no grupo; esperar a lista dos corrigidos, porque pode haver exceção; ou concluir que todo corrigido passou de sessenta. Qual decide a pergunta? [short pause] [pleased, lively voice] Aplicar a regra. Ela fala de todo candidato acima de sessenta, sem exceção, então a lista não traz nada novo. E a terceira frase responde outra pergunta: ela inverte a regra. [upbeat, encouraging voice] Diga em voz alta uma regra do seu trabalho ou do seu estudo que começa com todo, e o que ela garante para um caso do grupo. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A volta da regra

**Clipe:** `video-19-ideia-1`

**Na tela:** No "No escritório de contabilidade, a Débora organiza as pastas do mês.", escritório; Débora à mesa com os dois monitores e as pastas; André, de visita, sentado ao lado com a mochila do cursinho. No quadro de avisos: “Simplificado: documentos até o dia 5”. Helena à esquerda. No "Uma pasta chegou no dia três.", pausa de 3 s: uma pasta com o carimbo “recebida dia 3”; o campo “regime” em branco, com um ponto de interrogação. No "O André usa a experiência: na lista do mês passado, de dez pastas que chegaram cedo, nove eram do simplificado.", na metade esquerda, o método do André: a lista do mês passado com 10 pastas adiantadas, 9 marcadas “simplificado”; embaixo, “provavelmente sim”. No "A Débora procura um caso que respeita a regra e está fora do grupo.", na metade direita, na mesma altura: a pasta “lucro presumido · recebida dia 3” com um visto e o rótulo “respeita a regra e está fora do grupo”. No "Um caso assim, o contraexemplo, basta para responder: não precisa.", sobre as duas metades: “Todo S entrega até o dia 5” e, riscada, a volta “Todo que entrega até o dia 5 é S”. No "A contagem do André mostra o que é comum e ajuda a priorizar o trabalho, mas não decide o que a regra obriga.", embaixo da esquerda, o rótulo “Mostra o que é comum”; embaixo da direita, “Decide, se o caso respeita a regra”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. No "A placa diz: todo círculo é listrado.", visual do jogo: a placa com a regra e o cartão virado, só com o contorno de um círculo. No "Antes de virar, aposte: a pintura dele é certa pela regra ou só um palpite?", pausa de 3 s: o cartão continua virado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório de contabilidade, a Débora organiza as pastas do mês. A regra da casa: todo cliente do regime simplificado entrega os documentos até o dia cinco. [curious] Uma pasta chegou no dia três. O cliente precisa ser do simplificado? [short pause] [engaging, energetic, conversational voice] O André usa a experiência: na lista do mês passado, de dez pastas que chegaram cedo, nove eram do simplificado. Então, provavelmente, sim. A Débora procura um caso que respeita a regra e está fora do grupo. Acha um cliente do lucro presumido que também entregou no dia três: a regra não proíbe isso. [pleased, lively voice] Um caso assim, o contraexemplo, basta para responder: não precisa. A regra diz o que acontece com o simplificado, e não quem mais entrega cedo. A volta de uma regra não vem junto com ela. A contagem do André mostra o que é comum e ajuda a priorizar o trabalho, mas não decide o que a regra obriga. O contraexemplo decide, com uma condição: ele precisa respeitar a regra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ler a regra, olhar o cartão e concluir. [engaging, energetic, conversational voice] A placa diz: todo círculo é listrado. O cartão virado é um círculo. [curious] Antes de virar, aposte: a pintura dele é certa pela regra ou só um palpite? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Comece pelo plano: toque na placa e leia a regra. Rever: “No vídeo: uma regra com todo vale para cada caso do grupo, sem exceção.”
2. **Agora outro caso:** Um cartão é liso. Precisa ser triângulo? Monte cartões e teste a regra. Rever: “No vídeo: a volta de uma regra não vem junto com ela.”

**Verificação da apostila:** Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa. Referência para quem acompanha: Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o domingo que paga mais

**Clipe:** `video-19-conferir`

**Na tela:** No "No fim de semana, o André faz entregas de bicicleta por aplicativo.", apartamento do André; ele sentado à escrivaninha, o celular com o app de entregas e o caderno de anotações; a bicicleta encostada na parede. Helena à esquerda. No "Vou largar o turno de sábado: domingo no centro sempre paga mais.", André fala, com o celular na mão e o caderno aberto; nada mais se mexe. No "Ele escreveu a solução em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Anotei as corridas do centro em 3 domingos.” 2. “Todas pagaram mais de R$ 15.” 3. “Logo, toda corrida de domingo no centro paga mais de R$ 15.” 4. “Decisão: trocar o sábado pelo domingo.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "É a linha três.", a linha 3 ganha contorno; ao lado, o desenho de uma corrida “R$ 12 · domingo · centro” com um X sobre “toda”. No "O argumento usou, sem dizer, que poucos casos bastam para um para todo.", embaixo: “3 casos que confirmam: pista” e “1 caso que derruba: basta”. No "O André reescreveu.", André risca as linhas 3 e 4 e escreve “3. Nos domingos anotados, toda corrida do centro pagou mais de R$ 15.” e “4. Testar o domingo por mais um mês.”. No "Diga em voz alta o que um único contraexemplo derruba e o que três casos que confirmam ainda não provam.", pausa de 3 s: a solução reescrita parada, com a corrida de R$ 12 ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No fim de semana, o André faz entregas de bicicleta por aplicativo. Ele anotou as corridas do centro em três domingos seguidos. [confident, clear, unhurried voice] Vou largar o turno de sábado: domingo no centro sempre paga mais. [engaging, energetic, conversational voice] Ele escreveu a solução em linhas. Um: nos três últimos domingos, anotei todas as corridas do centro. Dois: todas pagaram mais de quinze reais. Três: então toda corrida de domingo no centro paga mais de quinze reais. Quatro: decisão, trocar o sábado pelo domingo. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] É a linha três. Os três domingos mostram o que aconteceu, e isso está certo. Mas a linha três fala de toda corrida, de qualquer domingo, e para derrubar um para todo basta um caso: uma corrida de doze reais no próximo domingo. [thoughtful] O argumento usou, sem dizer, que poucos casos bastam para um para todo. Eles servem de pista, não de prova: o limite da resposta é o que foi observado. [pleased, lively voice] O André reescreveu. Três: nos domingos que anotei, toda corrida do centro pagou mais de quinze reais. Quatro: vou testar o domingo por mais um mês antes de trocar. [upbeat, encouraging voice] Diga em voz alta o que um único contraexemplo derruba e o que três casos que confirmam ainda não provam. [short pause] Quando terminar, clique em Concluir aula.
```
