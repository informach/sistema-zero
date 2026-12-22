# Aula 41 · Sequências definidas pelo próximo passo

Gerar os termos de uma sequência em que cada termo é a soma dos dois anteriores a partir das duas condições iniciais, contar os passos do primeiro ao enésimo termo (n − 1) e prever, escrevendo cada termo pelos dois iniciais, como uma mudança no começo muda um termo adiante. · Faça você: a₁ = 4 e a₂ = 7. Leve à máquina os dois termos que geram o próximo. Previsão antes de começar: Com a₁ = 4 e a₂ = 7, o a₅ vai passar de 30? Depois do acerto, a situação nova. Depois, outro caso: Agora a₁ = 6 e a₂ = 7, sem as entradas da máquina. Digite a₃, a₄ e a₅. · Plano do jogo: Gerar o a₃ · Gerar o a₄ · Gerar o a₅ · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (conferir a solução, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/41-recorrencias.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-41-ideia · A regra do próximo termo

Duração estimada: 115 s (pela fala, com as pausas) · Elenco: Helena, André · Cenário: `apartamento-do-andre` · Figurino: Helena `helena-aula`, André `andre`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O André testa uma regra de treino na bicicleta: os quilômetros de cada semana são os das duas semanas anteriores somados.” | conjunto | Quarto e sala do André; ele ao lado da bicicleta, com a planilha de treino no celular. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso` | bicicleta | situar |
| 2 | “Na notação, a índice n é o termo da posição n: a índice um é a primeira semana, a índice dois, a segunda.” | detalhe | Embaixo: aₙ₊₂ = aₙ₊₁ + aₙ; sob cada símbolo, o nome: “a semana nova”, “a de trás”, “a de antes dela”. | só a voz da Helena | celular | notação com significado |
| 3 | “Para calcular um termo, a regra precisa dos dois de trás.” | detalhe | A tabela de termos com a₁ e a₂ preenchidos e a₃ ligado aos dois por setas; com só a₁, as setas não fecham. | só a voz da Helena | notação | justificar |
| 4 | “Pela regra, quantos quilômetros por dia ele faz na quinta semana?” | detalhe | A tabela com a₁ = 1 e a₂ = 2; a₃, a₄ e a₅ vazios. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar` | tudo | aplicar |
| 5 | “Três, cinco e oito: um mais dois, dois mais três, três mais cinco.” | detalhe | A tabela se completa: 1, 2, 3, 5, 8, com cada soma embaixo. | só a voz da Helena | tabela | conferir |
| 6 | “Agora uma decisão no quadro, com outra regra, de soma fixa.” | detalhe | O quadro de decisão com as três áreas fixas; na área Situação, “mês 1: R$ 90; sobe R$ 5 por mês; mês 10?”. | Helena `apontar-d` (atencao); André `repouso` | tabela | apresentar a situação |
| 7 | “Três caminhos: noventa mais dez vezes cinco; somar cinco por mês, do mês um ao dez, nove passos; ou comparar com outra academia.” | detalhe | Na área Caminhos, três cartões: “90 + 10 × 5”, “+ 5 por mês: 9 passos”, “Outra academia”. | só a voz da Helena | situação | mostrar os caminhos |
| 8 | “Qual caminho dá o valor do mês dez?” | detalhe | Os três cartões parados; a área Razão vazia, tracejada. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar` | tudo | decidir |
| 9 | “O segundo.” | detalhe | Na área Razão: “do mês 1 ao 10: 9 passos”; embaixo, 90 + 9 × 5 = 135; o cartão “90 + 10 × 5” ganha o rótulo “um passo a mais”. | Helena `apresentar` (satisfeita); André `repouso` | caminhos | justificar a escolha |
| 10 | “Diga em voz alta quantos passos há do terceiro ao oitavo termo de uma sequência.” | medio | Volta ao quadro de decisão completo, parado, com a tabela de termos ao lado. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso` | tudo | passar a vez |

**Último quadro:** o quadro de decisão da mensalidade da academia, com os três caminhos e a razão, parado, enquanto quem assiste conta os passos do terceiro ao oitavo termo.

**Acervo usado:** `helena`, `andre`, cenário `apartamento-do-andre`, objetos `planilha-de-treino`, `tabela-de-termos`, `notacao-a-indice-n`, `quadro-de-decisao`. O que falta desenhar está no [README](README.md).

## Clipe video-41-ideia-1 · Termo a termo ou pelos dois do começo

Duração estimada: 124 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `apartamento-da-debora` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Débora testa na planilha uma regra de estoque: o pedido de cada semana é a soma dos pedidos das duas semanas anteriores.” | conjunto | Sala do apartamento da Débora; ela com o notebook e a planilha de estoque; André sentado à mesa. Helena à esquerda. | Helena `apresentar` (curiosa); André `sentado`; Débora `sentado` | notebook | situar |
| 2 | “O André segue a regra termo a termo na tabela: sete, doze e dezenove.” | comparacao | Na metade esquerda, a tabela do André: 2, 5, 7, 12, 19, com cada soma embaixo. | só a voz da Helena | planilha | mostrar o método 1 |
| 3 | “Se eu mudar só a primeira semana, lá na frente quase nada muda.” | comparacao | André fala, apontando a primeira célula da tabela; nada mais se mexe. | André `falando`; Helena `escuta` (curiosa); Débora `pensar` | tabela | o atalho tentador do André |
| 4 | “A Débora escreve cada termo pelos dois do começo: a três é a um mais a dois; a quatro, a um mais duas vezes a dois; a cinco, duas vezes a um mais três vezes a dois.” | comparacao | Na metade direita, na mesma altura: a₃ = a₁ + a₂, a₄ = a₁ + 2a₂, a₅ = 2a₁ + 3a₂, com os coeficientes contornados. | só a voz da Helena | tabela do André | mostrar o método 2 |
| 5 | “Se a semana um passar de dois para três pacotes, quanto muda a semana cinco?” | comparacao | As duas metades paradas; o 2 da semana um pisca e vira 3. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | testar o alcance |
| 6 | “Muda dois: a semana um entra duas vezes na semana cinco.” | comparacao | Na direita, o coeficiente 2 de a₁ ganha a seta “+1 aqui, +2 no a₅”; na esquerda, a tabela refeita: 3, 5, 8, 13, 21. | só a voz da Helena | metades | mostrar o alcance do método 2 |
| 7 | “A tabela mostra cada termo e nunca erra a regra, mas exige calcular tudo.” | comparacao | Embaixo da esquerda, “Mostra cada termo”; embaixo da direita, “Mostra o peso de cada começo, se a regra é a soma dos dois”. | Helena `apresentar` (atencao); André `repouso`; Débora `repouso` | os dois métodos | comparar os métodos |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 41; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Gerar o a₃”, “Gerar o a₄”, “Gerar o a₅”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “O jogo começa com a índice um igual a quatro e a índice dois igual a sete.” | conjunto | Visual do jogo: a tabela de estados a₁ … a₅ com 4 e 7 preenchidos e a máquina de duas entradas vazia. | Helena `apontar-d` (atencao) | tabela | apresentar o caso |
| 10 | “Antes de levar os termos à máquina, aposte: com a índice um igual a quatro e a índice dois igual a sete, a índice cinco vai passar de trinta?” | conjunto | Nenhum termo vai à máquina. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz do André:** “Se eu mudar só a primeira semana, lá na frente quase nada muda.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a tabela do jogo com a₁ = 4, a₂ = 7 e a máquina de duas entradas vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `apartamento-da-debora`, objetos `planilha-de-estoque`, `tabela-de-termos`, `termos-pelos-iniciais`, `cartao-do-plano`, `tabela-e-maquina`. O que falta desenhar está no [README](README.md).

## Clipe video-41-conferir · Conferir a solução: os minutos de estudo

Duração estimada: 88 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `sala-do-cursinho` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Para o Enem, o André fez um plano: estudar quarenta minutos no dia um e aumentar cinco minutos por dia.” | conjunto | Sala do cursinho; André com o plano de estudo no caderno; Débora na carteira ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); André `sentado`; Débora `sentado` | caderno | situar |
| 2 | “Ele escreveu em linhas.” | detalhe | Solução em linhas numeradas, uma de cada vez: 1. “Dia 1: 40 min.” 2. “Cada dia: + 5 min.” 3. “Até o dia 10: 10 aumentos, 10 × 5 = 50.” 4. “Dia 10: 90 min.” | só a voz da Helena | caderno | mostrar a solução em linhas |
| 3 | “Conte os aumentos numa tabela curta e procure a linha que não se sustenta.” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); André `repouso`; Débora `pensar` | tudo | procurar a linha |
| 4 | “Do dia um ao dia dois há um aumento; do dia um ao dia três, dois.” | detalhe | Ao lado da linha 3, a tabela dos dias 1, 2 e 3 com setas “+5” entre eles: 2 setas para 3 dias; a linha 3 ganha contorno e o rótulo “n − 1 passos”. | Helena `apresentar` (atencao); André `pensar`; Débora `repouso` | linhas 1, 2 e 4 | explicar sem julgar e nomear a condição |
| 5 | “O André reescreveu a linha três: do dia um ao dez são nove aumentos, nove vezes cinco, quarenta e cinco.” | conjunto | André risca as linhas 3 e 4 e escreve “9 aumentos: 9 × 5 = 45. Dia 10: 85 min.”; Débora confere. | Helena `apresentar` (satisfeita); André `apontar-d`; Débora `repouso` | caderno | reescrever com a condição |
| 6 | “O limite: a conta de cinco por dia vale enquanto o plano for de soma fixa.” | detalhe | Embaixo, “+ 5 por dia: soma fixa”. | só a voz da Helena | linhas | nomear o limite |
| 7 | “Diga em voz alta quantos minutos ele estuda no dia sete, contando os passos.” | medio | A solução reescrita parada, com a tabela dos dias ao lado. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso`; Débora `repouso` | tudo | passar a vez |

**Último quadro:** a solução do André com a linha três reescrita e a contagem dos passos, parada, enquanto quem assiste diz os minutos do dia sete.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `sala-do-cursinho`, objetos `plano-de-estudo`, `solucao-em-linhas`, `tabela-de-termos`. O que falta desenhar está no [README](README.md).
