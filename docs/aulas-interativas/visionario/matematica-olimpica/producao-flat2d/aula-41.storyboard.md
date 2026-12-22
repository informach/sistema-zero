# Aula 41 · Dividir em etapas e interpretar o resto

Dividir em etapas, tirando grupos de cem, de dez e de um, escrever o resultado como a = bq + r com 0 ≤ r < b, explicar por que essa condição torna o quociente e o resto únicos e achar o resto olhando só o que passa de um múltiplo do divisor. · Faça você: Qual é o resto de 6053 dividido por 9? Tire grupos de 9 do estoque. Previsão antes de começar: 6053 ÷ 9: o número de grupos passa de 600? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora 2026 dividido por 7. Tire os grupos e digite só o resto. · Plano do jogo: Grupos grandes · Grupos menores · O que sobra · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/41-divisao-euclidiana.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-41-ideia · Um resto só

Duração estimada: 104 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário, Zappy · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A gráfica entregou três mil duzentos e cinquenta convites da formatura, e o Dedé vai empacotar em pacotes de oito.” | conjunto | Bancada de projeto; caixas com 3 250 convites e uma pilha de pacotes vazios com “8” na etiqueta. Dedé com a primeira caixa, Debinha com a lista. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | caixas | situar |
| 2 | “Ele tirou em etapas: quatrocentos pacotes de uma vez usam três mil e duzentos e deixam cinquenta; dez pacotes já não cabem; seis pacotes usam quarenta e oito e deixam dois.” | detalhe | Três etapas em fila: 400 × 8 = 3 200, restam 50; 10 × 8 = 80 não cabe; 6 × 8 = 48, restam 2. | Dedé `contar-dedos` | caixas | mostrar as etapas |
| 3 | “O registro é a igualdade: três mil duzentos e cinquenta é oito vezes quatrocentos e seis, mais dois.” | detalhe | Embaixo: 3 250 = 8 × 406 + 2 e, abaixo, a = bq + r, 0 ≤ r < b; a legenda: a = total; b = tamanho do pacote, inteiro positivo; q = pacotes cheios; r = o que sobra. | Dedé `apontar-d` | etapas | notação com significado |
| 4 | “A Debinha escreveu outra igualdade verdadeira: oito vezes quatrocentos e cinco, mais dez.” | detalhe | 3 250 = 8 × 405 + 10 aparece ao lado, com um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | passar a vez |
| 5 | “Não serve: dez é maior que oito, e nessa sobra ainda cabe um pacote.” | detalhe | Prova em três linhas: bq + r = bq′ + r′; b(q − q′) = r′ − r; −b < r′ − r < b ⇒ r′ − r = 0, q = q′. | Debinha `repouso` | igualdade | provar |
| 6 | “E se o total fosse negativo, o resto também ficaria negativo?” | medio | O Zappy aparece ao lado da igualdade; um “−17” surge no lugar do total. | Zappy `falando`; Helena `escuta` (curiosa); Dedé `pensar` | igualdade | propor o caso de fronteira |
| 7 | “Com a mesma condição, não.” | detalhe | −17 = 5 × (−4) + 3, com 0 ≤ 3 < 5 aceso; riscado ao lado: −17 = 5 × (−3) − 2. | Dedé `surpresa` | igualdade | dizer o domínio |
| 8 | “Explique em voz alta por que o resto da divisão por oito nunca pode ser oito.” | conjunto | Volta à bancada com a igualdade e a prova, paradas. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se o total fosse negativo, o resto também ficaria negativo?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a igualdade com a condição do resto e a prova da unicidade, paradas, enquanto quem assiste explica por que o resto por oito nunca é oito.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, `zappy`, cenário `bancada-de-projeto`, objetos `caixa-de-convites`, `pacotes`, `formula-com-legenda`, `prova-da-unicidade`. O que falta desenhar está no [README](README.md).

## Clipe video-41-aplicar · Os grupos ou só o que sobra

Duração estimada: 118 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Hoje é quarta-feira, e o curso técnico do Dedé termina daqui a mil dias.” | conjunto | Sala do Ensino Médio; no mural, o calendário com a quarta-feira de hoje marcada e um cartão “daqui a 1 000 dias”. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `sentado` | calendário | situar |
| 2 | “Dedé, sua formatura do técnico vai cair em que dia da semana?” | conjunto | Debinha fala, virada para o Dedé, apontando o cartão no mural; nada mais se mexe. | Debinha `falando`; Helena `escuta` (curiosa); Dedé `repouso` | calendário | o que a Debinha quer saber |
| 3 | “A Debinha tirou grupos de sete em etapas: cem grupos de uma vez, depois quatro grupos de dez e dois de um, e sobraram seis dias.” | comparacao | Metade esquerda: o estoque de 1 000 com as tiradas 700, 280, 14 marcadas e “restam 6”. | só a voz da Helena | calendário | mostrar o método 1 |
| 4 | “O Dedé não contou os grupos.” | comparacao | Metade direita, o mesmo 1 000 de partida: 1 000 = 700 + 280 + 20; 700 e 280 riscados em verde (múltiplos de 7); 20 = 7 × 2 + 6. | só a voz da Helena | método da Debinha | mostrar o método 2 |
| 5 | “O que cada método mostra que o outro não mostra?” | comparacao | As duas metades paradas, lado a lado; a terça-feira acende no calendário. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | comparar métodos |
| 6 | “As etapas da Debinha dão o quociente e o resto juntos.” | comparacao | Embaixo da Debinha, o rótulo “Dá q e r”; embaixo do Dedé, “Só o resto, mais rápido”, e: (bq + r) + bk = b(q + k) + r. | só a voz da Helena | os dois métodos | comparar métodos |
| 7 | “No quadro de fronteira, o Dedé testou: o resto da divisão por oito é igual ao resto da divisão por quatro.” | detalhe | Quadro de fronteira. Afirmação: “Resto por 8 = resto por 4.” Casos: 3 250 → 2 e 2 (confirma); 3 254 → 6 e 2 (derruba, com contorno laranja); dividir por 3 (nem testa). Condição: “o resto por 8 é menor que 4”. | Dedé `apontar-d`; Debinha `pensar` | quadro | testar a fronteira |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 41; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “No estoque, seis mil e cinquenta e três, em grupos de nove.” | conjunto | Visual do jogo: o estoque com 6 053 e os botões de 100, de 10 e de 1 grupo de 9. | Helena `apontar-d` (atencao) | estoque | apresentar o caso |
| 10 | “Faça a sua aposta: o número de grupos passa de seiscentos?” | conjunto | Nenhum grupo sai do estoque. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz da Debinha:** “Dedé, sua formatura do técnico vai cair em que dia da semana?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** o estoque do jogo com os botões de grupos e o cartão do plano ao lado, parados: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `calendario-de-simulados`, `estoque-de-grupos`, `quadro-de-fronteira`, `cartao-do-plano`, `cartao-do-jogo`. O que falta desenhar está no [README](README.md).
