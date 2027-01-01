# Pedido: o visual novo dos jogos do Jogo de Treino

Você vai trocar o visual de **todos** os jogos feitos com a extensão Jogo de Treino, e melhorar um comportamento do caminho do robô.
A mudança é no motor. Ela vale para o jogo montado no Estúdio, no Criar, em qualquer curso ou fora dele, e para os 18 jogos da
ferramenta “Criar um jogo”.

O desenho já está aprovado. Os prints anexados mandam no visual e nos textos. Este arquivo explica o que os prints não mostram.
Leia o arquivo inteiro antes de começar e volte a ele no começo de cada fase.

**Quando começar.** Depois que a entrega do “Criar um jogo” estiver integrada na `staging`. Parta da `origin/staging` já com ela, na branch
`qa/visual-dos-jogos`. O dicionário de nomes, os desenhos e os cenários que você já fez são a base deste pedido.

## 1. Para que serve

A pessoa decide pelo que vê. Um jogo com cara de pobre não dá vontade de jogar, nem na criança nem em quem criou. Hoje o jogo funciona
bem, mas a tela é um degradê com cartões brancos, e o robô é um emoji numa casinha de 46 px.

O resultado que se espera: **qualquer jogo que alguém montar sai bonito, com vida, sem a pessoa fazer nada a mais.** Ela continua escolhendo
as mesmas coisas de hoje, nos mesmos blocos. O capricho vem junto.

A medida é simples. Ponha a sua tela ao lado do print: se a sua parecer mais pobre, ainda não está pronta.

## 2. O que entra e o que fica de fora

| Entra | Fica de fora |
|---|---|
| Os dez tipos de jogo, com visual, movimento e reação ao acerto e ao erro | Tipo de jogo novo |
| Os 30 cenários de tela cheia | Cenário 3D |
| As 16 peças que mostram a pergunta | Mudar a conta ou a regra de qualquer peça |
| Personagem grande, que fala e reage | Voz gravada. A voz continua sendo a do aparelho |
| Peça desenhada pelo nome que a pessoa escreveu | Inteligência artificial para desenhar |
| Duas escolhas novas na história: a cara e quem aparece junto | Mudar as perguntas ou os textos do “Criar um jogo” |
| As setas do robô que ficam depois da batida | Curso, aula, publicação e produção |
| O mesmo visual nos 18 jogos do “Criar um jogo” | |
| Os oito que contam os jogos, em tamanho grande, com sete caras | |
| Um lugar certo para cada um dos 85 assuntos | |

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele. Tudo está em `docs/propostas/vilao-em-aliado-2026-12-30/`.

| Arquivo em `gen/` | O que tem |
|---|---|
| `arte-treino.mjs` | Avião, robô, Gata, gato adulto, dinossauro, pedra, baú, caixa de carga, esteira, ninho, banco, marcas de emoção, confete e quatro cenários |
| `cenarios-treino.mjs` | Os outros 14 cenários, as quatro caixas, dez obstáculos, a Coruja, o trem, os vagões, a moeda e o toco. A tabela `LUGAR` diz a caixa, o obstáculo e o chão de cada cenário |
| `t8-visual.mjs` | Caixas, robô e história em três momentos e no celular, o balão, os botões, as cores e os movimentos (`MOVE`, `JOGO`) |
| `t9-tipos.mjs` | Os outros sete tipos, o quadro dos cenários e o quadro das peças |
| `lugares-treino.mjs` | Mais 12 cenários e mais sete obstáculos, no mesmo formato de `cenarios-treino.mjs` |
| `gente-treino.mjs` e `feicao.mjs` | Bento, Tito, Bia, Lia, Luna, Léo e Beto de corpo inteiro, as sete caras com o braço de cada uma, e o retrato de 72 px |
| `assuntos-treino.mjs` | Os nove desenhos que mudam, o nome falado de cada obstáculo e a tabela dos 85 assuntos |
| `assuntos.json` | A mesma tabela já resolvida: quem conta, cenário, o que sai do começo, onde chega e o que atrapalha. É esta que você usa |
| `desenhos-comuns.mjs` | Os 24 desenhos de fruta, bicho e comida (parte 9) |
| `t10-assuntos.mjs` | Quatro jogos do “Criar um jogo” montados, os quadros de quem conta, das caras, dos assuntos e dos desenhos, e o jogo de separar com os desenhos novos |

**Use esses desenhos.** São funções que devolvem SVG para qualquer largura e altura. Passe para o motor e adapte. Não redesenhe do zero e não
troque por versão mais simples.

Se os arquivos ainda não estiverem na `origin/staging`, leia da branch `staging` local, sem trocar de branch:
`git show staging:docs/propostas/vilao-em-aliado-2026-12-30/gen/arte-treino.mjs`.

**Os prints anexados:**

