# Review · O jardim das ideias (Computação da Faísca)

Review do curso inteiro e das nove aulas: didática, adequação à faixa de 5 e 6 anos e ao Guia de Perfis Pedagógicos (seção Faísca e parte comum), coesão entre as aulas, coerência entre vídeo, Faça você, pistas, manifesto e BNCC, eficácia, eficiência e envolvimento da criança. Cada achado traz o trecho que o comprova e a correção feita na fonte. As falas corrigidas estão nos [roteiros](../roteiros/), nos manifestos (história e retomada de cada momento) e no [arquivo de voz](../vozes/aulas-faisca.elevenlabs.txt); a produção está nos storyboards desta pasta.

## O curso como um todo

**Arquitetura.** Nove aulas, cada uma com dois vídeos e um Faça você de dois momentos. O primeiro momento usa o cenário do primeiro vídeo; o segundo, o do segundo vídeo. A atividade só abre depois dos dois vídeos. Essa ordem é boa para a Faísca (ver um caso, ver outro, depois fazer os dois), mas pede duas coisas da fala: o primeiro vídeo precisa deixar a pergunta guardada para depois, e o segundo precisa convidar para os dois momentos. As falas antigas não faziam isso: o vídeo 1 da aula 1 terminava em "Agora faltam dois enfeites." e a criança caía no vídeo 2, sem saber que voltaria à fila. Agora todo vídeo 1 termina numa ponte ("Guarde essa ideia, porque daqui a pouco é você quem vai completar a fila.") e todo vídeo 2 termina no convite para os dois momentos ("Agora é a sua vez: complete a fila do jardim e o cordão do céu.").

**Adequação ao Guia.** O curso cobre os temas de Computação da Faísca no Guia: perceber padrões (aula 1), agrupar e mudar o critério (2), ordenar ações (3), dar instruções ao personagem e experimentar outra solução (4), perceber e corrigir um desencontro (5), escolher entre duas possibilidades (6), aparelho, ação e resultado (7), representar, guardar e reencontrar uma informação (8), cuidar do que é do colega, pedir ajuda e combinar uso e pausa (9). A palavra algoritmo só aparece no Para observar da aula 4, depois da brincadeira, como o Guia pede ("Cobrar o nome algoritmo antes de vivenciar a ideia" é um cuidado da faixa). O tema de inteligência artificial do Guia não entra neste curso: a BNCC Computação da Educação Infantil e do 1º ano não o pede, e ele cabe numa aula própria. Nenhum vídeo exige leitura, escrita, contagem além de um a um, controle fino ou várias instruções de uma vez: cada pedido à criança é um gesto, um apontar ou uma resposta falada opcional, um por vez, com pausa.

**Coesão.** A progressão vai do perceptivo ao planejado e depois ao mundo real: padrão, grupo, ordem, caminho, correção do caminho, condição, controle, informação guardada, convivência e segurança. O jardim e a família amarram o universo. As aulas 4 e 5 usam o mesmo tabuleiro visto de cima, com a mesma geometria da atividade, e a 5 parte do plano da 4. As aulas 6 e 7 passam da condição que a criança observa (o céu) ao controle que ela aciona (o botão). A aula 8 retoma o álbum e as figuras das aulas anteriores, e a 9 fecha com o desenho de cada um, que vem da 8.

**Eficiência.** Cada clipe tem uma ideia só, nomeada no storyboard. Os clipes ficaram entre 44 e 57 segundos pela fala, com as pausas de participação incluídas (cerca de 15 minutos de vídeo no curso). A fala ficou mais longa que a antiga porque ganhou a situação concreta, a analogia e a pausa; nenhuma frase repete o que outra já disse.

**Envolvimento.** Cada clipe tem uma situação com personagem e um pequeno acontecimento: a fila que a Debinha enfeitou, o bigode de suco do Dedé, a torre que cai, a pedra que aparece, as caixas que alguém troca de lugar, o ursinho no escuro. O humor é leve e visual (a meia por cima do tênis). Toda pergunta tem pausa real e um gesto de resposta. São 33 pausas de participação nos 18 clipes, todas marcadas no storyboard e no `cenas.json`.

