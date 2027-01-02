# Pedido: programar e desenhar as quatro atividades do curso "Frustrações e crises"

Você vai programar quatro atividades de aula da plataforma Família e fazer os desenhos delas.
Leia este arquivo todo antes de começar. Os prints estão em `C:\Users\tocha\Downloads\Atividades de frustrações e crises - prints para o Codex`.

Quatro avisos antes de tudo:

1. **A maioria das pessoas vai fazer pelo celular.** Comece cada tela pelo celular. Tablet e computador também são requisito.
2. **A base já existe.** As doze atividades do outro curso estão prontas em `packages/familia/src/components/familia/lesson-activities`. Use essa base. Não faça outra.
3. **Outra sessão do Codex está fazendo as três ferramentas deste curso**, na branch `qa/frustracoes-ferramentas`. Não mexa no worktree dela. A parte 9 diz o que depende de lá.
4. **São duas paradas para aprovação.** A primeira é logo no começo, com 10 desenhos. Não gere os outros antes do "pode seguir". A parte 12 tem a ordem.

## 1. Para que serve

O curso ensina a família a entender o filho autista, perceber o que vem antes da crise, prevenir, saber agir na hora e aprender com o que aconteceu. Ele não promete que as crises acabam.

Na atividade, a pessoa treina com uma criança de história, erra sem problema, e no fim leva uma coisa pronta para o filho dela.

| Atividade | Onde entra | O que a pessoa treina | O que ela leva |
|---|---|---|---|
| **O que veio antes?** | aula 2, última parte | Olhar o que aconteceu antes, em vez de ficar só na reação | A primeira anotação do Diário |
| **Quanto ele aguenta hoje?** | aula 4, última parte | Acertar o tamanho da espera e perceber a hora de parar | O tamanho da primeira espera e a frase |
| **Qual pedido cabe aqui?** | aula 5, última parte | Escolher um pedido que a criança consiga fazer nervosa, e atender na hora | O primeiro pedido do filho |
| **Treino da hora difícil** | aula 6, última parte | Ensaiar com calma o que fazer na crise | Os sinais do filho e o que ajuda |

**Os nomes não mudam.** A Vivi fala cada um deles no vídeo. As falas estão fechadas.

## 2. O que entra

| Entra agora | Não entra |
|---|---|
| As quatro atividades, na parte da aula | As três ferramentas. Elas têm outro pedido |
| As 87 cenas (parte 6) | Mudança nas doze atividades que já existem |
| A ligação com as ferramentas (parte 9) | Inteligência artificial, nota, acerto, ponto ou ranking |
| O cadastro no admin e um exemplo pronto de cada bloco | Publicar curso, mexer em aula publicada ou no curso que está à venda |

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele. Está tudo na `staging`, em `docs/propostas/frustracoes-e-crises-2027-01-02/`.

| Arquivo | O que tem |
|---|---|
| `atividades/textos.mjs` | **Todos os textos**, a resposta que ajuda (`boa: 1`), a cena de cada resposta e os números da espera |
| `atividades/desenhos.txt` | **A lista das 87 cenas**: arquivo, o que mostra, o balão e onde mais ela aparece |
| `atividades/cenas.mjs` | `ONDE` diz qual arquivo cada lugar da atividade usa |
| `atividades/guias.mjs` | Exporta os guias de novo, se você precisar |
| `atividades/conferir.mjs` | Confere os textos e as contas da espera |
| `gen/t2-atividades.mjs` | As telas, com os textos dos botões e uma nota explicando cada uma |
| `gen/base.mjs` e `gen/comum.mjs` | Medidas, cores e classes das telas |
| `falas/aula-2.txt`, `aula-4.txt`, `aula-5.txt`, `aula-6.txt` | O que a Vivi ensina. Leia para entender o porquê |

O código em `gen/` é maquete. Copie textos, medidas e cores, e **não importe dele em produção**.

| Pasta de prints | O que tem |
|---|---|
| `1-o-que-veio-antes` até `4-treino-da-hora-dificil` | As telas na ordem de uso. O nome do arquivo diz a largura |
| `outras larguras`, dentro de cada uma | As mesmas telas em 360, 768 e 1440 px |
| `todas as respostas`, dentro de cada uma | Cada pergunta e cada resposta, em 360 px |
| `5-desenhos-guia` | As cenas, uma a uma, e uma folha por criança |

