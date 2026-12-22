# Aula 22 · O que uma transformação não consegue mudar

Achar o que uma jogada nunca muda (a sobra na divisão por dois de um monte, a soma de dois montes), provar com letras que isso vale para qualquer jogada permitida e usar o invariante para concluir que um alvo é impossível, em vez de concluir pelas tentativas. · Faça você: Comece com 10 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 13. Previsão antes de começar: Começando em 10, com +2 e −2, dá para chegar a 13? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora dois montes: a = 6 e b = 15. Passe 1 de b para a, 3 vezes. Alvo: (8, 12). · Plano do jogo: Jogar · Olhar o histórico · Concluir · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/22-invariantes.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-22-ideia · O saldo que nunca zera

Duração estimada: 107 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário, Zappy · Cenário: `quarto-da-debinha-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No app de bicicletas da cidade, a Debinha tem quinze créditos.” | conjunto | Quarto da Debinha; no celular dela, o app de bicicletas com o saldo “15 créditos”; Dedé sentado na cama. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `sentado`; Dedé `sentado` | celular | situar |
| 2 | “O Dedé anotou o saldo: quinze, treze, onze, treze, nove, sete.” | detalhe | O histórico cresce número a número: 15, 13, 11, 13, 9, 7. | Dedé `contar-dedos` | celular | testar |
| 3 | “O que todos os saldos têm em comum?” | detalhe | Nada se mexe; o histórico parado. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `pensar` | tudo | procurar o padrão |
| 4 | “Todos deixam sobra um na divisão por dois.” | detalhe | Embaixo do histórico, n = 2q + r com 0 ≤ r < 2; sob n, “saldo”; sob q, “pares de créditos”; sob r, “sobra”; ao lado, 15 créditos agrupados em 7 pares e 1 sobrando. | só a voz da Helena | histórico | notação com significado |
| 5 | “Uma jogada qualquer faz n mais ou menos dois, que é dois vezes q mais ou menos um, mais r: o r não mexe.” | detalhe | n ± 2 = 2(q ± 1) + r; o r fica com contorno; um par entra e sai do desenho sem tocar a sobra; o 0 aparece com r = 0. | só a voz da Helena | notação | provar para qualquer jogada |
| 6 | “E se uma recarga desse três créditos?” | medio | O Zappy entra voando ao lado da notação, com um botão “+3” no celular. | Zappy `falando`; Helena `escuta` (curiosa) | notação | propor o caso de fronteira |
| 7 | “Boa, Zappy.” | medio | Helena de frente; ao lado, a jogada +3 e a sobra mudando de lugar; embaixo, n ± k = k(q ± 1) + r. | Helena `apresentar` (atencao); Zappy `pensando` | notação | o limite da ideia |
| 8 | “No quadro: se uma jogada conserva a sobra por dois, ela conserva a sobra por quatro.” | medio | O quadro de fronteira, com as três áreas fixas; na área Afirmação: “conserva a sobra por 2 ⇒ conserva a sobra por 4”. | Helena `apontar-d` (atencao) | notação | pôr uma afirmação à prova |
| 9 | “Mais quatro confirma: quinze e dezenove deixam sobra um por dois e três por quatro.” | medio | Na área Casos: “+4: 15 → 19” com um visto e “+2: 15 → 17” com um X vermelho; na área Condição: “jogada múltipla de 4”, com contorno verde. | Debinha `apontar-e` | afirmação | o caso que confirma, o que derruba e a condição |
| 10 | “Explique em voz alta por que a Debinha nunca zera o saldo.” | conjunto | Volta ao histórico, à notação e ao quadro, parados. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se uma recarga desse três créditos?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** o histórico dos saldos, a notação n = 2q + r e o quadro de fronteira, parados, enquanto quem assiste explica por que o saldo nunca zera.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, `zappy`, cenário `quarto-da-debinha-visionario`, objetos `app-de-bicicletas`, `historico`, `notacao`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-22-ideia-1 · Tentar ou olhar o total

Duração estimada: 98 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No trabalho de química, a turma ficou em dois grupos: nove no grupo a e catorze no grupo b.” | conjunto | Sala da 2ª série; no quadro, os grupos a (9 nomes) e b (14 nomes); Dedé e Debinha de uniforme. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | quadro | situar |
| 2 | “O Dedé foi tentando e anotou: nove e catorze, dez e treze, onze e doze, doze e onze.” | comparacao | Na metade esquerda, o histórico do Dedé: (9, 14), (10, 13), (11, 12), (12, 11); no último par, o 12 do a aceso e o 11 do b com um ponto de interrogação. | Dedé `contar-dedos` | quadro | mostrar o método 1 |
| 3 | “A Debinha olhou o total.” | comparacao | Na metade direita, na mesma altura: (a + 1) + (b − 1) = a + b; sob a e b, “qualquer”; embaixo, 9 + 14 = 23 e 12 + 12 = 24, com o ≠ em vermelho. | Debinha `apresentar` | histórico do Dedé | mostrar o método 2 |
| 4 | “As tentativas do Dedé provam que nenhuma sequência de trocas chega lá?” | comparacao | As duas metades paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `repouso` | tudo | comparar os métodos |
| 5 | “As tentativas mostram o caminho e fazem desconfiar, mas só cobrem as sequências testadas.” | comparacao | Embaixo do histórico, “só as testadas”; embaixo da soma, “qualquer sequência”, com contorno verde e a condição “sai de um = entra no outro”. | só a voz da Helena | as duas estratégias | comparar alcance e condição |
| 6 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 7 | “No jogo, o monte começa com dez peças, e a bandeira está no treze.” | conjunto | Visual do jogo: o monte de 10 peças soltas e a bandeira com o 13; os botões +2 e −2. | Helena `apontar-d` (atencao) | monte | apresentar o caso |
| 8 | “Antes de jogar, aposte: começando em dez, com mais dois e menos dois, dá para chegar a treze?” | conjunto | Nenhuma jogada acontece. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** o monte de dez peças do jogo e a bandeira do treze, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `grupos-de-quimica`, `historico-do-dede`, `notacao`, `cartao-do-plano`, `monte-do-jogo`, `bandeira-do-alvo`. O que falta desenhar está no [README](README.md).

## Clipe video-22-conferir · Prova ou contraexemplo: a arte que muda de formato

Duração estimada: 91 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O Dedé redimensiona uma arte no Pinta: cada passo dobra a largura e corta a altura pela metade, em pixels inteiros.” | conjunto | Quarto do Dedé; no monitor, uma arte do Pinta com as medidas “7 × 36 px”; Dedé escrevendo no quadro branco pequeno; Debinha na cadeira ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `apontar-d`; Debinha `sentado` | monitor | situar |
| 2 | “A área não muda, então repito esse passo quantas vezes eu quiser.” | conjunto | Dedé fala, com a mão no mouse, diante da arte no monitor; nada mais se mexe. | Dedé `falando`; Helena `escuta` (curiosa); Debinha `sentado` | monitor | o plano do Dedé |
| 3 | “Ele escreveu em linhas o que acontece com a área.” | detalhe | A prova em linhas do Dedé: “1. Começa com 7 × 36 px.” “2. L × A vira (2L) × (A/2): a mesma área.” “3. A área fica 252.” “4. Dá para repetir o passo para sempre. Vale sempre.” | só a voz da Helena | monitor | mostrar o argumento |
| 4 | “Procure o passo em que a conclusão falha.” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | procurar o contraexemplo |
| 5 | “Sete por trinta e seis, catorze por dezoito, vinte e oito por nove.” | detalhe | Ao lado da prova, a sequência: 7 × 36, 14 × 18, 28 × 9; no 9, “9 ÷ 2 = 4,5 px?” em laranja; a linha 4 ganha contorno laranja. | só a voz da Helena | prova | mostrar o contraexemplo |
| 6 | “A conta da linha dois está certa, mas usou, sem dizer, que a altura é par.” | detalhe | Na linha 2, o A/2 ganha a etiqueta “só com A par”. | só a voz da Helena | prova | nomear a condição e o domínio |
| 7 | “O Dedé reescreveu a linha quatro: enquanto a altura for par, o passo continua e a área fica a mesma.” | detalhe | A linha 4 riscada e, ao lado, “4. Enquanto A for par, o passo continua, com a mesma área.” | Dedé `apresentar`; Debinha `repouso` | prova | reescrever a linha |
| 8 | “Diga em voz alta a condição que a linha quatro precisa ter.” | medio | A cena parada na prova reescrita e na sequência de tamanhos. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Dedé:** “A área não muda, então repito esse passo quantas vezes eu quiser.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a prova do Dedé com a linha quatro reescrita e a sequência de tamanhos até a altura nove, parada enquanto quem assiste diz a condição.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `arte-do-pinta`, `prova-em-linhas`, `notacao`. O que falta desenhar está no [README](README.md).
