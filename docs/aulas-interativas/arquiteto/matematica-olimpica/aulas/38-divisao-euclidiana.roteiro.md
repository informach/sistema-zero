# Aula 38 · Dividir em etapas e interpretar o resto

**Objetivo observável:** Dividir tirando grupos de cem, de dez e de um, escrever o dividendo como divisor vezes quociente mais resto, com o resto menor que o divisor, e dizer o que o resto significa na pergunta.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-38.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O zero do quociente

**Clipe:** `video-38-ideia`

**Na tela:** No "Na robótica, chegaram mil oitocentos e cinquenta parafusos, e cada kit leva seis.", laboratório de ideias; uma caixa grande com a etiqueta 1850 parafusos e saquinhos de kit com 6 cada. Debinha separa, Dedé anota; Helena à esquerda. No "Ela escreveu em linhas: trezentos kits usam mil e oitocentos, restam cinquenta; kits de dez em dez não cabem, pula; oito kits usam quarenta e oito, restam dois.", quadro de investigação, área Hipótese: a solução da Debinha em linhas numeradas: 1. 300 kits de 6 usam 1800; restam 50. 2. 10 kits usam 60: não cabe; pulo. 3. 8 kits usam 48; restam 2. 4. Resposta: 38 kits, sobram 2. No "O critério: multiplique de volta.", pausa de 3 s: nada se mexe; embaixo das linhas, 6 × 38 = ? com um espaço vazio. No "Dá duzentos e vinte e oito, longe demais.", o espaço vira 228 em laranja; a linha 4 fica riscada; ao lado, três casas: centenas 3, dezenas 0, unidades 8, com o 0 em destaque. No "O Dedé escreveu a igualdade: mil oitocentos e cinquenta é seis vezes trezentos e oito, mais dois.", embaixo: 1850 = 6 × 308 + 2 e, abaixo, a = b × q + r, 0 ≤ r < b; sob cada letra, a legenda: a = parafusos; b = por kit; q = kits completos; r = sobra. No "Explique em voz alta por que o zero do quociente não pode sumir.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na robótica, chegaram mil oitocentos e cinquenta parafusos, e cada kit leva seis. A Debinha vai montar os kits. [engaging, energetic, conversational voice] Ela escreveu em linhas: trezentos kits usam mil e oitocentos, restam cinquenta; kits de dez em dez não cabem, pula; oito kits usam quarenta e oito, restam dois. Resposta: trinta e oito kits, e sobram dois. [curious] O critério: multiplique de volta. Seis vezes trinta e oito chega perto de mil oitocentos e cinquenta? [short pause] [reassuring, encouraging voice] Dá duzentos e vinte e oito, longe demais. As contas das linhas estão certas, mas a linha quatro juntou trezentos e oito como se fosse trinta e oito. Quando um tamanho de grupo não cabe, a etapa vale zero, e o zero fica no quociente. [confident, clear, unhurried voice] O Dedé escreveu a igualdade: mil oitocentos e cinquenta é seis vezes trezentos e oito, mais dois. Em geral, a é igual a b vezes q, mais r, com r maior ou igual a zero e menor que b. O a é o total de parafusos, o b o tamanho do kit, o q os kits completos e o r o que sobra. [upbeat, encouraging voice] Explique em voz alta por que o zero do quociente não pode sumir. [short pause] O zero guarda a posição. Sem ele, os outros algarismos mudam de valor.
```

## Parte 2 · O que a calculadora esconde

**Clipe:** `video-38-aplicar`

**Na tela:** No "Os mesmos mil oitocentos e cinquenta parafusos, agora com duas estratégias lado a lado.", laboratório; a caixa de parafusos no meio da bancada; Debinha com a calculadora, Dedé com o caderno; Helena à esquerda. No "A Debinha usou a calculadora: trezentos e oito vírgula três, três, três.", metade esquerda: o visor da calculadora com 308,333…. No "Vírgula três, três, três: então sobram trinta e três parafusos.", Debinha fala, com a calculadora na mão; um balão “resto 33?” aparece sobre o visor; nada mais se mexe. No "Depois ela multiplicou de volta: seis vezes trezentos e oito, mil oitocentos e quarenta e oito, e faltam dois.", o balão “resto 33?” fica riscado; embaixo, 6 × 308 = 1848 e 1850 − 1848 = 2. No "O Dedé tirou grupos em etapas: trezentos kits, nenhum de dez, oito de um.", metade direita, mesma altura: o estoque 1850 caindo para 50 depois de 300 kits, a etapa de dez com 0, e para 2 depois de 8 kits; o contador mostra 308. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A calculadora dá o quociente rápido, mas esconde o resto: depois da vírgula vêm pedaços de kit, não parafusos.", embaixo da Debinha, o rótulo “Rápida, esconde o resto”; embaixo do Dedé, “Mostra o resto: 0 ≤ r < 6”; dois cartões de pergunta: “kits completos?” → q; “guardar todos?” → q + 1. No "Agora é a sua vez.", fusão para o palco do jogo da aula 38; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. No "No estoque há dois mil cento e trinta, e cada grupo tem sete.", visual do jogo: o estoque 2130 e os três botões, 100 grupos de 7, 10 grupos de 7 e 1 grupo de 7; o contador de grupos em 0. No "Faça a sua aposta: quantos algarismos tem o número de grupos?", pausa de 3 s: nenhum grupo sai do estoque.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Os mesmos mil oitocentos e cinquenta parafusos, agora com duas estratégias lado a lado. [engaging, energetic, conversational voice] A Debinha usou a calculadora: trezentos e oito vírgula três, três, três. [confident, clear, unhurried voice] Vírgula três, três, três: então sobram trinta e três parafusos. [engaging, energetic, conversational voice] Depois ela multiplicou de volta: seis vezes trezentos e oito, mil oitocentos e quarenta e oito, e faltam dois. [confident, clear, unhurried voice] O Dedé tirou grupos em etapas: trezentos kits, nenhum de dez, oito de um. O que fica no estoque é o resto, e ele aparece junto com o quociente. [curious] Os dois acharam o mesmo resto. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] A calculadora dá o quociente rápido, mas esconde o resto: depois da vírgula vêm pedaços de kit, não parafusos. As etapas do Dedé mostram o resto e a regra dele: o resto é sempre menor que o divisor; se não for, ainda cabe mais um grupo. E a pergunta decide: kits completos são trezentos e oito; para nenhum parafuso ficar de fora, um kit a mais. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, grupos grandes; depois, grupos menores; e, por fim, o que sobra. [engaging, energetic, conversational voice] No estoque há dois mil cento e trinta, e cada grupo tem sete. [curious] Faça a sua aposta: quantos algarismos tem o número de grupos? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Qual é o resto de 2130 dividido por 7? Tire grupos de 7 do estoque. Rever: “No vídeo: quando um tamanho de grupo não cabe, a etapa vale zero, e o zero fica no quociente.”
2. **Agora outro caso:** Agora 862 dividido por 8. Tire os grupos e digite só o resto. Rever: “No vídeo: o resto é sempre menor que o divisor; se não for, ainda cabe mais um grupo.”

**Verificação da apostila:** Qual é o resto de 1125 dividido por 7? Referência para quem acompanha: 1125=7×160+5.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
