# Aula 32 · Seguir, desfazer e explicar um procedimento

Desfazer um procedimento de dois passos do último para o primeiro com as operações inversas, escrever o procedimento como função e a volta como a inversa na ordem contrária, conferir rodando para a frente e reconhecer quando a ordem dos passos importa e quando a volta não dá uma entrada inteira. · Faça você: A máquina divide por 3 e depois soma 14. Saiu 39. Qual era a entrada? Desfaça um passo. Previsão antes de começar: A entrada é maior ou menor que a saída 39? Depois do acerto, o teste da fronteira. Depois, outro caso: Nova máquina: − 6 e depois × 4. Saiu 92. Desfaça os passos e ache a entrada. · Plano do jogo: Desfazer o último · Desfazer o primeiro · Conferir · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/32-algoritmos.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-32-ideia · A pontuação do jogo do Dedé

Duração estimada: 95 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo que o Dedé publicou no Estúdio, a pontuação final é o tempo de sobrevivência vezes quatro, menos dez.” | conjunto | Quarto do Dedé; ele na escrivaninha com o jogo aberto no segundo monitor e o placar 70 na tela. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado` | monitor | situar |
| 2 | “Qual passo da pontuação você desfaria primeiro?” | detalhe | A máquina de dois passos: caixa “× 4”, depois caixa “− 10”, e a saída 70; a entrada é um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar` | tudo | prever |
| 3 | “Escreva a pontuação como uma função: f de x é igual a quatro x menos dez, em que x é o tempo e f de x, os pontos.” | detalhe | Embaixo da máquina, f(x) = 4x − 10; sob o x, “tempo”; sob f(x), “pontos”. | só a voz da Helena | máquina | notação com significado |
| 4 | “O último passo feito é o primeiro a ser desfeito, como tirar o tênis antes da meia.” | detalhe | Setas de volta embaixo da máquina: 70 + 10 = 80, depois 80 ÷ 4 = 20; o tênis e a meia em miniatura ao lado. | só a voz da Helena | notação | justificar a ordem |
| 5 | “Em geral, f inversa de y é igual a y mais dez, dividido por quatro.” | detalhe | Embaixo: f⁻¹(y) = (y + 10) ÷ 4 e a linha f⁻¹(f(x)) = (4x − 10 + 10) ÷ 4 = x. | só a voz da Helena | máquina | provar |
| 6 | “No quadro, a afirmação: toda máquina de dois passos pode ser desfeita.” | detalhe | Quadro de fronteira: em Afirmação, “Toda máquina de dois passos pode ser desfeita”; em Casos, “× 4, − 10” com um visto e “× 0, + 3” com as entradas 1, 5 e 9 saindo todas 3. | Helena `apresentar` (atencao); Dedé `repouso` | máquina | pôr a afirmação à prova |
| 7 | “A condição que a salva: nenhum passo multiplica por zero.” | detalhe | Em Condição: “nenhum passo multiplica por zero”. | só a voz da Helena | casos | nomear a condição |
| 8 | “Explique em voz alta, para o Dedé, por que a volta começa somando dez e não dividindo por quatro.” | conjunto | Volta ao quarto com a máquina, a notação e o quadro, parados. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso` | tudo | passar a vez |

**Último quadro:** a máquina com as setas de ida e de volta, a notação f inversa e o quadro de fronteira com a condição, parados, enquanto quem assiste explica a ordem da volta.

**Acervo usado:** `helena`, `dede-visionario`, cenário `quarto-do-dede-visionario`, objetos `jogo-no-estudio`, `maquina-de-dois-passos`, `notacao-funcao`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-32-aplicar · Tentar entradas ou desfazer

Duração estimada: 79 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na feira de ciências, a máquina da dupla soma oito ao número de entrada e depois multiplica por três.” | conjunto | Bancada de projeto; Dedé e Debinha diante de uma máquina de papelão com duas caixas, “+ 8” e “× 3”, e a saída 51. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | máquina | situar |
| 2 | “O Dedé tentou entradas numa tabela: cinco deu trinta e nove, pouco; nove deu cinquenta e um.” | comparacao | Na metade esquerda, a tabela do Dedé cresce linha a linha: entrada 5 → 39; entrada 9 → 51 com um visto. | só a voz da Helena | máquina | mostrar a estratégia 1 |
| 3 | “A Debinha desfez do fim para o começo: cinquenta e um dividido por três, dezessete; dezessete menos oito, nove.” | comparacao | Na metade direita, na mesma altura, as setas de volta: 51 ÷ 3 = 17, 17 − 8 = 9. | só a voz da Helena | tabela do Dedé | mostrar a estratégia 2 |
| 4 | “As duas acharam nove.” | comparacao | As duas metades paradas, lado a lado. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `repouso` | tudo | comparar estratégias |
| 5 | “A tabela mostra a máquina rodando para a frente e serve para conferir, mas acha a entrada por tentativa.” | comparacao | Embaixo da tabela, o rótulo “Confere”; embaixo das setas, “Acha direto”; a seta (9 + 8) × 3 = 51 liga as duas. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 6 | “Agora é a sua vez, com outra máquina.” | medio (fusao) | Fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 7 | “A máquina divide por três e depois soma catorze.” | conjunto | Visual do jogo: as caixas “÷ 3” e “+ 14” em fila, a saída 39 e a entrada vazia. | Helena `apontar-d` (atencao) | máquina | apresentar o caso |
| 8 | “Antes de desfazer, aposte: a entrada é maior ou menor que a saída trinta e nove?” | conjunto | Nenhuma seta de volta aparece. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a máquina do jogo com as caixas “÷ 3” e “+ 14”, a saída 39 e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `bancada-de-projeto`, objetos `maquina-de-dois-passos`, `tabela-de-tentativas`, `cartao-do-plano`, `maquina-do-jogo`. O que falta desenhar está no [README](README.md).
