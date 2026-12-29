# Aula 29 · Seguir, desfazer e explicar um procedimento

Desfazer um procedimento de dois passos com a operação inversa, do último passo para o primeiro, e conferir a entrada rodando a máquina para a frente, na ordem dela. · Faça você: A máquina triplica e depois tira 7. Saiu 32. Qual era a entrada? Desfaça um passo. Previsão antes de começar: Para achar a entrada, você desfaz primeiro qual passo? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Nova máquina: + 8 e depois × 4. Saiu 60. Desfaça os passos e ache a entrada. · Plano do jogo: Desfazer o último · Desfazer o primeiro · Conferir · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/29-algoritmos.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-29-ideia · Do fim para o começo

Duração estimada: 81 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `quarto-do-dede-arquiteto` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo do Dedé, um poder multiplica os pontos por quatro e depois cobra nove de taxa.” | conjunto | Quarto do Dedé; no notebook, a tela do jogo com o poder “× 4, depois − 9” e o placar “51”; Debinha com o controle, Dedé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | notebook | situar |
| 2 | “Ela quer saber com quantos pontos entrou.” | detalhe | O quadro de investigação ao lado; na área Problema, uma máquina com duas caixas, “× 4” e “− 9”, a entrada “?” e a saída 51. | só a voz da Helena | notebook | apresentar o problema |
| 3 | “Eu desfaço na ordem do poder: primeiro divido por quatro.” | medio | Dedé fala, sentado ao lado da Debinha, olhando o notebook; na área Hipótese aparece “51 ÷ 4”; nada mais se mexe. | Dedé `falando`; Debinha `sentado` | problema | registrar o plano |
| 4 | “Cinquenta e um dividido por quatro não dá um número inteiro.” | detalhe | Na área Hipótese, a conta se completa: 51 ÷ 4 = 12,75, com um ponto de interrogação. | Dedé `pensar` | problema | testar o plano |
| 5 | “Qual passo deveria ser desfeito primeiro?” | detalhe | Nada se mexe; as duas caixas da máquina pulsam. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | pôr a hipótese à prova |
| 6 | “O último.” | detalhe | Na área Teste, a máquina roda de trás para a frente: a caixa “− 9” vira “+ 9” e 51 vira 60. | só a voz da Helena | hipótese | testar |
| 7 | “Depois, multiplicar por quatro se desfaz dividindo por quatro: sessenta dividido por quatro, quinze.” | detalhe | A caixa “× 4” vira “÷ 4” e 60 vira 15 na entrada. | só a voz da Helena | máquina | testar |
| 8 | “É como abrir um presente: o papel foi o último a entrar, então sai primeiro, e só depois abre a caixa.” | detalhe | Um presente embrulhado: o papel sai primeiro, depois a tampa da caixa abre. | só a voz da Helena | máquina | analogia |
| 9 | “Na notação, quatro xis menos nove é igual a cinquenta e um, e desfazer a máquina é resolver a equação.” | detalhe | Embaixo da máquina: 4x − 9 = 51, com “x: os pontos da entrada”; depois 4x = 60, x = 15; e 15 · 4 − 9 = 51 com um visto verde. | só a voz da Helena | máquina | notação com significado |
| 10 | “Explique em voz alta por que desfazer na ordem do poder não funcionou.” | conjunto | Volta à máquina desfeita e ao quadro de investigação completo, parados. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Dedé:** “Eu desfaço na ordem do poder: primeiro divido por quatro.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a máquina do poder desfeita do fim para o começo, com a equação e a conferência para a frente embaixo, parada, enquanto quem assiste explica em voz alta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `quarto-do-dede-arquiteto`, objetos `notebook`, `quadro-de-investigacao`, `maquina-de-passos`, `notacao-algebrica`, `numeral-grande`, `caixa-de-presente`. O que falta desenhar está no [README](README.md).

## Clipe video-29-aplicar · Os parênteses guardam a ordem

Duração estimada: 90 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No laboratório, a turma programou uma máquina de números: ela soma seis e depois multiplica por cinco.” | conjunto | Bancada; um microcontrolador ligado a um visor com “+ 6, depois × 5” e a saída “70”; Dedé e Debinha diante da bancada. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | visor | situar |
| 2 | “O Dedé desfez na ordem escrita: tirou seis, sessenta e quatro, e dividiu por cinco.” | comparacao | Na metade esquerda, as contas do Dedé: 70 − 6 = 64 e 64 ÷ 5 = 12,8, com um ponto de interrogação. | só a voz da Helena | visor | mostrar a estratégia 1 |
| 3 | “A Debinha desfez do fim para o começo: setenta dividido por cinco, catorze, e catorze menos seis, oito.” | comparacao | Na metade direita, na mesma altura: 70 ÷ 5 = 14 e 14 − 6 = 8. | só a voz da Helena | contas do Dedé | mostrar a estratégia 2 |
| 4 | “Para conferir, o Dedé escreveu em linhas: um, a máquina soma seis e multiplica por cinco.” | detalhe | A conferência do Dedé em três linhas numeradas: “1. + 6, depois × 5.”, “2. Entrada: 8.”, “3. 8 × 5 + 6 = 46 ≠ 70: 8 está errado.” | só a voz da Helena | contas | revisar uma solução |
| 5 | “Qual linha não passa no critério de rodar a máquina na ordem dela?” | detalhe | Nada se mexe; as três linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | achar a linha |
| 6 | “A linha três.” | detalhe | A linha 3 fica riscada; embaixo, (8 + 6) × 5 = 70, com “primeiro o que está dentro” embaixo dos parênteses. | só a voz da Helena | linhas 1 e 2 | explicar o engano |
| 7 | “Desfazer na ordem escrita só dá certo por acaso.” | comparacao | As duas metades lado a lado; embaixo da da Debinha, “do último para o primeiro”; uma seta para a frente sobre a máquina. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 29; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “A máquina triplica e depois tira sete.” | conjunto | Visual do jogo: a máquina com as caixas “× 3” e “− 7”, a saída 32 e a entrada “?”. | Helena `apontar-d` (atencao) | máquina | apresentar o caso |
| 10 | “Antes de desfazer, aposte: qual passo você desfaz primeiro?” | conjunto | Nenhuma caixa se mexe. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a máquina do jogo com as duas caixas, vezes três e menos sete, a saída trinta e dois e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `laboratorio-maker`, objetos `microcontrolador`, `maquina-de-passos`, `solucao-em-linhas`, `notacao-algebrica`, `cartao-do-plano`, `maquina-do-jogo`. O que falta desenhar está no [README](README.md).
