# Aula 2 · Frações com um inteiro de referência

**Objetivo observável:** Tirar uma fração e depois uma fração do que restou dizendo qual é o inteiro em cada passo, escrever o que sobra como fração da fração e prever que essa fração não muda quando o tamanho do começo muda.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-02.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um terço de quê?

**Clipe:** `video-2-ideia`

**Na tela:** No "O treino da olimpíada da Debinha tem duas horas, cento e vinte minutos.", sala do 9º ano; Debinha de uniforme diante do quadro branco com o cronograma do treino: 120 min. Helena à esquerda. No "Antes de calcular, estime: sobra mais ou menos que uma hora para a correção em grupo?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação pulsa. No "A hipótese da Debinha: um terço de cento e vinte são quarenta, então saem trinta mais quarenta, e sobram cinquenta minutos.", na área Hipótese: 30 + 40 = 70 e 120 − 70 = 50. No "No teste, a barra de cento e vinte minutos é cortada em quatro partes de trinta, e a revisão usa uma.", uma barra de 120 min se corta em quatro partes de 30; a primeira fica cinza; as outras três ganham contorno grosso, com 90 em cima. No "Um terço do resto é um terço de noventa, ou seja, trinta.", o trecho contornado se corta em três partes de 30; uma fica cinza; 60 aparece sobre o que sobrou; na área Hipótese, o 50 é riscado. No "Em fração do treino todo: um terço do resto é um terço de três quartos, um terço vezes três quartos, que dá um quarto.", embaixo da barra: 1/3 · 3/4 = 1/4, com o rótulo “do resto” sob o 1/3 e “do treino” sob o 3/4. No "E o que sobra é dois terços de três quartos: metade do treino.", ao lado: 2/3 · 3/4 = 1/2; o trecho de 60 min acende e cobre exatamente metade da barra. No "Essa multiplicação só vale porque cada passo diz de qual inteiro é a fração.", Helena de frente; ao lado dela, “1/3 do resto” e “1/3 do treino todo” em dois cartões, o segundo com um ponto de interrogação. No "Aponte na barra o inteiro do segundo passo e diga quanto vale cada parte dele.", pausa de 3 s: a barra parada, com o primeiro quarto cinza e o resto contornado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O treino da olimpíada da Debinha tem duas horas, cento e vinte minutos. Um quarto do tempo vai para revisar a prova passada, e um terço do que resta vai para problemas novos. [curious] Antes de calcular, estime: sobra mais ou menos que uma hora para a correção em grupo? [short pause] [thoughtful] A hipótese da Debinha: um terço de cento e vinte são quarenta, então saem trinta mais quarenta, e sobram cinquenta minutos. [confident, clear, unhurried voice] No teste, a barra de cento e vinte minutos é cortada em quatro partes de trinta, e a revisão usa uma. Sobram noventa minutos. Depois do primeiro passo, o resto vira o novo inteiro. [pleased, lively voice] Um terço do resto é um terço de noventa, ou seja, trinta. Sobram sessenta minutos, e não cinquenta. [confident, clear, unhurried voice] Em fração do treino todo: um terço do resto é um terço de três quartos, um terço vezes três quartos, que dá um quarto. A fração da fração se multiplica. E o que sobra é dois terços de três quartos: metade do treino. [thoughtful] Essa multiplicação só vale porque cada passo diz de qual inteiro é a fração. Se o cronograma dissesse um terço do treino todo, o segundo passo não dependeria do primeiro. [upbeat, encouraging voice] Aponte na barra o inteiro do segundo passo e diga quanto vale cada parte dele. [short pause] O inteiro agora tem noventa minutos. Um terço dele vale trinta.
```

## Parte 2 · Se a verba muda

**Clipe:** `video-2-ideia-1`

**Na tela:** No "O grêmio guardou oitocentos reais para a viagem de formatura do nono ano.", sala do grêmio; Dedé e Debinha diante da TV com a planilha da verba: 800 reais, transporte, hospedagem e alimentação. Helena à esquerda. No "Dá para saber quanto sobra sem refazer tudo?", pausa de 3 s: o 800 da planilha troca para 1200; as outras células ficam vazias. No "A Debinha refez passo a passo, numa solução em linhas: um quarto de mil e duzentos, trezentos; restam novecentos; um terço de novecentos, trezentos; sobram seiscentos.", na metade esquerda, a solução em linhas numeradas da Debinha, uma de cada vez: 1. 1200 ÷ 4 = 300. 2. Restam 900. 3. 900 ÷ 3 = 300. 4. Sobram 600. No "Ela conferiu a última linha pelo critério de reconstruir o total: trezentos mais trezentos mais seiscentos dá mil e duzentos.", a linha 4 ganha contorno; embaixo, 300 + 300 + 600 = 1200 com um visto. No "O Dedé usou a fração da fração: sobram dois terços de três quartos, que é metade da verba, seja ela qual for.", na metade direita, na mesma altura, 2/3 · 3/4 = 1/2 sobre duas barras na mesma escala, de 800 e de 1200, cada uma com a metade acesa. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "As linhas da Debinha mostram cada valor e se conferem pela soma.", embaixo das linhas, o rótulo “Cada valor”; embaixo das barras, “Qualquer verba”; um cartão “100 reais fixos” com um ponto de interrogação aparece sobre as barras. No "Agora é a sua vez, com uma barra.", fusão para o palco do jogo da aula 2; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Usar a metade”, “Terço do resto”, “Contar o que sobra”. No "A barra tem trinta peças.", visual do jogo: a barra de 30 peças inteira, sem nenhum corte. No "Antes de cortar, aposte: vão sobrar mais ou menos que um quarto da barra?", pausa de 3 s: nenhum corte aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio guardou oitocentos reais para a viagem de formatura do nono ano. Um quarto vai para o transporte, e um terço do resto, para a hospedagem. Sobram quatrocentos para a alimentação. [curious] Depois de uma rifa, a verba subiu para mil e duzentos reais. Dá para saber quanto sobra sem refazer tudo? [short pause] [engaging, energetic, conversational voice] A Debinha refez passo a passo, numa solução em linhas: um quarto de mil e duzentos, trezentos; restam novecentos; um terço de novecentos, trezentos; sobram seiscentos. [confident, clear, unhurried voice] Ela conferiu a última linha pelo critério de reconstruir o total: trezentos mais trezentos mais seiscentos dá mil e duzentos. [engaging, energetic, conversational voice] O Dedé usou a fração da fração: sobram dois terços de três quartos, que é metade da verba, seja ela qual for. [curious] O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] As linhas da Debinha mostram cada valor e se conferem pela soma. A conta do Dedé mostra que a fração que sobra não depende do tamanho do começo. Mas ela só vale se todos os passos forem frações: com uma hospedagem de cem reais fixos, não serviria. [upbeat, encouraging voice] Agora é a sua vez, com uma barra. O plano tem três passos: usar a metade, um terço do resto e contar o que sobra. [engaging, energetic, conversational voice] A barra tem trinta peças. [curious] Antes de cortar, aposte: vão sobrar mais ou menos que um quarto da barra? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Comece pela metade: corte a barra em 2 partes iguais. Rever: “No vídeo: depois do primeiro passo, o resto vira o novo inteiro.”
2. **Agora outro caso:** Outra barra, o mesmo plano. Comece pela metade. Rever: “No vídeo: a fração que sobra não depende do tamanho do começo.”

**Verificação da apostila:** Uma coleção tem 24 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram? Referência para quem acompanha: Após usar metade, restam 12. Um terço dessas é 4; sobram 8.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: de qual inteiro é o quinto?

**Clipe:** `video-2-conferir`

**Na tela:** No "A horta comunitária do bairro recebeu setenta mudas de alface.", horta comunitária; Debinha agachada perto das bandejas de mudas; Dedé com um regador. Helena à esquerda. No "A Debinha escreveu a solução em linhas.", solução em linhas numeradas, uma de cada vez: 1. 70 ÷ 2 = 35; restam 35. 2. 70 ÷ 5 = 14. 3. 35 − 14 = 21. Resposta: 21 mudas. No "Somei as três partes e deu setenta, então para mim está certo.", Dedé fala, apontando a soma com o regador na outra mão; as três linhas paradas. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha dois.", ao lado das linhas, 35 + 14 + 21 = 70 com um visto apagado; a linha 2 ganha contorno, com o rótulo “de qual inteiro?”. No "No segundo passo, o inteiro é o resto, trinta e cinco mudas.", uma barra de 70 quadradinhos: os 35 primeiros cinza; os 35 restantes contornados e cortados em cinco partes de 7; uma parte acende. No "A Debinha refez a linha dois com o resto: saem sete mudas para a creche, e sobram vinte e oito.", Debinha risca a linha 2 e escreve 35 ÷ 5 = 7; a resposta troca 21 por 28; Dedé confere a bandeja. No "Refaça em voz alta, como se fosse para a Debinha: se a horta recebesse noventa mudas, quantas sobrariam, e qual é o inteiro em cada passo?", pausa de 3 s: a cena parada na solução corrigida, com a barra ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A horta comunitária do bairro recebeu setenta mudas de alface. Metade foi para os canteiros da escola, e um quinto do resto, para a creche da rua de trás. [engaging, energetic, conversational voice] A Debinha escreveu a solução em linhas. Linha um: metade de setenta, trinta e cinco; restam trinta e cinco. Linha dois: um quinto de setenta, catorze. Linha três: trinta e cinco menos catorze, vinte e um. Resposta: vinte e uma mudas. [confident, clear, unhurried voice] Somei as três partes e deu setenta, então para mim está certo. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha dois. A conferência pela soma não pega esse erro. O critério que pega é outro: em cada passo, diga qual é o inteiro. [confident, clear, unhurried voice] No segundo passo, o inteiro é o resto, trinta e cinco mudas. Um quinto de trinta e cinco é sete, e cinco vezes sete volta aos trinta e cinco: confere. [pleased, lively voice] A Debinha refez a linha dois com o resto: saem sete mudas para a creche, e sobram vinte e oito. [upbeat, encouraging voice] Refaça em voz alta, como se fosse para a Debinha: se a horta recebesse noventa mudas, quantas sobrariam, e qual é o inteiro em cada passo? [short pause] Metade de noventa dá quarenta e cinco. Um quinto disso vai para a creche e sobram trinta e seis.
```
