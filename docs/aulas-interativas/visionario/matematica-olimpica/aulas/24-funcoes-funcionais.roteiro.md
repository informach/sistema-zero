# Aula 24 · Equações funcionais: escolhas que revelam a regra

**Objetivo observável:** Escolher entradas x e y que revelam valores novos de uma função com f(x + y) = f(x) + f(y), registrar cada valor como soma de saídas que a tabela já tem até chegar ao alvo, justificar que f(n) = n · f(1) para n inteiro positivo e testar uma função que não cumpre a regra.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-24.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A regra dos pontos do jogo

**Clipe:** `video-24-ideia`

**Na tela:** No "No jogo de corrida que o Dedé faz no Estúdio, os pontos de um trecho são a soma dos pontos dos pedaços dele.", quarto do Dedé; ele à escrivaninha com o editor do Estúdio aberto, uma pista dividida em trechos na tela. Debinha em pé ao lado. Helena à esquerda. No "Em símbolos, f de xis mais ípsilon é igual a f de xis mais f de ípsilon: xis e ípsilon são comprimentos inteiros positivos, e f de xis são os pontos do trecho.", embaixo da pista: f(x + y) = f(x) + f(y), com “x, y: comprimentos inteiros positivos” e “f(x): os pontos do trecho x” escritos embaixo de cada símbolo. No "O trecho de um vale nove pontos.", uma tabela de valores com n = 1, 2, 3, 4, 5; as saídas 9, 18 e 27 entram uma de cada vez, cada uma com a soma escrita embaixo. No "Que conjectura a tabela sugere para f de ene?", pausa de 3 s: nada se mexe; a coluna de n = 4 e n = 5, vazia, pulsa. No "A conjectura: f de ene é ene vezes f de um, para ene inteiro positivo.", embaixo da tabela: f(n) = n · f(1), com “n: inteiro positivo”. No "A prova é curta.", prova curta em três linhas: “f(n + 1) = f(n) + f(1)”, “cada passo soma f(1)”, “f(n) = f(1) + (n − 1) · f(1) = n · f(1)”. No "No quadro de fronteira, a Debinha pôs uma afirmação: toda função cujo gráfico é uma reta cumpre a regra da soma.", o quadro de fronteira com as três áreas fixas; na área Afirmação: “Todo f com gráfico reto cumpre f(x + y) = f(x) + f(y).”. No "Nove xis confirma.", na área Casos: f(x) = 9x com um visto verde; ao lado, f(x) = 9x + 1, com f(2) = 19 e f(1) + f(1) = 20 e um x vermelho. No "Que condição a reta precisa cumprir para a afirmação valer?", pausa de 3 s: nada se mexe; a área Condição, vazia, pulsa. No "Passar pela origem: com xis e ípsilon iguais a zero, a regra obriga f de zero a ser zero.", na área Condição: “a reta passa por (0, 0)”; ao lado, f(0) = f(0) + f(0), logo f(0) = 0. No "Explique em voz alta por que a regra da soma leva a ene vezes f de um, e para que ene a prova vale.", pausa de 3 s: volta ao quadro de fronteira completo e à prova curta, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo de corrida que o Dedé faz no Estúdio, os pontos de um trecho são a soma dos pontos dos pedaços dele. [confident, clear, unhurried voice] Em símbolos, f de xis mais ípsilon é igual a f de xis mais f de ípsilon: xis e ípsilon são comprimentos inteiros positivos, e f de xis são os pontos do trecho. [engaging, energetic, conversational voice] O trecho de um vale nove pontos. Na tabela da Debinha, f de dois é nove mais nove, dezoito, e f de três é vinte e sete. [curious] Que conjectura a tabela sugere para f de ene? [short pause] [thoughtful] A conjectura: f de ene é ene vezes f de um, para ene inteiro positivo. [confident, clear, unhurried voice] A prova é curta. Com ípsilon igual a um, f de ene mais um é f de ene mais f de um. Cada passo soma f de um ao valor anterior. Começando em f de um, depois de ene menos um passos, chega a ene vezes f de um. [thoughtful] No quadro de fronteira, a Debinha pôs uma afirmação: toda função cujo gráfico é uma reta cumpre a regra da soma. [confident, clear, unhurried voice] Nove xis confirma. Mas nove xis mais um também é reta, e nela f de dois dá dezenove, enquanto f de um mais f de um dá vinte. [curious] Que condição a reta precisa cumprir para a afirmação valer? [short pause] [reassuring, encouraging voice] Passar pela origem: com xis e ípsilon iguais a zero, a regra obriga f de zero a ser zero. [upbeat, encouraging voice] Explique em voz alta por que a regra da soma leva a ene vezes f de um, e para que ene a prova vale. [short pause]
```

## Parte 2 · Um passo de cada vez ou dobrando

**Clipe:** `video-24-aplicar`

**Na tela:** No "No treino da olimpíada, a professora deu f de um igual a onze, com a mesma regra da soma, e pediu f de oito com o menor número de escolhas.", sala do Ensino Médio; no quadro branco, f(x + y) = f(x) + f(y), f(1) = 11 e “f(8) = ?”. Dedé e Debinha de uniforme diante do quadro. Helena à esquerda. No "O Dedé foi um passo de cada vez: um mais um, dois mais um, três mais um, até sete mais um.", na metade esquerda, as escolhas do Dedé em fila: 1 + 1, 2 + 1, 3 + 1 … 7 + 1, e a tabela de f(1) a f(8) completa: 11, 22, 33 … 88. No "A Debinha dobrou.", na metade direita, na mesma altura: 1 + 1 → f(2) = 22; 2 + 2 → f(4) = 44; 4 + 4 → f(8) = 88, com três setas que dobram. No "Quantas escolhas a Debinha precisaria para chegar a f de sessenta e quatro?", pausa de 3 s: as duas metades paradas; ao lado da da Debinha, “f(64) = ?”. No "Seis: cada escolha dobra a entrada, e dois elevado a seis é sessenta e quatro.", embaixo da da Debinha: 2⁶ = 64, “6 escolhas”; embaixo da do Dedé, “63 escolhas”. No "O caminho do Dedé mostra todos os valores, e isso ajuda a ver o padrão.", as duas metades lado a lado; embaixo da do Dedé, “mostra a tabela toda”; embaixo da da Debinha, “potência de 2: direto; os outros: juntar dobras”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Escolher x e y”, “Registrar o novo”, “Chegar a f(5)”. No "A função transforma uma soma na soma das saídas.", visual do jogo: a tabela de n = 0 a 5 só com f(1) = 13 e f(5) = ? marcado como alvo; os cartões de entrada 0 a 4 embaixo. No "Antes de escolher, aposte: f de cinco vai ser f de um mais quatro, cinco vezes f de um, ou não dá para saber?", pausa de 3 s: nenhum cartão sai do lugar.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino da olimpíada, a professora deu f de um igual a onze, com a mesma regra da soma, e pediu f de oito com o menor número de escolhas. [engaging, energetic, conversational voice] O Dedé foi um passo de cada vez: um mais um, dois mais um, três mais um, até sete mais um. São sete escolhas, e a tabela inteira aparece. A Debinha dobrou. Dobrar é somar um valor conhecido com ele mesmo. Um mais um dá f de dois, dois mais dois dá f de quatro, quatro mais quatro dá f de oito. [curious] Quantas escolhas a Debinha precisaria para chegar a f de sessenta e quatro? [short pause] [confident, clear, unhurried voice] Seis: cada escolha dobra a entrada, e dois elevado a seis é sessenta e quatro. Pelo caminho do Dedé seriam sessenta e três. [pleased, lively voice] O caminho do Dedé mostra todos os valores, e isso ajuda a ver o padrão. O da Debinha chega longe com poucas escolhas, mas pula valores, e vai direto só quando o alvo é uma potência de dois; para os outros, ela junta dobras. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: escolher xis e ípsilon, registrar o novo e chegar a f de cinco. [engaging, energetic, conversational voice] A função transforma uma soma na soma das saídas. Aqui f de um é treze, e o alvo é f de cinco. [curious] Antes de escolher, aposte: f de cinco vai ser f de um mais quatro, cinco vezes f de um, ou não dá para saber? [short pause] [upbeat, encouraging voice] Use as saídas conhecidas para avançar.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** f(x + y) = f(x) + f(y) e f(1) = 13. Escolha x e y para revelar f(5). Rever: “No vídeo: Cada passo soma f de um ao valor anterior.”
2. **Agora outro caso:** Agora f(1) = 17. Escolha x e y até revelar f(4). Rever: “No vídeo: Dobrar é somar um valor conhecido com ele mesmo.”

**Verificação da apostila:** f é definida nos inteiros, satisfaz f(x+y)=f(x)+f(y) e f(1)=6. Quanto vale f(5)? Referência para quem acompanha: Somar 1 a si mesmo 5 vezes dá f(5)=5f(1)=30.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
