# Aula 28 · Horas, minutos e segundos

**Objetivo observável:** Ler as horas nos dois relógios, contar quanto falta e voltar no tempo para descobrir quando um filme começou.

**Pré-requisitos e apoio:** Contar de 5 em 5 até 60. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-28.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Dois ponteiros, duas contagens

**Clipe:** `video-28-ideia`

**Na tela:** No "Oi!", Dedé no tapete olhando um relógio de ponteiros que marca 4 horas e 10 minutos. Helena à esquerda. No "Qual dos dois ponteiros mostra as horas?", pausa de 3 s: nada se mexe. No "O pequeno.", o ponteiro pequeno acende, um pouco depois do 4. No "Agora siga o grande, laranja.", o caminho do ponteiro grande acende em dois arcos, com o 5 e o 10. No "São quatro horas e dez minutos.", um relógio digital aparece ao lado marcando 4:10. No "O ponteiro está no dois. Não são dois minutos?", o Zappy aparece no canto do tapete, longe do relógio, e fala. No "Seriam duas horas se o pequeno apontasse pro dois, Zappy.", em volta do relógio aparecem 5, 10, 15, ao lado do 1, do 2 e do 3. No "E o desenho do Dedé? Quatro e meia é o mesmo que quatro e trinta. Aponte na tela. Onde o ponteiro grande vai estar quando o desenho começar?", pausa de 3 s: o relógio em 4:10 aguarda o palpite. Dedé aponta o mostrador.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! O desenho do Dedé começa às quatro e meia. Será que já começou? Vamos descobrir que horas são. [curious] Qual dos dois ponteiros mostra as horas? [short pause] [engaging, energetic, conversational voice] O pequeno. O ponteiro pequeno diz a hora, e o grande conta os minutos. Olha o pequeno, azul escuro. Já passou do quatro e ainda não chegou ao cinco. Então são quatro horas e mais alguns minutos. [confident, clear, unhurried voice] Agora siga o grande, laranja. Cada risquinho vale um minuto. Comece no doze, que é o zero. Até o número um, conte os risquinhos. Um, dois, três, quatro, cinco! De um número para o outro são cinco minutos. E do um até o dois, mais cinco. Cinco mais cinco, dez. [pleased, lively voice] São quatro horas e dez minutos. No relógio digital aparece assim: quatro, dois pontinhos, dez. [curious] O ponteiro está no dois. Não são dois minutos? [engaging, energetic, conversational voice] Seriam duas horas se o pequeno apontasse pro dois, Zappy. Quem está ali é o grande. Ele já andou dois grupos de cinco minutos. [upbeat, encouraging voice] E o desenho do Dedé? Quatro e meia é o mesmo que quatro e trinta. Aponte na tela. Onde o ponteiro grande vai estar quando o desenho começar? [short pause] Vamos contar desde o doze. Cinco, dez, quinze, vinte, vinte e cinco, trinta! No seis! Então, às quatro e dez, o desenho ainda não começou.
```

## Parte 2 · Quanto falta para a hora

**Clipe:** `video-28-aplicar`

**Na tela:** No "Lembra do ponteiro grande?", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "São duas e quarenta.", Debinha no quarto ao lado de um relógio digital que marca 2:40. Helena à esquerda. No "Falta muito para as três?", Debinha fala, olhando o relógio; nada mais se mexe. No "Quantos minutos faltam?", pausa de 3 s: nada se mexe. No "Uma hora tem sessenta minutos.", uma linha do tempo de 0 a 60; quarenta já cheios, dois saltos de dez até o 60. No "Dez mais dez dá vinte.", o 20 aparece sobre os dois saltos. No "E para saber quando uma coisa começou, eu volto no relógio.", na linha do tempo, um pino sai das 5 horas e volta dois saltos de dez, até 4h40. No "E num minuto inteiro cabem sessenta segundos.", contador nos últimos três segundos, sem acelerar o ponteiro do relógio. No "No jogo, faça o relógio marcar três e vinte e cinco.", fusão para o palco do jogo da aula 28: o relógio de ponteiros em 3 horas. No "Quando terminar, toque em Conferir e responda à pergunta.", conferir, pergunta e painel de 10 horas com o primeiro avanço no digital. No "No desafio, o filme acabou às quatro e dez.", partir de 4:10 e voltar duas vezes até 4:00. Mostrar 10 dos 50 minutos, sem resolver. No "Depois vem uma pergunta sobre segundos. Quantos segundos tem um minuto mesmo?", pausa de 3 s: relógio de segundos. Aguardar a resposta.

**Fala para ElevenLabs:**

```text
[thoughtful] Lembra do ponteiro grande? De um número para o outro passam cinco minutos. [upbeat, welcoming voice] São duas e quarenta. A Debinha vai ligar para a avó às três horas. [curious] Falta muito para as três? Quantos minutos faltam? [short pause] [confident, clear, unhurried voice] Uma hora tem sessenta minutos. Olha o ponteiro grande no oito. Já passaram quarenta minutos. Vamos até o doze. Do oito até o dez, passaram mais dez minutos. E do dez até o doze, mais dez. Chegamos às três horas! [pleased, lively voice] Dez mais dez dá vinte. Faltam vinte minutos. [engaging, energetic, conversational voice] E para saber quando uma coisa começou, eu volto no relógio. Um filme acabou às cinco em ponto. Durou vinte minutos. Olhe o ponteiro grande voltando. Dez minutos antes, eram quatro e cinquenta. Volto mais dez e chego às quatro e quarenta. Foi aí que o filme começou! E num minuto inteiro cabem sessenta segundos. Veja o contador. Cinquenta e oito, cinquenta e nove, sessenta! Completou um minuto. [upbeat, encouraging voice] No jogo, faça o relógio marcar três e vinte e cinco. Ele começa às três em ponto. Toque em mais cinco minutos. Veja o ponteiro grande andar até o um. Se passar do lugar, toque em menos cinco minutos pra voltar. [engaging, energetic, conversational voice] Quando terminar, toque em Conferir e responda à pergunta. Na segunda rodada, os ponteiros ficam parados. Olhe a hora que eles mostram. Use os botões pra mudar o relógio digital até os dois marcarem a mesma hora. Depois, pense em quanto falta pra próxima hora. No desafio, o filme acabou às quatro e dez. Durou cinquenta minutos. Use o botão de menos cinco minutos pra voltar. Conte quanto já voltou. Cinco, dez. Continue até voltar cinquenta minutos. [curious] Depois vem uma pergunta sobre segundos. Quantos segundos tem um minuto mesmo? [short pause] [upbeat, encouraging voice] Sessenta segundos! Veja quantos já passaram e conte os que faltam pra chegar a sessenta.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.

1. **Como no vídeo:** Faça o relógio de ponteiros marcar 3:25. Rever: “No vídeo: o ponteiro pequeno diz a hora, e o grande conta os minutos.”
2. **Agora outro caso:** Leia os ponteiros e acerte o relógio digital. Rever: “No vídeo: uma hora tem sessenta minutos.”
3. **Agora um desafio:** O filme acabou às 4:10 e durou 50 minutos. Volte o relógio até a hora do começo. Rever: “No vídeo: para saber quando uma coisa começou, eu volto no relógio.”

**Verificação da apostila:** São 7:35. Quantos minutos faltam para as 8 horas? Referência para quem acompanha: De 35 até 60: 25 minutos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
