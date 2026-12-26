# Aula 8 · Ler dados antes de calcular

**Objetivo observável:** Ler o nome de cada barra antes de contar, juntar as barras e mudar só a barra que mudou.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Leitura compartilhada, desenhos, materiais e instruções curtas. Passar do objeto ao desenho e depois ao símbolo.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-08.storyboard.md) e `producao-flat2d/cenas.json`. Veja as gravações e os editáveis na [revisão de produção](../producao-flat2d/REVISAO-DE-PRODUCAO.md).

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.

**Modelo:** Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.

**Participação:** Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.

**Retirada:** Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.

**Evidência:** Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O nome diz o que a barra conta

**Clipe:** `video-8-ideia`

**Na tela:** No "Oi!", Debinha à mesa com uma folha grande e lápis de cor. Helena à esquerda. No "Ela desenhou um gráfico.", gráfico de colunas: cachorro com 4 quadradinhos, gato com 2, peixe com 1; o desenho e o nome de cada bicho embaixo da barra. No "Quantas pessoas responderam à pesquisa da Debinha?", pausa de 3 s: nada se mexe. No "Primeiro eu leio o nome de cada barra, para saber o que ela conta.", o nome de cada barra ganha contorno, um de cada vez. No "Então junto as três: quatro, mais dois, seis, mais um, sete.", cada barra acende quando é contada; o 7 aparece grande. No "Sete pessoas responderam.", o 7 ao lado do gráfico; Debinha comemora. No "Aponte para a barra mais alta e diga o que ela conta.", pausa de 3 s: o gráfico parado; a barra do cachorro pulsa de leve.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Oi! A Debinha fez uma pesquisa na família: qual é o seu bicho favorito? Cada pessoa escolheu um só. [engaging, energetic, conversational voice] Ela desenhou um gráfico. Cada quadradinho é uma pessoa, e embaixo de cada barra está o nome do bicho: cachorro, gato e peixe. [curious] Quantas pessoas responderam à pesquisa da Debinha? [short pause] [engaging, energetic, conversational voice] Primeiro eu leio o nome de cada barra, para saber o que ela conta. Cada barra conta um bicho diferente. [confident, clear, unhurried voice] Então junto as três: quatro, mais dois, seis, mais um, sete. [pleased, lively voice] Sete pessoas responderam. [upbeat, encouraging voice] Aponte para a barra mais alta e diga o que ela conta. [short pause] [pleased, lively voice] É a do cachorro: quatro pessoas!
```

## Parte 2 · Só muda a barra que mudou

**Clipe:** `video-8-ideia-1`

**Na tela:** No "O nome embaixo da barra diz o que ela conta.", o desenho da ideia da parte 1, pequeno, ao lado da Helena. No "A vovó chegou para o almoço e também respondeu à pesquisa da Debinha: o bicho favorito dela é o gato.", o gráfico da pesquisa na mesa; um retrato desenhado da vovó com um gato aparece ao lado. Helena à esquerda. No "Qual barra do gráfico vai mudar?", pausa de 3 s: nada se mexe. No "Só a barra do gato ganha um quadradinho.", um quadradinho novo sobe na barra do gato; as outras ficam paradas. No "E o total passa de sete para oito: chegou uma pessoa.", o 7 vira 8. No "Quando chega um dado novo, leia o nome e mude só a barra dele.", o gráfico parado; a Debinha comemora. No "Agora é a sua vez, com um gráfico de frutas: maçã, banana e uva.", fusão para o palco do jogo da aula 8: as três barras de frutas. No "Quantas frutas o gráfico conta ao todo?", pausa de 3 s: as barras paradas, sem total.

**Fala para ElevenLabs:**

```text
[thoughtful] O nome embaixo da barra diz o que ela conta. [upbeat, welcoming voice] A vovó chegou para o almoço e também respondeu à pesquisa da Debinha: o bicho favorito dela é o gato. [curious] Qual barra do gráfico vai mudar? [short pause] [engaging, energetic, conversational voice] Só a barra do gato ganha um quadradinho. A do cachorro e a do peixe continuam iguais, porque ninguém novo escolheu esses bichos. [pleased, lively voice] E o total passa de sete para oito: chegou uma pessoa. [engaging, energetic, conversational voice] Quando chega um dado novo, leia o nome e mude só a barra dele. [upbeat, encouraging voice] Agora é a sua vez, com um gráfico de frutas: maçã, banana e uva. [curious] Quantas frutas o gráfico conta ao todo? [short pause] [upbeat, encouraging voice] Toque em cada barra uma vez. Veja a conta se formar, some e escolha o total. Na outra rodada, chegam mais duas bananas. Toque na barra que vai crescer. Na tabela, procure a banana e toque no mais um, uma vez para cada banana que chegou. Confira a barra e escolha o novo total.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Quantas frutas há ao todo? Toque em cada barra para juntar. Rever: “No vídeo: primeiro eu leio o nome de cada barra, para saber o que ela conta.”
2. **Agora outro caso:** Chegaram duas bananas. Toque na barra que vai mudar. Rever: “No vídeo: quando chega um dado novo, leia o nome e mude só a barra dele.”

**Verificação da apostila:** Numa pesquisa, 4 pessoas escolheram cachorro, 6 escolheram gato e 3 escolheram peixe. Quantas pessoas responderam? Referência para quem acompanha: Junte as três barras: 4, mais 6, mais 3 dá 13.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: contar duas vezes

**Clipe:** `video-8-conferir`

**Na tela:** No "O Dedé está brincando de feirante, e a tabela da banca dele diz: maçãs, cinco; bananas, três; todas as frutas, oito.", banca de feira de brincadeira com caixas de frutas e uma tabela de três linhas: maçãs 5, bananas 3, todas 8. Helena à esquerda. No "Ele quis saber quantas frutas tinha e somou as três linhas.", as três linhas acendem juntas. No "Cinco, mais três, mais oito: dezesseis frutas!", Dedé fala, orgulhoso, atrás da banca; um balão mostra o 16. No "O que aconteceu?", pausa de 3 s: nada se mexe. No "Olhe a última linha.", a linha "todas" se liga com setas às linhas das maçãs e das bananas. No "A banca tem oito frutas, como a própria tabela já dizia.", o balão do 16 some; o Dedé ri. No "Antes de somar, leia o nome de cada linha.", os nomes das linhas ganham contorno. No "Explique com as suas palavras por que não são dezesseis frutas.", pausa de 3 s: a cena parada na banca.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está brincando de feirante, e a tabela da banca dele diz: maçãs, cinco; bananas, três; todas as frutas, oito. [thoughtful] Ele quis saber quantas frutas tinha e somou as três linhas. [interested, animated voice] Cinco, mais três, mais oito: dezesseis frutas! [curious] O que aconteceu? [short pause] [reassuring, encouraging voice] Olhe a última linha. Ela já mostra o total das maçãs e das bananas. Se a gente somar esse oito de novo, vai contar cada fruta duas vezes. [pleased, lively voice] A banca tem oito frutas, como a própria tabela já dizia. [engaging, energetic, conversational voice] Antes de somar, leia o nome de cada linha. [upbeat, encouraging voice] Explique com as suas palavras por que não são dezesseis frutas. [short pause] Cada fruta entra na contagem uma vez só.
```