| Assunto | Telas |
|---|---|
| Arrastar para a caixa | `JtCaixas1` começo, `JtCaixas2` erro, `JtCaixas3` acerto, `JtCaixasC` celular |
| Programar o caminho | `JtRobo1`, `JtRobo2`, `JtRobo3`, `JtRoboC` |
| Escolher na história | `JtNina1`, `JtNina2`, `JtNina3`, `JtNinaC` |
| Os outros sete tipos | `JtTocar`, `JtSequencia`, `JtOrdem`, `JtReta`, `JtMontar`, `JtVf`, `JtDigitar` |
| Outro assunto | `JtOvos` |
| Fruta, bicho e comida | `JtSepara` e, no celular, `JtSeparaC` |
| “Criar um jogo” com a cara nova | `JtMar`, `JtTrem`, `JtCozinha`, `JtSkate`, e no celular `JtMarC` e `JtTremC` |
| Quadros da equipe | `JtRegra` (a regra geral), `JtCenarios` (os 30), `JtPecas` (as 16), `JtQuem` (quem conta), `JtCaras` (as sete caras), `JtAssuntos` (os 85), `JtDesenhos` (os que mudam), `JtComuns` (os 24 de fruta, bicho e comida) |

Os quadros da equipe são explicação. Não viram tela.

## 4. Regras do projeto

Continuam valendo as regras do pedido anterior (`PROMPT-CODEX-criar-um-jogo.md`, parte 4): trabalho e Git, texto, acesso, custo e privacidade.
As que mais importam aqui:

- Nada pesado neste computador. Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no GitHub.
- Worktree seu. `git add` só com os seus caminhos. Nunca `push --force`.
- Cada push na `staging` pode ir para produção por outra frente. Só integre quando estiver inteiro.
- Leia no `CLAUDE.md` do Estúdio “Jogo de Treino: extensão com áreas próprias”, “O Jogo de Treino é o essencial do Realizador e do adulto” e “A
  fonte não é do runtime”.

**Uma regra do pedido anterior muda.** Lá estava escrito que o projeto antigo devia aparecer igual ao que era, e que o visual da Família não
podia chegar aos projetos do Estúdio. Agora é o contrário: **o visual é um só, e o projeto antigo ganha a cara nova na próxima vez que
abrir.** O que não muda está na parte 14. Corrija também as notas do `CLAUDE.md` e do `gen-family-training.ts` que dizem o oposto.

## 5. Um motor, um visual

Hoje existem dois desenhos: o do Estúdio (`runtime.ts`, `runtimeMechanics.ts`, `runtimePieces.ts`, `runtimeArt.ts`) e o da Família
(`familyRuntime.ts`, `familyStyle.ts`, `boards1.ts` a `boards3.ts`, com `drawings.json` e `scenes.json`). Junte tudo numa base só, dentro da
extensão:

- **Arte:** cenários, personagens, objetos, caixas, obstáculos e peças ficam em um lugar da extensão. A Família lê de lá pelo gerador que
  já existe. Nenhum desenho fica copiado em dois lugares.
- **Peças de tela:** cenário, personagem, balão, barra de cima, botões, faixa de comandos, confete e fim de partida são as mesmas nos dois.
- **Dicionário:** o `lexicon.json` vira o dicionário da extensão, usado pelos dois.

**A tela em camadas.** O `render()` de hoje apaga e refaz tudo a cada toque. Com movimento, isso faz o cenário piscar e o personagem recomeçar.
Separe assim:

1. **Cenário:** desenhado uma vez por jogo. Só refaz quando o tamanho do quadro muda.
2. **Personagem e balão:** o personagem fica. Troca a cara, a marca de emoção e o texto.
3. **O jogo:** refaz só o que mudou.
4. **Festa:** entra e sai por cima, sem receber toque.

O segundo do relógio, a pausa e a legenda não podem reiniciar movimento nenhum. Mantenha o foco do teclado como já é hoje.

**O tamanho vem do quadro do jogo, não da janela.** No Estúdio o jogo roda num painel ao lado dos blocos, que a pessoa estica e encolhe.

## 6. Como a tela se organiza

| Quadro | Personagem | Jogo | Botões |
|---|---|---|---|
| Largo (700 px ou mais) | De corpo inteiro, de um lado, com até 60% da altura | No meio e do outro lado | Embaixo ou ao lado, como no print |
| Estreito (menos de 700 px) | No alto, com até 30% da altura | No meio | Embaixo, com a largura toda |
| Baixo ou cheio demais | Vira um retrato de 72 px dentro do balão | Usa o espaço que sobrou | Embaixo |

Quando falta espaço, ceda nesta ordem: primeiro o personagem encolhe, depois as peças. **Nunca** encolha alvo de toque abaixo de 44 px nem
letra abaixo de 15 px.

- De 390 × 640 para cima, nada rola em jogo comum (até 6 peças ou respostas).
- Em 320 px, ou com 8 peças e nome comprido, o miolo pode rolar para baixo. Os botões de conferir ficam sempre à vista. Nunca rola de lado.
- Palavra nunca quebra no meio.
- **Letra:** Baloo 2, pelo carregamento que já existe (`gameUiFont`, `window.SZGameUIFont`). Não ponha a fonte dentro do motor. No quadro da
  Família, o gerador inclui a mesma fonte.
- **Traço:** contorno azul-marinho `#142d53`, de 4 a 5,5 px, em personagem, peça e botão. O cenário não tem contorno. É isso que faz o jogo
  saltar do fundo.
- **Contraste:** texto sempre em cartão, balão ou placa. Nunca direto em cima do cenário.

## 7. Os 30 cenários

