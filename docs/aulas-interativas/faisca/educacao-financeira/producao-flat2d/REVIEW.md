# Review · Educação financeira · Faísca (5 a 6 anos)

Curso **Dinheiro nas pequenas escolhas**, preparatório de iniciação à OLITEF: 6 aulas, 12 clipes em vídeo e um Faça você nativo com dois momentos por aula. Review de 22/12/2026, feito sobre a fonte (`roteiros/curso.json` e `roteiros/faca-voce.json`), os manifestos nativos, a mediação do adulto, o conteúdo da apostila e as cenas da atividade (`aula-financas.tsx` e `explorador/aula-financas.ts`). Referências: Guia de Perfis Pedagógicos (Faísca e parte comum), [Diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), [Descoberta guiada](../../../../aulas-interativas-tecnico/DESCOBERTA-GUIADA.md), [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), [Especificação do roteiro](../../../../aulas-interativas-tecnico/ESPEC-ROTEIRO.md), [Linguagem do preparatório](../../../../aulas-interativas-tecnico/educacao-financeira/orientacoes/09-Linguagem-e-conversa.md) e o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

Todas as correções abaixo já estão na fonte e nos derivados regenerados. Os ids de clipe, os slugs, as seis aulas, os dois clipes por aula e as doze cenas da atividade continuam os mesmos.

## O curso como um todo

**O que já era forte e ficou.** Uma personagem fixa (Debinha) e um objeto fixo (a ficha) atravessam as seis aulas, o que dá à criança uma história para acompanhar e uma unidade concreta para contar. As quantidades ficam no repertório da faixa (até seis). A resposta é sempre por gesto, apontar ou fala, sem leitura. O Faça você retoma o vídeo em "Como no vídeo" e varia em "Agora outro caso", e o servidor confere os dois momentos sem expor a solução. A sequência faz sentido: trocar e pagar, escolher, comparar e juntar, guardar e esperar, emprestar, valor que muda. O desafio final da faixa cobre só as ideias das aulas 1 a 4, o que respeita o Guia.

**A ideia de cada aula, agora.**

| Aula | Clipe 1 | Clipe 2 | Relação com o Guia da Faísca |
| --- | --- | --- | --- |
| 1 · O dinheiro nas trocas | Numa troca a gente dá fichas e recebe o lápis; o que saiu não volta para a carteira. | Pagar pelo celular também tira fichas; o celular não faz ficha nova. | Reconhecer usos de dinheiro e resolver trocas muito simples com materiais de apoio (Grandezas e medidas). |
| 2 · Escolhas que cabem | Quando as fichas só dão para uma coisa, escolhe o que ajuda a fazer o que se quer agora. | Usar menos fichas deixa mais na carteira: prever e comparar. | Escolher entre poucas opções viáveis e relacionar uma ação a uma consequência visível (Decisões responsáveis); comparar coleções (Números). |
| 3 · Olhar preços e esperar | O mesmo lápis custa diferente em duas barracas: comparar por pares. | Guardar um pouco de cada vez até a meta; o que falta são os lugares vazios. | Comparar por pareamento; juntar e acrescentar com objetos. |
| 4 · Guardar e poder usar | A caixa guarda, não cria fichas. | Uma caixa abre hoje, a outra só depois de três dias: escolher pelo momento em que precisa. | Calendário e dias com apoio visual; antes e depois. |
| 5 · Conhecer um combinado | Emprestar não é dar: a ficha volta no dia combinado. | Quem recebe as fichas emprestadas combina devolver; a caixa só guarda. | Participar de uma combinação simples; seguir um trajeto curto. |
| 6 · Conhecer uma participação | O valor do cartão da barraca pode subir ou descer: é um talvez. | Uma coisa é o que se vende, outra é o lugar onde se vende. | Dizer o que certamente, talvez ou nunca ocorre numa situação concreta (Probabilidade); classificar. |

## Achados e correções

### 1. O segundo vídeo entregava a resposta do Faça você

**Problema.** O momento "Agora outro caso" pede exatamente o que o clipe 2 resolvia na tela e na fala. A criança chegava à atividade com a resposta pronta, e a atividade virava repetição.

