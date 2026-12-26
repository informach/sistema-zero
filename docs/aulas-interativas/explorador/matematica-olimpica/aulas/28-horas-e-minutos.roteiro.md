# Aula 28 · Horas, minutos e segundos

**Objetivo observável:** Ler o relógio de ponteiros e o digital e achar quanto falta para uma hora completa.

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

**Na tela:** No "O Dedé quer saber que horas são para não perder o desenho animado.", Dedé no tapete olhando um relógio de ponteiros que marca 4 horas e 10 minutos. Helena à esquerda. No "Qual ponteiro você olha primeiro?", pausa de 3 s: nada se mexe. No "O pequeno.", o ponteiro pequeno acende, um pouco depois do 4. No "O grande anda cinco minutos de um número para o outro.", o caminho do ponteiro grande acende em dois arcos, com o 5 e o 10. No "São quatro horas e dez minutos.", um relógio digital aparece ao lado marcando 4:10. No "O ponteiro está no dois. Não são dois minutos?", o Zappy aparece no canto do tapete, longe do relógio, e fala. No "Não, Zappy: aquele dois é das horas.", em volta do relógio aparecem 5, 10, 15, ao lado do 1, do 2 e do 3. No "Conte comigo, de cinco em cinco, até o número seis do relógio.", pausa de 3 s: volta à sala; o relógio parado, com os minutos em volta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé quer saber que horas são para não perder o desenho animado. [curious] Qual ponteiro você olha primeiro? [short pause] [engaging, energetic, conversational voice] O pequeno. O ponteiro pequeno diz a hora, e o grande conta os minutos. O pequeno passou do quatro: são quatro horas e alguma coisa. [confident, clear, unhurried voice] O grande anda cinco minutos de um número para o outro. Do doze até o um, cinco. Até o dois, dez. [pleased, lively voice] São quatro horas e dez minutos. No relógio digital aparece assim: quatro, dois pontinhos, dez. [curious] O ponteiro está no dois. Não são dois minutos? [engaging, energetic, conversational voice] Não, Zappy: aquele dois é das horas. Para os minutos, conto de cinco em cinco. [upbeat, encouraging voice] Conte comigo, de cinco em cinco, até o número seis do relógio. [short pause] Cinco, dez, quinze, vinte, vinte e cinco, trinta minutos.
```

## Parte 2 · Quanto falta para a hora

**Clipe:** `video-28-aplicar`

**Na tela:** No "No relógio, os minutos contam de cinco em cinco.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "São duas e quarenta.", Debinha no quarto ao lado de um relógio digital que marca 2:40. Helena à esquerda. No "Falta muito para as três?", Debinha fala, olhando o relógio; nada mais se mexe. No "Quantos minutos faltam?", pausa de 3 s: nada se mexe. No "Uma hora tem 60 minutos.", uma linha do tempo de 0 a 60; quarenta já cheios, dois saltos de dez até o 60. No "Faltam vinte minutos.", o 20 aparece sobre os dois saltos. No "E para saber quando uma coisa começou, eu volto no relógio.", na linha do tempo, um pino sai das 5 horas e volta dois saltos de dez, até 4h40. No "E cada minuto tem sessenta segundos.", o ponteiro dos segundos dá uma volta; ao lado, duas mãos batem uma palma. No "Agora é a sua vez: o relógio marca três horas.", fusão para o palco do jogo da aula 28: o relógio de ponteiros em 3 horas. No "Em qual número o ponteiro grande vai parar?", pausa de 3 s: os ponteiros não andam.

**Fala para ElevenLabs:**

```text
[thoughtful] No relógio, os minutos contam de cinco em cinco. [upbeat, welcoming voice] São duas e quarenta. A Debinha vai ligar para a avó às três horas. [curious] Falta muito para as três? Quantos minutos faltam? [short pause] [confident, clear, unhurried voice] Uma hora tem 60 minutos. Já passaram quarenta. De quarenta até sessenta: dez, vinte. [pleased, lively voice] Faltam vinte minutos. [engaging, energetic, conversational voice] E para saber quando uma coisa começou, eu volto no relógio. Acabou às cinco e durou vinte minutos? Volto vinte: começou às quatro e quarenta. E cada minuto tem sessenta segundos. Um segundo passa rápido: é o tempo de uma palma. [upbeat, encouraging voice] Agora é a sua vez: o relógio marca três horas. Leve os ponteiros até três e vinte e cinco. [curious] Em qual número o ponteiro grande vai parar? [short pause] [upbeat, encouraging voice] Comece no doze e conte de cinco em cinco.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois.

1. **Como no vídeo:** Faça o relógio de ponteiros marcar 3:25. Rever: “No vídeo: o ponteiro pequeno diz a hora, e o grande conta os minutos.”
2. **Agora outro caso:** Leia os ponteiros e acerte o relógio digital. Rever: “No vídeo: uma hora tem 60 minutos.”
3. **Agora um desafio:** O filme acabou às 4:10 e durou 50 minutos. Volte o relógio até a hora do começo. Rever: “No vídeo: para saber quando uma coisa começou, eu volto no relógio.”

**Verificação da apostila:** São 7:35. Quantos minutos faltam para as 8 horas? Referência para quem acompanha: De 35 até 60: 25 minutos.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