**Quando o print e a plataforma discordarem:** o print manda na organização da tela e nos textos. A plataforma manda no comportamento das peças que já existem.
**Quando o print e `textos.mjs` discordarem na frase:** `textos.mjs` manda.

## 4. Regras do projeto

Leia o `CLAUDE.md` da raiz e o de cada pacote antes de editar nele. Em `packages/familia/CLAUDE.md`, comece por "Celular, tablet e computador" e "Atividades prontas da Família".

**Trabalho e Git**

- Trabalhe num worktree seu, a partir da `origin/staging` atual, na branch `qa/frustracoes-atividades`. A pasta principal e os outros worktrees têm trabalho de outras pessoas: não toque, não apague e não commite nada que não seja seu.
- `git add` só com os caminhos que você mudou. Nunca `push --force`.
- **Nada pesado neste computador.** Aqui, só Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no GitHub. Se o CI focado recusar pela quantidade de pacotes, rode o completo: `gh workflow run ci.yml --ref qa/frustracoes-atividades`.
- Não use `bun x tsc`.
- Cada push na `staging` pode ir para produção por outra frente. Só integre o que estiver inteiro e funcionando.

**Texto**

- **Use as frases como estão.** Elas foram revisadas. Se achar um problema, avise em vez de mudar.
- A tela conversa com quem tem filho: "tá", "pra", "a gente". Nunca use travessão, nunca escreva "pais" na tela e não diga "aluno".
- **Ninguém lê "errado", "errou" ou "certo".** Não há nota, contagem de acerto, som de erro, vermelho de erro nem confete por acertar.
- Palavra nunca quebra no meio.

**Visual e acesso**

- Nunito, cartões claros, botão principal azul, ícones de contorno, sem emoji. Use as peças e as variáveis que a Família já tem.
- Letra de 15 px ou mais. A opção tocada muda a borda, o fundo e ganha o sinal de feito, sem mudar o peso da letra.
- Tudo com teclado, foco visível, nome para leitor de tela e movimento reduzido respeitado. Cor nunca é o único sinal.

**Cuidados que não mudam**

- Nenhuma tela diz qual é a causa da crise nem promete que ela acaba. As pistas ficam "mais fortes" ou "mais fracas".
- Nenhum texto ou desenho manda segurar, prender ou abraçar à força, insistir num dia ruim ou treinar durante uma crise.

## 5. Celular, tablet e computador

**Isto é requisito de entrega, e não acabamento.**

| Tamanho | Como fica |
|---|---|
| Celular, de 320 a 599 px | Uma coluna: a cena, a pergunta e as respostas. Depois do toque, só a resposta escolhida fica na tela |
| Tablet em pé, de 600 a 1023 px | O mesmo caminho, com a cena maior, e as duas colunas quando couberem |
| Tablet deitado e computador | A cena de um lado, a pergunta e todas as respostas do outro |

1. Quem decide é o espaço da atividade, e não o da janela. Use `@container`, como a base já faz.
2. **Em 360 × 640, sem rolar:** a cena e a pergunta com todas as respostas. Na espera do Beto, a cena, o sinal e "Paro aqui".
3. Para isso caber, **depois da primeira tela a atividade sobe sozinha para o começo da tela**, e o alto dela encolhe (parte 7). Sobe também a cada passo novo. Tocar numa resposta não sobe: só garante que o título da explicação fique visível.
4. Nada passa da largura a partir de 320 px, e nada rola de lado. Em 320 px, as abas diminuem a letra para o nome inteiro caber.
5. Botão e opção têm 44 px ou mais nos dois sentidos. "Paro aqui" tem 60 px de altura.
6. Com a letra do aparelho em 200%, continua usável. Não fixe altura em caixa com texto.
7. Celular deitado (640 × 360) também funciona.

**Prova:** cada tela e cada estado são abertos em 320, 360, 390, 768, 1024 e 1440 px, no Chromium e no WebKit, no GitHub. A prova falha com rolagem de lado, texto cortado, palavra partida, alvo menor que 44 px ou com o item 2 descumprido.
Siga `packages/familia/tests/dez-atividades-browser.mjs`, use `packages/familia/tests/fixtures/larguras.mjs` e acrescente ao fluxo `.github/workflows/familia-larguras.yml`. Guarde as fotos.