**Evidência.** Aula 1: "Quantas ficaram na tela? Vamos ver. Uma, duas, três!". Aula 3: "Na rodada seguinte vieram mais duas. Vamos completar o caminho? Cinco, seis!" (o Faça você pergunta quantos faltam). Aula 4: "Qual deixa Debinha pegar uma ficha a tempo? A primeira!" e "Veja o segundo cadeado. Ele abriu também." (as duas etapas do momento). Aula 5: "Quem recebeu o empréstimo nesta história? O governo." e "Foi o governo, que recebeu o empréstimo." Aula 6: "Aponte o que está à venda. É o cartão! [...] Foi na feira."

**Correção.** Regra aplicada às seis aulas: o clipe 1 modela a ideia por inteiro, contando junto, porque o momento "Como no vídeo" pede que a criança refaça aquele gesto; o clipe 2 termina na pergunta do momento "Agora outro caso", com pausa e sem resposta. Os últimos quadros param numa pergunta, num lugar vazio pulsando ou numa escolha aberta (ver os storyboards).

### 2. Não havia pausa real para a criança participar

**Problema.** A fala pedia um gesto e respondia na mesma respiração, então a criança nunca tinha tempo de apontar ou contar. Para 5 e 6 anos, o Guia pede "mostre uma ação, entregue a vez e espere a resposta, sem preencher imediatamente o silêncio".

**Evidência.** "Aponte as fichas que ficaram na carteira. Uma, duas!"; "Mostre com os dedos quantas ficaram. Duas!"; "Qual ajuda a terminar a casa? Imagine uma linha no papel. Com o lápis novo...". O Na tela dizia "pausar para o gesto", mas o áudio não deixava espaço.

**Correção.** Cada pedido de participação fecha uma frase e é seguido de pausa marcada no storyboard e no `cenas.json` (`pausaS`, de 2 a 4 s; de 3 a 8 s por clipe). A edição insere o silêncio com a imagem parada e Helena em escuta. As perguntas que passam a vez ficam no fim do parágrafo, onde a narração já respira.

### 3. As aulas 5 e 6 pediam abstrações acima da faixa

**Problema.** O alinhamento à OLITEF (MA02/MT02 títulos públicos, MA03 ações e bolsa) trouxe para a Faísca ideias que o Guia manda não exigir: "explicações abstratas sobre o funcionamento interno de um sistema" e "prever consequências distantes". O roteiro nomeava os conceitos em vez de mostrar uma situação que a criança vive.

**Evidência.** "O prédio representa o governo, que cuida de serviços públicos."; "Este cartão com uma estrela mostra que alguém tem uma pequena parte da loja."; objetivo "Distinguir o que é negociado do ambiente organizado de negociação", com a feira e o cartão aparecendo juntos sem nenhuma referência conhecida.

**Correção.** Os temas da OLITEF e as cenas da atividade ficam (elas estão no código e no avaliador), mas cada ideia agora parte do que a criança conhece e do repertório do Guia:
- emprestar é tratado como **combinado** entre amigos (Dedé sem fichas para o suco), com o contraste "emprestar não é dar de presente" e a passagem concreta do dia (o sol se põe e nasce de novo);
- o governo é **quem cuida da praça, das ruas e das escolas** e pede fichas emprestadas para consertar o parquinho; a criança só segue a seta e diz onde as fichas chegaram, e a regra vem da aula 4: a caixa só guarda, quem recebe emprestado combina devolver;
- o cartão representa **a parte da Debinha na barraca de limonada**. Na brincadeira, seu valor pode subir, cair ou continuar igual, na linguagem de certeza e possibilidade da Matemática da faixa (EF01MA20);
- o lugar da negociação começa pela **feira de laranjas** (o que se vende e o lugar onde quem vende encontra quem compra) e só depois passa à feira de cartões.

### 4. Faltavam situação, motivo e surpresa em vários clipes

**Problema.** O molde da casa é situação concreta, ideia, pergunta com pausa e convite. Vários clipes começavam pelo objeto, sem um motivo, e a aula 2 tratava escolha sem nenhuma restrição de dinheiro, o que tirava a ideia financeira da cena.

