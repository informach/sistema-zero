# Review pedagógico · Matemática da Faísca

Curso **Um mundo de descobertas matemáticas** (Faísca, 5 e 6 anos), 12 aulas, 24 clipes, revisado em 22/12/2026 contra as [Diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), a [Descoberta guiada](../../../../aulas-interativas-tecnico/DESCOBERTA-GUIADA.md), o [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), a [especificação do roteiro](../../../../aulas-interativas-tecnico/ESPEC-ROTEIRO.md), o Guia de Perfis Pedagógicos (Faísca e parte comum) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html). Cada achado traz a evidência e a correção feita. A correção está na fonte: `FAISCA_VIDEO` em [`pedagogia.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/pedagogia.py), o gerador [`gerar_conteudo.py`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py) e o Rever do jogo em `packages/core/src/activity-games/explorador/a1-aulas.ts`, `a2-aulas.ts` e `a3-aulas.ts`.

## O curso inteiro

### 1. Os vídeos não tinham situação, personagem nem criança participando

**Evidência.** Nenhuma das 24 falas citava Dedé ou Debinha. 21 das 24 não tinham uma pergunta. Os clipes abriam com uma ordem de manipulação de peças que quem assiste não tem na mão: “Coloque uma peça em cada lugar.”, “Monte quatro lugares e três peças.”, “Pegue um triângulo e vire a ponta para outro lado.”, “Gire um quadrado.”. A frase “Você pode mostrar sua ideia com peças, desenho ou apontamento.” fechava os 12 clipes 2 sem nada para mostrar. O Guia pede, para a Faísca, personagens e objetos conhecidos, uma ação demonstrada e a vez entregue com espera (“Mostre uma ação, entregue a vez e espere a resposta, sem preencher imediatamente o silêncio”).

**Correção.** Todo clipe abre numa situação de casa ou de brincadeira com Dedé ou Debinha (um lanche de ursinhos, a lagoa da praça, as garagens de carrinhos, o colar, a pipa, o jogo de trilha, o tapete de encaixe, as cobrinhas de massinha, a hora de calçar o tênis, a adivinha, a caixa de brinquedos, as filas no tapete). A pergunta vem antes da resposta, com uma pausa de participação de 3 s, e cada clipe 1 termina num gesto da criança (apontar, mostrar nos dedos, passar o dedo no ar, responder com a cabeça). São 48 pausas no curso, todas marcadas no storyboard e conferidas pelo `conferir.py`.

### 2. Várias ideias empilhadas no mesmo clipe

**Evidência.** O clipe 1 da aula 1 juntava correspondência um a um, não recontar, o último número como quantidade e a conservação. O da aula 5 juntava o giro, a comparação de quatro formas, a definição de quadrado e retângulo e “Não é preciso decorar essas palavras”. O da aula 9 juntava a ordem dos acontecimentos, o calendário, as semanas e a duração de duas ações. O Guia lista como limite da faixa “memorizar comandos ou várias instruções ao mesmo tempo” e o próprio curso promete “Uma relação por vez”.

**Correção.** Uma ideia por clipe, e cada ideia é a que um momento do Faça você pede: o clipe 1 ensina a ideia do momento 1 e o clipe 2 a do momento 2. O que nenhum dos dois momentos usa saiu do vídeo (semanas e duração na aula 9, a comparação de quatro formas na aula 5, a sequência inventada na aula 4).

### 3. O vídeo dava a resposta do Faça você

**Evidência.** O momento 1 do jogo repete o caso do vídeo, e o vídeo já dizia a resposta: “Falta uma peça para que cada lugar receba uma” (aula 1), “chegaram duas: agora são seis” (aula 2), “deixa quatro em cada grupo” (aula 3), “O quinto gesto, mantendo essa regra, é palma” (aula 4), “Você chega ao terceiro lugar” (aula 6), “a pista tem três lados escolhe o triângulo” (aula 10), “Sair uma lua é impossível” (aula 11). O botão Rever do jogo repetia as mesmas respostas. O contrato de produção diz: “Nunca mostrar a resposta do Faça você”.

**Correção.** A ideia é ensinada e respondida numa situação diferente do jogo; o clipe 2 termina mostrando o caso do momento 1 no visual do próprio jogo e para na pergunta, sem resposta (“Tem quatro lugares e três peças. Será que dá uma peça para cada lugar?”). O momento 2 é um caso novo que o vídeo não mostra. Os 24 Rever passaram a citar a frase da ideia dita no vídeo (“um em cada lugar mostra se sobra ou se falta”), nunca o resultado, e o `conferir.py` confere que cada frase do Rever é dita na aula.

### 4. O Na tela era o mesmo texto nas 24 partes

**Evidência.** Todas as partes tinham “No "‹as primeiras 16 palavras da fala›", apresentar a relação desta parte [na edição: Ilustrar as relações e destacar os dados do exemplo, sem acrescentar informação à pergunta.]”. Nada dizia o que aparece, quando, nem onde a imagem para.

**Correção.** O Na tela de cada parte tem de 4 a 8 citações literais da fala, cada uma com o que aparece naquele momento (o ursinho que sobra pulsando, os patinhos novos separados, o arco no pedacinho que volta, a casa do começo cinza). O gerador recusa uma citação que não está na fala. O storyboard de cada aula detalha plano, atuação, o que fica parado e as pausas, e o `cenas.json` leva o mesmo para o EdiSVG.

### 5. Tom de instrução e uma voz só

**Evidência.** As 24 falas tinham uma única tag, `[engaging, energetic, conversational voice]`, no começo. As frases eram definições soltas (“Uma coleção pode mudar. Juntar traz peças para ela; retirar leva peças embora.”, “Uma previsão pode ser certa, possível ou impossível.”), com vocabulário de adulto (coleção, previsão, possível, impossível, unidade, referências).

**Correção.** Conversa com conectores (então, por isso, mas, e aí), o porquê junto de cada resultado, chamados de atenção pontuais (“Olha só”, “Repare”) e a direção de voz por intenção: `[upbeat, welcoming voice]` na abertura, `[curious]` nas perguntas, `[confident, clear, unhurried voice]` nas contagens, `[pleased, lively voice]` no resultado e `[upbeat, encouraging voice]` no convite. As palavras difíceis viraram as da criança: “pode sair”, “não pode sair”, “com certeza”, “o mesmo tanto”, “o pedacinho que volta”, “blocos iguais”. Cada analogia vem de casa ou da brincadeira: dança das cadeiras, formar pares de carrinhos, refrão de música, canto de uma folha de caderno, linha de largada, enxugar a mão antes de lavar.

### 6. O roteiro não descrevia a aula que existe na plataforma

**Evidência.** O roteiro terminava em “Verificação formativa” e “Experiência ou aplicação breve: Manipulação breve com peças e representação grande”, mas a aula real tem o jogo Faça você do catálogo `AULAS_FAISCA`, com dois momentos. O objetivo “Mostrar a relação por uma escolha, construção ou previsão.” era igual nas 12 aulas e nas 36 seções dos manifestos, e as partes se chamavam “Uma descoberta para observar” e “Veja uma possibilidade” em todas as aulas. O apresentador estava “A definir pela direção: Helena ou Júlio”, e o contrato fixa Helena na Faísca.

**Correção.** Cada roteiro tem a seção Faça você com o pedido e o Rever dos dois momentos, lidos do manifesto, e a página “Sua vez de descobrir” da apostila como referência. Cada aula tem um objetivo observável próprio e cada parte um título próprio (são os que aparecem em Partes da aula). O cabeçalho diz quem conduz (Helena), que Dedé e Debinha atuam sem voz, e liga o storyboard da aula. O catálogo comum registra Helena.

### 7. A aula 12 falava com o adulto

**Evidência.** A fala era “Eu vou pedir que você mostre o que ajudou a decidir. (…) Você pode pedir ajuda para ouvir a pergunta ou mover uma peça. Esse apoio não tira de você a descoberta.”, e o erro comum era “Julgar compreensão pela rapidez, pela escrita ou por ficar quieto”, um cuidado de quem acompanha. O Faça você da aula é outro: “A fila comprida tem mais? Faça pares para descobrir”.

**Correção.** A aula fecha o curso com o que a criança faz no jogo: Dedé acha que a fila comprida de carrinhos tem mais, os pares mostram que é o mesmo tanto, e o clipe 2 mostra os jeitos de explicar como descobriu (apontar os pares, contar nos dedos, falar). O título da aula ficou.

### Coesão, eficácia e eficiência

A progressão do curso continua boa e não mudou: quantidade (aulas 1 a 3), padrão (4), forma e posição (5 a 7), medida e tempo (8 e 9), lógica e chance (10 e 11), e o fecho com pares (12), que retoma a aula 1. O vídeo agora prepara exatamente o que o jogo pede, na mesma ordem, e o “Como no vídeo” é de fato o caso em que o vídeo parou. Os clipes ficaram mais longos em palavras (64 a 109, antes 43 a 86) porque ganharam situação, porquê e conversa; com as pausas, a média é de 41 s por clipe e cerca de 17 minutos no curso. Os números dos casos do vídeo ficam dentro do repertório da faixa (até cinco na contagem falada).

O que fica como estava, de propósito: os jogos do Faça você (mecânicas, números e respostas), a apostila e as bibliotecas. A apostila não usa a fala dos vídeos (usa as legendas curtas e a pergunta da página “Sua vez”), então continua coerente sem ser regerada.

## Aula a aula

**Aula 1 · Um lugar para cada peça.** Problema: quatro ideias no clipe 1; o clipe 2 mandava montar peças e dizia que falta uma. Correção: clipe 1, Dedé põe um ursinho em cada cadeira e sobra um em pé (um em cada lugar mostra se sobra ou se falta); clipe 2, Dedé espalha os ursinhos, a Helena conta tocando cada um uma vez (o último número diz quantos são, espalhar não muda) e a cena para nos quatro lugares e três peças do jogo.

**Aula 2 · O que chegou e o que saiu.** Problema: definição abstrata de juntar e retirar, e o vídeo dava o “seis”. Correção: clipe 1, chegam dois patinhos à lagoa da Debinha, separados um instante antes de contar todos; clipe 2, dois voltam para o ninho e a lagoa volta a ser como era; a cena para no lago com quatro pedras e o carrinho com duas.

**Aula 3 · Como deixar os grupos iguais.** Problema: a regra vinha pronta (“passar uma deixa quatro em cada grupo”), com os números do jogo. Correção: clipe 1, as garagens de carrinhos do Dedé comparadas por pares, quem sobra sem par mostra o lado que tem mais; clipe 2, passar um carrinho mexe nos dois lados, e a cena para nos pratos de cinco e três morangos.

**Aula 4 · A parte que recomeça.** Problema: bloco, peça escondida, sequência inventada e regra combinada no mesmo clipe; o vídeo dizia que o quinto gesto é palma. Correção: clipe 1, o colar da Debinha com o pedacinho de três contas que volta (o refrão da música); clipe 2, o ritmo palma e toque feito junto, parado no quinto gesto.

**Aula 5 · A forma continua quando gira.** O dedo percorre um trecho reto de canto a canto antes da contagem. O canto do caderno ajuda a reconhecer os cantos do quadrado. Ao girar, a estrela acompanha o papel até a ponta inferior da pipa. A Helena e o Zappy retomam a dúvida e a contagem. No convite, o triângulo do jogo fica sem marcas para a criança descobrir os lados e reconhecer os triângulos em outras posições.

**Aula 6 · Do começo até o destino.** A primeira parte acompanha um jogo de trilha da Debinha. A criança aponta a chegada antes da contagem, ouve a dúvida do Zappy sobre a casa do começo e refaz os três pulos com o dedo. A segunda troca as casas por pedras e apresenta a placa de pezinhos antes que ela apareça na atividade. A pergunta “Em que pedra ela vai contar o um?” trata do engano mais comum, que é contar o lugar de partida. A Helena usa a palavra “espaço” depois do exemplo, porque ela está no enunciado. No convite, a placa mostra dois pezinhos e nenhuma pedra marca a resposta.

**Aula 7 · Peças que formam outra figura.** No tapete do Dedé, a criança procura o chão entre duas peças e depois na borda. A pergunta do Zappy provoca a segunda tentativa. A faixa de estrelas passa da linha e deixa um vão embaixo. A criança pode prever o giro antes de vê-lo. A Helena mostra o quadrado e o retângulo com as bandejas do jogo e deixa os dois encaixes para a criança.

**Aula 8 · Comparar com o mesmo começo.** A cabeça da cobrinha rosa está mais à frente. A criança confere os rabinhos e vê o que muda ao alinhar os começos. A corrida ajuda a entender por que isso importa. O Dedé traz os blocos. A criança conta a fileira azul inteira e depois só os blocos que passam da rosa. O jogo muda as cores e as quantidades e conserva as duas ações de comparar e medir.

**Aula 9 · Antes, depois e o que se repete no dia.** A pergunta do Zappy dá à criança um motivo para pensar na ordem de lavar, enxaguar e secar. O Dedé encontra um casulo quase pronto. Contamos as manhãs a partir desse encontro, sem sugerir que a transformação inteira dura dois dias. Depois, a criança usa as duas ideias na atividade da semente. A bandeja e o calendário aparecem sem a resposta.

**Aula 10 · O que as pistas deixam escolher.** Problema: as duas pistas do momento 2 viravam a frase de abertura, e o vídeo escolhia o triângulo do momento 1. Correção: clipe 1, a adivinha com uma pista (é redondo); clipe 2, duas pistas (redondo e com listras) conferidas uma de cada vez, com o dado listrado que combina só com uma; a cena para no cartão “três lados” e nas três peças.

**Aula 11 · Pode, não pode, vai acontecer.** Problema: certo, possível e impossível em linguagem de adulto, e a resposta da lua. Correção: clipe 1, a caixa de carrinhos e bolas do Dedé, o que não está lá dentro não pode sair; clipe 2, o saco só de bolas (vai sair com certeza) comparado com a caixa misturada (talvez), parado na sacola de três estrelas e nos cestos vazios.

**Aula 12 · Mostre como você descobriu.** Problema: fala dirigida ao adulto, sem relação com o jogo da aula. Correção: clipe 1, a fila comprida de carrinhos do Dedé contra as bonecas juntinhas da Debinha, conferidas por pares; clipe 2, o mesmo tanto de muitos jeitos e os jeitos de mostrar como descobriu, parado no jardim de cinco flores e cinco borboletas.

## O que fica para depois desta revisão

- **Staging.** O curso publicado em staging ainda tem os títulos de parte, os objetivos e o Rever antigos. Valem depois de reimportar os 12 manifestos no Admin (os ids de clipe e de seção não mudaram) e de o core com o Rever novo subir no deploy.
- **Voz e pausas.** Gerar a voz da Helena com o `.elevenlabs.txt` de cada aula, ouvir, e conferir na montagem as pausas de 3 s e o tempo das contagens (o storyboard estima pela fala).
- **Acervo.** Desenhar o que o [README](README.md) lista como faltando (poses `escuta`, `contar-dedos`, `palma`, `pensar`, `comemorar`, `sentado`, `agachado`, os cenários, os objetos e os figurinos de cena) e montar a aula 1 como piloto.
- **Ensaio.** Acompanhar a aula piloto com três crianças da faixa, como pede a proposta: o que já sabem, as pausas, para onde vai a atenção, o Faça você e uma pergunta de transferência. Teste automatizado não comprova compreensão infantil.
- **Coluna de experiência da matriz.** A `matriz-de-cobertura.csv` e o campo `experiencia` do `curso-editorial.json` continuam com a descrição genérica (“Manipulação breve com peças…”); a regeneração completa (`gerar_conteudo.py` sem opção) é a que reescreve a matriz de todas as faixas.

## Segunda revisão (22/12/2026): BNCC, olimpíadas e Zappy

O curso não dizia qual habilidade da BNCC cada aula trabalha nem o que ela prepara para a OBMEP e o Canguru. Agora os 12 storyboards dizem, e o `conferir.py` recusa uma aula sem essa linha. O alcance e o que fica de fora estão em [ALINHAMENTO.md](../../ALINHAMENTO.md). A criança desta idade ainda não faz nenhuma das duas provas, então o texto fala em preparação de base.

| Aula | O que mudou |
| --- | --- |
| 1 | A Helena se apresenta |
| 3 | A analogia de atravessar a rua de mãos dadas com outra criança saiu, por segurança. Dedé e Debinha formam um par, como os carrinhos. Zappy fica sem par. A transferência de um carrinho prepara a troca entre os pratos de morangos |
| 4 | "Contar as contas" confundia; agora são pecinhas |
| 9 | Meia e tênis já era o exemplo da aula 3 de Computação. Aqui virou lavar as mãos. No calendário, um xis por dia decorrido no lugar de "Dia dois, um dia" |
| 11 | As três palavras da EF01MA20 aparecem na fala: não pode, talvez, com certeza |
| 12 | "Achou que tinha mais" ganhou a comparação inteira: mais carrinhos do que bonecas |
| 4 a 12 | Após a pergunta e a pausa, a Helena volta ao lado do desafio e diz “Agora é a sua vez!”. O convite descreve o que fazer no jogo. A plataforma cuida da navegação. |

O Zappy entrou em oito clipes. As aulas 2, 4, 8 e 12 ficaram sem ele porque a cena não precisava.

## Terceira revisão (22/12/2026): voz do Zappy, abertura e Faça você

- **Zappy.** Ele fala com a própria voz, e a Helena responde pelo nome. Antes, ela citava a fala dele.
- **Abertura do curso.** O primeiro clipe conta o que é o curso e o que a criança vai fazer nele, antes da história da aula 1. A regra está no [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).
- **Faça você.** Os pedidos ficaram mais curtos, uma ação por vez, e a tela foi ajustada para o tablet deitado, com a dica e o recomeço ao lado do jogo.
- **Triângulo da aula 5.** Fica no meio enquanto a criança conta os lados e abre lugar para o Girar depois.
- **Debinha e Dedé.** Uma frase curta com a própria voz em onze clipes. A lista está em [ALINHAMENTO.md](../../ALINHAMENTO.md).

## A criança sabe por onde começar? · 23/12/2026

- Na aula 9, a criança pode pensar em contar o dia do plantio ou em tocar no próprio broto para responder. A Helena identifica o início, deixa esse dia vazio e aponta para a direita. O broto recebe a última marca. Só então a criança conta os xis e escolhe a carta com o mesmo número de bolinhas. O exemplo da borboleta mostra como fazer a correspondência sem resolver o desafio da semente.
- Na aula 10, a primeira pista mudou de redondo para lados retos. Antes de pedir três lados, a Helena percorre a capa de um livro. Cada trecho de canto a canto recebe um número. Na segunda rodada, o triângulo de fora atende só a uma pista. O erro precisa mostrar qual pista faltou.
- Na aula 11, a criança de 5 anos entende “pode” como permissão. A pergunta passou a ser sobre a mão que entra na caixa: tem ali dentro ou não tem? O carrinho volta para a caixa antes da pergunta da bola. No jogo, o cesto do “pode” tinha uma mão aberta, que parece um pedido para parar. Agora ele tem o mesmo ✓ do vídeo. Quando o Zappy tira a estrela, ficam duas na sacola.
- Na aula 12, a resposta “é o mesmo tanto” vem dos pares, e não da contagem. A Helena não conta as duas filas antes da pergunta. No jogo, as peças eram discos iguais, chamados de “peça de cima” e “peça de baixo”. Viraram flores e borboletas, e depois bolachas em duas bandejas, para a criança saber o que liga com o quê. A correção diz “ainda não é o mesmo tanto” e mostra qual bolacha sobrou.
- Em cada aula, ouça o convite e abra cada rodada separadamente, como quem voltou no dia seguinte. Verifique se dá para identificar o que tocar, o que muda, quando parar e como concluir sem depender de leitura. Registre dúvidas de crianças na validação acompanhada. Os testes de interação cobrem o funcionamento do jogo.