## Principais achados e correções

1. **O vídeo entregava a resposta do Faça você.** A regra da casa é que o vídeo explica a ideia e para antes da resposta. Evidências: a02-p01 dizia "Uma flor e uma árvore crescem no jardim. São plantas. A abelha e o peixinho são bichos." (a atividade pede justamente levar a árvore e o peixe às casas certas); a04-p01 testava as duas ordens ("Vou colocar uma de cada vez e testar. E se eu começar pela outra seta?") e o Na tela de a04-p02 mandava "Percorrer duas casas para a esquerda e uma para cima"; a05-p01 mostrava a correção ("E se eu subir primeiro? Vou tirar as setas e experimentar outra ordem."); a06-p01 dava o combinado de chuva e sol que a atividade cobra; a07-p01 e a07-p02 faziam no vídeo exatamente os toques da atividade ("Vou tocar no do risquinho. Acendeu!", "Para aumentar o vento, uso a tecla com um sinal de mais."); a03 narrava a ordem das duas histórias que a criança tem de montar. Correção: cada vídeo apresenta a situação e a ideia e para numa pergunta, num lugar vazio ou numa previsão. Onde a ideia precisava de demonstração, ela é feita noutro objeto e a atividade fica para a transferência (o interruptor e a caixinha de música na aula 7, o cabide da escola na aula 8, os papéis invertidos na aula 9). O último quadro de cada clipe (`terminaEm`) deixa a vez com a criança.

2. **O vídeo explicava os controles da atividade.** a07-p01 descrevia os dois botões da tela ("Vejo um botão com um risquinho dentro de um círculo e outro com uma lua."), inclusive a lua, que é o distrator. Correção: a aula 7 ensina a ideia com aparelhos do mundo. No vídeo 1, o interruptor da parede acende a lâmpada do quarto ("A mão aperta aqui embaixo, e a mudança aparece lá em cima, na lâmpada.") e a pergunta sobre apagar fica aberta. No vídeo 2, os desenhos dos botões são ensinados como linguagem dos aparelhos da casa, numa caixinha de música ("Esta bolinha com um risquinho em cima é o desenho de ligar, que aparece em muitos aparelhos da sua casa."), e o ventilador fica para a criança. O título do vídeo 2 passou a ser A caixinha de música (roteiro, `plannedVideo`, seção e história do manifesto), e as pistas da aula usam a mesma palavra do vídeo: "Procure a bolinha com um risquinho." no lugar de "círculo".

3. **Fala em telegrama.** As falas eram sequências de frases curtas sem ligação: "Vou fazer duas casas. Aqui já mora uma flor. Na outra casa está uma abelha."; "Vamos fazer só o primeiro movimento. Parou? Então guarde os passos que ajudam e troque os outros."; "O sol ajuda. Passam muitos dias. Olhe a flor!". Correção: todas as 18 falas foram reescritas em conversa contínua, com conectores (então, mas, porque, por isso, só que), "você" para o que a criança faz, "a gente" para pensar junto e "eu" só quando a Helena demonstra. Cada clipe abre com uma situação que a criança reconhece: arrumar brinquedos em caixas, calçar meia e tênis, ir ao parque por ruas diferentes, a torre de blocos que cai, o sinal de pedestre, o cabide da escola.

4. **Participação sem pausa.** Só a01-p01 tinha um gesto de verdade ("Palma, mãos ao alto. Vamos repetir?"), e mesmo ali não havia tempo marcado para a criança responder. Os outros pedidos ("Mostre com a mão como começa e como termina.", "Aponte onde você percebeu a mudança.") vinham colados à frase seguinte. Correção: cada clipe tem ao menos uma participação com `[short pause]` na fala e **Pausa de N s** no storyboard, com a Helena em `escuta`, a boca em repouso e a imagem parada. Os gestos são simples e de corpo inteiro: palma e mãos ao alto, bater os braços como asas, joinha para cima ou para baixo, a mão parada do bonequinho, o telhado com as mãos, apertar um interruptor no ar, esticar os braços.