**Evidência.** "Debinha abriu a carteira. Vamos contar juntos?" (por que pagar?); "Na loja tem uma bola e um lápis novo. Hoje só dá para levar uma coisa." (por quê?); "Debinha quer completar um caminho de seis lugares." (meta sem objeto).

**Correção.** Cada clipe abre numa vontade de Debinha ou numa situação conhecida: um lápis para desenhar, o adulto que paga encostando o celular na maquininha, a casa sem telhado com três fichas que só dão para uma coisa, a bola de seis fichas no fim da trilha, o carrinho de pipoca, o suco, a barraca de limonada, a feira. Cada aula tem um momento de surpresa ou previsão: "Parece mágica, mas não é", a caixa fechada ("vai ter mais fichas?"), a placa do preço que vira, a ficha que fica ou volta, o sol ou a chuva.

### 5. A aula 2 repetia a aula 1

**Problema.** O clipe "O que saiu e o que ficou" refazia o mesmo caso da aula 1 (cinco fichas, usa três, ficam duas) com outra representação (a cesta), sem ideia nova, e mandava a criança fazer algo impossível no vídeo.

**Evidência.** "Passe uma para a cesta, depois outra e mais uma. Três fichas foram para a cesta." e "Mostre com os dedos quantas ficaram. Duas!".

**Correção.** O clipe retoma a aula 1 numa frase, guarda uma foto da carteira e pede uma previsão: hoje o picolé custa duas fichas; vai sobrar mais ou menos do que na foto? A resposta é por gesto (mão para cima, mão para baixo), e o teste fica com a criança no Faça você.

### 6. Palavras e representações que não batiam

**Problema.** Termos adultos, construções de texto escrito e nomes diferentes para o mesmo objeto no vídeo, no Na tela e na atividade.

**Evidência.** "saldo" no título "Como um pagamento muda o saldo"; "não pode usá-las outra vez"; "Há duas fichas"; "fabricou"; "Aqui só pagamos pelo lápis."; "Imagine uma linha no papel" (uma pista dentro da pergunta); bolinhas na fala, "marcas" no Na tela e na voz do Zappy; barracas sem nome no vídeo e "Sol" e "Lua" na atividade; "pagar de volta" num lugar e "devolver" no outro.

**Correção.** Títulos "Pagar pelo celular" e "O que ajuda agora?"; fala em conversa, com "então", "porque", "mas" e "e aí", sem travessões e sem o "nós" de sala de aula; bolinha azul no vídeo, no Na tela e no Faça você; "a barraca do Sol" e "a barraca da Lua" no vídeo; "devolver" em todo o curso. No Faça você, as falas do Zappy acompanham o vídeo (o picolé de duas fichas, os lugares vazios, "Sobrou mais antes ou agora?", "Emprestar não é dar", "Talvez suba, talvez desça").

### 7. A mediação do adulto tinha erros de conta e números fora da faixa

**Problema.** As três atividades opcionais de mediação (que alimentam o apoio do adulto e a apostila) não conversavam com o vídeo e uma delas trazia uma conta errada.

**Evidência.** Aula 2: "Apresente oito fichas [...] três fichas são usadas" com devolutiva "Ficaram cinco [...] com oito iniciais e duas usadas, ficaram seis". Aula 3: "Dois cartões completam quatro marcas que faltam" (com seis marcas e duas preenchidas faltam quatro, e dois cartões não completam). Aula 4: "B só depois de 90 dias [...] troque a necessidade para 120 dias".

**Correção.** As três viraram pequenas variações com tampinhas, como o Guia pede para conferir a compreensão: quatro tampinhas, pagando três e depois uma (aula 2); trilha de cinco lugares com uma ficha e mais duas para guardar (aula 3); caixa que abre hoje e caixa com dois sóis desenhados (aula 4).

### 8. A voz era uniforme e usava uma direção fora da lista