## 6. Parte A: os desenhos

São **87 cenas**, em `desenhos.txt`. A cena é metade da atividade: é nela que a pessoa vê o que a escolha faz na criança.

### Quem aparece

| Criança | Idade | Onde tá | Como é, sempre igual |
|---|---|---|---|
| Luna | 6 | Mesa da cozinha | Cabelo preto comprido e liso com uma estrelinha, blusa azul com lua |
| Beto | 4 | Quintal | Cabelo castanho com um topete, camiseta listrada amarela |
| Léo | 4 | Sala | Cabelo preto curtinho, blusa lilás com estrela |
| Bia | 8 | Mesa de lição | Dois coques, óculos roxos, blusa verde e macacão laranja |
| Tito | 14 | Museu e em casa | Cabelo castanho espetado, roupa escura de adolescente, corpo de adolescente |
| Lia | 6 | Festa em casa | Duas tranças, óculos roxos, blusa laranja e saia azul |

- **"Você"** é um adulto visto de costas ou só pelo braço, com roupa verde-água. Pode ser qualquer pessoa. Nunca mostre o rosto.
- A avó tem o cabelo grisalho preso, a tia é de blusa rosa, e o pai da Luna, de blusa azul-clara. Os três também aparecem de costas.
- Estas crianças são fixas. A ficha do filho não muda quem aparece na história.

### Como cada desenho tem que ser

1. **Uma ideia por desenho.** A pessoa bate o olho e entende o que aconteceu. Cubra o texto, reduza para 180 px de largura e pergunte o que é. Se couber dúvida, refaça.
2. **Desenho plano em 2D**, contorno escuro, cores limpas e rosto expressivo, no estilo dos guias. O seu tem que ficar igual ou melhor, mais bem acabado, e nunca mais confuso. Sem aparência de foto, sem 3D e sem sombra pesada.
3. **A criança é a mesma em todas as cenas dela.** Rosto, cabelo, pele, roupa e tamanho. O lugar, a luz e o enquadramento também. De uma cena para a outra muda só o que a história mudou.
4. **Nada cortado.** Cabeça, mãos e o objeto importante aparecem inteiros, com folga nas bordas. No fim da atividade, a cena aparece pequena, e o objeto continua visível.
5. **Nada escrito no desenho.** O balão de fala e o número dos dedos são da página, por cima da cena. Deixe espaço livre em volta para o balão que `desenhos.txt` marca. Os guias já vêm sem eles.
6. Mãos sempre do mesmo jeito, dois braços, duas pernas e objetos possíveis.

**Com respeito.** Na crise, a criança não aparece feia, ridícula ou assustadora. Ninguém prende a criança. Em `tito/passo-1-c` e `lia/momento-3-b`, a cena mostra que o toque assustou, sem força e sem machucar.

### O que o guia não mostra bem, e o final precisa mostrar

O guia é montado com peças prontas. Use ele para a ideia, a expressão e a posição, e melhore isto:

| Cena | No desenho final |
|---|---|
| Luna, quando come (`segunda-depois`, `quarta-depois`) | Ela come com a colher na mão. Em `quarta-depois`, o liquidificador tá desligado e o copo é o mesmo |
| Luna, `sabado-ela-fez` | O rosto mostra dor, e não só bronca |
| Beto, a bolha derramada | O potinho tombado, encostado no chão. Quando o adulto enche, é o mesmo potinho, e só existe um |
| Beto, "dormiu mal" | O mesmo quintal, de manhã. O sono aparece no rosto e no corpo, e não só na cor mais escura |
| Léo, entregando o pote | A mão dele no pote, e a sua mão recebendo. Nada solto no ar |
| Bia | A mesa de lição em casa, e não uma biblioteca. O cartão de pausa na mão dela, com o desenho de pausa grande |
| Tito, com o aparelho | Nas mãos dele. Em `passo-1` e `passo-1-b`, dentro da mochila aberta |
| Tito, `passo-1-a` | Sentado de verdade no banco, num canto sem gente |
| Lia, na varanda | Uma varanda, com a festa do outro lado da porta |
| Lia, `momento-2-c` | Você entre a Lia e a tia, e a tia um pouco longe, sem os braços abertos |
| Lia, `momento-4-pra-lia` e as respostas | Você **abaixado**, de lado, na altura dela e a um passo |
| Lia, `momento-5` | Encostada na parede, cansada |