5. **Previsão que dependia de uma resposta escondida.** a05-p02 perguntava "Será que o plano da abelha serve?", mas o vídeo anterior não mostrava o plano que funcionou (e agora, de propósito, não mostra). Correção: a borboleta tem o seu plano, que começa subindo, a pedra está em cima dela, e a criança prevê com o joinha antes de qualquer teste ("Antes de testar, vamos prever: se você acha que esse plano chega à flor, faça um joinha para cima"). A ideia do clipe fica dita: "Quando a pedra muda de lugar, o plano também pode precisar mudar."

6. **Aula 9 com duas ideias soltas e a resposta modelada.** a09-p01 mostrava a Debinha perguntando ao Dedé e guardando o desenho, que é a sequência exata do primeiro momento. a09-p02 juntava ajuda e pausa sem ligação e punha a professora no lugar da criança ("Eu não preciso resolver isso. Paro e chamo um adulto de confiança."). Correção: no vídeo 1 os papéis se invertem (o Dedé pede para mostrar o desenho da Debinha, ela diz não, e a fala afirma "E tudo bem dizer não, porque o desenho é dela."); a criança decide depois, na atividade, o que fazer com o desenho do Dedé. O título passou a ser O desenho da Debinha. No vídeo 2, a ideia única é parar: parar e chamar um adulto quando a tela pede algo estranho, e parar para descansar os olhos e o corpo. Aqui a regra de segurança é dita com todas as letras ("você não precisa resolver por conta própria. Você para e chama um adulto de confiança"), porque é um combinado de proteção e não uma descoberta; a atividade é o ensaio dele.

7. **Retomadas da atividade que contavam a resposta.** O texto de rever de cada momento (o "No vídeo" que a criança pode ouvir de novo durante a atividade) dizia o que o vídeo não pode dizer: "A borboleta pode subir no começo, no meio ou no final.", "O primeiro plano esbarrou na pedra. Podemos trocar a ordem.", "O mesmo botão pode ligar e desligar.", "Primeiro a semente. Depois a água. A flor aparece com o tempo.". Correção: as retomadas das aulas 3 a 7 agora lembram a ideia do vídeo ("Uma coisa de cada vez: primeiro a meia, depois o tênis.", "O plano parou na pedra. Ele só precisa de um ajuste.", "A mão aperta o interruptor, e a mudança aparece na lâmpada."). As pistas e os retornos continuam sendo o apoio de solução, uma pista por vez.

8. **Arquivo de voz fora do contrato.** O `aulas-faisca.elevenlabs.txt` tinha a identificação de cada clipe como linha falada, nenhuma tag de voz, nenhum `[long pause]` entre as partes e, misturados à fala da professora, os textos do Zappy da atividade (pergunta, pistas, retornos). Correção: o arquivo agora tem só as 18 falas, com as tags do contrato e `[long pause]` entre as partes, pronto para selecionar tudo e colar. Os textos que o Zappy lê na atividade estão em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), na ordem dos manifestos, para a voz do Zappy. A história de cada momento no manifesto é a fala do vídeo sem as tags, e o [conferir.py](conferir.py) recusa qualquer diferença entre roteiro, voz, manifesto, storyboard e `cenas.json`.

## Aula a aula

### Aula 1 · Quem vem depois? (EI03CO01)

Era a aula mais próxima do molde e foi o piloto da proposta. Ganhou a abertura do curso com a Helena se apresentando, a pausa em que a criança faz o gesto que viria nos lugares vazios ("Que gesto você acha que vem agora?") e a ponte para depois do vídeo 2. O vídeo 2 tinha frases soltas ("Aponte a primeira. E agora a segunda."); agora a fila do céu usa os mesmos gestos da do jardim, a criança continua sozinha com os gestos numa pausa, e a ideia de transferência é dita: "as figuras são outras, mas o jeito de repetir é o mesmo". O objetivo (continuar um par que se repete) é observável nos dois momentos.

### Aula 2 · Cada um no seu grupo (EF01CO01)