**Problema.** Os 36 parágrafos de fala tinham sempre `[curious]` no primeiro parágrafo e `[engaging, conversational voice]` nos outros. O contrato pede uma direção por intenção (convidar, observar, instruir, reconhecer, provocar a dúvida), e a segunda tag não está em `docs/aulas-interativas-tecnico/qa/direcoes-voz.json`.

**Correção.** Cada parte tem `voiceTags`, uma direção por parágrafo, todas da lista da casa (`[upbeat, welcoming voice]`, `[engaging, energetic, conversational voice]`, `[curious]`, `[interested, animated voice]`, `[confident, clear, unhurried voice]`, `[pleased, lively voice]`, `[thoughtful]`, `[warmly]`, `[excited]`, `[upbeat, encouraging voice]`). O gerador comum (`construir.py derivados`) passou a ler o campo; as outras faixas não têm o campo e continuam iguais. O apresentador deixou de ser "Helena ou Júlio, a definir": é Helena, como na proposta de aulas animadas.

## Aula por aula

### Aula 1 · O dinheiro nas trocas

- **Dinheiro nas trocas**. A Debinha quer desenhar. Ela entrega três das cinco fichas à loja e recebe um lápis. Depois de três segundos para apontar, a Helena confere as duas que ficaram. O Zappy pergunta para que serve o dinheiro. No fim, a Helena pergunta sobre o celular. Assim, a criança não sai à procura de uma atividade antes da hora.
- **Pagar pelo celular**. O lápis e as três fichas retomam a história. A compra do picolé começa uma nova brincadeira com cinco bolinhas. Duas passam à loja. Após quatro segundos, a Helena conta as três restantes. No convite final, a primeira tela do jogo retorna. A criança tem três segundos para pensar. A confirmação e os cartões aparecem na ordem em que serão usados.
- **Faça você**. O primeiro pagamento usa fichas e o segundo, bolinhas. Cada compra mostra o produto na loja e depois ao lado de quem pagou. A criança pode mover uma unidade por vez, devolver o excesso, confirmar e escolher o cartão correspondente à sobra. Verificamos demonstração, toque, arraste, falta, excesso, nova tentativa e conclusão das duas compras com o manifesto da aula.

### Aula 2 · Escolhas que cabem

- **O que ajuda agora?** Debinha começa com cinco fichas. Lápis e bola custam três cada. Os seis lugares recebem cinco correspondências e sobra um lugar vazio. A criança escolhe pelo que deseja fazer. Para terminar a casa, usa o lápis. Para chutar a gol com o Dedé no dia seguinte, usa a bola. Em cada escolha, tem três segundos para apontar.
- **O que saiu e o que ficou.** A segunda parte retoma a primeira compra. Uma foto guarda as duas fichas que sobraram depois de pagar o lápis. Em outra rodada, Debinha parte de cinco e quer um picolé de duas fichas. A criança tem três segundos para prever a sobra com o polegar. A conferência fica para a prática.
- **Faça você.** A casa sem telhado e o gol aparecem na ordem do vídeo. A criança escolhe um objeto em cada cena. Na loja, move duas fichas e confirma na marca de certo. As duas carteiras aparecem sozinhas, identificadas pelo lápis e pelo picolé. A criança toca na que tem mais fichas. O teste de interface cobre escolhas, arraste, devolução, pagamento insuficiente ou em excesso, nova tentativa e conclusão.

### Aula 3 · Olhar preços e esperar

- **O mesmo item com dois preços.** A criança primeiro confere que os dois lápis são iguais. Só então olha o preço. As fichas ficam em pé nas duas placas, na mesma altura, e os pares ligam uma de cada lado. Sobra uma ficha sem par, e a criança tem quatro segundos para apontar o lado dela. A Debinha compra na barraca que pede menos. No fim, as placas viram e a criança tem três segundos para dar um palpite. O preço novo só aparece no jogo.
- **Um pouco de cada vez.** A bola custa seis fichas e a Debinha tem duas. A trilha mostra o preço com seis lugares e a bola no fim. O Zappy pergunta se já dá para levar a bola. A criança olha a trilha por três segundos e responde. Depois tem quatro segundos para contar os lugares vazios, e a Helena confere um por um. Chegam mais duas fichas, que ficam para a criança guardar.
- **Faça você.** As barracas, as placas e a trilha são as mesmas do vídeo. As fichas dos dois preços ficam na mesma linha, para a criança formar os pares com os olhos ou com o dedo. As placas viram na tela antes da segunda escolha. Na trilha, cada ficha ocupa um lugar do desenho e os cartões do fim usam as mesmas fichas. A carteira, o cofrinho e o aviso "Novos preços" saíram. O teste de interface cobre preço maior, virada das placas, arraste, devolução, cartão errado e conclusão.

