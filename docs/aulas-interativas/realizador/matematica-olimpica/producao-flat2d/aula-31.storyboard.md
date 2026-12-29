# Aula 31 · Contar chances sem supor igualdade indevida

Calcular a chance de duas retiradas seguidas sem reposição atualizando o total e os casos favoráveis depois da primeira, multiplicar as duas chances e justificar por que contar categorias como se fossem igualmente prováveis, ou manter a composição do começo, não serve. · Faça você: Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração. Previsão antes de começar: 3 A em 9 peças, sem devolver. A chance de duas A seguidas passa de 1/9? Depois do acerto, a situação nova. Depois, outro caso: Agora 4 A e 6 B. A 1ª ser A: 4/10. Tire uma A da urna. · Plano do jogo: A 1ª retirada · A 2ª retirada · As duas · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (conferir a solução, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/31-probabilidade.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-31-ideia · Casos com a mesma chance

Duração estimada: 99 s (pela fala, com as pausas) · Elenco: Helena, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No escritório, a Débora vai sortear uma nota fiscal da pasta do mês para a auditoria: são cinco notas de serviço e dez de produto.” | conjunto | Escritório de contabilidade; Débora diante da pasta aberta, com as notas em duas pilhas etiquetadas “serviço: 5” e “produto: 10”. Helena à esquerda. | Helena `apresentar` (curiosa); Débora `sentado` | mesa | situar |
| 2 | “Qual é a chance de a nota sorteada ser de serviço?” | detalhe | As duas pilhas paradas; um ponto de interrogação sobre a pasta. **pausa de 3 s** | Helena `escuta` (curiosa); Débora `pensar` | tudo | pôr a pergunta |
| 3 | “Se faz tempo que você não mexe com frações: o número de cima conta o que interessa, e o de baixo, o total.” | detalhe | Embaixo das pilhas aparece P(serviço) = favoráveis / possíveis; sob cada parte, o nome escrito: “o que interessa”, “o total”. | só a voz da Helena | pilhas | retomar a fração e dar a notação |
| 4 | “Cinco favoráveis em quinze possíveis: cinco quinze avos, um terço.” | detalhe | P(serviço) = 5/15 = 1/3; embaixo, a etiqueta “cada nota com a mesma chance”. | só a voz da Helena | notação | aplicar e dizer a condição |
| 5 | “Sem essa condição, contar casos engana.” | detalhe | O quadro de decisão aparece com as três áreas fixas; na área Situação, a roleta: um setor de meia volta e três pequenos, com “Chance de cair no grande?”. | Helena `apontar-d` (atencao); Débora `repouso` | notação | apresentar a situação |
| 6 | “Três caminhos: contar setores e dizer um em quatro; comparar o pedaço da volta que o setor ocupa; ou ver qual prêmio vale mais.” | detalhe | Na área Caminhos, três cartões: “Contar setores: 1 em 4”, “Comparar o pedaço da volta”, “Ver o prêmio que vale mais”. | só a voz da Helena | situação | mostrar os caminhos |
| 7 | “Qual caminho responde à pergunta, e por quê?” | detalhe | Os três cartões parados; a área Razão vazia, tracejada. **pausa de 3 s** | Helena `escuta` (curiosa); Débora `pensar` | tudo | escolher o caminho |
| 8 | “Comparar o pedaço da volta: o setor grande ocupa metade, então a chance é um meio.” | detalhe | O cartão “Comparar o pedaço da volta” ganha contorno; na área Razão: “setores de tamanhos diferentes não têm a mesma chance”; o “1 em 4” fica riscado. | Helena `apresentar` (satisfeita); Débora `repouso` | cartões | dar a razão |
| 9 | “Diga em voz alta a chance de sair uma nota de produto na pasta da Débora, e a condição que a conta usa.” | medio | Volta ao quadro completo, parado, com a pasta ao lado. **pausa de 3 s** | Helena `escuta` (atencao); Débora `repouso` | tudo | passar a vez |

**Último quadro:** o quadro de decisão com a roleta, os três caminhos e a razão dos setores de tamanhos diferentes, parado, enquanto quem assiste calcula a chance de sair uma nota de produto.

**Acervo usado:** `helena`, `debora`, cenário `escritorio-da-debora`, objetos `pasta-de-notas`, `notacao-favoraveis-possiveis`, `roleta-de-promocao`, `quadro-de-decisao`. O que falta desenhar está no [README](README.md).

## Clipe video-31-ideia-1 · A caixinha que muda

Duração estimada: 96 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `loja-de-materiais` · Figurino: Helena `helena-aula`, André `andre-trabalho`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na loja de materiais, o André pega dois parafusos de uma caixinha sem olhar e sem devolver: são três de inox e três comuns.” | conjunto | Loja de materiais; André no balcão com a caixinha aberta: 3 parafusos de inox, brilhantes, e 3 comuns, escuros. Débora do outro lado do balcão. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `repouso` | balcão | situar |
| 2 | “A pergunta: qual é a chance de os dois serem de inox?” | comparacao | Na metade esquerda, a árvore do André: 6 galhos e, de cada um, 5; embaixo, 6 × 5 = 30 pares, com os 6 pares inox-inox destacados: 6/30. | só a voz da Helena | caixinha | mostrar o método 1 |
| 3 | “A Débora multiplica chances: o primeiro de inox, três em seis; com um inox fora da caixinha, sobram dois em cinco.” | comparacao | Na metade direita, na mesma altura: 3/6 e depois 2/5, com a caixinha atualizada ao lado (2 inox, 3 comuns); embaixo, 3/6 × 2/5. | só a voz da Helena | árvore | mostrar o método 2 |
| 4 | “As duas contas chegam ao mesmo número?” | comparacao | As duas metades paradas; um sinal de igual com interrogação entre elas. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | comparar os resultados |
| 5 | “Chegam: seis trinta avos, um quinto.” | comparacao | Nas duas metades, = 1/5; a caixinha atualizada da direita ganha contorno, com a etiqueta “sem reposição: muda”. | Helena `apresentar` (atencao); André `repouso`; Débora `repouso` | metades | justificar a multiplicação |
| 6 | “A lista mostra cada par e serve para conferir, mas, com sessenta parafusos, ela fica enorme.” | comparacao | Embaixo da esquerda, o rótulo “Mostra cada par”; embaixo da direita, “Cabe numa linha, com a caixinha atualizada”. | só a voz da Helena | os dois métodos | comparar alcance e condição |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A 1ª retirada”, “A 2ª retirada”, “As duas”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “Na urna há três peças A e seis peças B.” | conjunto | Visual do jogo: a urna transparente com 3 peças A amarelas e 6 peças B azuis, e a fração vazia “1ª ser A: ☐/☐”. | Helena `apontar-d` (atencao) | urna | apresentar o caso |
| 9 | “Antes de começar, aposte: três A em nove peças, sem devolver.” | conjunto | Nenhuma peça sai da urna. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a urna com 3 peças A e 6 peças B, nenhuma fora, e a fração da 1ª retirada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `loja-de-materiais`, objetos `caixinha-de-parafusos`, `arvore-de-pares`, `conta-das-chances`, `cartao-do-plano`, `urna-de-pecas`. O que falta desenhar está no [README](README.md).

## Clipe video-31-conferir · Conferir a solução: a segunda chance que não mudou

Duração estimada: 97 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `loja-de-materiais` · Figurino: Helena `helena-aula`, André `andre-trabalho`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No estoque, o André separa dois disjuntores de uma caixa de sete para um cliente, sem olhar e sem devolver.” | conjunto | Loja de materiais, estoque; André com a caixa de 7 disjuntores, 2 com etiqueta vermelha “defeito”. Débora ao lado, com o celular. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `repouso` | caixa | situar |
| 2 | “Cada disjuntor tem dois em sete de chance de defeito; multiplico e pronto.” | conjunto | André fala, com a caixa na mão; nada mais se mexe. | André `falando`; Helena `escuta` (curiosa); Débora `repouso` | caixa | o atalho do André |
| 3 | “A solução está em linhas.” | detalhe | Solução em linhas numeradas, uma de cada vez: 1. “7 disjuntores, 2 com defeito.” 2. “Chance de dois defeitos = produto das chances.” 3. “2/7 × 2/7 = 4/49.” 4. “Menos de 1 em 10: mando sem testar.” | só a voz da Helena | caixa | mostrar a solução em linhas |
| 4 | “Qual linha não se sustenta?” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); André `repouso`; Débora `pensar` | tudo | procurar a linha |
| 5 | “A linha três.” | detalhe | Ao lado da linha 3, a caixa atualizada: 6 disjuntores, 1 etiqueta vermelha; o segundo 2/7 ganha contorno e o rótulo “a caixa mudou”. | Helena `apresentar` (atencao); André `pensar`; Débora `repouso` | linhas 1, 2 e 4 | explicar sem julgar e nomear a condição |
| 6 | “Dois sétimos vezes um sexto dá dois quarenta e dois avos, um vinte e um avos.” | detalhe | Embaixo: 2/7 × 1/6 = 2/42 = 1/21; ao lado, “chance, não garantia”. | só a voz da Helena | linhas | refazer e dizer o limite |
| 7 | “O André reescreveu a linha três: dois sétimos vezes um sexto, com a caixa atualizada depois da primeira retirada.” | conjunto | André risca a linha 3 e escreve “2/7 × 1/6 = 2/42 = 1/21 (a caixa mudou)”; Débora confere. | Helena `apresentar` (satisfeita); André `apontar-d`; Débora `repouso` | caixa | reescrever com a condição |
| 8 | “Diga em voz alta como fica a conta se o André devolver o primeiro disjuntor antes de pegar o segundo.” | medio | A solução reescrita parada, com a caixa ao lado. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso`; Débora `repouso` | tudo | passar a vez |

**Voz do André:** “Cada disjuntor tem dois em sete de chance de defeito; multiplico e pronto.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a solução do André com a linha três reescrita, 2/7 × 1/6 = 1/21, e a caixa atualizada ao lado, parada, enquanto quem assiste diz a conta com devolução.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `loja-de-materiais`, objetos `caixa-de-disjuntores`, `solucao-em-linhas`, `caixa-atualizada`. O que falta desenhar está no [README](README.md).
