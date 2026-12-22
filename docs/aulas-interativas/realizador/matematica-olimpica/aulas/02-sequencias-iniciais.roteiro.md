# Aula 2 · Blocos repetidos e sequências que crescem

**Objetivo observável:** Achar o símbolo de uma posição distante num padrão que se repete, escrevendo a posição como blocos inteiros mais a sobra, justificar que blocos inteiros não mudam o símbolo e reconhecer que sobra zero corresponde ao último símbolo do bloco.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-02.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A posição pelo resto

**Clipe:** `video-2-ideia`

**Na tela:** No "No escritório, a Débora revisa as notas de quatro clientes em rodízio, um por dia útil: padaria, oficina, farmácia e mercado, a padaria no dia um.", escritório de contabilidade; Débora diante dos dois monitores, com o rodízio na planilha: padaria, oficina, farmácia, mercado, em quatro cores. Helena à esquerda. No "Quem cai no dia vinte e sete?", na planilha, blocos de quatro dias se acendem um após o outro; o dia 27 tem um ponto de interrogação. No "Se faz tempo que você não divide com resto: vinte e sete por quatro dá seis, e sobram três, porque seis vezes quatro são vinte e quatro.", embaixo: 27 ÷ 4 = 6, resto 3, e a conferência 6 · 4 = 24, 24 + 3 = 27. No "Na notação, n é quatro vezes q, mais r: n é o dia, q conta os blocos inteiros, e r é a sobra, de zero a três.", aparece n = 4q + r; sob cada letra, o nome: “o dia”, “blocos inteiros”, “a sobra, de 0 a 3”. No "Somar um bloco inteiro troca q por q mais um e não muda r.", ao lado: 4q + r → 4(q + 1) + r, com o r contornado e “a mesma sobra, o mesmo cliente”; o dia 27 acende na cor da farmácia. No "E no dia trinta e oito, pela sobra?", pausa de 3 s: o dia 38 pisca na planilha; a notação parada. No "Trinta e oito é quatro vezes nove, mais dois: sobra dois, a oficina.", 38 = 4 · 9 + 2 aparece sob a planilha; o dia 38 acende na cor da oficina; embaixo, a condição “começa no dia 1, sem pular dias”. No "No quadro de decisão, um boleto da Débora vence daqui a quarenta e cinco dias, e hoje é segunda-feira.", o quadro de decisão com as três áreas fixas; na área Situação: “Vence em 45 dias. Hoje é segunda. Que dia da semana?”. No "Os caminhos: dividir por sete e olhar a sobra; contar seis semanas e ficar na segunda; ou ver o tamanho do mês.", na área Caminhos, três cartões: “Dividir por 7 e olhar a sobra”, “Seis semanas: segunda”, “Ver o tamanho do mês”. No "Qual caminho diz o dia da semana?", pausa de 3 s: os três cartões parados. No "Dividir por sete: quarenta e cinco é sete vezes seis, mais três.", o primeiro cartão ganha um visto; na área Razão: “Semanas inteiras não mudam o dia; a sobra decide.”. No "Diga em voz alta o cliente do dia cinquenta, pela sobra.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a notação ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora revisa as notas de quatro clientes em rodízio, um por dia útil: padaria, oficina, farmácia e mercado, a padaria no dia um. [thoughtful] Quem cai no dia vinte e sete? O rodízio recomeça a cada quatro dias: só importa a sobra depois dos blocos inteiros. [confident, clear, unhurried voice] Se faz tempo que você não divide com resto: vinte e sete por quatro dá seis, e sobram três, porque seis vezes quatro são vinte e quatro. Na notação, n é quatro vezes q, mais r: n é o dia, q conta os blocos inteiros, e r é a sobra, de zero a três. [pleased, lively voice] Somar um bloco inteiro troca q por q mais um e não muda r. Por isso, pule blocos inteiros sem passar da posição e conte a sobra: sobra três, o terceiro cliente, a farmácia. [curious] E no dia trinta e oito, pela sobra? [short pause] [confident, clear, unhurried voice] Trinta e oito é quatro vezes nove, mais dois: sobra dois, a oficina. Vale se o rodízio começa no dia um, sem pular dia útil. [thoughtful] No quadro de decisão, um boleto da Débora vence daqui a quarenta e cinco dias, e hoje é segunda-feira. [engaging, energetic, conversational voice] Os caminhos: dividir por sete e olhar a sobra; contar seis semanas e ficar na segunda; ou ver o tamanho do mês. [curious] Qual caminho diz o dia da semana? [short pause] [pleased, lively voice] Dividir por sete: quarenta e cinco é sete vezes seis, mais três. Semanas inteiras não mudam o dia; a sobra decide: quinta-feira. Seis semanas esquece a sobra; o tamanho do mês é outra pergunta. [upbeat, encouraging voice] Diga em voz alta o cliente do dia cinquenta, pela sobra. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Quando a sobra é zero

**Clipe:** `video-2-ideia-1`