| Já existem no Estúdio | Já existem na Família | Novos |
|---|---|---|
| `feira`, `fazenda`, `espaco`, `mar`, `sala`, `floresta` | `aeroporto`, `dinos`, `quintal`, `quarto`, `campo`, `espaco`, `colina`, `teatro`, `atelier`, `oficina`, `cinema`, `biblioteca` | `pista`, `cozinha`, `piscina`, `quadra`, `cidade`, `estacao`, `praca`, `montanha`, `praia`, `laboratorio`, `estudio`, `museu`, `castelo` |

- Todos usam o desenho novo. **Os nomes por dentro não mudam**: `pronta:feira` continua sendo a feira. É assim que o jogo antigo melhora sozinho.
- Os 30 entram na lista do bloco “Cenário”, com miniatura do desenho de verdade. O nome de cada um está em `LUGAR`. `estudio` se chama “Estúdio de
  gravação”, para ninguém confundir com o Estúdio da plataforma.
- `feira` e `fazenda` não aparecem em nenhum dos 85 assuntos. Ficam só no Estúdio.
- O cenário cobre o quadro inteiro, em qualquer formato. A linha do chão fica entre 40% e 55% da altura, para o personagem pisar nela.
- Cada cenário traz a caixa, o obstáculo e o chão dele, como em `LUGAR`. **O tesouro é sempre o baú**, porque o bloco se chama “Tesouro”.
- Quem usou um desenho do Pinta como cenário continua com ele, cobrindo a tela. Caixa de papelão, pedra e chão claro completam.
- Fora o que está em `LUGAR`, o cenário não muda regra nenhuma.

## 8. O personagem

**Os prontos** (Zappy, Robô, Gata e Coruja) têm sete caras: alegre, calma, triste, brava, com medo, em dúvida e festejando. O Robô, a Gata
e a Coruja são desenhados. O Zappy usa as imagens oficiais de `packages/community-kids/public/zappy/` (`happy`, `speaking`, `thinking`,
`celebrating`), e a marca de emoção completa o que elas não têm. Se empacotar mais imagens dele, estenda o `gen-training-art.ts` e o `--check`.

**Quem conta os jogos do “Criar um jogo”** (Nina, Bento, Tito, Bia, Lia, Luna, Léo e Beto) tem as mesmas sete caras, cada uma com o braço dela, em
`gente-treino.mjs`. A Nina é a Gata do Estúdio. Os outros sete não entram na lista de personagens do Estúdio. Eles **substituem** os bustos `guia0` a `guia5` e o
do Bento em todo lugar em que apareciam, com o retrato de `retrato()` onde a cabeça já basta. O rosto não leva número nem nome.

**O que a pessoa desenhou no Pinta** fica com a cara do desenho. Nunca desenhe olho, boca ou roupa em cima. Ele ganha sombra, respiração, pulo,
tremida e a marca de emoção do lado.

**As marcas de emoção** (`MARCA`) aparecem em cima de qualquer personagem: nuvem de raiva, interrogação, coração, nuvem de chuva
(triste) e tremido (medo). Todas já estão desenhadas.

**Quando muda sozinho:**

| Momento | Cara | Movimento |
|---|---|---|
| Pergunta | Alegre | Respira |
| Errou | Em dúvida, nunca triste nem brava | Inclina a cabeça, uma vez |
| Acertou | Festejando | Pula |
| Fim do jogo | Festejando | Pula, com confete |

**O jeito de se mexer na festa** vem do nome do desenho, pelo dicionário: **voa** (avião, helicóptero, foguete, passarinho, balão, pipa), **anda**
(carro, trem, ônibus, moto, barco) ou **pula** (todo o resto).

## 9. A peça que vira desenho

A pessoa escreve “mala grande, mochila pequena”, e o jogo desenha. Vale para as peças das caixas, os cartões das escolhas na história e as
respostas escritas.

1. Tire acento e maiúscula. Aceite singular e plural.
2. Procure o nome **inteiro** no dicionário. “Mala” acha a mala. “Malabarismo” não acha nada.
3. Se a pessoa tem no projeto um desenho do Pinta com aquele nome, o dela ganha.
4. Tamanho escrito muda o tamanho do desenho: mini ou pequeno 0,56; médio 0,78; grande 1; gigante ou enorme 1,15; sem tamanho, 0,82. Aceite
   feminino e diminutivo.
5. Cor escrita pinta o desenho, quando ele aceita cor (mala, mochila, bola, carro, camiseta, flor, balão, bloco, formas, maçã, uva, sorvete). Quando não aceita,
   aparece uma bolinha da cor na etiqueta. “Círculo vermelho” e “quadrado azul” desenham a forma.
6. Não achou: uma **plaquinha** com o nome, bem desenhada. O jogo funciona igual. **Plaquinha é melhor que desenho errado**: na dúvida,
   plaquinha. Nome com dois sentidos (manga, bota, banco) só vira desenho se o resto do texto resolver.
7. Número vira placa de número, nunca desenho.
8. Os nove desenhos de `DESENHOS` entram no dicionário com o nome do quadro `JtDesenhos`. `tenis` troca o que existe, que tinha um gato dentro. Os outros oito são
   novos: avião de papel, cesta, caixa de correio, estante, lixeira de reciclar, cartola, mesa e barraca. “Avião” continua sendo o avião de verdade.

