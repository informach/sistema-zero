# Matemática do Arquiteto em flat 2D: o acervo da produção

> Para gravar, use o [caderno integrado por aula](../../simuladores/producao/matematica-olimpica/) e o [manifesto correspondente](../../simuladores/cursos/matematica-olimpica/). Este acervo documenta as cenas de base. O caderno inclui as demonstrações adicionais.

Curso **A arquitetura de uma boa solução** (Arquiteto, 13 e 14 anos, 8º e 9º anos): 38 aulas, 98 clipes, cerca de 152 minutos de vídeo (9099 s estimados pela fala, com as 204 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-38.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 98 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, comparação, plano do jogo, solução em linhas, Rever, respostas, vocabulário, acervo e aposentadorias |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`arquiteto_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/__init__.py) (`m1.py` aulas 1 a 4, `m2.py` aulas 5 a 9, `m3.py` aulas 10 a 16, `m4.py` aulas 17 a 22, `m5.py` aulas 23 a 30, `m6.py` aulas 31 a 38). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`), e cada aula guarda também o `rever` dos dois momentos do jogo. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/mN.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/checar.py --sem-core   # a fonte contra o jogo
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/rever_no_core.py       # o "No vídeo:" no core
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa arquiteto
python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa arquiteto --check
```

O `--faixa arquiteto` regera só o Arquiteto (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-arquiteto.ts`, atualiza a linha do Arquiteto no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo, o `checar.py` acusa: troque o `rever` da aula na fonte e rode o `rever_no_core.py`, que leva o texto para `packages/core/src/activity-games/explorador/rever-do-arquiteto.ts`. O Visionário e o Realizador partem dos protótipos (`AULAS_ARQUITETO_BASE`) e não mudam com isso.

## Como cada clipe funciona

- **Abertura do curso**: o primeiro clipe da aula 1 abre o curso antes da história: a Helena se apresenta e diz do que é o curso, o Zappy aparece e fala uma frase, a Helena conta três coisas que a pessoa vai fazer (cada uma em desenho quando é falada), diz como as aulas funcionam e pergunta “Vamos começar?”; a abertura sai e a história da aula 1 começa.
- **Clipe 1 (`video-N-ideia`)**: uma situação de quem tem 13 ou 14 anos, com o Dedé ou a Debinha (o jogo que o Dedé desenvolve no Estúdio, o canal, o grêmio, o interclasse, a banda, a feira de ciências, o treino da olimpíada), o problema, uma hipótese posta à prova no quadro de investigação, a notação com o significado de cada símbolo e, quando cabe, o limite da hipótese ou um contraexemplo. É a ideia do momento 1 do Faça você, num caso diferente do dele.
- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 22, `video-N-aplicar` nas 23 a 38)**: a ideia do momento 2, com duas estratégias que partem do mesmo estado inicial (a do Dedé e a da Debinha, alternando quem tem a que generaliza), comparadas pelo que cada uma torna visível e pelas condições em que vale. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na previsão que o jogo pede logo depois. O vídeo nunca mostra a resposta do Faça você nem a da previsão.
- **Solução em linhas**: antes do jogo, algum clipe mostra uma solução escrita em linhas numeradas e confere uma delas por um critério (o mesmo gesto da revisão do jogo, que pede tocar a linha com o erro e escolher a correção).
- **Clipe 3 (`video-N-conferir`, aulas 1 a 22, depois do Faça você)**: "Revisão com critério". A solução do Dedé ou da Debinha, escrita em linhas, tem uma linha com a falha que a revisão do jogo mostra, numa situação nova; quem assiste acha a linha e o critério que a pega na pausa, a Helena explica sem julgar e o clipe termina num pedido para refazer ou justificar em voz alta. A Helena retoma o raciocínio depois da pausa, sem narrar a navegação. Nas aulas 23 a 38, o Faça você fecha a aula.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Dedé e Debinha**: na versão Arquiteto, atuam na cena e, em 33 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta de adolescente de 13 e 14 anos com a própria voz, de até catorze palavras: uma aposta, uma objeção ou um plano, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, ele reage com pose e expressão contidas (e, no engano, um balão de pensamento com a conta). A discordância é respeitosa e o humor vem da situação; ninguém é ridicularizado por errar.
- **Zappy**: entra só quando a cena precisa dele, em 18 dos 98 clipes (no máximo uma vez por aula; tabela abaixo), na abertura do curso e como parceiro de teste ou contraponto, com humor breve: propõe o caso de fronteira ou tenta o engano comum para a cena mostrar por que não funciona. Ele fala com a própria voz, uma frase de até catorze palavras, e a Helena responde pelo nome, sem repetir. Nunca dá a resposta, nunca diz se algo está certo, nunca fala nem se mexe na pausa e nunca fica perto do resultado nem no palco do jogo. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando adolescente, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida, a notação que a fala explica, as linhas numeradas da solução revisada e as linhas do cartão do plano e do quadro de investigação, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um número, uma conta ou uma tabela está sendo lida.

## O quadro de investigação

