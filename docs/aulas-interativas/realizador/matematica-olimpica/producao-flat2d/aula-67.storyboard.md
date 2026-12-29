# Aula 67 · Quando objetos iguais mudam a contagem

Contar as distribuições de peças iguais em três caixas com nome, caixa vazia valendo, pela fila de peças e dois separadores (escolher 2 posições em n + 2, C(n + 2, 2)), justificar a correspondência nos dois sentidos e reconhecer quando a conta muda (peças diferentes). · Faça você: 7 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição. Previsão antes de começar: 7 peças iguais em 3 caixas, caixa vazia vale. As distribuições passam de 30? Depois do acerto, a situação nova. Depois, outro caso: Agora 8 peças e 10 posições. Monte uma fila com os 2 separadores. · Plano do jogo: Pôr os separadores · Listar algumas · Contar sem listar · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/67-repeticao-combinatoria.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-67-ideia · Uma fila para cada divisão

Duração estimada: 115 s (pela fala, com as pausas) · Elenco: Helena, André · Cenário: `loja-de-materiais` · Figurino: Helena `helena-aula`, André `andre-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na loja, o André tem cinco paletes iguais de tijolo para mandar a três obras, a do centro, a do bairro e a da praia.” | conjunto | Pátio da loja; cinco paletes iguais e, num quadro, as três obras com nome: Centro, Bairro, Praia. André com a prancheta; Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso` | paletes | situar |
| 2 | “De quantos jeitos dá para dividir os paletes?” | detalhe | As três obras vazias, com um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar` | tudo | passar a vez |
| 3 | “O André desenhou cada divisão numa fila: cinco bolinhas, os paletes, e duas barras, que separam as obras.” | detalhe | A fila ● | ● ● ● | ● embaixo das três obras, com 1, 3, 1; outra fila ● ● | | ● ● ● com 2, 0, 3. | André `apontar-d` | fila | representar |
| 4 | “Cada divisão vira uma única fila, e cada fila vira uma única divisão: contar as filas é contar as divisões.” | detalhe | Setas nos dois sentidos entre uma divisão (1, 3, 1) e a sua fila; a legenda: peças iguais; caixas com nome; vazia vale. | só a voz da Helena | fila | provar |
| 5 | “Se faz tempo que você não conta combinações: escolher dois lugares entre sete, sem importar a ordem, é sete vezes seis, dividido por dois.” | detalhe | C(7, 2) = 7 × 6 ÷ 2 = 21; C(n + 2, 2) = (n + 2)(n + 1) ÷ 2; a legenda: n = peças iguais; 2 = as barras; ÷ 2 porque as barras são iguais. | André `apontar-d` | fila | notação com significado |
| 6 | “E se os paletes fossem diferentes, cada um de um cliente, a conta seria a mesma?” | detalhe | Os cinco paletes ganham etiquetas diferentes. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar` | tudo | passar a vez |
| 7 | “Não.” | detalhe | 3⁵ = 243 ao lado de C(7, 2) = 21; a legenda: peças diferentes, cada uma escolhe. | André `surpresa` | fila | dizer a condição |
| 8 | “Explique do seu jeito por que cada fila de bolinhas e barras é exatamente uma divisão dos paletes.” | conjunto | Volta ao pátio com a fila, a conta e a comparação, paradas. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso` | tudo | passar a vez |

**Último quadro:** a fila de bolinhas e barras com a conta C de sete, dois e a comparação com os paletes diferentes, paradas, enquanto quem assiste explica a correspondência.

**Acervo usado:** `helena`, `andre`, cenário `loja-de-materiais`, objetos `paletes-de-tijolo`, `fila-de-bolinhas-e-barras`, `formula-com-legenda`. O que falta desenhar está no [README](README.md).

## Clipe video-67-aplicar · Listar com ordem ou escolher lugares

Duração estimada: 119 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No escritório, a Débora vai dividir nove horas extras iguais entre três semanas do mês, e uma semana pode ficar sem.” | conjunto | Escritório da Débora; na planilha, três semanas e “9 horas extras”. André de visita, de pé; Débora à mesa; Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `sentado` | planilha | situar |
| 2 | “A Débora listou com ordem: zero horas na primeira semana deixa dez jeitos para as outras duas; uma hora, nove jeitos; até nove horas, um jeito.” | comparacao | Metade esquerda: a planilha com as linhas 0 → 10 jeitos, 1 → 9, …, 9 → 1 e a soma 10 + 9 + … + 1 = 55. | só a voz da Helena | planilha | mostrar o método 1 |
| 3 | “O André fez a fila de nove horas e duas barras, onze posições, e escolheu os lugares das barras: onze vezes dez, dividido por dois, cinquenta e cinco.” | comparacao | Metade direita, as mesmas nove horas de partida: a fila de 11 posições; C(11, 2) = 11 × 10 ÷ 2 = 55. | só a voz da Helena | lista da Débora | mostrar o método 2 |
| 4 | “O que cada método mostra que o outro não mostra?” | comparacao | As duas metades paradas, lado a lado. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | comparar métodos |
| 5 | “A lista da Débora mostra cada divisão, mas cresce com o número de horas.” | comparacao | Embaixo da Débora, o rótulo “Mostra cada divisão”; embaixo do André, “Conta sem listar”; no centro: 1 + 2 + … + (n + 1) = (n + 1)(n + 2) ÷ 2. | só a voz da Helena | os dois métodos | comparar métodos |
| 6 | “No quadro de decisão, a festa do escritório: dez garrafas de suco de três sabores, podendo repetir.” | detalhe | Quadro de decisão. Situação: “10 garrafas, 3 sabores, pode repetir.” Caminhos: “3 elevado a 10”; “10 garrafas e 2 barras”; “Só o sabor de sempre”. Razão: vazia. | André `pensar`; Débora `pensar` | quadro | pôr a decisão à prova |
| 7 | “Qual caminho conta as compras diferentes?” | detalhe | Os três caminhos pulsam, um de cada vez. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | passar a vez |
| 8 | “Dez garrafas e duas barras: doze vezes onze, dividido por dois, sessenta e seis compras.” | detalhe | Na área Razão: C(12, 2) = 12 × 11 ÷ 2 = 66; “3¹⁰” riscado, com a etiqueta “conta a ordem”. | Débora `apontar-d` | quadro | nomear a razão |
| 9 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 67; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar algumas”, “Contar sem listar”. | Helena `apresentar` (curiosa) | palco | ponte |
| 10 | “No jogo, são sete peças iguais e três caixas.” | conjunto | Visual do jogo: as três caixas no alto, a fila de 9 posições e os 2 separadores na bandeja. | Helena `apontar-d` (atencao) | fila | apresentar o caso |
| 11 | “Faça a sua aposta: as distribuições passam de trinta?” | conjunto | Nenhum separador sai da bandeja. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a fila do jogo com as nove posições e os dois separadores na bandeja, e o cartão do plano ao lado, parados: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `escritorio-da-debora`, objetos `planilha-de-horas`, `fila-de-bolinhas-e-barras`, `quadro-de-decisao`, `cartao-do-plano`, `cartao-do-jogo`. O que falta desenhar está no [README](README.md).