**Fruta, bicho e comida.** Os 24 desenhos de `COMUNS`, em `desenhos-comuns.mjs`, entram no dicionário do Estúdio com o nome do quadro `JtComuns`:
banana, maçã, laranja, uva, morango, melancia, abacaxi, pera; vaca, porco, galinha, pato, ovelha, coelho, sapo, macaco; pão, leite, queijo,
bolo, pizza, sorvete, cenoura e milho. O “Criar um jogo” da Família não usa e não carrega.

- **Galinha não é diminutivo.** Hoje todo nome que acaba em “inha” ou “inho” encolhe para 0,56. Galinha, passarinho e cozinha ficam no
  tamanho normal. Malinha, carrinho e ratinho continuam pequenos.
- **Diminutivo com “qu”:** vaquinha, porquinho e macaquinho acham a vaca, o porco e o macaco, em tamanho pequeno.
- **Laranja é fruta e é cor.** “Laranja”, “laranja grande” e “laranjas” são a fruta. “Mala laranja” é a cor. Em “suco de laranja” e “bolo de
  laranja” não é nenhuma das duas: vira plaquinha, sem bolinha de cor.
- **Plural:** “pães” acha o pão.
- **Cor escrita:** maçã (`#F0524A`, com a sombra `#C93B3F`), uva (`#9565EE`) e sorvete (`#FF9EC0`) trocam de cor. A sombra da maçã acompanha, um
  pouco mais escura. A cereja do sorvete não muda. Os outros ganham a bolinha da cor na etiqueta.
- **Também acham o desenho:** cacho de uva, cacho de banana, fatia de melancia, fatia de pizza, pedaço de bolo, pedaço de queijo, caixa de leite,
  copo de leite, pão francês e espiga de milho.

**O nome escrito aparece sempre**, numa etiqueta embaixo do desenho, exatamente como a pessoa digitou. A regra do jogo olha para o texto, e às
vezes o jogo é sobre a palavra.

O desenho nunca muda a resposta. A regra continua lendo só o texto.

## 10. Os dez tipos de jogo

A coluna “cheio” é o máximo que o motor já aceita hoje. Precisa continuar funcionando e ficar bonito também.

| Tipo | Como fica | Quando erra | Quando acerta | Cheio |
|---|---|---|---|---|
| `tocar` | A pergunta desenhada no meio. As respostas são coisas do cenário: bolhas no mar, plaquinhas na feira e na fazenda, pedras no vale, estrelas no espaço, placas nos outros | A tocada balança e fica apagada. As outras continuam | A certa cresce, e o personagem festeja | 8 respostas |
| `sequencia` | Um trem com vagões de cores diferentes. O último é tracejado, com “?” | O vagão encosta, não engata e volta | Engata, e o trem anda | 12 vagões e o vazio, 8 opções |
| `ordenar` | Tocos que vão ficando mais altos. O próximo lugar fica aceso. “Menor” e “maior” nas pontas | As placas descem dos tocos e voltam para baixo | Os tocos acendem um por um | 8 números |
| `caixas` | As peças chegam numa esteira. As caixas são as do cenário, com a letra | As que não eram dali pulam de volta para a esteira, com um rastro. As certas ficam | O personagem leva as caixas, do jeito que ele se mexe | 8 peças, 3 caixas |
| `reta` | Uma estrada com pedras numeradas | O personagem anda até a tocada, faz que não e volta | Anda até lá, com os pulos marcados, e a pedra acende | 17 marcas |
| `montar` | Moedas ou blocos caem numa bandeja. A soma **não** aparece | A bandeja vira, e as peças voltam | A bandeja brilha | 12 peças à vista. Depois disso, iguais viram pilha com “×3” |
| `caminho` | O quadriculado é o chão do cenário, com obstáculo e baú | Parte 11 | O baú abre, e o caminho fica aceso | 10 × 10 |
| `vf` | Duas placas grandes, azul e laranja, do mesmo tamanho | O personagem inclina a cabeça, e a placa tocada balança | Aponta para a placa e festeja | Texto comprido |
| `digitar` | Um painel com o número grande e o teclado do lado | O número treme e some. O painel espera outro | O número brilha | 32 dígitos: a letra encolhe |
| `historia` | O personagem grande, a cena num cartão, e cada escolha com desenho | A consequência aparece, a escolhida fica apagada, e ele escolhe outra | A cena muda, e a cara muda junto | 4 escolhas, texto comprido |

**Cuidados:**

- A cor nunca entrega a resposta. Verdadeiro e falso têm o mesmo peso.
- Erro não tira ponto, não toca som ruim e não diz “errado”. Continua na mesma rodada.
- Em `caixas`, **tocar na peça e depois na caixa continua valendo**. Some a isso arrastar de verdade, com dedo e com mouse. Soltar fora de uma
  caixa devolve a peça.
- Em `caixas`, o jogo não conta qual é a regra quando erra. Descobrir é a graça.
- Em `sequencia`, o vagão leva o que for: número, cor ou o desenho do nome (“O padrão repete” aceita palavras e pode chegar a 12 vagões ou mais).
  Acima de seis, o trem ocupa duas linhas.
