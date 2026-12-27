# Aula 16 · O que muda e o que se conserva

**Objetivo observável:** Prever a posição depois de muitos giros de um quarto de volta tirando as voltas inteiras, escrever o número de passos como quatro vezes as voltas mais o resto, e justificar que as voltas inteiras conservam a posição e só o resto a muda.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-16.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A volta inteira não muda nada

**Clipe:** `video-16-ideia`

**Na tela:** No "A Débora abre o cofre do escritório.", escritório de contabilidade; Débora diante do cofre, com a marca do botão para cima. Helena à esquerda. No "Depois de dezenove cliques no sentido do relógio, para onde aponta a marca?", o botão do cofre em detalhe, com a marca para cima e uma seta curva de “+ 1/4” no sentido do relógio. No "Quatro cliques fazem uma volta inteira, e uma volta inteira leva a marca de volta ao começo.", a marca gira de quarto em quarto; a cada 4 cliques, volta para cima e uma ficha “1 volta” aparece; quatro fichas. No "Se faz tempo que você não faz divisão com resto: dezenove dividido por quatro dá quatro e sobram três, porque quatro vezes quatro é dezesseis.", embaixo: 19 = 4 · 4 + 3; sob o primeiro 4, “clique por volta”; sob o segundo, “voltas”; sob o 3, “sobram”. No "Em geral: n cliques são quatro vezes q, mais r, com r de zero a três.", n = 4q + r, com 0 ≤ r < 4; a roda gira três quartos a partir de cima e para à esquerda. No "Por que vale: cada volta inteira devolve a marca ao mesmo lugar, então só os quartos que sobram mudam a posição.", as fichas das voltas ficam cinza com “não muda”; o r ganha contorno com “muda”; ao lado, “r < 4”. No "Uma decisão do mesmo tipo, com o relógio: um plantão começa às nove da manhã e dura cinquenta horas.", o quadro de decisão aparece com as três áreas fixas; em Situação: “plantão às 9h; dura 50 h; termina a que horas?”. No "Três caminhos: tirar os dias inteiros e somar às nove o que sobra; contar só os dias, dois, e dizer que termina às nove de novo; ou perguntar à chefia.", pausa de 3 s: em Caminhos: “Tirar os dias inteiros e somar o resto”; “Só os dias: 2, às 9h de novo”; “Perguntar à chefia”. No "O primeiro: cinquenta horas são dois dias inteiros e mais duas horas.", o primeiro caminho ganha contorno; em Razão: “50 = 2 · 24 + 2; os dias inteiros não mudam a hora”. No "Diga em voz alta a que horas terminaria um plantão de sessenta horas, começando às nove.", pausa de 3 s: o quadro de decisão completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora abre o cofre do escritório. O botão do segredo tem uma marca e gira um quarto de volta a cada clique. [curious] Depois de dezenove cliques no sentido do relógio, para onde aponta a marca? [engaging, energetic, conversational voice] Quatro cliques fazem uma volta inteira, e uma volta inteira leva a marca de volta ao começo. Então quatro, oito, doze e dezesseis cliques deixam a marca para cima. [confident, clear, unhurried voice] Se faz tempo que você não faz divisão com resto: dezenove dividido por quatro dá quatro e sobram três, porque quatro vezes quatro é dezesseis. Em geral: n cliques são quatro vezes q, mais r, com r de zero a três. Os q são as voltas inteiras; o r, os quartos que sobram. Aqui sobram três: a marca aponta para a esquerda. [thoughtful] Por que vale: cada volta inteira devolve a marca ao mesmo lugar, então só os quartos que sobram mudam a posição. A condição é o resto menor que quatro, o tamanho de uma volta. [engaging, energetic, conversational voice] Uma decisão do mesmo tipo, com o relógio: um plantão começa às nove da manhã e dura cinquenta horas. [curious] Três caminhos: tirar os dias inteiros e somar às nove o que sobra; contar só os dias, dois, e dizer que termina às nove de novo; ou perguntar à chefia. Qual responde a que horas termina? [short pause] [pleased, lively voice] O primeiro: cinquenta horas são dois dias inteiros e mais duas horas. Os dias inteiros devolvem o relógio às nove; as duas horas que sobram levam às onze. [upbeat, encouraging voice] Diga em voz alta a que horas terminaria um plantão de sessenta horas, começando às nove. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · De quatro em quatro ou pela divisão

**Clipe:** `video-16-ideia-1`