**Na tela:** No "No cursinho, as revisões seguem um ciclo de cinco matérias, uma por noite: matemática, física, química, biologia e redação, começando pela matemática na noite um.", sala do cursinho; no mural, o ciclo de cinco matérias em cores; André e Débora sentados lado a lado com os cadernos. Helena à esquerda. No "A Débora pula de cinco em cinco no calendário: cinco, dez, quinze, até trinta e cinco.", na metade esquerda, o calendário da Débora: blocos de cinco noites se acendendo até 35; o 35 recebe a cor da redação. No "O André divide: trinta e cinco é cinco vezes sete, mais zero.", na metade direita, na mesma altura: 35 = 5 · 7 + 0 e “sobra 0 → o último do bloco: redação”. No "E a noite cento e vinte?", pausa de 3 s: as duas metades paradas; embaixo, “noite 120?”. No "Pular de cinco em cinco até cento e vinte são vinte e quatro saltos.", na esquerda, o calendário cresce para fora do quadro; na direita, 120 = 5 · 24 + 0 e “fecha o bloco”. No "O calendário mostra cada bloco e não erra, mas cresce com a posição.", embaixo da esquerda, o rótulo “Mostra cada bloco”; embaixo da direita, “Vale para qualquer posição, se começa no 1”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 2; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. No "Quadrado, círculo, estrela, e a pergunta é a posição quarenta e um.", visual do jogo: a fila com quadrado, círculo, estrela repetidos e o cartão da posição 41 coberto ao longe. No "Antes de pular, aposte: a posição quarenta e um cai no começo, no meio ou no fim de um bloco?", pausa de 3 s: nenhum bloco é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, as revisões seguem um ciclo de cinco matérias, uma por noite: matemática, física, química, biologia e redação, começando pela matemática na noite um. O André e a Débora querem saber a matéria da noite trinta e cinco. [engaging, energetic, conversational voice] A Débora pula de cinco em cinco no calendário: cinco, dez, quinze, até trinta e cinco. A noite trinta e cinco fecha o sétimo bloco: redação, a última matéria. O André divide: trinta e cinco é cinco vezes sete, mais zero. Sobra zero quer dizer que a posição fecha um bloco: é a última matéria do ciclo, e não uma matéria zero, que não existe. [curious] E a noite cento e vinte? Qual dos dois métodos você usaria? [short pause] [reassuring, encouraging voice] Pular de cinco em cinco até cento e vinte são vinte e quatro saltos. A conta do André chega direto: cento e vinte é cinco vezes vinte e quatro, sem sobra, então fecha um bloco. [pleased, lively voice] O calendário mostra cada bloco e não erra, mas cresce com a posição. O resto vale para qualquer posição, desde que o ciclo comece na noite um e a sobra zero conte como o último do bloco. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra. [engaging, energetic, conversational voice] Quadrado, círculo, estrela, e a pergunta é a posição quarenta e um. [curious] Antes de pular, aposte: a posição quarenta e um cai no começo, no meio ou no fim de um bloco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Quadrado, círculo, estrela... Qual fica na posição 41? Primeiro toque no bloco que se repete. Rever: “No vídeo: pule blocos inteiros sem passar da posição e conte a sobra.”
2. **Agora outro caso:** Agora a posição 54. O bloco já está marcado: pule blocos e escolha o símbolo. Rever: “No vídeo: sobra zero quer dizer que a posição fecha um bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o dia do aluguel

**Clipe:** `video-2-conferir`

**Na tela:** No "A Débora quer saber em que dia da semana cai o aluguel de dez de maio, para não deixar o pagamento para o fim de semana.", apartamento da Débora; ela à mesa com o notebook e a planilha das contas; André no sofá com um livro. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “10/3 é terça.” 2. “Dois meses = 60 dias.” 3. “60 = 7 · 8 + 4.” 4. “Terça + 4 = sábado: pagar na sexta.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha dois usou, sem dizer, que todo mês tem trinta dias.", a linha 2 ganha contorno; ao lado, o calendário com março (31) e abril (30): 31 + 30 = 61. No "Sessenta e um é sete vezes oito, mais cinco.", embaixo: 61 = 7 · 8 + 5 e “terça + 5 = domingo”; o “sábado” da linha 4 é riscado. No "A Débora reescreveu a linha dois: de dez de março a dez de maio são sessenta e um dias, contando o tamanho de cada mês.", Débora risca a linha 2 e escreve “31 de março + 30 de abril = 61 dias.”; André confere no celular. No "Diga em voz alta em que dia da semana cai dez de junho, se dez de maio é domingo, e de quantos dias você precisou.", pausa de 3 s: a solução reescrita parada, com a conta embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora quer saber em que dia da semana cai o aluguel de dez de maio, para não deixar o pagamento para o fim de semana. Hoje é dez de março, uma terça-feira. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: hoje, dez de março, é terça. Dois: dois meses são sessenta dias. Três: sessenta é sete vezes oito, mais quatro. Quatro: terça mais quatro dias, o aluguel vence num sábado; vou pagar na sexta. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha dois usou, sem dizer, que todo mês tem trinta dias. Março tem trinta e um: de dez de março a dez de maio são sessenta e um dias. [confident, clear, unhurried voice] Sessenta e um é sete vezes oito, mais cinco. Terça mais cinco dias: domingo. O resto da divisão por sete só acerta o dia quando o número de dias está certo. [pleased, lively voice] A Débora reescreveu a linha dois: de dez de março a dez de maio são sessenta e um dias, contando o tamanho de cada mês. E vai pagar na sexta do mesmo jeito. [upbeat, encouraging voice] Diga em voz alta em que dia da semana cai dez de junho, se dez de maio é domingo, e de quantos dias você precisou. [short pause] Quando terminar, clique em Concluir aula.
```
