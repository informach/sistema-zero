# Aula 24 · Equações funcionais: escolhas que revelam a regra

Escolher entradas x e y que revelam valores novos de uma função com f(x + y) = f(x) + f(y), registrar cada valor como soma de saídas que a tabela já tem até chegar ao alvo, justificar que f(n) = n · f(1) para n inteiro positivo e testar uma função que não cumpre a regra. · Faça você: f(x + y) = f(x) + f(y) e f(1) = 13. Escolha x e y para revelar f(5). Previsão antes de começar: Sabendo que f(x + y) = f(x) + f(y) e f(1) = 13, quanto vale f(5)? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora f(1) = 17. Escolha x e y até revelar f(4). · Plano do jogo: Escolher x e y · Registrar o novo · Chegar a f(5) · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/24-funcoes-funcionais.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-24-ideia · A regra dos pontos do jogo

Duração estimada: 116 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo de corrida que o Dedé faz no Estúdio, os pontos de um trecho são a soma dos pontos dos pedaços dele.” | conjunto | Quarto do Dedé; ele à escrivaninha com o editor do Estúdio aberto, uma pista dividida em trechos na tela. Debinha em pé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `repouso` | notebook | situar |
| 2 | “Em símbolos, f de xis mais ípsilon é igual a f de xis mais f de ípsilon: xis e ípsilon são comprimentos inteiros positivos, e f de xis são os pontos do trecho.” | detalhe | Embaixo da pista: f(x + y) = f(x) + f(y), com “x, y: comprimentos inteiros positivos” e “f(x): os pontos do trecho x” escritos embaixo de cada símbolo. | só a voz da Helena | pista | notação com significado |
| 3 | “O trecho de um vale nove pontos.” | detalhe | Uma tabela de valores com n = 1, 2, 3, 4, 5; as saídas 9, 18 e 27 entram uma de cada vez, cada uma com a soma escrita embaixo. | Debinha `apontar-d` | notação | mostrar casos |
| 4 | “Que conjectura a tabela sugere para f de ene?” | detalhe | Nada se mexe; a coluna de n = 4 e n = 5, vazia, pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | formular a conjectura |
| 5 | “A conjectura: f de ene é ene vezes f de um, para ene inteiro positivo.” | detalhe | Embaixo da tabela: f(n) = n · f(1), com “n: inteiro positivo”. | só a voz da Helena | tabela | enunciar a conjectura |
| 6 | “A prova é curta.” | detalhe | Prova curta em três linhas: “f(n + 1) = f(n) + f(1)”, “cada passo soma f(1)”, “f(n) = f(1) + (n − 1) · f(1) = n · f(1)”. | só a voz da Helena | tabela | provar |
| 7 | “No quadro de fronteira, a Debinha pôs uma afirmação: toda função cujo gráfico é uma reta cumpre a regra da soma.” | medio | O quadro de fronteira com as três áreas fixas; na área Afirmação: “Todo f com gráfico reto cumpre f(x + y) = f(x) + f(y).” | Debinha `apontar-e` | prova | pôr a afirmação à prova |
| 8 | “Nove xis confirma.” | detalhe | Na área Casos: f(x) = 9x com um visto verde; ao lado, f(x) = 9x + 1, com f(2) = 19 e f(1) + f(1) = 20 e um x vermelho. | só a voz da Helena | afirmação | testar o contraexemplo |
| 9 | “Que condição a reta precisa cumprir para a afirmação valer?” | medio | Nada se mexe; a área Condição, vazia, pulsa. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | achar a condição |
| 10 | “Passar pela origem: com xis e ípsilon iguais a zero, a regra obriga f de zero a ser zero.” | medio | Na área Condição: “a reta passa por (0, 0)”; ao lado, f(0) = f(0) + f(0), logo f(0) = 0. | Helena `apontar-d` (satisfeita) | casos | nomear a condição |
| 11 | “Explique em voz alta por que a regra da soma leva a ene vezes f de um, e para que ene a prova vale.” | conjunto | Volta ao quadro de fronteira completo e à prova curta, parados. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Último quadro:** o quadro de fronteira com a reta que não passa pela origem e a condição escrita, parado, enquanto quem assiste explica a prova em voz alta.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `notebook`, `tabela-de-valores`, `notacao-algebrica`, `quadro-de-fronteira`, `prova-curta`. O que falta desenhar está no [README](README.md).

## Clipe video-24-aplicar · Um passo de cada vez ou dobrando

Duração estimada: 109 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No treino da olimpíada, a professora deu f de um igual a onze, com a mesma regra da soma, e pediu f de oito com o menor número de escolhas.” | conjunto | Sala do Ensino Médio; no quadro branco, f(x + y) = f(x) + f(y), f(1) = 11 e “f(8) = ?”. Dedé e Debinha de uniforme diante do quadro. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | quadro | situar |
| 2 | “O Dedé foi um passo de cada vez: um mais um, dois mais um, três mais um, até sete mais um.” | comparacao | Na metade esquerda, as escolhas do Dedé em fila: 1 + 1, 2 + 1, 3 + 1 … 7 + 1, e a tabela de f(1) a f(8) completa: 11, 22, 33 … 88. | só a voz da Helena | quadro | mostrar o método 1 |
| 3 | “A Debinha dobrou.” | comparacao | Na metade direita, na mesma altura: 1 + 1 → f(2) = 22; 2 + 2 → f(4) = 44; 4 + 4 → f(8) = 88, com três setas que dobram. | só a voz da Helena | escolhas do Dedé | mostrar o método 2 |
| 4 | “Quantas escolhas a Debinha precisaria para chegar a f de sessenta e quatro?” | comparacao | As duas metades paradas; ao lado da da Debinha, “f(64) = ?”. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | testar o alcance |
| 5 | “Seis: cada escolha dobra a entrada, e dois elevado a seis é sessenta e quatro.” | comparacao | Embaixo da da Debinha: 2⁶ = 64, “6 escolhas”; embaixo da do Dedé, “63 escolhas”. | só a voz da Helena | as duas metades | comparar o alcance |
| 6 | “O caminho do Dedé mostra todos os valores, e isso ajuda a ver o padrão.” | comparacao | As duas metades lado a lado; embaixo da do Dedé, “mostra a tabela toda”; embaixo da da Debinha, “potência de 2: direto; os outros: juntar dobras”. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Escolher x e y”, “Registrar o novo”, “Chegar a f(5)”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “A função transforma uma soma na soma das saídas.” | conjunto | Visual do jogo: a tabela de n = 0 a 5 só com f(1) = 13 e f(5) = ? marcado como alvo; os cartões de entrada 0 a 4 embaixo. | Helena `apontar-d` (atencao) | tabela | apresentar o caso |
| 9 | “Antes de escolher, aposte: f de cinco vai ser f de um mais quatro, cinco vezes f de um, ou não dá para saber?” | conjunto | Nenhum cartão sai do lugar. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a tabela do jogo com f de um igual a treze e o alvo f de cinco marcado, e o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `quadro-branco`, `tabela-de-valores`, `cartao-do-plano`, `tabela-do-jogo`. O que falta desenhar está no [README](README.md).