### Os arquivos

- WebP de 1440 × 810, com até 70 KB, e de 720 × 405, com até 25 KB. Se você fizer em SVG limpo, também serve, com até 40 KB.
- Os mesmos nomes de `desenhos.txt`, em `packages/familia/public/atividades/crises/`. Exemplo: `luna/segunda-antes-1.webp`.
- O nome para leitor de tela (`alt`) vem de `textos.mjs`, do lugar onde a cena aparece, e não do arquivo.
- As figuras pequenas de "na sua casa" da aula 2 são as do **Diário das crises**, feitas pela outra sessão. Não desenhe outras. Até elas chegarem, use as dos prints.
- Os originais grandes, os prompts e as versões recusadas ficam fora: o repositório é público. Foto de pessoa de verdade e imagem de terceiros não entram.
- Um verificador no CI: todos os arquivos existem, têm o tamanho certo, não repetem e estão dentro do peso.
- A tela carrega só a cena que mostra. As cenas das respostas daquela pergunta carregam em seguida, para a troca não piscar. Reserve o espaço 16:9 antes.
- Até os finais ficarem prontos, programe com os guias. **Na entrega não pode sobrar guia, nem estilo misturado.**

## 7. Parte B: o que as quatro têm em comum

Use `Frame`, `Listen`, `flow` e `useProfiles`, que já existem. O que for novo entra como opção da peça compartilhada, sem mudar as doze atividades. Prove que elas continuam iguais.

**O alto da atividade.** A primeira tela tem o desenho, o nome, a frase de apoio (`sub`) e "Pra quê" (`pra`). Nas seguintes, no celular, sobram só o nome, "Ouvir" e "Fazer de novo" em botões de ícone. No tablet e no computador, o desenho e a frase continuam, e só o "Pra quê" sai. A escolha do filho não fica no alto: ela aparece em "na sua casa".

**As partes.** Nas aulas 2, 4 e 5, abas com os casos e uma casinha no fim. Na 6, "Momento 1 de 5" e a fase. A pessoa volta para o que já viu, e o que ainda não viu fica desligado.

**A pergunta e a resposta.**

1. Aparecem a cena, a situação, a pergunta e as respostas.
2. Ela toca numa resposta. A cena muda para a daquela resposta, e aparecem o título (`h`) e a explicação (`p`).
3. Se a resposta ajuda, o botão principal segue adiante, e o outro é "Ver o que as outras mostram". Ele abre ali mesmo as outras respostas, com a cena pequena, o título e a explicação.
4. Se não ajuda, o botão principal é "Tentar outra", e o outro segue adiante. **Ninguém fica preso.**
5. "Tentar outra" volta às respostas. A que ela já tocou continua disponível.

A ordem das respostas é a do arquivo, depois das trocas do fim. Não embaralhe na tela.

**O que fica guardado.** As escolhas vão em `answers`, por identificador estável da opção (crie um para cada, sem usar a posição nem o texto). Ao reabrir, a pessoa volta para onde estava. Conclui quando chega em "na sua casa". Escolher outra resposta depois não desfaz a conclusão. Inclua as quatro em `platformCompleted`, com teste.

**O fim** fica na própria tela, sem janela por cima: o título, a frase, os três cartões com a cena e "na sua casa". "Fazer de novo" limpa as escolhas da história e volta ao começo. O que já foi para a ferramenta continua lá.

**"Na sua casa", com o filho.**

- Usa a ficha que já existe: primeiro nome, menino ou menina e idade. Com mais de um filho, dá para trocar. Cada filho tem as respostas dele.
- Sem ficha, a tela diz "seu filho" e mostra "Dizer quem é seu filho". Dá para fazer tudo sem preencher. Só para mandar à ferramenta é preciso a ficha (`semFilho`).
- Os textos desta parte mudam para "ela", "dela", "da Nina", "nervosa", "tranquila", "parada". Confira um por um: `feminine()` não troca todas. **Os textos das crianças da história nunca mudam.**
- Nada vem marcado. A frase aparece quando a pessoa responde às duas perguntas.

**A frase para levar** segue a peça "Leve pra casa" que já existe: a frase, "Depois", "Repare se", "Vou tentar" e "Outra ideia".

