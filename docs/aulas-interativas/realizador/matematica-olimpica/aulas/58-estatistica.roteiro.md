# Aula 58 · Média, mediana e conclusões sustentadas pelos dados

**Objetivo observável:** Pôr dados em ordem e achar a mediana, calcular a média, explicar por que um valor extremo puxa a média e quase não mexe na mediana e escolher a medida que responde à pergunta da situação.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-58.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O prazo típico dos clientes

**Clipe:** `video-58-ideia`

**Na tela:** No "No escritório, a Débora vê quantos dias cinco clientes levaram para pagar: quatro, trinta e um, nove, doze e seis.", escritório de contabilidade; Débora diante da planilha de prazos: 4, 31, 9, 12 e 6 dias. Helena à esquerda. No "Se faz tempo que você não calcula uma média: some tudo e divida pela quantidade.", embaixo da planilha: (4 + 31 + 9 + 12 + 6) ÷ 5 = 12,4; quatro barras ficam abaixo da linha da média. No "A mediana olha a ordem.", as cinco barras em ordem: 4, 6, 9, 12, 31; a do meio, 9, com contorno; embaixo, “x̄ = 12,4” e “Md = 9”, com a legenda: x̄ = média, Md = mediana. No "E se fossem seis clientes, sem um valor no meio?", pausa de 3 s: uma sexta barra vazia entra na fila. No "Com quantidade par, a mediana é a média dos dois do meio.", a sexta barra, 10, entra entre 9 e 12; as duas do meio acendem e (9 + 10) ÷ 2 = 9,5 aparece embaixo. No "No quadro de decisão, o relatório do mês: a planilha tem os prazos de todos os clientes, em ordem alfabética.", quadro de decisão. Situação: “Prazo típico do mês, planilha em ordem alfabética”. Caminhos: “Ordenar e pegar o do meio”, “A linha do meio da planilha”, “O prazo do maior cliente”. No "Qual caminho dá a mediana dos prazos?", pausa de 3 s: os três caminhos parados, sem marca. No "Ordenar e pegar o do meio.", em Razão: “o meio só vale com os prazos em ordem”; a linha do meio da planilha, com um prazo qualquer, riscada. No "Explique em voz alta por que a média dos prazos ficou acima de quase todos os clientes.", pausa de 3 s: volta à planilha com as barras em ordem, a notação e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora vê quantos dias cinco clientes levaram para pagar: quatro, trinta e um, nove, doze e seis. O chefe pediu o prazo típico. [engaging, energetic, conversational voice] Se faz tempo que você não calcula uma média: some tudo e divida pela quantidade. Aqui, sessenta e dois dividido por cinco, doze vírgula quatro dias. Mas quatro dos cinco clientes pagaram antes disso. [confident, clear, unhurried voice] A mediana olha a ordem. Em ordem: quatro, seis, nove, doze e trinta e um. A mediana é o valor do meio, com os dados em ordem: dois clientes pagaram antes dele, dois depois. Escreva x barra para a média e M d para a mediana. [curious] E se fossem seis clientes, sem um valor no meio? [short pause] [pleased, lively voice] Com quantidade par, a mediana é a média dos dois do meio. Com um sexto cliente de dez dias, fica nove mais dez, dividido por dois: nove e meio. A mediana deixa metade dos dados de cada lado; a média usa o valor de todos. [engaging, energetic, conversational voice] No quadro de decisão, o relatório do mês: a planilha tem os prazos de todos os clientes, em ordem alfabética. Os caminhos: pôr os prazos em ordem e pegar o do meio; pegar o prazo da linha do meio da planilha; ou pegar o prazo do maior cliente. [curious] Qual caminho dá a mediana dos prazos? [short pause] [pleased, lively voice] Ordenar e pegar o do meio. A ordem alfabética não é a ordem dos prazos, e o maior cliente responde a outra pergunta. [upbeat, encouraging voice] Explique em voz alta por que a média dos prazos ficou acima de quase todos os clientes. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A média, a mediana e o cliente do cartão

**Clipe:** `video-58-aplicar`

**Na tela:** No "Na loja, o André cronometrou cinco atendimentos no caixa: três, quatro, cinco, seis e trinta e dois minutos, o último com problema no cartão.", loja de materiais; André de uniforme no caixa com o cronômetro; Débora com o caderno: 3, 4, 5, 6 e 32 minutos. Helena à esquerda. No "Vou mandar a média para o gerente: ela usa todos os atendimentos.", Débora fala, com o caderno na mão; nada mais se mexe. No "A média: três mais quatro mais cinco mais seis mais trinta e dois, cinquenta minutos, divididos por cinco: dez minutos.", metade esquerda: (3 + 4 + 5 + 6 + 32) ÷ 5 = 10, com a linha da média sobre as barras. No "O André pôs os tempos em ordem e pegou o do meio: cinco minutos.", metade direita, os mesmos cinco tempos de partida: as barras em ordem, 3, 4, 5, 6, 32, com a do meio, 5, marcada. No "E se o atendimento do cartão tivesse levado sessenta e dois minutos: qual das duas medidas mudaria mais?", pausa de 3 s: nas duas metades, a barra 32 ganha um contorno tracejado até 62; os números de baixo ficam vazios. No "A média iria a dezesseis; a mediana continuaria cinco.", a barra cresce até 62: na metade esquerda, 80 ÷ 5 = 16; na direita, o do meio continua 5. Embaixo, os rótulos “Carrega o total” e “O atendimento típico”. No "Agora é a sua vez, com as barras.", fusão para o palco do jogo da aula 58; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”. No "As medidas são doze, três e sete.", visual do jogo: as três barras 12, 3 e 7, fora de ordem, e os três lugares vazios. No "Aposte: a mediana é o três, o número do meio da lista como está?", pausa de 3 s: nenhuma barra sai do lugar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André cronometrou cinco atendimentos no caixa: três, quatro, cinco, seis e trinta e dois minutos, o último com problema no cartão. A Débora ajuda com o relatório para o gerente. [confident, clear, unhurried voice] Vou mandar a média para o gerente: ela usa todos os atendimentos. A média: três mais quatro mais cinco mais seis mais trinta e dois, cinquenta minutos, divididos por cinco: dez minutos. [engaging, energetic, conversational voice] O André pôs os tempos em ordem e pegou o do meio: cinco minutos. [curious] E se o atendimento do cartão tivesse levado sessenta e dois minutos: qual das duas medidas mudaria mais? [short pause] [pleased, lively voice] A média iria a dezesseis; a mediana continuaria cinco. Um valor extremo puxa a média, e a mediana quase não se mexe. Cada medida responde a uma pergunta: a média carrega o total de minutos e serve para escalar o caixa; a mediana mostra quanto um cliente costuma esperar. [upbeat, encouraging voice] Agora é a sua vez, com as barras. O plano tem dois passos: pôr em ordem e achar a do meio. [engaging, energetic, conversational voice] As medidas são doze, três e sete. [curious] Aposte: a mediana é o três, o número do meio da lista como está? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** As medidas são 12, 3 e 7. Ponha as barras em ordem: a menor à esquerda. Rever: “No vídeo: a mediana é o valor do meio, com os dados em ordem.”
2. **Agora outro caso:** A fila 5, 9, 13 já está em ordem. Toque em “O 13 virou 40” e veja a barra mudar. Rever: “No vídeo: um valor extremo puxa a média, e a mediana quase não se mexe.”

**Verificação da apostila:** As medidas são 6, 8 e 13. Qual é a mediana? Referência para quem acompanha: Os valores estão em ordem; a mediana é o central.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