- Em `reta`, no quadro estreito, a estrada faz curva em duas ou três linhas. Não encolha as pedras.
- Em `reta`, com 0,1 ou com número negativo, o desenho é o mesmo.
- Em `digitar`, o teclado do computador continua valendo.
- Em `montar`, o botão que hoje se chama “Recomeçar” tira só a última peça. Passe a chamar “Tirar a última”.
- Em `vf`, a peça aparece na placa de cima, e o personagem pergunta “A resposta é 42?”. A conta e o valor são os que o motor já sorteia.
- Quem define a posição do personagem em cada tipo é o print. Em `caixas`, ele fica no alto, no meio, em cima da esteira.

## 11. O caminho do robô: as setas ficam

Hoje, quando o robô bate ou não chega, o programa inteiro some (`round.program = []`), e a criança monta tudo de novo. Agora ela
conserta só o pedaço que não deu.

**Quando bate:**

1. O robô anda casa por casa, deixando pegadas. Na batida, treme, fica tonto, e aparece o “TUM!” perto dele, sem cobrir o caminho.
2. A seta que bateu fica marcada em amarelo, com o texto “Foi aqui que ele bateu.”
3. O robô volta ao começo. **Todas as setas continuam lá.**

**Quando acaba o caminho e ele não chegou:** ele para onde está, por um instante, volta ao começo, e as setas continuam. O próximo lugar vazio
fica marcado.

**Consertar.** Existe um lugar marcado por vez na faixa, como o cursor de um texto:

- Tocar numa seta da faixa marca aquela seta.
- Apertar uma direção troca a seta marcada e passa a marca para a próxima. No fim da faixa, acrescenta.
- Um botão “Apagar” tira a seta marcada. No fim da faixa, tira a última.
- “Recomeçar” limpa tudo, como hoje.
- Depois da batida, a marca já está na seta que bateu.

**Detalhes:**

- O botão se chama “Andar”. Atualize a prova de navegador, que procura “Rodar o robô”.
- Enquanto ele anda, os comandos ficam parados. “Recomeçar” interrompe.
- “Repetir” e “se tiver parede” continuam existindo e entram na faixa. O da parede aparece com desenho: pedra e seta para baixo.
- Quem anda é sempre o robô, porque os blocos dizem “robô”. Se quem faz as perguntas é o Robô, ele fala direto do quadriculado, e não há
  outro personagem. Se for outro, ele fica do lado, ou no retrato do balão.
- Bater na beira do quadriculado também conta como batida. O texto é outro (parte 13).
- O leitor de tela diz a posição da seta marcada: “Seta 3 de 5, para a direita, foi aqui que ele bateu.”
- A faixa cresce até três linhas. Depois disso, rola por dentro, com a marca sempre à vista.
- No quadriculado de 10 × 10 no celular, as casas ficam pequenas. Tudo bem: ali não se toca.
- O jogo `caminho` do “Criar um jogo” usa o mesmo código. No `fechou`, ele continua de onde parou, como já é.

## 12. As 16 peças da pergunta

O print `JtPecas` mostra todas. Mudam o desenho e o traço. O bloco, o nome, os números e o texto para leitor de tela são os mesmos.

- **Dá para contar.** Em `grupos`, `quadroDez`, `contas`, `baseDez`, `malha` e `grafico`, cada coisa aparece inteira. Nada fica escondido atrás de
  nada. Na cesta, as frutas ficam para fora.
- `balanca`: os pratos ficam retos, com o valor escrito no peso. O lado do “?” é tracejado. Não incline, porque inclinar entrega a resposta.
- `binario`: o 1 e o 0 aparecem sempre. As bolinhas entram até cinco cartões. De seis a oito, o valor vai escrito no cartão.
- `grafico`: até dez, blocos empilhados. Acima disso, coluna lisa. O número fica em cima nos dois casos.
- `roleta`: não gira para um resultado, porque a peça não sorteia.
- `dinheiro`: dinheiro de brincadeira. Não copie cédula nem moeda de verdade.
- O bloco “Objeto das peças” continua mandando no que aparece em `grupos` e `quadroDez`, também com desenho do Pinta.
- Número grande demais continua virando o resumo escrito que já existe, agora na placa.

## 13. O que o jogo fala

A pergunta, a dica e a comemoração aparecem no balão do personagem. A voz fala o mesmo texto. O balão continua sendo o `role="status"` da tela.

**Texto escrito pela pessoa ganha sempre.** Só quando ela não escreveu, o motor usa os textos abaixo. Eles servem para criança e para adulto, então não usam
“pra” nem “pro”.