- "Vou tentar" vira "Combinado. A gente pergunta como foi." Na próxima atividade do curso, aparece "Da última vez, você ia tentar", com as três respostas de sempre. Aqui ela fica logo depois do botão da primeira tela, para não empurrar a cena.
- Na aula 6 não há atividade depois. Lá, o botão vira só "Combinado."
- O combinado deste curso não pode apagar o do outro. Confira como o atual é guardado.

**Ouvir** lê o que tá na tela: a situação, a pergunta e as respostas, ou a explicação. Trocar de passo para a leitura. Não lê o que tá fechado.

## 8. Parte C: cada atividade

### Aula 2: O que veio antes? (pasta 1)

Três dias da Luna: segunda, quarta e sábado. Cada dia:

1. **A reação.** A cena `fez` e a frase `cena`. Na segunda, a frase é `abre`. O botão é "Voltar a cena".
2. **A volta.** Os três quadros de antes passam sozinhos, um por vez, por uns 3 segundos, e abrem na fileira. Ela pode tocar em qualquer quadro aberto, para rever. Há um botão para parar e continuar. Com movimento reduzido, ela toca para ver o próximo. As pistas aparecem quando os três foram vistos.
3. **A escolha.** "Qual pista você investiga?" O quadro "Depois" fica com o cadeado até aqui.
4. **O depois.** O quadro abre com a cena e a frase `depois`, e é ele que mostra se a pista ficou forte. Na que ajuda, aparece também "Da próxima vez" (`faz`).

**Na sua casa** são três toques, um por tela, com uma escolha em cada. Dá para voltar. "Não lembro agora" pula e mostra `pulou`, sem guardar nada.

No fim, a anotação pronta com as três figuras, "Quando foi?" e "Mais ou menos a que horas?", as duas com resposta obrigatória para guardar. "Outro dia" abre a data, que não pode ser no futuro. "Mudar" volta aos três toques. Depois de guardar, o botão vira `guardou`.

### Aula 4: Quanto ele aguenta hoje? (pasta 2)

**Dia bom e dormiu mal.** A pessoa escolhe o tamanho e a ajuda, e toca em "Começar a espera". **A espera corre de verdade**, e é esta a conta:

- `aguenta` diz quantos segundos o Beto aguenta, em cada dia e com cada ajuda. `sinalEm` diz em que pedaço desse tempo cada sinal aparece.
- Um minuto corre no tempo real, e ninguém espera um minuto: o Beto passa do ponto antes.
- O tempo sai do relógio do aparelho, e não da soma de passos. Se a pessoa sair da página, a espera para e recomeça do zero na volta.
- Contando nos dedos, o número cresce num balão da página. Com as outras duas ajudas, ele não aparece para o Beto, e o contador da pessoa continua.

| O que aconteceu | Fim |
|---|---|
| Chegou ao tamanho pedido antes do limite, no dia bom | `conta.deu` e a pergunta do elogio |
| O mesmo, no dia ruim | `pouco` |
| Tocou em "Paro aqui" com "Ficando difícil" | `parou` |
| Tocou antes disso | `cedo` |
| Chegou ao limite, mesmo que o tamanho pedido seja igual | `passou` |
| Escolheu "Deixo pra amanhã" | `amanha`, sem espera |

Em `parou` e `passou` entra também a frase da ajuda escolhida (`meio.efeito`). No dia ruim, "Da próxima vez" usa `fazRuim`. "Tentar outro tamanho" volta à escolha, e a pessoa pode seguir adiante em qualquer fim. As frases de `conta` já saem prontas.

"Ir de segundo em segundo" (`passo`) é um link pequeno embaixo de "Começar a espera". Com ele, cada toque em "Mais um segundo" soma um, e "Paro aqui" continua. Com movimento reduzido ou leitor de tela, abre assim. O sinal novo é anunciado.

**Deu errado** são três perguntas seguidas, com a bolha derramada.

**Na sua casa:** quanto ele já espera e o que gosta de receber. A frase sai do tamanho e da idade: a primeira até 11 anos ou sem idade, a segunda dos 12 em diante. "Depois" sai do que ele recebe. "Outra ideia" passa pelas três de `outras` e volta, pulando a que fala do mesmo objeto.

### Aula 5: Qual pedido cabe aqui? (pasta 3)

