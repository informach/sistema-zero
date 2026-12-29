# Aula 38 · Dividir em etapas e interpretar o resto

Dividir tirando grupos de cem, de dez e de um, escrever o dividendo como divisor vezes quociente mais resto, com o resto menor que o divisor, e dizer o que o resto significa na pergunta. · Faça você: Qual é o resto de 2130 dividido por 7? Tire grupos de 7 do estoque. Previsão antes de começar: 2130 ÷ 7: quantos algarismos tem o número de grupos? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Agora 862 dividido por 8. Tire os grupos e digite só o resto. · Plano do jogo: Grupos grandes · Grupos menores · O que sobra · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/38-divisao-euclidiana.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-38-ideia · O zero do quociente

Duração estimada: 88 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na robótica, chegaram mil oitocentos e cinquenta parafusos, e cada kit leva seis.” | conjunto | Laboratório de ideias; uma caixa grande com a etiqueta 1850 parafusos e saquinhos de kit com 6 cada. Debinha separa, Dedé anota; Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `repouso` | caixa | situar |
| 2 | “Ela escreveu em linhas: trezentos kits usam mil e oitocentos, restam cinquenta; kits de dez em dez não cabem, pula; oito kits usam quarenta e oito, restam dois.” | detalhe | Quadro de investigação, área Hipótese: a solução da Debinha em linhas numeradas: 1. 300 kits de 6 usam 1800; restam 50. 2. 10 kits usam 60: não cabe; pulo. 3. 8 kits usam 48; restam 2. 4. Resposta: 38 kits, sobram 2. | Debinha `pensar` | caixa | mostrar a solução em linhas |
| 3 | “O critério: multiplique de volta.” | detalhe | Nada se mexe; embaixo das linhas, 6 × 38 = ? com um espaço vazio. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | conferir uma linha por um critério |
| 4 | “Dá duzentos e vinte e oito, longe demais.” | detalhe | O espaço vira 228 em laranja; a linha 4 fica riscada; ao lado, três casas: centenas 3, dezenas 0, unidades 8, com o 0 em destaque. | Debinha `surpresa` | linhas | explicar o engano |
| 5 | “O Dedé escreveu a igualdade: mil oitocentos e cinquenta é seis vezes trezentos e oito, mais dois.” | detalhe | Embaixo: 1850 = 6 × 308 + 2 e, abaixo, a = b × q + r, 0 ≤ r < b; sob cada letra, a legenda: a = parafusos; b = por kit; q = kits completos; r = sobra. | Dedé `apontar-d` | igualdade | notação com significado |
| 6 | “Explique em voz alta por que o zero do quociente não pode sumir.” | conjunto | Volta ao quadro de investigação completo, parado. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Último quadro:** o quadro de investigação com as três etapas e a igualdade com a legenda, parados, enquanto quem assiste explica de onde vem o zero.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `laboratorio-maker`, objetos `caixa-de-parafusos`, `kit-de-robotica`, `quadro-de-investigacao`, `solucao-em-linhas`, `formula-com-legenda`. O que falta desenhar está no [README](README.md).

## Clipe video-38-aplicar · O que a calculadora esconde

Duração estimada: 97 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Os mesmos mil oitocentos e cinquenta parafusos, agora com duas estratégias lado a lado.” | conjunto | Laboratório; a caixa de parafusos no meio da bancada; Debinha com a calculadora, Dedé com o caderno; Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | caixa | situar |
| 2 | “A Debinha usou a calculadora: trezentos e oito vírgula três, três, três.” | comparacao | Metade esquerda: o visor da calculadora com 308,333…. | só a voz da Helena | caixa | mostrar a estratégia 1 |
| 3 | “Vírgula três, três, três: então sobram trinta e três parafusos.” | comparacao | Debinha fala, com a calculadora na mão; um balão “resto 33?” aparece sobre o visor; nada mais se mexe. | Debinha `falando`; Dedé `repouso` | visor | a aposta da Debinha |
| 4 | “Depois ela multiplicou de volta: seis vezes trezentos e oito, mil oitocentos e quarenta e oito, e faltam dois.” | comparacao | O balão “resto 33?” fica riscado; embaixo, 6 × 308 = 1848 e 1850 − 1848 = 2. | Debinha `pensar` | visor | conferir multiplicando de volta |
| 5 | “O Dedé tirou grupos em etapas: trezentos kits, nenhum de dez, oito de um.” | comparacao | Metade direita, mesma altura: o estoque 1850 caindo para 50 depois de 300 kits, a etapa de dez com 0, e para 2 depois de 8 kits; o contador mostra 308. | só a voz da Helena | calculadora | mostrar a estratégia 2 |
| 6 | “O que cada estratégia mostra que a outra não mostra?” | comparacao | As duas metades paradas, lado a lado. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | comparar estratégias |
| 7 | “A calculadora dá o quociente rápido, mas esconde o resto: depois da vírgula vêm pedaços de kit, não parafusos.” | comparacao | Embaixo da Debinha, o rótulo “Rápida, esconde o resto”; embaixo do Dedé, “Mostra o resto: 0 ≤ r < 6”; dois cartões de pergunta: “kits completos?” → q; “guardar todos?” → q + 1. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 38; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “No estoque há dois mil cento e trinta, e cada grupo tem sete.” | conjunto | Visual do jogo: o estoque 2130 e os três botões, 100 grupos de 7, 10 grupos de 7 e 1 grupo de 7; o contador de grupos em 0. | Helena `apontar-d` (atencao) | estoque | apresentar o caso |
| 10 | “Faça a sua aposta: quantos algarismos tem o número de grupos?” | conjunto | Nenhum grupo sai do estoque. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz da Debinha:** “Vírgula três, três, três: então sobram trinta e três parafusos.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** o estoque de dois mil cento e trinta com os botões de cem, dez e um grupo de sete, e o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `laboratorio-maker`, objetos `calculadora`, `caixa-de-parafusos`, `etapas-de-grupos`, `cartao-do-plano`, `cartao-do-jogo`. O que falta desenhar está no [README](README.md).
