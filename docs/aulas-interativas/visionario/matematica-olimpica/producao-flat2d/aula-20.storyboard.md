# Aula 20 · Dependência, condicionamento e equiprobabilidade

Montar a tabela dos casos igualmente prováveis de duas moedas e de dois dados, calcular pela contagem a chance de ao menos uma cara (pelo contrário, nenhuma cara) e a de uma soma, e decidir quando resultados listados têm a mesma chance e quando duas chances podem ser multiplicadas. · Faça você: Duas moedas. Toque numa face da 1ª moeda para testar as faces da 2ª. Previsão antes de começar: Lançando duas moedas justas de forma independente, a chance de sair pelo menos uma cara passa de 1/2? Depois do acerto, o teste da fronteira. Depois, outro caso: Agora dois dados. Toque num número do 1º dado: a linha ganha as somas. · Plano do jogo: Todos os casos · Tirar sem cara · A chance · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (prova ou contraexemplo, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/20-probabilidade-em.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-20-ideia · Dois chutes no simulado

Duração estimada: 101 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `sala-do-ensino-medio` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario-escola`, Debinha Visionário `debinha-visionario-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No simulado do Enem, o tempo acabou e o Dedé chutou duas questões de cinco alternativas.” | conjunto | Sala da 2ª série; Dedé de uniforme diante da folha de respostas com duas questões em branco; o relógio da sala no fim da prova; Debinha na carteira ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | folha de respostas | situar |
| 2 | “Ou você acerta alguma, ou nenhuma: aposto em meio a meio.” | detalhe | Debinha fala, virada para o Dedé; no quadro branco aparece a conjectura dela: “acertar alguma ou nenhuma: 1/2?”; nada mais se mexe. | Debinha `falando`; Helena `escuta` (curiosa); Dedé `repouso` | folha | a aposta da Debinha |
| 3 | “Dois resultados possíveis querem dizer duas chances iguais?” | detalhe | Nada se mexe; a conjectura parada, com o ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | pôr a conjectura à prova |
| 4 | “Na tabela, cada linha é a letra marcada na primeira questão, e cada coluna, a da segunda: vinte e cinco casas, todas com a mesma chance quando o chute é ao acaso.” | detalhe | Tabela 5 × 5 com as letras A a E nas linhas (1ª questão) e nas colunas (2ª questão); a linha e a coluna da letra certa acesas; embaixo, 5 × 5 = 25. | só a voz da Helena | conjectura | listar os casos |
| 5 | “Sem acerto, sobram quatro letras erradas em cada questão: dezesseis casas.” | detalhe | As 16 casas sem acerto ficam cinza, num quadrado 4 × 4; as 9 restantes ganham contorno verde; embaixo, 9/25. | só a voz da Helena | tabela | contar pelo contrário |
| 6 | “P de A é a chance do evento A, e A barra é o contrário dele.” | detalhe | Embaixo da tabela: P(A) = 1 − P(Ā); sob P(A), “pelo menos um acerto”; sob Ā, “nenhum acerto”; as duas regiões da tabela se juntam no quadrado inteiro; ao lado, 1 − (4/5)ⁿ, com “n questões chutadas” sob o n. | só a voz da Helena | tabela | notação com significado e generalização |
| 7 | “Ponha à prova no quadro: a chance de nenhum acerto é sempre o produto das chances de erro.” | medio | O quadro de fronteira, com as três áreas fixas; na área Afirmação: “Nenhum acerto = (chance de errar) × (chance de errar)”. | Helena `apresentar` (atencao) | notação | pôr uma afirmação à prova |
| 8 | “Nas questões do Dedé, confirma: quatro quintos vezes quatro quintos.” | medio | Na área Casos: “chutes separados: 4/5 × 4/5” com um visto; “mesma letra, mesma resposta certa: 4/5” com um X vermelho. | Dedé `surpresa` | afirmação | o caso que confirma e o que derruba |
| 9 | “A condição que salva: chutes independentes, em que saber um não muda a chance do outro.” | medio | Na área Condição: “chutes independentes”, com contorno verde. | Helena `apresentar` (satisfeita) | casos | a condição |
| 10 | “Escreva, em forma de conta, a chance de pelo menos um acerto em três chutes independentes.” | conjunto | Volta à tabela, à notação e ao quadro de fronteira, parados. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz da Debinha:** “Ou você acerta alguma, ou nenhuma: aposto em meio a meio.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** a tabela cinco por cinco com as nove casas de acerto contornadas, a notação P(A) = 1 − P(Ā) e o quadro de fronteira completo, parados, enquanto quem assiste escreve a conta para três chutes.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `sala-do-ensino-medio`, objetos `folha-de-respostas`, `tabela-de-casos`, `notacao`, `quadro-de-fronteira`. O que falta desenhar está no [README](README.md).

## Clipe video-20-ideia-1 · A tabela ou a árvore do primeiro dado

Duração estimada: 107 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `quarto-do-dede-visionario` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo de RPG que o Dedé está fazendo no Estúdio, o ataque soma dois dados de quatro faces.” | conjunto | Quarto do Dedé; no monitor, o jogo com dois dados de quatro faces na tela de ataque; Dedé no teclado, Debinha ao lado com o caderno. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `sentado` | monitor | situar |
| 2 | “O Dedé fez a tabela de pares ordenados: dezesseis casas, e a soma cinco ocupa quatro delas, um e quatro, dois e três, três e dois, quatro e um.” | comparacao | Na metade esquerda, a tabela 4 × 4 do Dedé (1º dado nas linhas, 2º nas colunas) com a soma em cada casa; as quatro casas da soma 5 acesas. | só a voz da Helena | dados | mostrar o método 1 |
| 3 | “A Debinha condicionou no primeiro dado.” | comparacao | Na metade direita, na mesma altura, a árvore da Debinha: quatro ramos do 1º dado (1/4 cada) e, em cada um, o ramo do 2º dado = 5 − i (1/4); embaixo, P(B | A) = P(A ∩ B) / P(A), com “B sabendo que A aconteceu” sob a barra e “se P(A) ≠ 0” ao lado. | só a voz da Helena | tabela do Dedé | mostrar o método 2 |
| 4 | “Cada ramo vale um quarto vezes um quarto, e são quatro ramos: um quarto, o mesmo da tabela.” | comparacao | Nos quatro ramos, 1/4 × 1/4; embaixo, 4 × 1/16 = 1/4, igual ao 4/16 da tabela. | só a voz da Helena | as duas metades | conferir pelos dois caminhos |
| 5 | “O que a tabela mostra que a árvore esconde, e o que a árvore alcança que a tabela não alcança?” | comparacao | As duas metades paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | comparar os métodos |
| 6 | “A tabela mostra todos os casos de uma vez.” | comparacao | Embaixo da tabela, “mostra todos os casos; casas com a mesma chance”; embaixo da árvore, “vale com dependência”, com contorno verde; um baralho com uma carta tirada ao lado da árvore. | só a voz da Helena | as duas estratégias | comparar alcance e condições |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os casos”, “Tirar sem cara”, “A chance”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “São duas moedas.” | conjunto | Visual do jogo: as duas moedas e a tabela 2 × 2 vazia, com cara e coroa nas linhas e nas colunas. | Helena `apontar-d` (atencao) | tabela vazia | apresentar o caso |
| 9 | “Antes de jogar, aposte: ao menos uma cara em duas moedas, a chance passa de um meio?” | conjunto | A tabela continua vazia. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** as duas moedas do jogo com a tabela dois por dois vazia, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `quarto-do-dede-visionario`, objetos `dados-de-quatro-faces`, `tabela-de-pares`, `arvore-do-primeiro-dado`, `notacao`, `cartao-do-plano`, `moedas-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-20-conferir · Prova ou contraexemplo: o quarto da viagem

Duração estimada: 88 s (pela fala, com as pausas) · Elenco: Helena, Dedé Visionário, Debinha Visionário · Cenário: `bancada-de-projeto` · Figurino: Helena `helena-aula`, Dedé Visionário `dede-visionario`, Debinha Visionário `debinha-visionario`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na viagem de formatura, cada pessoa sorteia um dos três quartos do hotel.” | conjunto | Bancada de projeto; na tela do notebook, a planta do hotel com os quartos A, B e C; Dedé escrevendo no quadro branco, Debinha ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `apontar-d`; Debinha `repouso` | planta | situar |
| 2 | “Linha um: cada um sorteia entre três quartos.” | detalhe | A prova em linhas do Dedé: “1. Cada um sorteia entre 3 quartos.” “2. P(cair no A) = 1/3.” “3. As chances se multiplicam.” “4. P(os dois no A) = 1/3 × 1/3 = 1/9. Vale sempre.” | só a voz da Helena | planta | mostrar o argumento |
| 3 | “Procure um sorteio do hotel em que a conclusão falha.” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `repouso`; Debinha `pensar` | tudo | procurar o contraexemplo |
| 4 | “Se o quarto A tem só uma vaga sobrando, quem sorteia depois não cai mais nele, e a chance dos dois juntos é zero.” | detalhe | Na planta, o quarto A com uma cama só livre; a linha 3 ganha um contorno laranja; ao lado, “1 vaga: P(os dois no A) = 0”. | só a voz da Helena | prova | explicar o engano |
| 5 | “A condição que faltou é a independência.” | detalhe | Embaixo da prova: P(A ∩ B) = P(A) · P(B | A); sob P(B | A), “a chance do segundo depois do primeiro”; ao lado, “independentes: P(B | A) = P(B)”. | só a voz da Helena | prova | nomear a condição e o domínio |
| 6 | “O Dedé reescreveu a linha três: a chance do segundo é a que sobra depois do primeiro sorteio.” | detalhe | A linha 3 riscada e, ao lado, “3. P(2º no A) depois do 1º no A: contar as vagas que sobram.” | Dedé `apresentar`; Debinha `repouso` | prova | reescrever a linha |
| 7 | “Enuncie em voz alta a condição para multiplicar as chances de dois sorteios.” | medio | A cena parada na prova reescrita e na notação. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Último quadro:** a prova do Dedé com a linha três reescrita e a notação P(A ∩ B) = P(A) · P(B | A), parada enquanto quem assiste enuncia a condição.

**Acervo usado:** `helena`, `dede-visionario`, `debinha-visionario`, cenário `bancada-de-projeto`, objetos `planta-do-hotel`, `prova-em-linhas`, `notacao`. O que falta desenhar está no [README](README.md).