### Aula 4 · Guardar e poder usar

- **Guardar para depois.** A criança conta duas fichas antes de a tampa fechar. A noite passa, o Zappy pergunta se vai ter mais fichas e a criança tem três segundos para dar um palpite. A caixa abre com as mesmas duas, nos mesmos lugares. Depois a Debinha traz mais uma, e a criança segue o caminho dela com o dedo. O caminho continua na tela enquanto ela aponta de onde a ficha veio. No fim, a tampa fecha de novo e a última pergunta fica para o jogo.
- **Quando vou precisar?** As duas caixas são iguais e guardam uma ficha cada uma. A diferença é só o dia em que abrem. O calendário mostra um sol para cada dia, e cada dia fica amarelo quando é contado. A Debinha quer pipoca hoje, e a criança tem três segundos para apontar a caixa que ajuda. A caixa com cadeado continua fechada até o fim: o que acontece depois dos três dias aparece só no jogo.
- **Faça você.** A caixa, o cadeado e o calendário são os do vídeo. A criança guarda a ficha, a tampa fecha e ela escolhe quantas fichas vão aparecer: duas, três ou quatro. A caixa abre e mostra a resposta. Antes, a pergunta era quem trouxe a ficha, que o vídeo já respondia. No segundo caso, a Debinha quer um picolé amanhã. Depois os três sóis se apagam na tela, o cadeado abre e ela quer um suco. A caixa que abre hoje ficou vazia, e só a outra ajuda. Antes, as duas respostas valiam. O teste de interface cobre arraste, devolução, tampa fechada sem mostrar a resposta, escolhas erradas e conclusão.

### Aula 5 · Conhecer um combinado

- **Conhecer o combinado.** Helena avisa que dará uma ficha ao Dedé no dia seguinte. Ele quer suco hoje e pede uma ficha emprestada à Debinha. A primeira pausa permite apontar quem recebeu. Mostrar a ficha indo para a loja e o suco indo para o Dedé. Quando amanhece, Helena cumpre sua promessa. A criança aponta para quem a nova ficha deve ir e só então vê a devolução.
- **Quem recebeu o empréstimo?** Recapitular o suco e distinguir guardar de emprestar. Na cidade de brincadeira, o prédio azul representa o governo. A criança segue duas fichas até o prédio, identifica quem recebeu e prevê quem combinou devolver. O brinquedo aparece consertado. A história termina antes da devolução das duas fichas.
- **Faça você.** A carteira mostra quem está com a ficha. Na cidade, a primeira escolha é entre caixa e governo. Na segunda, entre governo e Debinha. Preservar a seta original do empréstimo nas duas perguntas, pois inverter a seta faria a criança seguir até quem emprestou. O teste de navegador cobre respostas incorretas, novas tentativas e conclusão nos dois momentos.

### Aula 6 · Conhecer uma participação

- **Um valor que pode mudar.** O Dedé apresenta a barraca. A estrela identifica o cartão que representa a parte da Debinha. Cinco fichas ficam à vista como referência. No caminho do sol, entra uma. No da chuva, sai uma. A criança aponta primeiro a fileira com menos e depois a com mais. Helena também explica que o valor pode continuar igual. O tempo é um recurso da brincadeira.
- **O lugar da negociação.** Retomar os donos e a barraca antes da fala da Debinha. Quando a laranja vai para a sacola, a feira fica no mesmo lugar. A criança aplica essa distinção ao cartão e à feira de cartões, com uma pausa para cada escolha.
- **Faça você.** Conferir os grupos em uma fileira cada, todos com fichas na mesma escala. Manter a ordem das alternativas do vídeo. Os dois momentos preservam os critérios de correção do manifesto. Testar respostas incorretas, nova tentativa e conclusão em celular, tablet e computador.