| Tipo | Pergunta | Quando erra | Quando acerta |
|---|---|---|---|
| `caixas` | “Me ajuda a separar? Cada coisa tem a sua caixa.” No aeroporto: “Me ajuda com a carga? Cada coisa tem a sua caixa.” | “Duas voltaram. Olhe o que ficou em cada caixa.” Com o número por extenso: “Uma voltou.” Se todas voltaram: “Todas voltaram. Experimente outra ideia.” | Veja abaixo |
| `caminho` | “Me leva até o baú? Monte o caminho.” | “Ai! Aqui tem pedra. Por onde eu passo?”, com o nome do obstáculo. Na beira: “Ai! Aqui acaba o chão. Por onde eu passo?” Não chegou: “Parei aqui. O que falta para chegar no baú?” | “Cheguei! Olha quanta joia!” |
| `sequencia` | “Qual vagão falta no fim do trem?” | “Esse não encaixou. Olhe de um vagão para o outro.” | “Encaixou! Lá vai o trem!” |
| `ordenar` | “Do menor ao maior. Quem sobe agora?” | “Ainda não está em ordem. Tente outra vez.” | “Isso! Na ordem certa.” |
| `historia` | “O que você faz?” | O texto da consequência, e embaixo: “O que mais você pode fazer?” | O texto da cena nova, e embaixo: “E agora?” |
| Os outros | A pergunta que o motor já usa | “Quase. Tente outra vez.” e as dicas que já existem | “Isso! A resposta é 12.” |

Quando o outro personagem conta o caminho, e não o Robô, a fala muda de pessoa: “O robô bateu na pedra. Por onde ele passa?”

**O acerto das caixas** diz a regra quando dá para saber. Procure a palavra que está em todas as peças de uma caixa e em nenhuma da outra. Se as
duas caixas têm uma, o texto é: “Isso! Grande de um lado, pequena do outro.” Com três caixas, ou sem essa palavra: “Isso! Tudo na caixa certa.”

**As escolhas da história.** O bloco “Cena” ganha dois campos no fim, os dois começando em “automático”:

- **A cara:** automático, alegre, calma, triste, brava, com medo, em dúvida, festejando.
- **Quem aparece junto:** automático, ninguém, gato adulto, Gata, Robô, Coruja, Zappy ou um desenho do projeto.

No automático, o motor lê o texto da cena:

| Palavras | O que acontece |
|---|---|
| raiva, bravo, furioso, irritado, injusto | Cara brava e nuvem |
| triste, chorar, saudade, perdeu (sem palavra de raiva) | Cara triste e gota |
| medo, assustado, vergonha, nervoso | Cara com medo e tremido |
| “foi ficando menor”, “a raiva passou”, “o medo passou”, calma, respirou | Cara calma e a nuvem bem pequena |
| feliz, conseguiu, ganhou, legal | Cara alegre |
| contou, contar, conversou, abraçou, ajudou | Aparece alguém junto, com coração |

Sem nenhuma dessas, a cara é alegre, e ninguém aparece. Calma ganha de raiva, e raiva ganha de
tristeza. “Não” antes da palavra anula. Se quem conta é a Gata, quem aparece é o
gato adulto, e os dois sentam no banco, abraçados. Nos outros, os dois ficam de pé, lado a lado.

Três detalhes do print que são regra do motor, e não um desenho só da Nina:

- **A coisa voa.** Quando a escolha tem jogar, atirar ou chutar e um objeto do dicionário (“Jogar o tênis longe”), o objeto voa do personagem até o
  canto, com rastro. Se for o tênis, e quem conta é a Gata, ela fica com um pé descalço.
- **Mais brava.** A cena brava que vem depois de uma escolha “para pensar de novo” usa a cara furiosa.
- **A camisa com número** aparece na `pista` e no `campo`. Nos outros cenários, a camisa é lisa.

Quando os dois campos estão em automático, o código gerado é **igual ao de hoje**. Quando a pessoa muda, entra um terceiro argumento. Os dois
formatos precisam ir e voltar entre blocos e código.

## 14. O que não pode mudar

- **A regra e a resposta.** Mesmos sorteios, mesmas respostas certas, mesmas rodadas, mesmos eventos (“Quando acertar” e os outros).
- **Os projetos salvos.** Nada migra. O jogo antigo abre, joga e termina igual, só mais bonito.
- **O começo.** O jogo começa sozinho, sem tela de “Começar”.
- **O aviso de rodada** (`sz:round-played`), com o mesmo conteúdo e uma vez por rodada.
- **O pacote essencial** do Realizador e do adulto (versão 2, 16 blocos). Nenhum bloco entra ou sai. Os três jogos do vídeo cabem nele, só com
  esses blocos.
- **As áreas, a paleta e os nomes dos blocos.** Só o bloco “Cena” ganha os dois campos. O pacote das Bibliotecas também usa a extensão: confira que a
  atividade montada lá abre igual.
- **Os nomes para leitor de tela** que as provas usam, fora os botões “Andar” e
  “Tirar a última”. As provas que esperam “Isso!” em todo acerto mudam junto com os textos da parte 13.
- **Os outros jogos do Estúdio** (Jogo 2D, Jogo 3D e os demais). Nada deles muda.
- **O jogo que a pessoa já baixou** fica como estava. Isso é esperado.

Antes de mexer, confira se alguma aula já gravada mostra um jogo feito com a extensão. A busca no repositório não achou nenhuma. Se achar, avise e
não mude o que aparece naquela aula.

## 15. Barra de cima, fim, movimento e som

**Barra de cima.** “Rodada 1 de 5” e uma estrela por rodada. A estrela acende **quando a rodada termina, com ou sem erro no meio**. Ela marca o
caminho andado. Não é nota. Acima de dez rodadas, ou se não couber, fica só o texto. Ouvir e pausar ficam no canto, com ícone de contorno.
Os emojis `🔊`, `⏸`, `⏱`, `🤖` e `💎` saem.