Léo, Bia e Tito, com três perguntas cada, na ordem do arquivo. O Tito começa pela crise quieta.

- Em "O que ele precisava dizer?", as quatro respostas são os `PEDIDOS`, e a cena continua a mesma.
- Em "Que jeito de pedir você ensina?", a resposta mostra o teste (`prova`): "Num dia calmo" e "No nervoso", com o sinal de feito ou de atenção. Os dois aparecem também em palavras.
- Nas outras perguntas, a cena muda com a resposta.

**Na sua casa:** o que ele mais precisa pedir e o que consegue fazer nervoso. A frase sai do pedido. "Depois" junta `depois` e `como`. "Outra ideia" troca `depois` por `outras`, e volta. A linha `jaUsa` aparece sempre.

### Aula 6: Treino da hora difícil (pasta 4)

Cinco momentos da mesma festa, com a fase em cima: Subindo, No auge e Voltando.

- **Momento 3:** antes da pergunta, a tela `respira`. O círculo cresce em 4 segundos e diminui em 6, com "Puxe o ar" e "Solte o ar", igual ao da ferramenta "Na hora da crise". Com movimento reduzido, só as palavras trocam. "Já respirei" mostra a pergunta a qualquer hora.
- **Momento 4** tem duas perguntas: para a avó e, depois, para a Lia (`depois`).
- **O balão estoura em qualquer caminho**, e a história segue igual para todo mundo.
- **A linha do fim é sempre a mesma.** Ela não muda com as respostas e não compara caminhos, para ninguém achar que a crise demorou por culpa sua.

**Na sua casa:** os sinais e o que ajuda, com várias escolhas em cada. "Não sei ainda" desmarca as outras, e as outras desmarcam ela. "Outra ideia" passa pelas três de `depois`.

## 9. Parte D: a ligação com as ferramentas

A outra sessão já está fazendo o lugar que recebe estas respostas, em `packages/core/src/course-tools/crises` (`readActivity` e `applyActivity`). **Use o que ela integrar na `staging`. Não copie, não refaça e não altere.** Se faltar alguma coisa lá, escreva no seu relato.

| Aula | O que manda | Quando |
|---|---|---|
| 2 | Data, hora, o que veio antes, o que ele fez e o que veio depois | No toque em "Guardar no Diário" |
| 4 | O tamanho da primeira espera | Quando a frase aparece |
| 5 | O pedido e o jeito de pedir | Quando a frase aparece |
| 6 | Os sinais e o que ajuda | Quando a frase aparece |

- A resposta só preenche o que está vazio, e nunca apaga o que a pessoa já escreveu na ferramenta.
- "Não sei" e "Não sei ainda" não mandam nada, e a linha `obs` não aparece.
- **A linha `obs` só aparece depois de guardar de verdade.** Ela promete que já está lá. Nos prints ela já aparece antes, só para mostrar o lugar. Ferramenta ainda fechada usa `obs`. Aberta, usa `obsAberta`, com o link para ela. O número da aula vem do curso.
- **Com a ferramenta desligada no curso, a atividade funciona inteira**, sem a linha e sem falar dela. Na aula 2, o botão vira `guardaSo`, e a anotação fica só na atividade.
- Se não der para guardar, as escolhas continuam na tela, com "Tentar guardar". Dois toques não criam duas anotações.
- O que a pessoa marca é informação delicada. Nada disso vai para endereço, log, métrica, mensagem de erro ou serviço de fora.
- O servidor confere a conta, o curso, a aula publicada e se o bloco é mesmo daquela atividade. O perfil infantil nunca alcança.
- O modo de conferência do admin funciona na memória e não guarda nada.

**Se as ferramentas ainda não estiverem na `staging`**, faça tudo o que não depende delas, e deixe esta parte por último. Pode integrar antes, com as atividades funcionando sem a ferramenta.

## 10. Parte E: no admin

Em `readyActivities` (`packages/core/src/course-tools/index.ts`), depois das doze. `collects` fica vazio nas quatro: o que elas mandam vai direto para a ferramenta, e não para a ficha.

