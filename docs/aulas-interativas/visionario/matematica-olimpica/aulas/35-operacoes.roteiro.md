# Aula 35 · Escolher e conferir as quatro operações

**Objetivo observável:** Interpretar o resto de uma divisão num problema de guardar: escrever n igual a c vezes q mais r, com r de zero até c menos um, decidir o número de caixas, q quando o resto é zero e q mais um quando não é, e explicar por que o resto precisa ser menor que o divisor e por que arredondar para o mais perto pode errar.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-35.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · As vans da viagem de formatura

**Clipe:** `video-35-ideia`

**Na tela:** No "Na viagem de formatura, trinta e oito estudantes vão de van, e cada van leva oito.", sala da 2ª série; Dedé e Debinha de uniforme com a planilha da viagem no notebook: 38 estudantes, vans de 8 lugares. Helena à esquerda. No "A Debinha fez a conta: quatro vans cheias levam trinta e dois estudantes, e sobram seis.", quatro vans cheias em fila com 8 cada; seis estudantes de fora, na calçada. No "Quantas vans a escola precisa contratar?", pausa de 3 s: as quatro vans e os seis de fora, parados. No "Escreva n igual a c vezes q mais r: n são as pessoas, c os lugares de cada van, q as vans cheias e r o resto, de zero até c menos um.", embaixo das vans: n = c · q + r, com 0 ≤ r < c; sob cada letra, o nome: “pessoas”, “lugares”, “vans cheias”, “resto”; ao lado, 38 = 8 · 4 + 6. No "As q vans cheias levam c vezes q.", a regra em duas sentenças: vans = q, se r = 0; vans = q + 1, se r > 0. Uma quinta van chega para os seis de fora. No "No quadro, uma afirmação: duas turmas que viajam separadas usam as mesmas vans que juntas.", quadro de fronteira: em Afirmação, “Separadas ou juntas, as mesmas vans”; em Casos, 38 e 40 com um visto e 33 e 33: 5 + 5 = 10 contra 66 = 8 · 8 + 2, nove vans. No "Uma condição que a salva: uma das turmas sem resto, enchendo as vans certinho.", em Condição: “uma das turmas com r = 0”. No "Diga em voz alta quantas vans levam cinquenta e sete estudantes, e qual linha da regra você usou.", pausa de 3 s: volta à sala com as vans, a regra e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na viagem de formatura, trinta e oito estudantes vão de van, e cada van leva oito. [engaging, energetic, conversational voice] A Debinha fez a conta: quatro vans cheias levam trinta e dois estudantes, e sobram seis. [curious] Quantas vans a escola precisa contratar? [short pause] [confident, clear, unhurried voice] Escreva n igual a c vezes q mais r: n são as pessoas, c os lugares de cada van, q as vans cheias e r o resto, de zero até c menos um. [pleased, lively voice] As q vans cheias levam c vezes q. Se r é zero, bastam. Se não é, faltam r pessoas, e r cabe numa van, porque é menor que c. Em qualquer problema de guardar, se a divisão deixa resto, a sobra pede uma caixa a mais. Aqui, cinco vans. [thoughtful] No quadro, uma afirmação: duas turmas que viajam separadas usam as mesmas vans que juntas. Trinta e oito e quarenta confirmam. Mas trinta e três e trinta e três usam cinco mais cinco separadas, e juntas, sessenta e seis, só nove. [pleased, lively voice] Uma condição que a salva: uma das turmas sem resto, enchendo as vans certinho. [upbeat, encouraging voice] Diga em voz alta quantas vans levam cinquenta e sete estudantes, e qual linha da regra você usou. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Múltiplos em fila ou divisão com resto

**Clipe:** `video-35-aplicar`

**Na tela:** No "O grêmio vai imprimir cento e três crachás, e cada folha tem lugar para doze.", bancada de projeto; Dedé e Debinha com uma pilha de folhas de crachá, 12 por folha, e o pedido: 103 crachás. Helena à esquerda. No "A Debinha escreveu os múltiplos de doze até passar: doze, vinte e quatro, e assim até noventa e seis, ainda pouco, e cento e oito, que passa.", na metade esquerda, a fila de múltiplos da Debinha: 12, 24, 36, 48, 60, 72, 84, 96 e 108, que passa de 103 em vermelho. No "O Dedé dividiu com resto: cento e três é doze vezes oito mais sete.", na metade direita, na mesma altura, 103 = 12 · 8 + 7 e a regra: r > 0, folhas = 8 + 1. No "O que a fila de múltiplos mostra que a divisão esconde, e o contrário?", pausa de 3 s: as duas metades paradas, lado a lado. No "A fila mostra onde a impressão passa do pedido, mas cresce com o número.", embaixo da fila, o rótulo “Onde passa”; embaixo da divisão, “Qualquer pedido”; ao lado, 103 = 12 · 7 + 19 riscado, porque 19 ainda enche outra folha. No "Agora é a sua vez, com as caixas.", fusão para o palco do jogo da aula 35; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Encher caixas”, “Ver a sobra”, “Contar caixas”. No "São cinquenta peças, e cabem seis em cada caixa.", visual do jogo: o montinho de 50 peças e as caixas vazias de 6 lugares. No "Antes de guardar, aposte: cinquenta dividido por seis dá cerca de oito vírgula três, que arredonda para oito.", pausa de 3 s: nenhuma caixa enche.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai imprimir cento e três crachás, e cada folha tem lugar para doze. [engaging, energetic, conversational voice] A Debinha escreveu os múltiplos de doze até passar: doze, vinte e quatro, e assim até noventa e seis, ainda pouco, e cento e oito, que passa. São nove folhas. O Dedé dividiu com resto: cento e três é doze vezes oito mais sete. O resto não é zero, então oito mais uma. [curious] O que a fila de múltiplos mostra que a divisão esconde, e o contrário? [short pause] [pleased, lively voice] A fila mostra onde a impressão passa do pedido, mas cresce com o número. A divisão do Dedé vale para qualquer pedido e explica a folha extra pelo resto. E o resto é sempre menor que o divisor; se não fosse, caberia mais um grupo cheio. [upbeat, encouraging voice] Agora é a sua vez, com as caixas. O plano tem três passos: encher caixas, ver a sobra e contar caixas. [engaging, energetic, conversational voice] São cinquenta peças, e cabem seis em cada caixa. [curious] Antes de guardar, aposte: cinquenta dividido por seis dá cerca de oito vírgula três, que arredonda para oito. Bastam oito caixas? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Guarde as 50 peças. Cabem 6 em cada caixa. Toque numa caixa para encher. Rever: “No vídeo: se a divisão deixa resto, a sobra pede uma caixa a mais.”
2. **Agora outro caso:** Agora são 29 peças e cabem 4 em cada caixa. Guarde todas. Rever: “No vídeo: o resto é sempre menor que o divisor; se não fosse, caberia mais um grupo cheio.”

**Verificação da apostila:** Guarde 31 peças em caixas que comportam no máximo 5. Qual é a menor quantidade de caixas para guardar todas? Referência para quem acompanha: 6 caixas guardam 30, mas sobra uma peça. É necessária a caixa 7.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