**Fim da partida.** O personagem festejando no cenário, com confete, e um cartão com o mesmo título e o mesmo resumo de hoje e o botão “Jogar de novo”.
Na Família, o fim é o de passar o aparelho de volta, que já existe.

**Movimento.**

- Só `transform` e `opacity`. Nada que mexa no tamanho ou na posição da página.
- Movimento de resposta, de 150 a 500 ms. A festa inteira, até 2 s.
- Entre o acerto e a próxima rodada, 2,2 s. Hoje são 1,3 s, e não dá tempo de ver. A fala termina antes de a próxima pergunta começar, até um máximo de 4 s.
  Confira se `check-objectives.mjs`, que joga sozinho, aceita o tempo novo.
- O toque da criança nunca espera um movimento acabar.
- Pausar o jogo ou esconder a página para os movimentos.

**Modo calmo.** Já existe na pausa. Com ele, o desenho continua e tudo fica parado: sem balanço, sem confete, sem pulo. Peça que se move aparece
direto no lugar novo. O robô continua andando casa por casa, rápido. **Quem pede menos movimento no aparelho já começa assim.**

**Som.** Curto, baixo, feito pelo próprio motor, sem arquivo: peça que cai, vagão que engata, passo, batida leve, baú abrindo, decolagem. O som de
acerto escolhido no bloco continua mandando. O botão de som desliga todos. Nenhum som de derrota.

## 16. Os 18 jogos do “Criar um jogo”

A mecânica, as perguntas, os textos, as idades, os oito degraus e o fim continuam como no pedido anterior e nos prints `Jg*`. Muda a arte:

- **Cada assunto tem o seu lugar**, em `assuntos.json`: `cena` é o cenário, `quem` é quem conta, `heroi` é o que anda, `chegar` é onde ele chega. O cenário vale nos 18
  jogos daquele assunto. Troque os campos correspondentes do `themes.json`: em 57 dos 85 o cenário muda, em 10 muda o lugar de chegar e em 1 muda o que anda.
- **O que atrapalha no caminho** vem de um de dois campos. `obstaculo` é um dos 17 do cenário (`OBSTACULO`), em pé, com sombra. `caminho` é um desenho do dicionário, como a chuva ou o vento.
  Os dois substituem o `wall` no quadriculado. Nos jogos em que o `wall` é só mais uma figura, continua o desenho que está lá hoje. `NO_CAMINHO` tem a fala de cada um: “Ai! Aqui tem chuva. Por onde eu passo?” e “O robô parou na chuva. Por onde ele passa?”. Quando quem anda não é o robô, troque
  pelo nome de quem anda: “O peixe bateu no coral.” Coisa sólida bate. Água, chuva, vento, nuvem e tempestade fazem parar, sem “TUM!”.
- Só mude o texto que falava do desenho trocado. No Artesanato, por exemplo, o novelo agora chega na cesta, e não na caixa.
- O lugar de chegar e a bagagem nunca são o mesmo desenho. Rode o teste de coisas parecidas do `material.test.ts` com a tabela nova.
- Todo quadriculado do `caminho` continua tendo saída, como já é hoje.
- Até 12 anos, quem conta aparece grande, com balão, como em `JtMar`, `JtTrem`, `JtCozinha` e `JtSkate`. **A partir dos 13, continua sem personagem**, com a pergunta num
  cartão. O resto é igual.
- Mala, caixa, trem, chão, obstáculo, baú, placas, botões, confete e sons são os mesmos do Estúdio.
- As marcas de rodada são as mesmas estrelas, com a mesma regra. Substituem as bolinhas.
- `caminho` ganha as setas que ficam. `historia` usa as caras e quem aparece junto, e cada escolha tem o desenho dela (`JtSkate`).
- `ordem` usa o quadro numerado de `JtTrem`: o próximo lugar fica aceso, e cada parte entra com desenho e texto. `lista` põe as coisas no ar, com o nome embaixo, e a
  caixa do cenário no chão (`JtCozinha`). As coisas somem de verdade quando o tempo acaba. No modo calmo, só desaparecem.
- A miniatura do cartão continua sendo a primeira tela do jogo, parada. Sai bonita sem trabalho extra.
- Nos jogos de tempo e de atenção (`aviao`, `contrario`, `mudou`, `todos`), o movimento do cenário fica parado durante a rodada. Ele não pode
  distrair nem parecer pista.

Olhe cada um dos 18 ao lado do print e ao lado dos jogos do Estúdio. Eles têm que parecer da mesma família.

## 17. Peso e desempenho

- Meça o motor antes e depois, cru e comprimido, e registre no `CLAUDE.md`.
- Teto do Jogo de Treino no Estúdio: **90 KB comprimidos a mais** do que hoje, com cenários, personagens e desenhos. Guarde os cenários como função,
  não como SVG pronto: os 30 juntos passam de 400 KB prontos e ficam perto de um décimo disso como função.