## Coerência entre os materiais

- **Vídeo e Faça você.** Os mesmos objetos e nomes nos dois lados: ficha, carteira, loja, bolinhas do celular, picolé, barracas do Sol e da Lua, trilha, caixa, cadeado e três dias, Dedé e Debinha, governo, cartão, feira. As cenas e os números da atividade não mudaram, e o servidor continua conferindo os mesmos gestos (`packages/core/tests/aulas-faisca-financas.test.ts`).
- **Manifestos.** Títulos e objetivos das partes, a prática e a voz do Zappy foram regenerados da fonte (`faisca_derivados.py` e `faisca_pratica.py`).
- **Mediação e apostila.** O apoio do adulto e o conteúdo da apostila saem da mesma fonte; as legendas da apostila da Faísca (`cenas_didaticas.py`) deixaram de falar em saldo e acompanham as aulas 5 e 6 novas.
- **Tela da atividade.** O "Ver como" da cena `celular` diz bolinha, e a cena `caminho` mostra a bola no fim (terceira revisão).

## O que só a gravação e o teste com crianças confirmam

A escuta da voz gerada (as direções são ponto de partida de ensaio), a duração real de cada pausa e se 50 s por clipe sustentam a atenção. A proposta pede o teste com três crianças da faixa antes da produção em lote; os pontos a observar são a resposta por gesto na aula 2, a compreensão do governo na aula 5 e do "talvez" na aula 6.

## Segunda revisão (22/12/2026): BNCC, OLITEF e Zappy

| Clipe | O que faltava | O que mudou |
| --- | --- | --- |
| 1.1 | A EF01MA19 pede moedas e cédulas do real, e o curso só mostrava fichas. A Helena não se apresentava | A moeda de um real aparece ao lado da ficha: "cada ficha é uma moeda de um real de faz de conta". A Helena se apresenta |
| 1.2 | A nota não aparecia em nenhum lugar | "A gente pode pagar com moeda, com nota e também com o celular" |
| 2 a 5 | A EF01MA19 estava declarada nas aulas 2 e 5, e a EF01MA16 nas aulas 4 e 5, sem atividade que as sustentasse | Declaração corrigida. A aula 5 ganhou a EI03EO07, sobre resolver combinados com respeito |

A BNCC não tem Educação financeira como matéria. O que cada aula cobre, e até onde, está em [ALINHAMENTO.md](../../ALINHAMENTO.md). A OLITEF ainda não recebe esta idade: cada storyboard mostra a linha da matriz do curso como preparação de base.

O Zappy entrou em um clipe de cada aula. Na 2.1 ele tenta desenhar com a bola; na 5.1 observa o presente e deixa o pedido de empréstimo para o Dedé. Na 6.1, Helena pergunta ao Zappy se dá para garantir o valor de amanhã. Nas demais, ele faz a pergunta que a criança faria.

**Fica para depois.** Os títulos "O lugar da negociação" e "Conhecer uma participação" soam adultos para a faixa. Eles também estão na apostila, nas bibliotecas e nos roteiros de áudio já gerados, então a troca precisa ser feita em todos de uma vez, pelo workflow completo do curso.

## Terceira revisão (22/12/2026): voz do Zappy, abertura e Faça você

- **Zappy.** Ele fala com a própria voz, e a Helena responde pelo nome. Antes, ela citava a fala dele.
- **Abertura do curso.** O primeiro clipe conta o que é o curso e o que a criança vai fazer nele, antes da história da aula 1. A regra está no [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).
- **Faça você.** Os pedidos ficaram mais curtos, uma ação por vez, e a tela foi ajustada para o tablet deitado, com a dica e o recomeço ao lado do jogo.
- **"Ouvir a história" saiu da tela**, pelo mesmo motivo de Computação. O Rever fala o resumo num toque só.
- **Debinha.** Uma frase curta com a própria voz em três clipes, só da Debinha. A lista está em [ALINHAMENTO.md](../../ALINHAMENTO.md).
