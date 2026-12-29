# Aula 30 · Somar linhas, colunas e diagonais sem tentar às cegas

**Objetivo observável:** Achar a soma de cada linha do quadrado mágico somando todos os números e repartindo em três, completar a grade pelas linhas com uma casa só vazia e prever quanto a soma cresce quando todos os números crescem igual.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-30.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A soma que cada linha precisa ter

**Clipe:** `video-30-ideia`

**Na tela:** No "Para a gincana do grêmio, a Debinha quer pôr as dezenas de dez a noventa numa grade de três por três, com a mesma soma em cada linha, coluna e diagonal.", sala do grêmio; sobre a mesa, uma grade 3 × 3 de papelão e nove cartões: 10, 20, … 90; Dedé e Debinha de uniforme. Helena à esquerda. No "Vou pondo e trocando até todas as linhas darem certo.", Debinha fala, segurando os cartões sobre a grade; nada mais se mexe. No "Depois de dez trocas, uma linha deu certo, e as outras não.", na área Hipótese do quadro de investigação, a grade bagunçada com uma linha verde e as outras vermelhas. No "Dá para saber quanto cada linha precisa somar antes de pôr qualquer número?", pausa de 3 s: nada se mexe; uma interrogação ao lado de cada linha. No "O Dedé olhou para as linhas: as três juntas usam cada número uma vez.", na área Teste, a grade vazia; as três linhas acendem uma de cada vez, e os nove cartões caem, cada um numa linha. No "Dez mais vinte, até noventa, dá quatrocentos e cinquenta.", embaixo: 10 + 20 + … + 90 = 450 e 450 ÷ 3 = 150. No "Na notação, três éle é igual a ésse: éle é a soma de uma linha, e ésse, a soma de todos os números.", embaixo da conta: 3L = S, com “L: a soma de uma linha” e “S: a soma de todos” embaixo das letras; depois, L = S ÷ 3. No "A conta diz quanto cada linha precisa somar, mas não monta a grade.", uma grade com duas casas de uma linha preenchidas; a casa vazia dessa linha pulsa. No "Explique em voz alta por que dá para repartir a soma total em três partes iguais.", pausa de 3 s: volta à grade vazia e à conta, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a gincana do grêmio, a Debinha quer pôr as dezenas de dez a noventa numa grade de três por três, com a mesma soma em cada linha, coluna e diagonal. [confident, clear, unhurried voice] Vou pondo e trocando até todas as linhas darem certo. [thoughtful] Depois de dez trocas, uma linha deu certo, e as outras não. [curious] Dá para saber quanto cada linha precisa somar antes de pôr qualquer número? [short pause] [confident, clear, unhurried voice] O Dedé olhou para as linhas: as três juntas usam cada número uma vez. Então a soma de todos se reparte igualmente entre as três. Dez mais vinte, até noventa, dá quatrocentos e cinquenta. Repartido em três: cento e cinquenta por linha. Na notação, três éle é igual a ésse: éle é a soma de uma linha, e ésse, a soma de todos os números. [thoughtful] A conta diz quanto cada linha precisa somar, mas não monta a grade. Para montar, comece pela linha que tem uma casa só vazia. [upbeat, encouraging voice] Explique em voz alta por que dá para repartir a soma total em três partes iguais. [short pause] Cada linha tem a mesma soma e cada casa entra uma vez.
```

## Parte 2 · Todos crescem igual

**Clipe:** `video-30-aplicar`

**Na tela:** No "Na segunda rodada da gincana, os números passaram a ser de vinte a cem, de dez em dez.", sala do grêmio; os nove cartões trocam de número: 20, 30, … 100; Dedé e Debinha diante da grade. Helena à esquerda. No "A Debinha refez a conta toda: vinte mais trinta, até cem, dá quinhentos e quarenta, e dividido por três, cento e oitenta.", na metade esquerda: 20 + 30 + … + 100 = 540 e 540 ÷ 3 = 180. No "O Dedé foi por um atalho: cada número cresceu dez, e cada linha tem três números.", na metade direita, na mesma altura: uma linha com três cartões, cada um com “+10”; embaixo, 150 + 3 × 10 = 180. No "Antes, a Debinha tinha anotado em linhas: um, cada número cresceu dez.", a anotação da Debinha em três linhas numeradas: “1. Cada número cresceu 10.”, “2. Cada linha cresce 10.”, “3. 150 + 10 = 160.”. No "Pelo critério de contar quantos números cada linha tem, qual linha falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha dois.", a linha 2 fica riscada; numa linha da grade, os três cartões mostram “+10” cada um. No "E se só o noventa crescesse, o atalho ainda funcionava?", o Zappy pousa no canto da mesa, longe da grade e das contas, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", as duas metades lado a lado; numa grade de exemplo, só o cartão de 90 cresce, e as linhas que passam por ele ficam vermelhas. No "Agora é a sua vez.", fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”. No "Os números vão de cinco a treze, e alguns já estão na grade.", visual do jogo: a grade com as casas dadas e as peças soltas na bandeja, sem nenhum total. No "Antes de somar, aposte: a soma de cada linha passa de trinta?", pausa de 3 s: nenhuma peça entra na grade.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na segunda rodada da gincana, os números passaram a ser de vinte a cem, de dez em dez. [engaging, energetic, conversational voice] A Debinha refez a conta toda: vinte mais trinta, até cem, dá quinhentos e quarenta, e dividido por três, cento e oitenta. O Dedé foi por um atalho: cada número cresceu dez, e cada linha tem três números. Então cada linha cresce trinta: cento e cinquenta mais trinta, cento e oitenta. Antes, a Debinha tinha anotado em linhas: um, cada número cresceu dez. Dois, então cada linha cresce dez. Três, cento e cinquenta mais dez, cento e sessenta. [curious] Pelo critério de contar quantos números cada linha tem, qual linha falha? [short pause] [reassuring, encouraging voice] A linha dois. Cada linha tem três números, e cada um deles cresceu dez: a linha cresce três vezes dez. [curious] E se só o noventa crescesse, o atalho ainda funcionava? [thoughtful] Boa pergunta, Zappy! Aí as linhas que passam por ele mudariam, e as outras não. O atalho do Dedé tem uma condição: todos os números crescem o mesmo tanto. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: somar todos, repartir em três e completar a grade. [engaging, energetic, conversational voice] Os números vão de cinco a treze, e alguns já estão na grade. [curious] Antes de somar, aposte: a soma de cada linha passa de trinta? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 5 a 13. Rever: “No vídeo: as três juntas usam cada número uma vez. Então a soma de todos se reparte igualmente entre as três.”
2. **Agora outro caso:** Agora os números vão de 7 a 15. Quanto soma cada linha? Use o teclado. Rever: “No vídeo: o atalho do Dedé tem uma condição: todos os números crescem o mesmo tanto.”

**Verificação da apostila:** Usando os números de 1 a 9 uma vez em um quadrado mágico 3×3, qual é a soma de cada linha? Referência para quem acompanha: A soma de todos é 45; as três linhas têm a mesma soma: 45/3=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