**Na tela:** No "No balcão da loja, o mostruário giratório de tintas tem quatro faces.", balcão da loja; o mostruário de quatro faces com a das tintas brancas para a frente; André atrás do balcão; Débora com o contador de atendimentos no celular: “27”. Helena à esquerda. No "Se dá seis voltas e pouco, é o seis que importa, não?", Débora fala, olhando o contador; nada mais se mexe. No "Contando de quatro em quatro: quatro, oito, doze, até vinte e quatro, seis voltas inteiras, e mais três clientes.", na metade esquerda, a contagem de quatro em quatro: seis fichas “1 volta” e três quartos de volta a mais. No "O André divide: vinte e sete é quatro vezes seis, mais três.", na metade direita, na mesma altura: 27 = 4 · 6 + 3; o 6 com “voltas: não mudam”; o 3 com “decide”. No "E com duzentos e um clientes num dia de promoção?", pausa de 3 s: as duas metades paradas; o 27 pisca e vira 201. No "Contar de quatro em quatro até duzentos cansa.", na esquerda, a contagem vira reticências; na direita, 201 = 4 · 50 + 1. No "A contagem mostra as voltas acontecendo; a divisão chega direto ao resto, com qualquer número.", embaixo da esquerda, “mostra as voltas”; embaixo da direita, “direto ao resto, qualquer n”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Uma volta tem 4”, “Tirar voltas”, “O que sobra”. No "A roda começa com a seta para cima e vai dar doze passos de um quarto de volta.", visual do jogo: a roda com a seta assimétrica para cima e o botão “+1 quarto”. No "Antes de girar, aposte: depois de doze quartos de volta, a seta termina na posição do início?", pausa de 3 s: a roda parada na posição do começo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No balcão da loja, o mostruário giratório de tintas tem quatro faces. O André gira um quarto de volta a cada cliente atendido, começando pela face das tintas brancas. Hoje foram vinte e sete clientes até o almoço. [thoughtful] Se dá seis voltas e pouco, é o seis que importa, não? [engaging, energetic, conversational voice] Contando de quatro em quatro: quatro, oito, doze, até vinte e quatro, seis voltas inteiras, e mais três clientes. O mostruário fica três quartos girado. [confident, clear, unhurried voice] O André divide: vinte e sete é quatro vezes seis, mais três. O seis conta as voltas inteiras, que não mudam nada; o três é o que sobra, e é ele que decide. [curious] E com duzentos e um clientes num dia de promoção? Qual método você usaria? [short pause] [reassuring, encouraging voice] Contar de quatro em quatro até duzentos cansa. Dividindo: duzentos e um é quatro vezes cinquenta, mais um; o mostruário fica um quarto girado. [pleased, lively voice] A contagem mostra as voltas acontecendo; a divisão chega direto ao resto, com qualquer número. As voltas inteiras não mudam a posição; quem decide é o que sobra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: uma volta tem quatro quartos, tirar voltas, ver o que sobra. [engaging, energetic, conversational voice] A roda começa com a seta para cima e vai dar doze passos de um quarto de volta. [curious] Antes de girar, aposte: depois de doze quartos de volta, a seta termina na posição do início? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** A roda gira um quarto de volta a cada passo. Dê 12 passos com o botão +1 quarto. Rever: “No vídeo: uma volta inteira leva a marca de volta ao começo.”
2. **Agora outro caso:** Agora são 14 passos. Gire a roda; o +1 volta já está liberado. Rever: “No vídeo: as voltas inteiras não mudam a posição; quem decide é o que sobra.”

**Verificação da apostila:** Uma roda avança um quarto de volta horário a cada passo. Após 14 passos, quantos quartos horários desde a posição inicial descrevem a posição final? Referência para quem acompanha: Reduza 14 módulo quatro: resto 2.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o resto zero

**Clipe:** `video-16-conferir`

**Na tela:** No "No escritório, o café da tarde segue um rodízio de quatro colegas, e a Débora é a primeira da lista.", escritório; o quadro de avisos com o rodízio: “1. Débora, 2., 3., 4.”; Débora com a agenda; André passa com uma caneca. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Rodízio de 4; hoje é a 1ª.” 2. “Tirar as rodadas de 4.” 3. “28 = 4 · 7 + 0.” 4. “Resto 0 não existe: é a 4ª pessoa.”. No "Procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "A linha quatro.", a linha 4 ganha contorno; ao lado, a roda do rodízio com quatro posições: sete voltas inteiras e a seta parada na posição de hoje. No "Quem conta a partir de hoje chama hoje de posição zero; o resto diz quantas posições andar.", embaixo das linhas: “hoje = posição 0; resto r = andar r posições”. No "A Débora reescreveu a linha quatro: resto zero, o café volta para ela.", Débora risca a linha 4 e escreve “Resto 0: volta à 1ª, eu.”; André confere. No "Diga em voz alta de quem será o café daqui a vinte e nove dias de trabalho.", pausa de 3 s: a solução reescrita parada, com a roda do rodízio ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, o café da tarde segue um rodízio de quatro colegas, e a Débora é a primeira da lista. Hoje é o dia dela. Ela quer marcar na agenda de quem será o café daqui a vinte e oito dias de trabalho. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: dados, rodízio de quatro, hoje é a primeira. Dois: método, tirar as rodadas inteiras de quatro. Três: conta, vinte e oito é quatro vezes sete, resto zero. Quatro: resto zero é a posição zero, que não existe; então o café é da quarta pessoa. [curious] Procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha quatro. O resto conta quantos passos andar a partir de hoje: resto zero é não andar nada, voltar ao começo. Sete rodadas inteiras devolvem o café à Débora. [confident, clear, unhurried voice] Quem conta a partir de hoje chama hoje de posição zero; o resto diz quantas posições andar. Resto zero é o mesmo lugar do começo, como a seta que volta para cima. [pleased, lively voice] A Débora reescreveu a linha quatro: resto zero, o café volta para ela. [upbeat, encouraging voice] Diga em voz alta de quem será o café daqui a vinte e nove dias de trabalho. [short pause] Quando terminar, clique em Concluir aula.
```