- Os sete que contam os jogos e a tabela dos 85 assuntos vão só para a Família. O Estúdio não carrega.
- Se passar do teto, leve só os cenários e desenhos que o projeto usa. Se o texto do projeto não deixar saber, leve todos.
- Nada disso entra no Estúdio de quem não usa a extensão.
- Num aparelho simples (processador quatro vezes mais lento), a primeira tela do jogo responde em até 1 s, e o toque responde em até 100 ms.
- No máximo 60 elementos em movimento ao mesmo tempo, contando o confete.
- A página do curso na Família não fica mais pesada: o motor só carrega quando a ferramenta abre.

## 18. Ordem do trabalho

Um commit por passo que se sustenta sozinho.

1. **Fotografia de antes.** Guarde, no GitHub, a foto dos dez tipos e das 16 peças como são hoje, o peso e o tempo.
2. **A base única.** Arte, dicionário, camadas, tamanho pelo quadro, balão, barra de cima e botões. *Pronto quando:* a tela não pisca, e a Família e o Estúdio
   leem a mesma arte.
3. **Os três jogos do vídeo**, em três momentos e no celular. *Pronto quando:* ficam iguais aos 12 prints. **Pare aqui e mostre as fotos antes de
   seguir.**
4. **Os outros sete tipos, as 16 peças e os 24 desenhos de fruta, bicho e comida.** *Pronto quando:* `JtSepara` e `JtSeparaC` ficam iguais aos prints.
5. **Os 30 cenários**, com a lista do bloco e as miniaturas.
6. **As setas do robô.**
7. **Os dois campos da história**, com ida e volta entre blocos e código.
8. **Os 18 jogos da Família**, com quem conta em tamanho grande e a tabela dos 85 assuntos. *Pronto quando:* `JtMar`, `JtTrem`, `JtCozinha` e `JtSkate` ficam iguais aos
   prints.
9. **Exemplos da extensão, capas e o que o Zappy sabe** sobre os blocos.
10. **Conferência final**, documentação e staging.

Se achar algo que contradiz este pedido, siga o que está escrito aqui e anote. Só pare para perguntar se a escolha mudar o que a pessoa vê ou
puder apagar trabalho de alguém.

## 19. Testes

Sem `.env`, e com teste novo na parte certa do CI (`scripts/ci/ci-paralelo-passos.json`).

- **Regra intacta:** com o mesmo sorteio, os dez tipos dão a mesma pergunta, a mesma resposta e os mesmos avisos de antes.
- **Projetos antigos:** todos os exemplos da extensão e os três jogos do pacote essencial abrem, jogam até o fim e voltam iguais do código para os blocos.
- **Nomes de fruta, bicho e comida:** os 24, mais galinha, vaquinha, porquinho, pães, laranja, mala laranja e suco de laranja.
- **Nomes:** singular, plural, acento, tamanho, cor, nome que não existe, nome parecido (“malabarismo”), dois sentidos, desenho do Pinta com o mesmo
  nome.
- **Setas:** batida no meio, na beira, não chegou, trocar, apagar, acrescentar, recomeçar andando, “repetir” e “se tiver parede”.
- **História:** cada linha da tabela automática, “não” antes da palavra, os dois campos mudados, código antigo sem eles.
- **Movimento:** o cenário e o personagem são os mesmos elementos depois de um toque e depois de um segundo de relógio.
- **Navegador, no GitHub:** Chromium, Firefox e WebKit. Quadros de 320 × 640, 390 × 640, 560 × 700 (o painel do Estúdio), 1024 × 768, 1013 × 720 e
  1440 × 900. Os dez tipos, no normal e no cheio. Só com teclado. Modo calmo. Movimento reduzido. Sem internet.
- **Folha de fotos:** os dez tipos nos 30 cenários (300 fotos) e as 16 peças, numa página só, para olhar tudo de uma vez. Outra folha com os 85 assuntos: o jogo do caminho
  e o da lista de cada um, no celular (170 fotos). Olhe mesmo: desenho cortado,
  texto em cima de desenho, personagem flutuando, peça escondida.
- **Os 85 assuntos:** cenário, desenhos e nomes existem para todos, nada se repete no mesmo jogo, e todo quadriculado tem saída.
- **Comparação com os prints:** as 26 telas de jogo, na mesma largura, lado a lado.
- **Conferências de gerados:** `check:validation-profile`, `check:family-training`, `gen-training-art.ts --check`, `check:pro-engine-copies` e as outras que o CI
  acusar.

## 20. Entrega

- Atualize o `CLAUDE.md` do Estúdio e o da Família: a base única, as camadas, como acrescentar um cenário, um desenho e um nome no dicionário.
- Atualize o Como Fazer, os textos de ajuda e o que o Zappy sabe, onde falarem do robô, das setas ou da história.
- Integre na `staging` pelo fluxo do repositório, com o CI completo verde. O deploy de staging dos apps e do `studio-runtime` acompanha.
- Depois de integrar, apague a branch `qa/visual-dos-jogos` e o seu worktree.
- **Não publique curso ou aula e não mexa na produção.**
- Deixe em Downloads uma página só, com as fotos de antes e de depois dos dez tipos, os três jogos do vídeo em três momentos, a folha dos 30
  cenários e a dos 85 assuntos.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver no Estúdio e no “Criar um jogo”, o que foi testado com o
  resultado real e o que ficou de fora, se ficou.