O vídeo 1 classificava os visitantes no lugar da criança. Agora o critério é explicado pelas características (a flor "cresce presa na terra", a abelha "se mexe, voa e vai atrás de comida"), a analogia da caixa de brinquedos dá sentido a agrupar, e a árvore e o peixinho chegam e ficam fora das casinhas. No vídeo 2, a pergunta nova ganha um aquecimento com outros bichos (passarinho e cachorro, com bater os braços ou pés firmes) e termina na previsão que é o coração da aula: "Será que, com a pergunta nova, eles continuam juntos?". O vídeo não diz mais que o peixe não voa.

### Aula 3 · Uma coisa de cada vez (EI03CO02, EI03CO03, EF01CO02)

Os dois vídeos narravam, na ordem, as duas histórias que a criança monta na atividade. Agora o vídeo 1 ensina a ideia de ordem com a meia e o tênis (com humor e gesto de mentirinha) e mostra só o começo e o fim do vaso, com um ponto de interrogação no meio. O vídeo 2 mostra o fim primeiro (o copo cheio e o bigode de suco) e convida a pensar para trás, com as três figuras soltas e fora de ordem; a criança mostra com as mãos o que o Dedé fez. A atividade continua sendo a evidência: ordenar os três cartões e perceber o efeito de trocar dois.

### Aula 4 · Um voo até a flor (EI03CO03, EI03CO04, EI03CO05, EF01CO03)

O vídeo testava as rotas e o Na tela desenhava a resposta do segundo momento. Agora o vídeo 1 ensina a leitura da seta com o corpo (mostrar com o braço para onde a ponta aponta, uma seta por vez) e deixa a criança traçar o caminho no ar. O vídeo 2 dá sentido a mais de um caminho com as ruas que levam ao mesmo balanço do parque e chama atenção para a seta que agora aponta para o outro lado, sem dizer quantas de cada uma. O tabuleiro do storyboard repete a geometria do jogo (partidas, flores e seis casinhas), e nenhum trajeto é desenhado. O Para observar mantém a palavra algoritmo depois da brincadeira, como exige o teste do curso.

### Aula 5 · Onde o plano parou? (EI03CO04, EI03CO05)

O vídeo 1 corrigia o plano no lugar da criança. Agora ele mostra só o teste que falha, com a analogia da torre de blocos ("a gente olha onde ela balançou e arruma ali"), pede para apontar onde o voo parou e pergunta o que ela mudaria, sem dizer. Isso é o que o Guia descreve em "Perceber e corrigir um desencontro": mostrar o plano, executar e pausar quando algo diferente acontece. O vídeo 2 trocou a pergunta que dependia de uma resposta escondida por uma previsão com joinha e deixa a ideia de que o plano depende do lugar da pedra.

### Aula 6 · E se o tempo mudar? (EI03CO06)

O vídeo 1 dava o combinado inteiro que a atividade cobra. Agora a decisão em dois estados é ensinada com o sinal de pedestre, que toda criança conhece, com gesto para cada estado (mão parada e dedinhos andando); a Debinha olha o céu antes de escolher e o vídeo para na pergunta. No vídeo 2 o combinado do piquenique continua dito, porque um combinado é arbitrário e precisa ser conhecido, mas a criança o faz com o corpo (braços abertos para o sol, telhado com as mãos para a chuva), e a ideia nova é olhar de novo quando o céu muda.

### Aula 7 · O botão e a mudança (EI03CO07, EI03CO08, EI03CO09)

Ver os achados 1 e 2. A aula agora vai do controle mais concreto (o interruptor, com a ligação desenhada entre a mão e a lâmpada) à linguagem dos desenhos nos aparelhos (o desenho de ligar aparece na televisão, no computador e em muitos aparelhos da casa), e pergunta o que o sinal de mais faria com a caixinha desligada, que é exatamente a ordem que o ventilador da atividade cobra. O Para observar pede para procurar o desenho de ligar em casa.

### Aula 8 · Guarde e encontre (EF01CO04, EF01CO05, EF01CO06)

