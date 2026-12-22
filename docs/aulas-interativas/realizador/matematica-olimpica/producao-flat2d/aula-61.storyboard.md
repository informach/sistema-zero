# Aula 61 · Seguir, desfazer e explicar um procedimento

Desfazer um procedimento de dois passos do último para o primeiro com as operações inversas, escrevê-lo como função e a volta como a inversa, conferir rodando para a frente e reconhecer quando a ordem errada ou um passo que multiplica por zero impedem a volta. · Faça você: A máquina multiplica por 4 e depois soma 13. Saiu 81. Qual era a entrada? Desfaça um passo. Previsão antes de começar: A máquina multiplica por 4 e soma 13. Saiu 81. A entrada passa de 20? Depois do acerto, a situação nova. Depois, outro caso: Nova máquina: − 9 e depois × 5. Saiu 95. Desfaça os passos e ache a entrada. · Plano do jogo: Desfazer o último · Desfazer o primeiro · Conferir · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/61-algoritmos.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-61-ideia · A planilha que calcula ao contrário

Duração estimada: 114 s (pela fala, com as pausas) · Elenco: Helena, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No escritório, a planilha da Débora calcula um serviço: horas vezes trinta e cinco reais, mais vinte e dois de taxa.” | conjunto | Escritório de contabilidade; Débora diante da planilha: “horas × 35 + 22”; na célula do total, 232. Helena à esquerda. | Helena `apresentar` (curiosa); Débora `sentado` | planilha | situar |
| 2 | “Um procedimento é uma lista de passos em ordem.” | detalhe | A máquina de dois passos: caixa “× 35”, depois caixa “+ 22”; embaixo, f(x) = 35x + 22, com x = horas e f(x) = total. | Débora `apontar-d` | planilha | notação com significado |
| 3 | “Para voltar do total às horas, qual passo você desfaz primeiro?” | detalhe | A máquina com a saída 232 e a entrada vazia. **pausa de 3 s** | Helena `escuta` (curiosa); Débora `pensar` | tudo | prever |
| 4 | “Desfaça do último passo para o primeiro, com a operação inversa de cada um, como tirar o sapato antes da meia.” | detalhe | Setas de volta embaixo da máquina: 232 − 22 = 210, depois 210 ÷ 35 = 6; o sapato e a meia em miniatura ao lado. | só a voz da Helena | notação | justificar a ordem |
| 5 | “Em geral, f inversa de y é igual a y menos vinte e dois, dividido por trinta e cinco.” | detalhe | Embaixo: f⁻¹(y) = (y − 22) ÷ 35; ao lado, “nenhum passo × 0”. | só a voz da Helena | máquina | generalizar com a condição |
| 6 | “No quadro de decisão, o termômetro de cozinha da Débora marca Fahrenheit.” | detalhe | Quadro de decisão. Situação: “°F → °C: − 32, × 5/9. E de °C para °F?”. Caminhos: “× 9/5, depois + 32”, “+ 32, depois × 9/5”, “Procurar uma tabela”. | Helena `apresentar` (atencao); Débora `repouso` | máquina | pôr a decisão à prova |
| 7 | “Qual caminho desfaz a conta de verdade?” | detalhe | Os três caminhos parados, sem marca. **pausa de 3 s** | Helena `escuta` (curiosa); Débora `pensar` | tudo | escolher o caminho |
| 8 | “O primeiro: o último passo da ida é o primeiro da volta.” | detalhe | Em Razão: “o último passo da ida é o primeiro da volta”; o segundo caminho riscado. | só a voz da Helena | caminhos | justificar a decisão |
| 9 | “Explique em voz alta por que a Débora tira a taxa antes de dividir pelo preço da hora.” | conjunto | Volta à planilha com a máquina, a função e o quadro, parados. **pausa de 3 s** | Helena `escuta` (atencao); Débora `repouso` | tudo | passar a vez |

**Último quadro:** a máquina com as setas de ida e de volta, a função e a inversa e o quadro de decisão com a razão, parados, enquanto quem assiste explica por que a volta começa pela taxa.

**Acervo usado:** `helena`, `debora`, cenário `escritorio-da-debora`, objetos `planilha-de-servicos`, `maquina-de-dois-passos`, `notacao-funcao`, `quadro-de-decisao`. O que falta desenhar está no [README](README.md).

## Clipe video-61-aplicar · Testar notas ou desfazer

Duração estimada: 95 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `sala-do-cursinho` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No cursinho, a nota do simulado é calculada assim: a nota da prova ganha três pontos de bônus e depois é multiplicada por quatro.” | conjunto | Sala do cursinho; no quadro, “(prova + 3) × 4”; André com o resultado 56 no celular; Débora na carteira ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); André `sentado`; Débora `sentado` | quadro | situar |
| 2 | “Tiro os três do bônus primeiro e depois divido por quatro.” | detalhe | André fala, com o celular na mão; nada mais se mexe. | André `falando`; Helena `escuta` (curiosa); Débora `repouso` | celular | o atalho do André |
| 3 | “Cinquenta e seis menos três dá cinquenta e três, que dividido por quatro não dá inteiro.” | comparacao | Metade esquerda: 56 − 3 = 53 e 53 ÷ 4 riscado; embaixo, a tabela do André: 10 → 52, 12 → 60, 11 → 56 com um visto. | só a voz da Helena | quadro | mostrar o método 1 |
| 4 | “A Débora desfez do fim: cinquenta e seis dividido por quatro, catorze; catorze menos três, onze.” | comparacao | Metade direita, o mesmo 56 de partida: as setas de volta, 56 ÷ 4 = 14 e 14 − 3 = 11. | só a voz da Helena | tabela do André | mostrar o método 2 |
| 5 | “Qual caminho serve para qualquer nota, sem sorte?” | comparacao | As duas metades paradas, lado a lado. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | comparar métodos |
| 6 | “A tabela roda o cálculo para a frente e acha a nota por tentativa.” | comparacao | Embaixo da tabela, o rótulo “Confere”; embaixo das setas, “Acha direto”; a linha (11 + 3) × 4 = 56 liga as duas. | só a voz da Helena | os dois métodos | comparar métodos |
| 7 | “Agora é a sua vez, com a máquina.” | medio (fusao) | Fusão para o palco do jogo da aula 61; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “A máquina multiplica por quatro e depois soma treze.” | conjunto | Visual do jogo: as caixas “× 4” e “+ 13” em fila, a saída 81 e a entrada vazia. | Helena `apontar-d` (atencao) | máquina | apresentar o caso |
| 9 | “Antes de desfazer, aposte: a entrada passa de vinte?” | conjunto | Nenhuma seta de volta aparece. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz do André:** “Tiro os três do bônus primeiro e depois divido por quatro.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a máquina do jogo com as caixas “× 4” e “+ 13”, a saída 81 e a entrada vazia, com o cartão do plano ao lado, parados: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `sala-do-cursinho`, objetos `nota-do-simulado`, `tabela-de-tentativas`, `volta-da-debora`, `cartao-do-plano`, `maquina-do-jogo`. O que falta desenhar está no [README](README.md).