A bancada de projeto do Laboratório de ideias vira um componente só: um quadro com três áreas fixas, sempre na mesma ordem e posição, com os rótulos **Problema**, **Hipótese** e **Teste**. O problema entra na primeira área, a aposta fica pulsando vazia na segunda durante a pausa, e o teste ocupa a terceira; uma hipótese que não resiste ao teste é riscada, nunca apagada. Aparece em 34 clipes: 1-ideia, 2-ideia, 3-ideia, 4-ideia, 5-ideia, 6-ideia, 7-ideia, 8-ideia, 9-ideia, 10-ideia, 11-ideia, 13-ideia, 17-ideia, 18-ideia, 19-ideia, 20-ideia, 21-ideia, 22-ideia, 23-ideia, 24-ideia, 25-ideia, 26-ideia, 27-ideia, 28-ideia, 29-ideia, 30-ideia, 31-ideia, 32-ideia, 33-ideia, 34-ideia, 35-ideia, 36-ideia, 37-ideia, 38-ideia. Nos planos de comparação, as duas estratégias ocupam metades fixas do quadro, com a mesma escala e o mesmo estado inicial, e só o lado em discussão se mexe.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “Então o meu trabalho é tentar derrubar cada plano?” | apresentar o parceiro de teste |
| `video-1-ideia-1` | Dedé | “Vou listar todas as ordens, assim nenhuma escapa.” | o plano de quem resolve |
| `video-2-conferir` | Dedé | “Somei as três partes e deu setenta, então para mim está certo.” | a objeção que a cena vai conferir |
| `video-3-ideia-1` | Zappy | “Resto zero, então toca a música zero, antes do funk?” | tentar o engano comum |
| `video-3-conferir` | Dedé | “Quero achar o exercício do dia vinte e três sem contar no dedo.” | o que quem resolve quer |
| `video-4-ideia` | Dedé | “Para mim são oito modelos: quatro mais dois mais dois.” | a aposta que a cena vai conferir |
| `video-4-ideia-1` | Zappy | “Então eu risco a linha inteira do atum e pronto?” | tentar o engano comum |
| `video-5-ideia` | Dedé | “Quatro bastam, é só virem todas azuis.” | a aposta que a cena vai conferir |
| `video-5-ideia-1` | Zappy | “E se eu rodar a simulação mil vezes, aí garante?” | o contraponto, com humor |
| `video-7-ideia` | Dedé | “Pronto: cinco kits fechados, e sobram treze parafusos.” | o que quem resolve fez |
| `video-8-ideia` | Debinha | “Dois ímpares deram par, mas aposto que foi só coincidência.” | a aposta que a cena vai conferir |
| `video-8-ideia-1` | Zappy | “Então todo canteiro com número par de quadrados dá certo?” | tentar o engano comum |
| `video-9-ideia` | Dedé | “Fácil: metade para cada chapa e mais dez para a azul.” | o plano de quem resolve |
| `video-10-ideia` | Zappy | “E se a nota dissesse cinco médias a mais, e não quatro?” | propor o caso de fronteira |
| `video-10-ideia-1` | Debinha | “Fiz duas cestas a mais que você, Dedé.” | o que a pessoa sente |
| `video-11-ideia` | Debinha | “Subiu vinte e desceu vinte, então volta aos mesmos cinquenta reais.” | a aposta que a cena vai conferir |
| `video-12-ideia` | Debinha | “Vinte quilômetros a pé num passeio da escola, sério?” | a objeção que a cena vai conferir |
| `video-13-ideia` | Dedé | “O meu plano começa em dez, então sai sempre mais barato.” | a aposta que a cena vai conferir |
| `video-14-ideia` | Debinha | “O robô anda oito e sobe seis, então o baú fica a catorze.” | a aposta que a cena vai conferir |
| `video-14-ideia-1` | Zappy | “E se só o lado de baixo dobrar, a reta dobra também?” | propor o caso de fronteira |
| `video-15-ideia` | Dedé | “Lado três vezes maior, então três latas de tinta resolvem.” | a aposta que a cena vai conferir |
| `video-16-ideia` | Debinha | “É só somar seis e oito: compro catorze metros de fio.” | o plano de quem resolve |
| `video-16-conferir` | Zappy | “E como saber qual lado é a hipotenusa sem medir nada?” | fazer a pergunta de quem assiste |
| `video-17-ideia` | Dedé | “Cada lado dá um triângulo, então são sete de cento e oitenta.” | registrar a aposta |
| `video-18-ideia` | Zappy | “Catorze de vinte e sete passa da metade, então a hipótese venceu?” | tentar o engano comum |
| `video-18-ideia-1` | Debinha | “As bases são iguais, então aposto que as duas têm o mesmo ar.” | mostrar a estratégia 1 (a aposta da Debinha) |
| `video-19-ideia` | Zappy | “E se cada bola fosse de uma cor diferente?” | propor o caso de fronteira |
| `video-19-ideia-1` | Dedé | “Vou listar todas as filas, uma por uma, sem pular nenhuma.” | mostrar a estratégia 1 (o plano do Dedé) |
| `video-20-ideia` | Debinha | “São dois anos, então o nono tem metade da chance na primeira.” | registrar a aposta |
| `video-21-ideia` | Dedé | “Sem perguntar para ela, ninguém garante nada.” | registrar a objeção |
| `video-21-ideia-1` | Zappy | “Os três nomes testados deram vôlei, isso não conta como prova?” | tentar o engano comum |
| `video-22-ideia` | Debinha | “É só jogar bastante, uma hora eu chego lá.” | registrar a aposta |
| `video-23-ideia` | Zappy | “Menos quinze vezes menos quinze também não dá duzentos e vinte e cinco?” | propor o caso de fronteira |
| `video-23-aplicar` | Dedé | “É perto, então o lado deve ser uns dezessete.” | a aposta do Dedé |
| `video-24-ideia` | Debinha | “Cento e dez dividido por dois: cinquenta e cinco cada motor.” | registrar a aposta |
| `video-25-ideia` | Dedé | “Fácil: a mediana é o número do meio da lista, então é trinta.” | registrar a aposta |
| `video-25-aplicar` | Zappy | “E se o vinte tivesse virado cinco, em vez de cinquenta?” | propor o caso de fronteira |
| `video-26-ideia` | Dedé | “Tirando os oito e dividindo por dois, você vendeu dezesseis.” | registrar a aposta |
| `video-27-ideia` | Dedé | “Quarenta e dois mais trinta: setenta e dois votos, fechou.” | registrar a aposta |
| `video-28-ideia` | Debinha | “Dezenove dividido por três: uns seis reais cada coisa.” | registrar o chute |
| `video-29-ideia` | Dedé | “Eu desfaço na ordem do poder: primeiro divido por quatro.” | registrar o plano |
| `video-30-ideia` | Debinha | “Vou pondo e trocando até todas as linhas darem certo.” | registrar o plano |
| `video-30-aplicar` | Zappy | “E se só o noventa crescesse, o atalho ainda funcionava?” | propor o caso de fronteira |
| `video-31-ideia` | Zappy | “E se um canto do polígono apontar para dentro?” | propor o caso de fronteira |
| `video-31-aplicar` | Debinha | “Não vou traçar tudo de novo: eu parto do hexágono.” | o plano da Debinha |
| `video-33-ideia` | Dedé | “Moleza: é só fazer mil trezentos e cinquenta menos dois.” | registrar a aposta |
| `video-35-ideia` | Dedé | “Aposto que o canteiro comprido gasta menos cerca, porque é fininho.” | registrar a aposta |
| `video-35-aplicar` | Zappy | “Mas por que parar no seis, se ainda sobra linha para testar?” | fazer a pergunta de quem assiste |
| `video-36-ideia` | Zappy | “E se a vizinha da esquerda também estiver vazia?” | propor o caso de fronteira |
| `video-37-ideia` | Zappy | “E se o mapa fosse quadrado, tipo treze por treze?” | propor o caso de fronteira |
| `video-38-aplicar` | Debinha | “Vírgula três, três, três: então sobram trinta e três parafusos.” | a aposta da Debinha |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem a Helena e o Dedé e a Debinha na versão Arquiteto (13 e 14 anos), de frente, com rig completo. Como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md), são versões adolescentes reconhecíveis, em situações de investigação e comparação de estratégias: a identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena (uniforme do 9º ano, roupa de treino, roupa de casa); o cabelo e os óculos nunca mudam.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo | todas | existe |
| `debinha-arquiteto` | Debinha | Cardigã rosa sobre blusa creme, jeans e tênis claro (o figurino Arquiteto do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 29, 31, 32, 33, 34, 35, 37, 38 | existe |
| `debinha-arquiteto-escola` | Debinha | Uniforme do 9º ano: camiseta branca da escola com gola rosa e o escudo amarelo, o cardigã rosa aberto por cima, jeans, tênis claro e a bolsa transversal rosa | 1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 22, 23, 25, 26, 27, 28, 30, 32, 35, 36, 37 | **falta** |
| `debinha-arquiteto-esporte` | Debinha | Camiseta de time rosa com o número 10 branco, short esportivo azul-marinho, meia branca e tênis claro; o cabelo preso num rabo baixo, com a franja de sempre | 3, 7, 8, 10, 16, 21, 25 | **falta** |
| `dede-arquiteto` | Dedé | Moletom azul-marinho com capuz, jeans e tênis vermelho (o figurino Arquiteto do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 29, 31, 32, 33, 34, 35, 37, 38 | existe |
| `dede-arquiteto-escola` | Dedé | Uniforme do 9º ano: camiseta branca da escola com gola e punhos azul-marinho e o escudo amarelo, o moletom azul-marinho amarrado na cintura, jeans, tênis vermelho e mochila de uma alça | 1, 4, 5, 6, 7, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 22, 23, 25, 26, 27, 28, 30, 32, 35, 36, 37 | **falta** |
| `dede-arquiteto-esporte` | Dedé | Camiseta de time azul-marinho com o número 7 vermelho, bermuda esportiva preta, meião branco e tênis vermelho | 3, 7, 8, 10, 16, 21, 25 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (13), Dedé (170), Debinha (177) | sim | rig atual |
| `apontar-e` | Debinha (3) | sim | rig atual |
| `apontar-d` | Helena (36), Dedé (12), Debinha (10) | sim | rig atual |
| `apresentar` | Helena (169), Dedé (7), Debinha (6) | sim | rig atual |
| `escuta` | Helena (221) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (77), Debinha (71) | **falta** | mão no queixo ou caneta encostada no queixo, olhar para o objeto |
| `surpresa` | Dedé (7), Debinha (7) | parcial | sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás |
| `sentado` | Dedé (37), Debinha (34) | **falta** | sentado na banqueta da bancada, na cadeira da escrivaninha, na carteira, na cama ou na arquibancada |
| `agachado` | Dedé (1), Debinha (4) | **falta** | de cócoras diante do objeto, com o joelho da frente apoiado |
| `falando` | Dedé (19), Debinha (14) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (16) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (18) | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que as outras faixas pedem, desenhadas no corpo de 13 e 14 anos, com amplitude menor. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Arquiteto pede vista de costas.

## Cenários

Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição. Base azul e superfícies claras, com magenta e violeta como acentos de trabalho, como pede a linguagem Laboratório de ideias. Os ambientes da escola (sala do 9º ano, quadra, laboratório, grêmio) podem sair de um mesmo kit; os quartos do Dedé e da Debinha são os de 14 anos.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `sala-do-gremio` | 1-conferir, 2-ideia-1, 4-ideia, 5-ideia, 6-ideia-1, 9-ideia, 10-ideia, 11-ideia, 13-ideia-1, 15-ideia, 16-ideia-1, 17-ideia-1, 19-ideia, 20-ideia, 22-ideia-1, 23-aplicar, 26-ideia, 28-aplicar, 30-ideia, 30-aplicar, 32-ideia, 36-ideia | Sala do grêmio estudantil: mesa comprida, quadro branco, cartazes de eventos e da eleição na parede, armário de jogos e uma TV; a vista de cima da mesa |
| `laboratorio-maker` | 1-ideia, 4-conferir, 6-ideia, 7-ideia, 10-conferir, 12-conferir, 14-conferir, 18-ideia, 19-conferir, 21-conferir, 24-ideia, 26-aplicar, 29-aplicar, 31-ideia, 31-aplicar, 38-ideia, 38-aplicar | A bancada de projeto do Laboratório de ideias: mesa comprida clara, banquetas, o quadro de investigação na parede com três áreas fixas (Problema, Hipótese, Teste), painel de cortiça, impressora 3D e caixas de peças; a vista de cima da bancada |
| `sala-de-aula-9-ano` | 1-ideia-1, 2-ideia, 4-ideia-1, 5-conferir, 7-ideia-1, 12-ideia-1, 15-conferir, 18-ideia-1, 20-ideia-1, 25-aplicar, 27-ideia, 35-aplicar, 36-aplicar, 37-aplicar | Sala do 9º ano de frente: carteiras individuais, quadro branco, projetor no teto, mural com o calendário de provas e a janela; a vista de cima de uma carteira |
| `quarto-do-dede-arquiteto` | 3-ideia, 5-ideia-1, 11-ideia-1, 14-ideia, 14-ideia-1, 15-ideia-1, 17-ideia, 22-ideia, 23-ideia, 29-ideia, 33-aplicar, 37-ideia | Quarto do Dedé aos 14 anos: escrivaninha com notebook, segundo monitor e headset, pôster de banda e de jogo na parede, cama com edredom azul-marinho, um skate encostado e uma prateleira de livros |
| `quarto-da-debinha-arquiteto` | 3-ideia-1, 8-conferir, 9-ideia-1, 13-ideia, 19-ideia-1, 20-conferir, 22-conferir, 24-aplicar, 34-ideia | Quarto da Debinha aos 14 anos: escrivaninha com notebook, mesa digitalizadora e luminária, quadro de cortiça com fotos, ingressos e anotações, cama com almofadas rosa e um violão no suporte |
| `horta-comunitaria` | 2-conferir, 6-conferir, 8-ideia-1, 9-conferir, 11-conferir, 17-conferir, 18-conferir, 35-ideia | Horta comunitária do bairro, com canteiros de madeira, placas quadradas de grama de um metro empilhadas, rolos de cerca baixa e uma prancheta presa num poste; a vista de cima de um canteiro vazio |
| `quadra-da-escola` | 3-conferir, 7-conferir, 8-ideia, 10-ideia-1, 16-ideia, 21-ideia, 21-ideia-1, 25-ideia | Quadra coberta da escola com o placar eletrônico na parede, as traves, a tabela de basquete e a arquibancada de três degraus |
| `cozinha-de-casa` | 13-conferir, 32-aplicar, 33-ideia | Cozinha clara de casa com bancada, fogão, geladeira com ímãs e a mesa de quatro lugares; a vista de cima da bancada |
| `cantina-da-escola` | 28-ideia | Cantina da escola com balcão, a tabela de preços na parede (suco, pão de queijo, salgado), a máquina de cartão e duas mesas altas; a vista de frente do balcão com a bandeja |
| `centro-de-visitantes-do-parque` | 12-ideia | Centro de visitantes de um parque estadual, na viagem de formatura do 9º ano: balcão de madeira, mochilas da turma no chão e um painel grande com o mapa das trilhas, a escala no canto e uma régua presa por um cordão; a vista de frente do mapa |
| `feira-de-ciencias-9-ano` | 27-aplicar | Feira de ciências no ginásio da escola: bancadas com cartazes dos trabalhos, maquetes com sensores e motores, um painel de votação e o quadro de investigação num cavalete; a vista de frente do painel |
| `garagem-da-banda` | 34-aplicar | Garagem usada para o ensaio da banda: bateria, dois amplificadores, um teclado, o relógio de parede grande e um quadro branco pequeno com a ordem das músicas |
| `trilha-do-parque-estadual` | 16-conferir | Trilha de um parque estadual: árvores altas, placas de madeira, um mirante e uma tirolesa com a plataforma de saída mais alta que a de chegada; a vista lateral da tirolesa, com o cabo inteiro à mostra |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. A pergunta final do clipe é a previsão que o jogo pede antes de começar. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/` (`k*` são os brinquedos do Construtor; `n*`, os do Inventor; `q*`, os do Arquiteto). Nunca mostrar botões, teclado, registro preenchido, dicas, a revisão do colega ou o resultado.

| Aula | Componente | Plano (cartão) | Previsão do jogo | O caso parado na tela |
| --- | --- | --- | --- | --- |
| 1 | `k1-casas.tsx` | Maior na centena · Depois a dezena · Ler o número | Com 0, 5 e 9, em que casa o zero vai ficar no maior número? | três casas vazias e os cartões 5, 0 e 9 fora delas, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 2 | `k1-fracoes.tsx` | Usar a metade · Terço do resto · Contar o que sobra | Vão sobrar mais ou menos que um quarto da barra? | a barra de trinta peças do jogo inteira, sem nenhum corte, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 3 | `k1-ciclo.tsx` | Achar o bloco · Pular blocos · Ver a sobra | A posição 38 cai no começo, no meio ou no fim de um bloco? | a fila do jogo com estrela, círculo e quadrado e a posição trinta e oito coberta ao longe, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 4 | `k2-tabela.tsx` | Todos os pares · Tirar o proibido · Contar | 3 símbolos, 4 molduras e um par proibido. Há mais de 10 pares permitidos? | a tabela do jogo vazia, com três símbolos, quatro molduras e o cadeado no coração com o losango, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 5 | `k3-caixas.tsx` | Pior caso: 4 em cada · Mais uma · Contar | Com 2 caixas, garantir 5 numa pede 10 peças, 5 em cada? | as duas caixas vazias e o montinho de dez peças, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 6 | `n1-sinais.tsx` | Toques de A · Toques de B · O primeiro encontro | 18 s e 24 s: voltam a tocar juntos antes de 1 minuto? | as duas trilhas do jogo, de zero a noventa e seis segundos, sem nenhum toque marcado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 7 | `n1-restos.tsx` | Grupos de 4 · Ver a sobra · Registrar | 19 peças em grupos de 4: vão sobrar mais de 2 peças? | as dezenove peças soltas do jogo, sem nenhuma bandeja cheia, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 8 | `n1-paridade.tsx` | Juntar dois · Juntar o terceiro · Concluir | Dá para escolher três números ímpares que somem um número par? | os três cartões de números ímpares do jogo, cada um com as suas bolinhas, separados, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 9 | `n1-barras.tsx` | Tirar a diferença · Repartir · Achar o maior | Soma 27, diferença 11. O maior passa da metade de 27? | as duas barras do jogo, com o pedaço de onze na barra do maior e a chave de vinte e sete, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 10 | `q1-candidatos.tsx` | Testar os pares · Voltar ao enunciado · Só um par? | Quantos pares somam 8 e têm diferença 6? | a tabela dos pares que somam oito, sem nenhuma diferença testada, e o gráfico vazio com a linha tracejada, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 11 | `k3-porcento.tsx` | Aumentar 30% · Nova base · Tirar 25% | Aumenta 30% e depois diminui 25%. Volta a 400? | a barra do jogo inteira, cem por cento igual a quatrocentos, sem nenhuma coluna nova, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 12 | `k3-escala.tsx` | Medir no mapa · Cada cm vale 2500 · Passar a metros | 3 cm no mapa, em 1 : 2500: na rua dá mais ou menos que 100 m? | o mapa do jogo com o segmento e a régua guardada, sem nenhuma medida, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 13 | `q1-regras.tsx` | Avançar x · Achar o empate · Pela regra | f começa em 3 e g em 7. A saída de f vai alcançar a de g? | a tabela do jogo só com a coluna x igual a zero, f três e g sete, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 14 | `n2-malha.tsx` | Andar até B · Os dois lados · A reta AB | A reta AB é menor que 20 + 15? | a malha do jogo com A na origem e B marcado, o ponto ainda em A, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 15 | `q1-semelhanca.tsx` | Ligar os lados · Cobrir com cópias · Área do maior | O lado dobra. Quantas cópias do menor cobrem o maior? | os dois triângulos do jogo, o menor e o maior girado, sem nenhum lado ligado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 16 | `q1-pitagoras.tsx` | Achar a hipotenusa · Tirar os quadrados · O outro lado | O outro lado vai dar mais ou menos que 17 − 8 = 9? | o retângulo do jogo com o lado e a diagonal marcados e o outro lado com um ponto de interrogação, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 17 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | Quantos triângulos saem de um canto do decágono? | o decágono do jogo com o canto amarelo e nenhuma diagonal, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 18 | `n2-piramide.tsx` | O prisma · Encher com a pirâmide · O volume | A pirâmide cabe quantas vezes no prisma de mesma base e altura? | a base do prisma do jogo, sete por seis, ao lado da pirâmide oca, com o cartão do plano: a aposta fica com quem assiste |
| 19 | `q2-separadores.tsx` | Pôr os separadores · Listar todas · Contar sem listar | 2 objetos iguais em 3 caixas. Quantas distribuições? | a fila do jogo com quatro posições vazias e os dois separadores na bandeja, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 20 | `n2-urna.tsx` | A 1ª retirada · A 2ª retirada · As duas | Sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida? | a urna do jogo com três peças A e quatro B, nenhuma fora, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 21 | `k3-pistas.tsx` | Ler a regra · Olhar o cartão · Concluir | A regra fala de todo círculo. Ela diz algo dos triângulos? | a placa “Todo círculo é liso” e o cartão virado com o contorno de círculo, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 22 | `n3-invariante.tsx` | Jogar · Olhar o histórico · Concluir | Começando em 11, com +2 e −2, dá para chegar a 6? | o monte de onze peças do jogo e a bandeira do seis, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 23 | `q2-raiz.tsx` | Montar 144 · Ler o lado · Raiz principal | Um quadrado com 144 quadradinhos. O lado tem 72? | a malha vazia do jogo com um quadradinho no canto e o alvo 144, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 24 | `k4-codigo.tsx` | Tirar o 4 · Repartir · Conferir | Duas peças e mais 4 somam 18. Cada peça vale mais que 4? | a balança do jogo com as duas peças e os quatro cubinhos de um lado e dezoito do outro, sem nenhum cubinho tirado, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 25 | `k3-mediana.tsx` | Pôr em ordem · Achar a do meio | Com 14, 2 e 5, a média e a mediana vão dar o mesmo número? | as três barras do jogo fora de ordem, catorze, dois e cinco, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 26 | `n1-barras.tsx` | Tirar a diferença · Repartir · Achar o maior | Soma 23 e diferença 5. O menor fica abaixo de 10? | as duas barras do jogo, com o pedaço de cinco a mais e o vinte e três na chave, sem nenhum corte, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 27 | `k4-aros.tsx` | Os dois juntos · Só A e só B · Todos | Quem usa pelo menos um: dá 34 + 27 = 61? | os dois aros vazios do jogo, A e B, com trinta e quatro, vinte e sete e oito ao lado e o cartão do plano: a aposta fica com quem assiste |
| 28 | `q2-sistema.tsx` | Tirar a 2ª da 1ª · Achar o inteiro · Achar o reduzido | Tirando a 2ª barra da 1ª, o que sobra? | as duas barras do jogo, vinte e oito e dezessete, inteiras, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 29 | `n3-maquina.tsx` | Desfazer o último · Desfazer o primeiro · Conferir | Para achar a entrada, você desfaz primeiro qual passo? | a máquina do jogo com as duas caixas, vezes três e menos sete, a saída trinta e dois e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 30 | `n3-magico.tsx` | Somar todos · Repartir em 3 · Completar | Os números vão de 5 a 13. A soma de cada linha passa de 30? | a grade do jogo com as casas dadas e as peças soltas ao lado, sem nenhum total, com o cartão do plano: a aposta fica com quem assiste |
| 31 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | A soma dos ângulos do polígono de 14 lados passa de 2000°? | o polígono de catorze lados com o canto amarelo, sem diagonais, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 32 | `k4-guardar.tsx` | Encher caixas · Ver a sobra · Contar caixas | 45 ÷ 6 tem quociente 7. O número de caixas é o quociente? | as quarenta e cinco peças no montinho, as nove caixas vazias e o cartão do plano ao lado: a aposta fica com quem assiste |
| 33 | `k5-unidade.tsx` | Tudo em gramas · Completar até o limite · Quanto falta | A caixa aguenta 7 kg e já tem 6280 g. Ainda cabe mais de meio quilo? | a balança com o ponteiro antes da linha vermelha e o cartão do plano ao lado: a aposta fica com quem assiste |
| 34 | `k5-tempo.tsx` | Até as 14h · O que passa das 14h | O treino passa das 14h por mais, por menos ou por exatamente 2 horas? | a linha do tempo do treino com a linha das catorze horas apagada e o cartão do plano ao lado: a aposta fica com quem assiste |
| 35 | `k5-retangulos.tsx` | Listar todos · Medir o contorno · Escolher o menor | Quantos retângulos diferentes cabem na lista de 18, contando o 1 × 18? | os dezoito quadradinhos, o controle de linhas e a lista com o um por dezoito, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 36 | `k4-trocas.tsx` | Trocar quando falta · Tirar por ordem · Conferir somando | 6004 − 2738 dá menos de 3000, entre 3000 e 3500 ou mais de 3500? | o quadro de ordens com seis mil e quatro e a conta armada embaixo, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 37 | `k4-produtos.tsx` | Cortar os lados · Quatro áreas · Somar | 32 × 14 passa de 450? | o retângulo de trinta e dois por catorze com a malha, sem cortes, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 38 | `k5-divisao.tsx` | Grupos grandes · Grupos menores · O que sobra | 2130 ÷ 7: quantos algarismos tem o número de grupos? | o estoque de dois mil cento e trinta com os botões de cem, dez e um grupo de sete, e o cartão do plano ao lado: a aposta fica com quem assiste |

## Objetos e diagramas

Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, a parte contada também ganha o número, a hipótese derrubada também é riscada). A notação que a fala explica (como 8 × 100 + 6 × 10 + 1 ou 1 : 5000) aparece embaixo do objeto, com o nome de cada parte.

- **Aula 1**: `abertura-do-curso`, `robo-da-equipe`, `carta-de-numero`, `quadro-de-investigacao`, `casa-tracejada`, `numeral-grande`, `notacao-100a-10b-c`, `lista-de-ordens`, `solucao-em-linhas`, `cartao-do-plano`, `casas-e-cartoes`, `rifa`.
- **Aula 2**: `cronograma-do-treino`, `barra-de-tempo`, `linha-de-corte`, `quadro-de-investigacao`, `numeral-grande`, `notacao-fracao-da-fracao`, `planilha-da-verba`, `barra-de-dinheiro`, `solucao-em-linhas`, `cartao-do-plano`, `barra-do-jogo`, `bandeja-de-mudas`, `muda-de-alface`, `barra-de-quadradinhos`.
- **Aula 3**: `notebook`, `chefao-do-jogo`, `quadro-de-investigacao`, `fila-de-golpes`, `notacao-4q-r`, `numeral-grande`, `playlist`, `contagem-de-tres-em-tres`, `notacao-3q-r`, `solucao-em-linhas`, `cartao-do-plano`, `fila-do-jogo`, `ficha-de-treino`, `fila-de-exercicios`.
- **Aula 4**: `camiseta-da-formatura`, `arvore-de-escolhas`, `quadro-de-investigacao`, `notacao-a-b-c`, `numeral-grande`, `cardapio-da-feira`, `tabela-de-pares`, `casos-em-linhas`, `solucao-em-linhas`, `cartao-do-plano`, `tabela-do-jogo`, `escala-do-plantao`.
- **Aula 5**: `caixa-de-pulseiras`, `pulseira`, `quadro-de-investigacao`, `colunas-de-cores`, `numeral-grande`, `notebook`, `bau-de-gemas`, `gema`, `grafico-da-simulacao`, `solucao-em-linhas`, `cartao-do-plano`, `caixas-do-jogo`, `montinho-de-pecas`, `cartaz-do-torneio`, `colunas-de-turmas`.
- **Aula 6**: `placa-de-luzes`, `luz-vermelha`, `luz-azul`, `quadro-de-investigacao`, `linha-do-tempo`, `numeral-grande`, `calendario-de-campanhas`, `lista-de-multiplos`, `arvore-de-fatores`, `solucao-em-linhas`, `cartao-do-plano`, `trilhas-do-jogo`, `canteiro`, `regador`.
- **Aula 7**: `caixa-de-parafusos`, `kit-de-robotica`, `quadro-de-investigacao`, `numeral-grande`, `cartao-de-numero`, `maquina-de-conta`, `folha-de-contas`, `solucao-em-linhas`, `cartao-do-plano`, `pecas-do-jogo`, `placar-eletronico`, `colete`.
- **Aula 8**: `placar-eletronico`, `bolinhas-em-pares`, `quadro-de-investigacao`, `numeral-grande`, `canteiro`, `placa-de-grama`, `solucao-em-linhas`, `cartao-do-plano`, `cartoes-do-jogo`, `caderno`.
- **Aula 9**: `urna`, `barra-de-votos`, `quadro-de-investigacao`, `numeral-grande`, `ingresso`, `tabela-de-tentativas`, `solucao-em-linhas`, `cartao-do-plano`, `barras-do-jogo`, `cesta-de-alimentos`, `barra-de-cestas`.
- **Aula 10**: `camisetas`, `quadro-de-investigacao`, `equacao`, `numeral-grande`, `placar-eletronico`, `solucao-em-linhas`, `cartao-do-plano`, `tabela-do-jogo`, `grafico-do-jogo`, `caixa-de-pecas`, `nota-fiscal`, `barra-de-preco`.
- **Aula 11**: `tv`, `cartaz-do-festival`, `barra-de-cem-por-cento`, `coluna-de-dez-por-cento`, `solucao-em-linhas`, `quadro-de-investigacao`, `notebook`, `camiseta-do-canal`, `folha-de-contas`, `fator`, `cartao-do-plano`, `barra-do-jogo`, `lousa-de-giz`, `caixa-de-verduras`.
- **Aula 12**: `mapa-da-trilha`, `regua`, `solucao-em-linhas`, `equacao`, `perfil-da-trilha`, `mapa-grande`, `folheto`, `cartao-do-plano`, `mapa-do-jogo`, `planta-da-escola`, `seta-de-ida-e-volta`.
- **Aula 13**: `notebook`, `cartao-do-plano-de-celular`, `quadro-de-investigacao`, `tabela-deitada`, `grafico`, `equacao`, `quadro-branco`, `solucao-em-linhas`, `tabela-de-semanas`, `cartao-do-plano`, `tabela-do-jogo`, `celular`, `aplicativo-de-transporte`.
- **Aula 14**: `notebook`, `malha`, `par-ordenado`, `solucao-em-linhas`, `quadrado-sobre-o-lado`, `folha-de-contas`, `cartao-do-plano`, `malha-do-jogo`, `maquete-da-rampa`.
- **Aula 15**: `logotipo`, `banner`, `lata-de-tinta`, `solucao-em-linhas`, `copias-do-triangulo`, `notebook`, `adesivo-do-canal`, `folha-de-contas`, `fator`, `cartao-do-plano`, `triangulos-do-jogo`, `mural`, `foto-do-time`, `moldura`, `copias-do-quadrado`.
- **Aula 16**: `poste`, `varal-de-luzes`, `solucao-em-linhas`, `quadrado-sobre-o-lado`, `copias-do-triangulo`, `tv`, `caderno`, `regua`, `folha-de-contas`, `cartao-do-plano`, `retangulo-do-jogo`, `tirolesa`, `cabo`.
- **Aula 17**: `notebook`, `arena-de-sete-lados`, `quadro-de-investigacao`, `retangulo-de-teste`, `diagonal`, `triangulo-pintado`, `notacao`, `painel-de-mosaico`, `peca-de-seis-lados`, `solucao-em-linhas`, `cartao-do-plano`, `decagono-do-jogo`, `canteiro-de-cinco-lados`, `tabua-da-borda`, `prancheta`.
- **Aula 18**: `impressora-3d`, `trofeu-em-piramide`, `cubinho`, `caixa-de-camadas`, `piramide-de-degraus`, `quadro-de-investigacao`, `notacao`, `folheto-da-viagem`, `barraca-em-piramide`, `caixa-transparente`, `solucao-em-linhas`, `cartao-do-plano`, `prisma-do-jogo`, `piramide-oca`, `composteira-em-piramide`, `celular`.
- **Aula 19**: `bola-de-volei`, `caixa-com-nome`, `separador`, `fila-de-objetos`, `quadro-de-investigacao`, `notacao`, `camiseta-da-formatura`, `mala`, `solucao-em-linhas`, `cartao-do-plano`, `fila-do-jogo`, `medalha`, `mesa-da-equipe`, `regulamento`, `tablet`.
- **Aula 20**: `saco-de-sorteio`, `papel-com-nome`, `camiseta-autografada`, `quadro-de-investigacao`, `notacao`, `ficha-com-nome`, `tabela-de-pares`, `arvore-de-possibilidades`, `solucao-em-linhas`, `cartao-do-plano`, `urna-do-jogo`, `bilhete-de-rifa`, `celular`, `urna-da-rifa`.
- **Aula 21**: `regulamento`, `quadro-de-investigacao`, `seta-de-implicacao`, `notacao`, `lista-da-terca`, `solucao-em-linhas`, `cartao-do-plano`, `placa-da-regra`, `cartao-virado`, `motor`, `etiqueta-verde`, `procedimento`, `tablet`.
- **Aula 22**: `notebook`, `moeda-do-jogo`, `historico`, `quadro-de-investigacao`, `notacao`, `caixa-de-ingressos`, `ingresso`, `solucao-em-linhas`, `cartao-do-plano`, `monte-do-jogo`, `bandeira-do-alvo`, `tabuleiro`, `peao`, `caderno`.
- **Aula 23**: `notebook`, `quadro-de-investigacao`, `malha-quadriculada`, `numeral-grande`, `notacao-algebrica`, `placa-de-borracha`, `quadro-branco`, `solucao-em-linhas`, `cartao-do-plano`, `malha-do-jogo`.
- **Aula 24**: `balanca-de-pratos`, `motor-de-robo`, `sensor`, `quadro-de-investigacao`, `notacao-algebrica`, `numeral-grande`, `notebook`, `cadeado-de-simbolos`, `solucao-em-linhas`, `cartao-do-plano`, `balanca-do-jogo`.
- **Aula 25**: `placar-eletronico`, `quadro-de-investigacao`, `barra-de-medida`, `numeral-grande`, `notacao-algebrica`, `quadro-branco`, `solucao-em-linhas`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 26**: `bloco-de-rifas`, `quadro-de-investigacao`, `barra-de-medida`, `chave-de-total`, `notacao-algebrica`, `numeral-grande`, `braco-de-robo`, `tabela-de-tentativas`, `solucao-em-linhas`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 27**: `quadro-branco`, `quadro-de-investigacao`, `aro-desenhado`, `bolinha-de-pessoa`, `notacao-algebrica`, `numeral-grande`, `painel-de-votacao`, `conta-armada`, `solucao-em-linhas`, `cartao-do-plano`, `aros-do-jogo`.
- **Aula 28**: `bandeja`, `copo-de-suco`, `pao-de-queijo`, `quadro-de-investigacao`, `notacao-algebrica`, `numeral-grande`, `camiseta-da-turma`, `bone`, `tabela-de-pares`, `solucao-em-linhas`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 29**: `notebook`, `quadro-de-investigacao`, `maquina-de-passos`, `notacao-algebrica`, `numeral-grande`, `caixa-de-presente`, `microcontrolador`, `solucao-em-linhas`, `cartao-do-plano`, `maquina-do-jogo`.
- **Aula 30**: `grade-tres-por-tres`, `cartao-de-numero`, `quadro-de-investigacao`, `notacao-algebrica`, `numeral-grande`, `solucao-em-linhas`, `cartao-do-plano`, `grade-do-jogo`.
- **Aula 31**: `robo-de-desenho`, `quadro-de-investigacao`, `solucao-em-linhas`, `poligono`, `diagonal`, `formula-com-legenda`, `tabela-de-casos`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 32**: `lista-da-excursao`, `quadro-de-investigacao`, `solucao-em-linhas`, `van`, `formula-com-legenda`, `brigadeiro`, `caixinha`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 33**: `garrafa`, `jarra-medidora`, `quadro-de-investigacao`, `solucao-em-linhas`, `formula-com-legenda`, `mochila`, `balanca-de-mala`, `conta-armada`, `reta-de-saltos`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 34**: `notebook`, `relogio-de-parede`, `quadro-de-investigacao`, `solucao-em-linhas`, `linha-do-tempo`, `formula-com-legenda`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 35**: `placa-de-grama`, `cerca`, `quadro-de-investigacao`, `solucao-em-linhas`, `formula-com-legenda`, `papel-quadriculado`, `lista-de-pares`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 36**: `caderno-do-caixa`, `quadro-de-investigacao`, `solucao-em-linhas`, `quadro-de-ordens`, `ficha`, `reta-numerica`, `conta-armada`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 37**: `notebook`, `mapa-de-blocos`, `quadro-de-investigacao`, `solucao-em-linhas`, `retangulo-em-quatro-partes`, `formula-com-legenda`, `conta-armada`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 38**: `caixa-de-parafusos`, `kit-de-robotica`, `quadro-de-investigacao`, `solucao-em-linhas`, `formula-com-legenda`, `calculadora`, `etapas-de-grupos`, `cartao-do-plano`, `cartao-do-jogo`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 26 | As duas equações se somam linha a linha: + y e − y se apagam e fica 2x = 48; ao lado, as duas barras ficam do tamanho da rosa | “Somando as duas equações, o ípsilon some: dois xis é igual a quarenta e oito. É o que as barras mostram quando o pedaço volta: duas barras do tamanho do maior.” |
| 29 | Um presente embrulhado: o papel sai primeiro, depois a tampa da caixa abre | “É como abrir um presente: o papel foi o último a entrar, então sai primeiro, e só depois abre a caixa.” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala e mesmo estado inicial: as duas estratégias, hipótese e teste), `barra` (escala fixa), `trajeto` (trechos, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando: a hipótese que falta, a casa que falta), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens, nas contas e nas comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam no Dedé e na Debinha Arquiteto (as mesmas das outras faixas, no corpo de 13 e 14 anos).
2. O quadro de investigação, o cartão do plano e a solução em linhas (três componentes só, com rótulos trocáveis), o `palco-do-jogo` com os 38 casos e os cenários mais usados (`sala-do-gremio`, `laboratorio-maker`, `sala-de-aula-9-ano`, `quarto-do-dede-arquiteto`: 65 dos 98 clipes).
3. Os figurinos de escola (`dede-arquiteto-escola`, `debinha-arquiteto-escola`) e de treino; depois os de cena.
4. Uma aula piloto inteira: a 2 (frações com um inteiro de referência), para testar a voz, as pausas de 3 s, o quadro de investigação, a comparação das duas estratégias, a notação, a previsão antes do jogo, a revisão com critério depois do Faça você a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 37.
