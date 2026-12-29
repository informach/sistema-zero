# Aula 21 · Argumentos com quantificadores e conectivos

Tirar de uma regra “para todo” a conclusão que ela garante para um elemento do grupo, derrubar um “para todo” com um único contraexemplo e mostrar que uma implicação não vale ao contrário, achando um caso que respeita a regra e quebra a volta. · Faça você: Comece pelo plano: toque na placa e leia a regra. Previsão antes de começar: Uma regra descreve a textura de todos os triângulos. Ela determina a textura dos quadrados? Depois do acerto, o teste da fronteira. Depois, outro caso: Um cartão é liso. Precisa ser quadrado? Monte cartões e teste a regra. · Plano do jogo: Ler a regra · Olhar o cartão · Concluir · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/21-logica-em.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-21-ideia · O regulamento da feira de ciências

Duração estimada: 88 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário, Zappy · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O regulamento da feira de ciências diz: todo projeto que usa eletricidade precisa de um professor orientador.” | conjunto | Bancada de projeto; na parede, o regulamento com a regra em destaque; na bancada, o protótipo da Debinha com uma placa solar; Dedé ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Debinha `repouso`; Dedé `repouso` | regulamento | situar |
| 2 | “Dá para concluir que ela precisa de orientador, sem ler o resto do regulamento?” | detalhe | O regulamento e a placa solar, parados. **pausa de 3 s** | Helena `escuta` (curiosa); Debinha `pensar`; Dedé `pensar` | tudo | apresentar o problema |
| 3 | “Na notação, o A de cabeça para baixo se lê para todo.” | detalhe | ∀x ∈ G, P(x); sob ∀, “para todo”; sob x, “um projeto qualquer”; sob ∈ G, “do grupo dos que usam eletricidade”; sob P(x), “x precisa de orientador”. | só a voz da Helena | regulamento | notação com significado |
| 4 | “Para todo x do grupo, a propriedade vale.” | detalhe | Dentro do círculo G, vários projetos; o da Debinha entra no círculo e ganha a etiqueta P(x) com um visto. | só a voz da Helena | notação | deduzir pelo “para todo” |
| 5 | “E se nenhum projeto da feira usar eletricidade?” | medio | O Zappy entra voando ao lado da notação; o círculo G aparece vazio. | Zappy `falando`; Helena `escuta` (curiosa) | notação | propor o caso de fronteira |
| 6 | “Boa pergunta, Zappy!” | medio | Helena de frente; o círculo G vazio com a etiqueta “verdadeira, sem exemplo”; ao lado, “derrubar: um x de G sem P(x)”. | Helena `apresentar` (atencao); Zappy `pensando` | grupo vazio | o limite da ideia |
| 7 | “Teste no quadro: todo número primo é ímpar.” | medio | O quadro de fronteira, com as três áreas fixas; na área Afirmação: “Todo primo é ímpar”. | Helena `apontar-d` (atencao) | notação | pôr uma afirmação à prova |
| 8 | “Sete é primo e ímpar: só confirma.” | medio | Na área Casos: “7” com um visto e “2” com um X vermelho; na área Condição: “primo maior que 2”, com contorno verde. | Debinha `apontar-e` | afirmação | o caso que confirma, o que derruba e a condição |
| 9 | “Diga em voz alta: o que basta mostrar para derrubar uma frase com para todo?” | conjunto | Volta à notação e ao quadro de fronteira, parados. **pausa de 3 s** | Helena `escuta` (atencao); Debinha `repouso`; Dedé `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se nenhum projeto da feira usar eletricidade?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** a notação ∀x ∈ G, P(x) e o quadro de fronteira dos primos, parados, enquanto quem assiste diz o que basta para derrubar um “para todo”.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, `zappy`, cenário `bancada-de-projeto`, objetos `regulamento`, `placa-solar`, `notacao`, `grupo-vazio`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-21-ideia-1 · A porta aberta: tabela-verdade ou contraexemplo

Duração estimada: 101 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo do Dedé, a regra é: se o personagem pega a chave, a porta abre.” | conjunto | Quarto do Dedé; no monitor, a fase do jogo com a porta aberta e o personagem longe da chave; Dedé no teclado, Debinha ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | monitor | situar |
| 2 | “A Debinha procurou no código um caso com a porta aberta e sem a chave.” | comparacao | Na metade esquerda, o código do jogo; o bloco “quando o tempo acaba: abrir a porta” se acende, com a porta aberta e a chave no chão ao lado. | Debinha `apontar-e` | monitor | mostrar o método 1 |
| 3 | “O Dedé chamou de p o personagem pega a chave, e de q a porta abre.” | comparacao | Na metade direita, na mesma altura, a tabela-verdade de p → q com quatro linhas (V V V, V F F, F V V, F F V); sob p, “pega a chave”; sob q, “a porta abre”; sob a seta, “se… então”; a linha F V V acesa. | só a voz da Helena | código da Debinha | mostrar o método 2 |
| 4 | “As duas respostas concordam.” | comparacao | As duas metades paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | comparar os métodos |
| 5 | “O contraexemplo da Debinha prova que esta volta falha.” | comparacao | Embaixo do código, “derruba esta volta”; embaixo da tabela, “vale para qualquer p e q”, com contorno verde; ao lado, as colunas de p → q e de ¬q → ¬p, iguais, e a de q → p, diferente. | só a voz da Helena | as duas estratégias | comparar alcance |
| 6 | “Agora é a sua vez, com cartões.” | medio (fusao) | Fusão para o palco do jogo da aula 21; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”. | Helena `apresentar` (curiosa) | palco | ponte |
| 7 | “A placa diz: todo triângulo é liso.” | conjunto | Visual do jogo: a placa “Todo triângulo é liso” e o cartão virado com o contorno de um triângulo. | Helena `apontar-d` (atencao) | placa | apresentar o caso |
| 8 | “Antes de tocar, aposte: a regra fala de todo triângulo.” | conjunto | O cartão continua virado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a placa “Todo triângulo é liso” e o cartão virado com o contorno de triângulo, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `jogo-do-dede`, `codigo-do-jogo`, `tabela-verdade`, `cartao-do-plano`, `placa-da-regra`, `cartao-virado`. O que falta desenhar está no [README](README.md).

## Clipe video-21-conferir · Prova ou contraexemplo: o livro da biblioteca

Duração estimada: 81 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A regra da biblioteca da escola: o livro sai se a pessoa tem a carteirinha ou se um professor assina o pedido.” | conjunto | Sala da 2ª série; na porta, o cartaz da biblioteca com a regra; Dedé com o livro na mão e sem carteirinha; Debinha escrevendo no caderno. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `sentado` | cartaz | situar |
| 2 | “Dedé, sem a carteirinha, seu livro não sai hoje.” | conjunto | Debinha fala, levantando os olhos do caderno para o Dedé; nada mais se mexe. | Debinha `falando`; Helena `escuta` (curiosa); Dedé `repouso` | cartaz | a aposta da Debinha |
| 3 | “Ela escreveu um argumento em linhas.” | detalhe | A prova em linhas da Debinha: “1. O Dedé não tem a carteirinha.” “2. Para o livro sair, é preciso a carteirinha.” “3. Logo, o livro não sai. Vale sempre.” | só a voz da Helena | cartaz | mostrar o argumento |
| 4 | “Procure o caso em que o livro do Dedé sai mesmo assim.” | detalhe | Nada se mexe; as três linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `repouso` | tudo | procurar o contraexemplo |
| 5 | “Se a professora de física assina o pedido, o livro sai.” | detalhe | O pedido com a assinatura da professora aparece ao lado; a linha 2 ganha um contorno laranja. | só a voz da Helena | prova | explicar o engano |
| 6 | “A frase A ou B só é falsa quando as duas são falsas: a negação de A ou B é não A e não B.” | detalhe | Embaixo da prova: ¬(A ∨ B) = ¬A ∧ ¬B; sob A, “tem a carteirinha”; sob B, “um professor assina”; uma tabela pequena com a única linha F F acesa. | só a voz da Helena | prova | nomear a condição e o domínio |
| 7 | “A Debinha reescreveu a linha dois: o livro não sai só se faltam as duas coisas, a carteirinha e a assinatura.” | detalhe | A linha 2 riscada e, ao lado, “2. O livro não sai só sem carteirinha E sem assinatura.” | Debinha `apresentar`; Dedé `repouso` | prova | reescrever a linha |
| 8 | “Enuncie em voz alta quando uma frase com ou é falsa.” | medio | A cena parada na prova reescrita e na notação. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz da Debinha:** “Dedé, sem a carteirinha, seu livro não sai hoje.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** a prova da Debinha com a linha dois reescrita e a negação de “A ou B”, parada enquanto quem assiste enuncia quando um “ou” é falso.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `regra-da-biblioteca`, `prova-em-linhas`, `notacao`. O que falta desenhar está no [README](README.md).