O vídeo 1 era uma lista de ações ("Olhe, ele ficou pequenininho. É a mesma figura! Posso abrir de novo procurando essa imagem."). Agora a Debinha guarda a flor porque quer vê-la amanhã, a palavra miniatura é apresentada como figurinha (a mesma flor, só que menor), e a criança procura a flor num álbum cheio de desenhos bem diferentes entre si. O vídeo 2 ganhou a situação mais familiar da faixa, o cabide da escola com um desenho para cada um, que mostra que uma marca diz de quem é algo "sem precisar escrever nome nenhum". O Dedé usa o barquinho; a lua e a estrela ficam para a escolha da criança.

### Aula 9 · Posso mostrar? (EI03CO10, EI03CO11, EF01CO07)

Ver o achado 6. A aula fecha o curso com a criança no papel de quem decide (perguntar antes de mostrar o desenho de outra pessoa) e de quem se protege (parar e chamar um adulto diante do pedido de foto), e termina numa pausa de verdade, com os braços esticados e a tela desligada. O aviso do storyboard é desenhado e inerte: uma câmera com ponto de interrogação, sem texto, sem botão de enviar.

## O que continua na atividade

A atividade nativa, as soluções, as pistas (exceto a palavra bolinha da aula 7) e os retornos do Zappy não mudaram: as rotas e as combinações aceitas são as que o teste do curso confere. Dois pontos da atividade ficam registrados para quem cuidar dela: a segunda pista do primeiro momento da aula 5 ("Toque na seta que quer tirar. Suba antes da pedra.") junta duas instruções numa pista só, e a nota escrita "Toque em Testar e siga as setas." só alcança a criança que não lê se o Zappy a disser. As bibliotecas de jogos do curso são independentes das aulas e não citam os vídeos nem os títulos que mudaram; o conteúdo delas não foi revisado aqui.

## Segunda revisão (22/12/2026): proposta, BNCC e Zappy

Os nove temas foram conferidos com o texto da BNCC Computação. As habilidades declaradas batem com o que a criança faz; o alcance de cada uma está em [ALINHAMENTO.md](../../ALINHAMENTO.md).

| Clipe | O que faltava | O que mudou |
| --- | --- | --- |
| a06-p01 | O sinal de pedestre ensinava a atravessar sem um adulto | "a gente atravessa de mãos dadas com um adulto" |
| a07-p02 | EI03CO09 e EF01CO06 pedem dispositivos computacionais, e só apareciam aparelhos simples | O computador entrou entre os aparelhos, e o Para observar ganhou o brinquedo que funciona sem ligar |
| a08-p01 | EF01CO04 fala de informação guardada, e o desenho era de papel | Os desenhos são feitos e guardados no tablet |
| a09-p02 | EF01CO07 trata dos dados da pessoa, e a foto não era ligada a isso | "E a sua foto é só sua, igual ao desenho que era da Debinha." |

O Zappy entrou em nove clipes, um por aula. Na 1.2 ele não é citado, porque a voz desse clipe já foi gravada; na 5.1 ele só leva um susto. A fala da aula 1 não mudou.

**História no Faça você.** Ela repetia a fala da Helena. Saiu da tela na terceira revisão.

## Terceira revisão (22/12/2026): voz do Zappy, abertura e Faça você

- **Zappy.** Ele fala com a própria voz, e a Helena responde pelo nome. Antes, ela citava a fala dele.
- **Abertura do curso.** O primeiro clipe conta o que é o curso e o que a criança vai fazer nele, antes da história da aula 1. A regra está no [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).
- **Faça você.** Os pedidos ficaram mais curtos, uma ação por vez, e a tela foi ajustada para o tablet deitado, com a dica e o recomeço ao lado do jogo.
- **"Ouvir a história" saiu da tela.** Era a fala inteira do vídeo em texto, atrás de um segundo toque, ao lado do Ouvir do Zappy. O Rever agora fala o resumo num toque só, e o vídeo continua na parte anterior.
- **Desenhos.** Caixa, álbum, guarda-chuva, casa e piquenique foram redesenhados, o ventilador ganhou suporte, e a primeira parte certa mostra o avanço no balão do Zappy.
- **Debinha e Dedé.** Uma frase curta com a própria voz em cinco clipes. A lista está em [ALINHAMENTO.md](../../ALINHAMENTO.md).