| `id` | Título | Descrição no admin |
|---|---|---|
| `o-que-veio-antes` | O que veio antes? | Três dias da Luna e a primeira anotação do Diário. |
| `quanto-ele-aguenta` | Quanto ele aguenta hoje? | Uma espera que corre de verdade e a hora de parar. |
| `qual-pedido-cabe` | Qual pedido cabe aqui? | Três crianças, e o pedido que cada uma consegue fazer. |
| `treino-da-hora-dificil` | Treino da hora difícil | Cinco momentos de uma crise numa festa. |

- As instruções do bloco vêm de `sub`, e o objetivo, de `pra`. Hoje o admin e a atividade acham a instrução pela **posição** na lista (`activityCopy`, `lessons[index]`). Ponha a cópia no cadastro de cada uma, para a ordem deixar de importar, sem mudar as doze.
- O campo de busca já aparece com mais de doze atividades. Confira.
- A atividade funciona em qualquer curso, e número de aula nunca vai no código.
- Entregue um exemplo pronto de cada bloco, como em `docs/propostas/vilao-em-aliado-2026-12-30/atividades/`, na pasta `atividades/blocos/` desta proposta. Atualize o teste que hoje conta doze.

## 11. Testes

**Pequenos, neste computador:**

- As mesmas conferências de `conferir.mjs`, sobre os dados de produção. Toda resposta tem cena, título e explicação, e a cena existe.
- A espera: os dois dias, todos os tamanhos e ajudas, parar em cada sinal, chegar ao limite, sair da página no meio e ir de segundo em segundo.
- A frase para levar em todas as combinações, com ele e com ela, sem filho, com 11 e com 12 anos. "Theo" e marcas de troca não sobram em nenhuma.
- Aula 2: pular, outro dia, hora no futuro, guardar duas vezes, mudar depois de guardar.
- Dois filhos e troca de filho no meio. Ferramenta desligada, fechada e aberta.
- Reabrir no meio, concluir e fazer de novo.
- O Kids não carrega nenhuma destas telas. As doze atividades antigas continuam iguais.

**No GitHub:** tipos, suítes, o banco de verdade, e a prova de navegador da parte 5, que faz cada atividade do começo ao fim por dois caminhos: o das respostas que ajudam e outro com as que não ajudam.

**Desempenho:** a aula abre tão rápido quanto antes, e a atividade fica pronta para o toque em até 2,5 s num celular comum com 4G. A cena troca sem piscar. Meça na staging, antes e depois, e conte o resultado.

## 12. Ordem do trabalho

1. Ler tudo, criar o worktree e mandar um resumo curto do que entendeu, com qualquer dúvida que impeça de começar.
2. **Dez desenhos de amostra:** `luna/segunda-ela-fez`, `luna/quarta-antes-2`, `luna/sabado-antes-2`, `beto/espera-ficando-dificil`, `beto/derramou-1`, `leo/passo-2-c`, `bia/passo-2-a`, `tito/passo-1`, `lia/momento-3-a` e `lia/momento-4-pra-lia-a`.
3. **Primeira parada.** Mande as amostras ao lado dos guias, em tamanho grande e em 180 px, com o tempo por desenho. Espere a aprovação. Enquanto espera, pode programar com os guias.
4. O que é comum (parte 7), com testes. Depois as atividades, na ordem das aulas. Celular primeiro.
5. Os desenhos todos, no estilo aprovado, conferidos um por um.
6. **Segunda parada.** Mande as fotos reais das telas em 360, 768 e 1440 px, ao lado dos prints, dentro da página da aula, e uma folha por criança com todas as cenas dela. Inclua a espera correndo em 360 × 640, uma resposta que não ajuda em cada atividade e os quatro fins. Espere a aprovação.
7. A ligação com as ferramentas, quando elas estiverem na `staging`.
8. A prova nos seis tamanhos, o admin e um curso de teste na staging.

Se alguma parte mudar mais coisa do que está aqui, avise antes.

## 13. Entrega

- Atualize o `CLAUDE.md` de cada pacote mexido. No de `familia`, em "Atividades prontas da Família".
- Integre na `staging` pelo fluxo do repositório e espere os testes ficarem verdes. Depois apague a sua branch e o seu worktree.
- **Não publique curso ou aula, não mexa na produção e não mexa no curso que já está à venda.** Para testar na staging, use um curso de teste.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver no celular e no computador, o que foi testado com o resultado real e o que ficou de fora, se ficou.
- Mande as fotos finais de cada tela em 360, 768 e 1440 px e as folhas dos desenhos.
