# Matemática do Visionário em flat 2D: o acervo da produção

Curso **Matemática para pensar longe** (Visionário, 15 a 17 anos, Ensino Médio): 42 aulas, 107 clipes, cerca de 179 minutos de vídeo (10748 s estimados pela fala, com as 224 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Laboratório de ideias. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-42.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 107 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json` e este README a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, comparação, plano do jogo, quadro de fronteira, prova em linhas, Zappy, Rever, respostas, vocabulário, acervo, aposentadorias e o jogo dos manifestos igual ao do core |
| `ALINHAMENTO.md` | Cada aula com as habilidades da BNCC do Ensino Médio, o alcance e o que prepara para a OBMEP (nível 3) e o Canguru (níveis J e S) |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`visionario_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/__init__.py) (`m1.py` aulas 1 a 5, `m2.py` aulas 6 a 10, `m3.py` aulas 11 a 15, `m4.py` aulas 16 a 19, `m5.py` aulas 20 a 23, `m6.py` aulas 24 a 29, `m7.py` aulas 30 a 35, `m8.py` aulas 36 a 42). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy, com a voz dele. Os figurinos e os cenários têm a descrição na própria fonte (`FIGURINOS`, `CENARIOS`), e cada aula guarda também o `rever` dos dois momentos do jogo. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos. Para mudar uma frase ou uma cena:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/mN.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/checar.py --sem-core   # a fonte contra o jogo
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/rever_no_core.py       # o "No vídeo:" no core
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa visionario
python docs/aulas-interativas/visionario/matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/visionario/matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/visionario/matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa visionario --check
```

O `--faixa visionario` regera só o Visionário (curso-editorial, roteiros, falas e manifestos), roda o `faca-voce-visionario.ts`, atualiza a linha do Visionário no `catalogo-cursos.json` e formata os JSON. Não toca nas outras faixas, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`. Se a frase mudada é citada no Rever do jogo, o `checar.py` acusa: troque o `rever` da aula na fonte e rode o `rever_no_core.py`, que leva o texto para `packages/core/src/activity-games/explorador/rever-do-visionario.ts`. O Realizador parte dos protótipos (`AULAS_VISIONARIO_BASE`) e não muda com isso. O jogo de cada aula (o caso próprio do Visionário) está em `packages/core/src/activity-games/explorador/wv1-casos.ts` a `wv8-casos.ts`.

## Como cada clipe funciona

- **Clipe 1 (`video-N-ideia`)**: uma situação de quem tem 15 a 17 anos, com o Dedé ou a Debinha (o jogo que o Dedé publica no Estúdio, o simulado do Enem, o treino da OBMEP, a feira de ciências, a robótica, o grêmio, o primeiro trabalho, a viagem de formatura), uma conjectura que nasce de casos, a notação com o significado de cada símbolo e uma prova curta ou uma generalização justificada, com o domínio dito. É a ideia do momento 1 do Faça você, num caso diferente do dele.
- **Clipe 2 (`video-N-ideia-1` nas aulas 1 a 23, `video-N-aplicar` nas 24 a 42)**: a ideia do momento 2, com dois métodos que partem do mesmo estado inicial (o do Dedé e o da Debinha, alternando quem tem o que generaliza), comparados pelo que cada um torna visível, pelo alcance e pelas condições em que vale. No fim, o **plano** do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo, e o caso do momento 1 no visual do jogo, parado na previsão que o jogo pede logo depois. O vídeo nunca mostra a resposta do Faça você nem a da previsão.
- **Quadro de fronteira**: antes do jogo, algum clipe põe uma afirmação geral à prova: um caso que só confirma, o caso que a derruba e a condição que a salva. É o mesmo gesto do passo do Visionário no jogo, que depois do acerto pede tocar o caso que testa de verdade e escolher a condição.
- **Clipe 3 (`video-N-conferir`, aulas 1 a 23, depois do Faça você)**: "Prova ou contraexemplo". O argumento do Dedé ou da Debinha, escrito em linhas, conclui que algo vale sempre usando uma condição que não vale sempre; quem assiste procura o caso que derruba a conclusão na pausa, a Helena explica sem julgar, nomeia a condição e o domínio, e o clipe termina num pedido para enunciar a condição ou completar a prova em voz alta. A pergunta encerra a aula e fica na tela durante a pausa. Nas aulas 24 a 42, o Faça você fecha a aula.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Na geração do ElevenLabs a tag marca o lugar; o silêncio de 3 s é ajustado na montagem. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **Professora**: Helena em todos os clipes, com o figurino `helena-aula`. Entra no começo, sai do quadro nos planos `detalhe`, `superior` e `comparacao` (só a voz conduz) e volta no convite final.
- **Dedé e Debinha**: na versão Visionário, atuam na cena e, em 31 clipes (no máximo um por aula; tabela abaixo), dizem uma frase curta de adolescente de 15 a 17 anos com a própria voz, de até catorze palavras: uma aposta, uma objeção ou um plano, nunca a resposta. Nunca falam no clipe em que o Zappy fala, na abertura do curso nem na pausa, e a Helena não repete nem conta o que eles disseram. No resto do tempo, quando a Helena conta o que um deles pensou, ele reage com pose e expressão contidas (e, no engano, um balão de pensamento com a conta). A discordância é respeitosa e o humor vem da situação; ninguém é ridicularizado por errar.
- **Zappy**: entra só quando a cena precisa dele, em 17 dos 107 clipes (no máximo uma vez por aula; tabela abaixo), como parceiro de teste ou contraponto, com humor breve. A fala dele é uma frase curta na voz dele: a Helena grava o clipe inteiro com a frase, e a montagem troca pela tomada do Zappy (`../vozes/zappy-videos.elevenlabs.txt`). Ele nunca dá a resposta, nunca diz se algo está certo, nunca se mexe nem fala na pausa e nunca fica perto do resultado. Arte oficial, sem redesenho. Na página, ele acompanha o Faça você.
- **Vozes na montagem**: a Helena grava o clipe inteiro, com as frases do Zappy, do Dedé e da Debinha, para dar o tempo; no Estúdio, `dialogos` troca só aquele trecho pela tomada de quem fala, e só a boca de quem fala se mexe. As vozes nunca se sobrepõem. Ouvir um teste da voz do Dedé e da Debinha antes de gravar o curso: se soar como adulto imitando adolescente, a frase volta para a narração da Helena.
- **Texto na cena**: numerais grandes (56 px ou mais), etiquetas de medida, a notação que a fala explica, as linhas numeradas da prova e as linhas do cartão do plano e do quadro de fronteira, de até seis palavras. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um número, uma conta ou uma tabela está sendo lida.

## O quadro de fronteira e a prova em linhas

A bancada de projeto do Laboratório de ideias vira dois componentes. O **quadro de fronteira** tem três áreas fixas, sempre na mesma ordem e posição, com os rótulos **Afirmação**, **Casos** e **Condição**: a afirmação geral entra na primeira área, os casos testados vão para a segunda (o que só confirma ganha um tique, o que derruba a afirmação ganha um contorno e a afirmação é riscada, nunca apagada), e a condição que a salva ocupa a terceira, pulsando vazia durante a pausa. Aparece em 42 clipes: 1-ideia, 2-ideia, 3-ideia, 4-ideia, 5-ideia, 6-ideia-1, 7-ideia, 8-ideia-1, 9-ideia-1, 10-ideia, 11-ideia, 12-ideia, 13-ideia, 14-ideia, 15-ideia, 16-ideia, 17-ideia-1, 18-ideia, 19-ideia, 20-ideia, 21-ideia, 22-ideia, 23-ideia, 24-ideia, 25-ideia, 26-ideia, 27-ideia, 28-ideia, 29-ideia, 30-ideia, 31-ideia, 32-ideia, 33-ideia, 34-ideia, 35-ideia, 36-ideia, 37-ideia, 38-ideia, 39-ideia, 40-ideia, 41-aplicar, 42-ideia. A **prova em linhas** é um quadro branco com linhas numeradas, escritas uma de cada vez; a linha que usa uma condição sem dizer ganha contorno, e a correção entra ao lado, sem apagar a original. Aparece em 24 clipes: 1-conferir, 2-conferir, 3-conferir, 4-conferir, 5-conferir, 6-conferir, 7-conferir, 8-conferir, 9-conferir, 10-conferir, 11-conferir, 12-conferir, 13-conferir, 14-conferir, 15-conferir, 16-conferir, 17-conferir, 18-conferir, 19-conferir, 20-conferir, 21-conferir, 22-conferir, 23-ideia, 23-conferir. Nos planos de comparação, os dois métodos ocupam metades fixas do quadro, com a mesma escala e o mesmo estado inicial, e só o lado em discussão se mexe.

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` e `../vozes/debinha-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala do Dedé ou da Debinha ela não repete nem conta.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “Pensar longe é testar até o caso que ninguém testou?” | apresentar o parceiro de teste |
| `video-1-conferir` | Dedé | “Quero a cédula com o maior número par: vou de ordem decrescente.” | a aposta do Dedé |
| `video-2-conferir` | Debinha | “Perde e ganha a mesma porcentagem: aposto que fica elas por elas.” | a aposta da Debinha |
| `video-3-ideia-1` | Zappy | “Resto zero, então é o quadro zero?” | tentar o engano comum |
| `video-3-conferir` | Dedé | “Quero prever o dia dos próximos aniversários sem abrir o calendário.” | o plano do Dedé |
| `video-4-ideia` | Zappy | “Então a área no mapa também multiplica por cinco mil?” | tentar o engano comum |
| `video-4-conferir` | Debinha | “Isso é óbvio: o dobro de quilômetros, o dobro do preço.” | a aposta da Debinha |
| `video-5-conferir` | Dedé | “Se vale para dois números, tenho certeza que vale para três.” | a aposta do Dedé |
| `video-7-ideia-1` | Zappy | “Não empatou até o dia sete, então nunca vai empatar?” | tentar o engano comum |
| `video-7-conferir` | Debinha | “Comecei bem na frente do Dedé: aposto que fico na frente sempre.” | a aposta da Debinha |
| `video-8-conferir` | Dedé | “Zera em dois e em três, então já sei a fórmula da curva.” | a aposta do Dedé |
| `video-10-ideia` | Zappy | “Vale até cinco camadas, então vale para cem também?” | tentar o engano comum |
| `video-10-conferir` | Dedé | “Meu chute para essa soma: n ao quadrado mais n mais um.” | o chute do Dedé |
| `video-11-conferir` | Dedé | “Já sei: é a mesma conta das sessões, com fila e separadores.” | o plano do Dedé |
| `video-12-conferir` | Debinha | “Etapa por etapa, multiplico as opções e pronto, sem caso especial.” | o plano da Debinha |
| `video-13-ideia` | Zappy | “E se a meta fosse uma camiseta só, de qualquer tamanho?” | propor o caso de fronteira |
| `video-13-conferir` | Dedé | “Meu palpite: com seis números de um a onze, dois sempre somam doze.” | a aposta do Dedé |
| `video-14-conferir` | Debinha | “Qualquer polígono regular serve: é só ir juntando peças em volta.” | a aposta da Debinha |
| `video-15-ideia-1` | Zappy | “E se eu triplicar só a base, a área vira nove vezes?” | tentar o engano comum |
| `video-15-conferir` | Dedé | “Dobrei o perímetro e a área quadruplicou: vale para qualquer retângulo.” | a aposta do Dedé |
| `video-16-ideia` | Dedé | “Aposto em vinte e cinco menos sete: dezoito metros de mastro.” | a aposta do Dedé |
| `video-17-ideia` | Zappy | “E se o destino ficar para o sul, com y negativo?” | propor o caso de fronteira |
| `video-17-conferir` | Debinha | “Quero a caixa de som à mesma distância das três tendas.” | o que a Debinha quer |
| `video-18-ideia` | Zappy | “E se a ponta da pirâmide ficar torta, fora do meio da base?” | propor o caso de fronteira |
| `video-18-conferir` | Dedé | “Meu plano: dobrar a largura do pote e levar o dobro de pipoca.” | o plano do Dedé |
| `video-19-ideia` | Debinha | “Duvido que a menor seja tão íngreme: a maior sobe muito mais.” | a aposta da Debinha |
| `video-20-ideia` | Debinha | “Ou você acerta alguma, ou nenhuma: aposto em meio a meio.” | a aposta da Debinha |
| `video-21-ideia` | Zappy | “E se nenhum projeto da feira usar eletricidade?” | propor o caso de fronteira |
| `video-21-conferir` | Debinha | “Dedé, sem a carteirinha, seu livro não sai hoje.” | a aposta da Debinha |
| `video-22-ideia` | Zappy | “E se uma recarga desse três créditos?” | propor o caso de fronteira |
| `video-22-conferir` | Dedé | “A área não muda, então repito esse passo quantas vezes eu quiser.” | o plano do Dedé |
| `video-23-conferir` | Debinha | “Soma de dois ímpares sempre dá múltiplo de quatro, prova pronta.” | a aposta da Debinha |
| `video-25-ideia` | Dedé | “É só pegar o número do plano: t igual a quarenta.” | a aposta do Dedé |
| `video-26-ideia` | Zappy | “E se a pirâmide tombar de lado, o volume muda?” | propor o caso de fronteira |
| `video-27-ideia` | Debinha | “Duzentos dividido por dois: aposto em cem gramas por bateria.” | a aposta da Debinha |
| `video-28-ideia` | Zappy | “E se fossem quatro corridas, qual seria o tempo do meio?” | propor o caso de fronteira |
| `video-29-ideia` | Debinha | “Divido ao meio: cinquenta e cinco rifas para cada turno.” | o plano da Debinha |
| `video-30-ideia` | Dedé | “Vinte e oito mais vinte e dois: cinquenta estudantes no total.” | a conta do Dedé |
| `video-30-aplicar` | Zappy | “E se todo mundo que acertou estatística também acertou geometria?” | propor o caso de fronteira |
| `video-31-ideia` | Debinha | “Vou testando pares de preços até servir nas duas notas.” | o plano da Debinha |
| `video-33-ideia` | Zappy | “Cada bola escolhe uma caixa: não são três elevado a cinco jeitos?” | tentar o engano comum |
| `video-34-aplicar` | Dedé | “Na calculadora dá doze vírgula dois e pouco: fico com o doze.” | mostrar a estratégia 1 |
| `video-36-ideia` | Dedé | “Fácil: ponho em ordem pelos números, e o maior é o mais pesado.” | a aposta do Dedé |
| `video-38-ideia` | Dedé | “Melhorou, então parei: esse dois por oito é o melhor canteiro.” | a aposta do Dedé |
| `video-40-ideia` | Zappy | “E se eu multiplicar só dezena com dezena e unidade com unidade?” | tentar o engano comum |
| `video-41-ideia` | Zappy | “E se o total fosse negativo, o resto também ficaria negativo?” | propor o caso de fronteira |
| `video-41-aplicar` | Debinha | “Dedé, sua formatura do técnico vai cair em que dia da semana?” | o que a Debinha quer saber |
| `video-42-ideia` | Dedé | “Dez minutos tentando e nenhuma grade fecha: deve ter um jeito melhor.” | o que o Dedé sente |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) já tem a Helena e o Dedé e a Debinha na versão Visionário (15 a 17 anos), de frente, com rig completo, e o Zappy na arte oficial. Como manda a [identidade dos personagens](../../../../aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md), são adolescentes mais velhos, reconhecíveis, com postura e contexto adequados à autonomia do perfil: a identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul e tênis vermelho no Dedé, rosa na Debinha). O figurino é uma camada do rig e muda pela idade, pelo sexo e pela função da cena (jaqueta e blazer, uniforme do Ensino Médio, roupa de trabalho ou de treino); o cabelo e os óculos nunca mudam.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `helena-aula` | Helena | Blusa transpassada em tom de amora com pingente dourado, calça grafite e sapatilha caramelo | todas | existe |
| `debinha-visionario` | Debinha | Blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco (o figurino Visionário do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 27, 28, 30, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42 | existe |
| `debinha-visionario-escola` | Debinha | Uniforme do Ensino Médio: camiseta cinza-mescla da escola com gola rosa e o escudo, o blazer rosa-antigo aberto por cima, calça azul-marinho, tênis branco e a bolsa transversal rosa | 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 33, 35, 37, 39, 41, 42 | **falta** |
| `dede-visionario` | Dedé | Jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho (o figurino Visionário do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42 | existe |
| `dede-visionario-escola` | Dedé | Uniforme do Ensino Médio: camiseta cinza-mescla da escola com gola azul-marinho e o escudo, a jaqueta verde-oliva aberta por cima, calça escura, tênis vermelho e mochila de duas alças | 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 33, 35, 37, 39, 41, 42 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (1), Dedé (171), Debinha (187) | sim | rig atual |
| `apontar-e` | Dedé (3), Debinha (8) | sim | rig atual |
| `apontar-d` | Helena (52), Dedé (22), Debinha (24) | sim | rig atual |
| `apresentar` | Helena (214), Dedé (4), Debinha (6) | sim | rig atual |
| `escuta` | Helena (271) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Dedé (109), Debinha (108) | **falta** | mão no queixo ou caneta encostada no queixo, olhar para o objeto |
| `contar-dedos` | Dedé (4), Debinha (2) | **falta** | 1 a 5 dedos levantados, trocados no número falado |
| `surpresa` | Dedé (5) | parcial | sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás |
| `sentado` | Dedé (48), Debinha (45) | **falta** | sentado na banqueta da bancada, na cadeira da escrivaninha, na carteira, na cama ou na arquibancada |
| `falando` | Dedé (17), Debinha (14) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (7) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `alivio` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (17) | sim | arte oficial do Zappy, com os controles do projeto oficial |

As poses que faltam são as mesmas que as outras faixas pedem, desenhadas no corpo de 15 a 17 anos, com amplitude menor. Expressões usadas pela Helena: `curiosa`, `atencao`, `descoberta` e `satisfeita`. Nenhum clipe do Visionário pede vista de costas.

## Cenários

Fundos claros, áreas de cor controladas, o objeto da ação diferente do cenário pela forma e pela posição. Base azul e superfícies claras, com magenta e violeta como acentos de trabalho, como pede a linguagem Laboratório de ideias. Os ambientes da escola (sala do Ensino Médio, laboratório, grêmio, quadra) podem sair de um mesmo kit; os quartos do Dedé e da Debinha são os de 16 anos.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `bancada-de-projeto` | 1-conferir, 4-ideia, 4-ideia-1, 5-ideia, 6-ideia-1, 7-ideia-1, 8-ideia-1, 9-ideia-1, 10-ideia, 12-conferir, 13-conferir, 14-ideia-1, 15-ideia-1, 16-conferir, 18-ideia-1, 20-conferir, 21-ideia, 23-ideia, 30-aplicar, 31-ideia, 32-aplicar, 33-ideia, 34-aplicar, 35-aplicar, 36-ideia, 38-ideia, 39-aplicar, 40-ideia, 41-ideia | A bancada de projeto do Laboratório de ideias do Ensino Médio: mesa comprida clara, banquetas altas, o quadro de fronteira na parede com três áreas fixas (Afirmação, Casos, Condição), quadro branco para a prova em linhas, notebook aberto, painel de cortiça e caixas de peças; a vista de cima da bancada |
| `sala-do-ensino-medio` | 1-ideia-1, 2-ideia-1, 3-conferir, 4-conferir, 5-conferir, 6-conferir, 7-conferir, 9-conferir, 10-ideia-1, 11-conferir, 12-ideia-1, 13-ideia-1, 15-conferir, 20-ideia, 21-conferir, 22-ideia-1, 23-conferir, 24-aplicar, 28-ideia, 30-ideia, 31-aplicar, 33-aplicar, 35-ideia, 37-ideia, 39-ideia, 41-aplicar, 42-aplicar | Sala da 2ª série do Ensino Médio de frente: carteiras individuais, quadro branco, projetor, mural com o calendário de simulados e da olimpíada e a janela; a vista de cima de uma carteira |
| `quarto-do-dede-visionario` | 1-ideia, 3-ideia-1, 6-ideia, 8-conferir, 10-conferir, 14-ideia, 17-ideia-1, 20-ideia-1, 21-ideia-1, 22-conferir, 24-ideia, 28-aplicar, 32-ideia, 37-aplicar, 38-aplicar, 42-ideia | Quarto do Dedé aos 16 anos: escrivaninha com notebook, segundo monitor, teclado mecânico e headset, um quadro branco pequeno na parede, pôster de jogo independente, prateleira com livros de programação e de física, cama com edredom azul-marinho |
| `quarto-da-debinha-visionario` | 2-ideia, 2-conferir, 3-ideia, 5-ideia-1, 7-ideia, 8-ideia, 11-ideia-1, 19-ideia-1, 22-ideia, 23-ideia-1, 27-aplicar, 34-ideia, 36-aplicar, 40-aplicar | Quarto da Debinha aos 16 anos: escrivaninha com notebook e mesa digitalizadora, luminária articulada, mural de cortiça com o cronograma de estudos, um violão no suporte, estante com livros e cama com almofadas rosa |
| `feira-de-ciencias-visionario` | 14-conferir, 15-ideia, 26-ideia, 26-aplicar | Feira de ciências do Ensino Médio no ginásio: bancadas com cartazes, um recipiente de acrílico em forma de prisma e outro em forma de pirâmide com a mesma base, um saco de areia colorida e uma balança de cozinha; a vista de frente da bancada |
| `laboratorio-de-robotica-visionario` | 25-ideia, 25-aplicar, 27-ideia | Laboratório de robótica do Ensino Médio: bancada com um drone de quatro hélices, controle e notebook, uma gaiola de rede para voos de teste com a altura marcada nas colunas, o quadro de fronteira na parede e caixas de peças; a vista de cima da bancada |
| `mural-do-gremio-visionario` | 11-ideia, 12-ideia, 13-ideia | Sala do grêmio do Ensino Médio: mural de cortiça com seis ganchos numerados para avisos, mesa comprida com cartolinas, amostras de cor de moletom e caixas de papelão etiquetadas, camisetas da turma penduradas e a janela; a vista de cima da mesa |
| `sala-do-gremio-visionario` | 29-ideia, 29-aplicar | Sala do grêmio estudantil do Ensino Médio: mesa com blocos de rifas e uma caixa de troco, o cartaz da viagem de formatura com a meta, o quadro de fronteira e um quadro branco; a vista de cima da mesa |
| `acampamento-da-formatura` | 16-ideia-1 | Acampamento da viagem de formatura do Ensino Médio: barracas, árvores altas e uma tirolesa com as duas plataformas, o cabo inteiro à mostra e a placa com as medidas; a vista lateral da tirolesa |
| `barraca-de-pipoca-do-gremio` | 18-conferir | A barraca de pipoca do grêmio na festa: a pipoqueira, potes de papel de vários tamanhos (caixas retangulares e copos redondos) numa prateleira, a placa de preços e a fila; a vista de frente da barraca |
| `escada-da-escola-visionario` | 9-ideia | A escada da escola do Ensino Médio: um lance reto de seis degraus largos, numerados de 1 a 6 com fita colorida, o corrimão de metal e a parede com o mural do grêmio; a vista lateral da escada inteira |
| `esquina-do-app-de-transporte` | 17-ideia | Esquina de um bairro de ruas em grade, a calçada e um poste com a placa da rua; em primeiro plano, a tela do celular com o mapa do app de transporte em quadras; a vista de cima do mapa |
| `estande-do-painel-solar` | 19-conferir | Feira de ciências no ginásio da escola: o estande da robótica com o painel solar num suporte triangular de alumínio, a placa do projeto e as mesas dos outros estandes; a vista lateral do suporte |
| `festa-do-gremio-no-patio` | 17-conferir | Pátio da escola na festa do grêmio: três tendas de lona, a caixa de som num tripé, bandeirinhas e o chão de cimento com as linhas da quadra; a vista de cima do pátio, como um plano cartesiano |
| `laboratorio-de-ciencias` | 18-ideia | Laboratório de ciências do Ensino Médio: bancada de granito, as formas de vela em pirâmide e em prisma, a jarra medidora com água colorida e um béquer; a vista de frente da bancada |
| `patio-da-radio-da-escola` | 16-ideia | Pátio da escola com o mastro da antena da rádio do grêmio, o cabo de aço esticado do alto do mastro até uma estaca no chão, a trena aberta no chão e a mesa de som da rádio ao fundo; a vista lateral do mastro e do cabo inteiro |
| `pista-de-skate-do-bairro` | 19-ideia | Pista de skate do bairro: duas rampas de madeira de tamanhos diferentes, a trena esticada pela subida de uma delas, o corrimão e o muro grafitado; a vista lateral das rampas |

### O palco do jogo em cada aula

O fim do clipe 2 mostra o caso do momento 1 com a cara do jogo que vem logo depois, e o cartão do plano com os passos do jogo, para o "Como no vídeo" ser reconhecível. A pergunta final do clipe é a previsão que o jogo pede antes de começar. Redesenhar em vetor, no traço da aula, a partir dos componentes em `packages/member-shell/src/components/activity-library/games/explorador/` (`k*` são os brinquedos do Construtor; `n*`, os do Inventor; `q*`, os do Arquiteto; `w*`, os do Visionário). Nunca mostrar botões, teclado, registro preenchido, dicas, a fronteira do jogo ou o resultado.

| Aula | Componente | Plano (cartão) | Previsão do jogo | O caso parado na tela |
| --- | --- | --- | --- | --- |
| 1 | `k1-casas.tsx` | Maior na centena · Depois a dezena · Ler o número | Com 0, 6 e 8, o maior número passa de 850? | três casas vazias e os cartões 6, 0 e 8 fora delas, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 2 | `k1-fracoes.tsx` | Usar a metade · Terço do resto · Contar o que sobra | Da barra inteira, use metade e depois um terço do que restou. Que fração do inteiro sobra? | a barra de 36 peças inteira, sem corte, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 3 | `k1-ciclo.tsx` | Achar o bloco · Pular blocos · Ver a sobra | O padrão repete três símbolos, sempre na mesma ordem. A posição 47 cai no começo, no meio ou no fim de um bloco? | a fila de símbolos com o bloco círculo, estrela, quadrado e a posição 47 coberta ao longe, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 4 | `k3-escala.tsx` | Medir no mapa · Cada cm vale 7500 · Passar a metros | O segmento mede menos de 6 cm no mapa. Na escala 1 : 7500, representa mais ou menos que meio quilômetro na rua? | o mapa do jogo com a escala 1 : 7500, o segmento e a régua guardada, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 5 | `n1-sinais.tsx` | Toques de A · Toques de B · O primeiro encontro | 18 s e 30 s: o primeiro encontro vem antes de 2 minutos? | as duas trilhas do jogo vazias, com os botões +18 s e +30 s, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 6 | `q1-candidatos.tsx` | Testar os pares · Voltar ao enunciado · Só um par? | Quantos pares de inteiros positivos têm soma 7 e diferença 5? Conte cada par uma vez, com o maior primeiro. | a tabela dos pares que somam sete, sem nenhuma diferença à mostra, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 7 | `q1-regras.tsx` | Avançar x · Achar o empate · Pela regra | Com f(x) = 2x + 1 e g(x) = x + 7, o valor comum das duas funções no ponto de encontro passa de 10? | a tabela do jogo só com a coluna x = 0 e o gráfico vazio, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 8 | `w1-polinomio.tsx` | Zerar o divisor · Somar as parcelas · Ler o resto | O resto de x³ + 3x + 9 por x − 2 vai passar de 20? | o polinômio do jogo, a linha da divisão e a tabela de x com x − 2 escondido, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 9 | `w1-recorrencia.tsx` | Gerar o a₃ · Gerar o a₄ · Gerar o a₅ | Cada termo é a soma dos dois anteriores. Começando com 2 e 5, o quinto termo passa de 20? | a tabela de estados do jogo com a₁ = 2 e a₂ = 5 e a máquina vazia, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 10 | `w1-inducao.tsx` | Camada nova em L · Até o lado 6 · Somar tudo | Somando os 6 primeiros ímpares, o total passa de 40? | o quadrado vazio do jogo e a bandeja com os seis cartões de ímpares, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 11 | `q2-separadores.tsx` | Pôr os separadores · Listar todas · Contar sem listar | Cada fila tem um objeto e dois separadores iguais para representar três caixas. Há mais filas distintas que caixas, menos ou o mesmo número? | a fila de três posições do jogo, vazia, com os dois separadores na bandeja e o cartão do plano ao lado: a aposta fica com quem assiste |
| 12 | `k2-tabela.tsx` | Todos os pares · Tirar o proibido · Contar | 3 símbolos, 3 molduras e 1 par proibido. Passa de 7 pares? | a tabela vazia do jogo, com a lua, a gota e o raio, três molduras e a casa do cadeado, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 13 | `k3-caixas.tsx` | Pior caso: 3 em cada · Mais uma · Contar | Com 3 caixas, bastam 4 peças para garantir 4 numa caixa? | as três caixas vazias do jogo e o montinho de peças, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 14 | `k5-diagonais.tsx` | Diagonais de um canto · Contar triângulos · 180 cada | Quantos triângulos saem de um canto do polígono de 15 lados? | o polígono de quinze lados do jogo, sem nenhuma diagonal, com o canto de cima amarelo e o cartão do plano ao lado: a aposta fica com quem assiste |
| 15 | `q1-semelhanca.tsx` | Ligar os lados · Cobrir com cópias · Área do maior | A área do menor é 30. Com o lado dobrado, a do maior passa de 100? | os dois triângulos do jogo, o menor de área trinta e o maior girado, sem nenhum lado ligado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 16 | `q1-pitagoras.tsx` | Achar a hipotenusa · Tirar os quadrados · O outro lado | Um retângulo tem um lado de 12 e diagonal de 37. O outro lado mede mais ou menos que 37 − 12 = 25? | o retângulo do jogo com o lado e a diagonal marcados e o outro lado com um ponto de interrogação, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 17 | `n2-malha.tsx` | Andar até B · Os dois lados · A reta AB | De A = (0, 0) a B = (36, 27), a distância em linha reta fica mais perto de 63 ou de 36? | a malha do jogo com A e B marcados, sem nenhum passo dado, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 18 | `n2-piramide.tsx` | O prisma · Encher com a pirâmide · O volume | Uma pirâmide tem base de 63 unidades de área e altura 2. Seu volume é maior ou menor que uma camada de 63 cubinhos unitários? | o prisma do jogo, ainda sem camadas, e a pirâmide de mesma base e altura, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 19 | `w2-trigonometria.tsx` | A hipotenusa · Oposto e hipotenusa · Simplificar | Num triângulo retângulo de catetos 32 e 24, o seno do ângulo oposto ao lado de 32 fica mais perto de 1/2 ou de 1? | o triângulo do jogo com os catetos e θ marcados e a hipotenusa com um ponto de interrogação, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 20 | `w4-tabela.tsx` | Todos os casos · Tirar sem cara · A chance | Lançando duas moedas justas de forma independente, a chance de sair pelo menos uma cara passa de 1/2? | as duas moedas do jogo com a tabela dois por dois vazia, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 21 | `k3-pistas.tsx` | Ler a regra · Olhar o cartão · Concluir | Uma regra descreve a textura de todos os triângulos. Ela determina a textura dos quadrados? | a placa “Todo triângulo é liso” e o cartão virado com o contorno de triângulo, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 22 | `n3-invariante.tsx` | Jogar · Olhar o histórico · Concluir | Começando em 10, com +2 e −2, dá para chegar a 13? | o monte de dez peças do jogo e a bandeira do treze, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 23 | `n3-invariante.tsx` | Jogar · Olhar o histórico · Concluir | De (7, 12), passando 1 de cada vez, dá para chegar a (10, 10)? | os dois montes do jogo, sete e doze, e a bandeira em dez e dez, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 24 | `w2-funcional.tsx` | Escolher x e y · Registrar o novo · Chegar a f(5) | Sabendo que f(x + y) = f(x) + f(y) e f(1) = 13, quanto vale f(5)? | a tabela do jogo com f de um igual a treze e o alvo f de cinco marcado, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 25 | `w2-reta3d.tsx` | Substituir · Achar t · Conferir no desenho | Na reta P = (t, 2t, 3t), qual é a faixa do valor de t que põe P no plano x + y + z = 42? | o desenho do jogo com a reta t vezes um, dois, três, o plano quarenta e dois e o ponto P na origem, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 26 | `n2-piramide.tsx` | O prisma · Encher com a pirâmide · O volume | Base 54 e altura 2. O volume da pirâmide fica abaixo de 54? | o prisma do jogo vazio, com a base de cinquenta e quatro cubinhos e a altura dois, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 27 | `k4-codigo.tsx` | Tirar o 8 · Repartir · Conferir | Duas peças e mais 8 somam 14. Cada peça vale mais ou menos que a metade de 14? | a balança do jogo com as duas peças e os oito cubinhos de um lado e catorze do outro, sem nenhum cubinho tirado, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 28 | `k3-mediana.tsx` | Pôr em ordem · Achar a do meio | Com 15, 4 e 11, a média fica acima ou abaixo da mediana? | as três barras do jogo fora de ordem, quinze, quatro e onze, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 29 | `n1-barras.tsx` | Tirar a diferença · Repartir · Achar o maior | Soma 33 e diferença 15. O menor dos dois é maior ou menor que a diferença? | as barras do jogo com a chave juntos trinta e três e o pedaço quinze ainda na barra do maior, e o cartão do plano ao lado: a aposta fica com quem assiste |
| 30 | `k4-aros.tsx` | Os dois juntos · Só A e só B · Todos | Dos inscritos, 47 usam A, 39 usam B e 14 usam ambos. Quem usa pelo menos um totaliza 47 + 39? | os dois aros do jogo vazios, com o cartão “14 usam A e B” fora deles e o cartão do plano ao lado: a aposta fica com quem assiste |
| 31 | `q2-sistema.tsx` | Tirar a 2ª da 1ª · Achar o inteiro · Achar o reduzido | Dois inteiros e um reduzido custam 63. Um inteiro e um reduzido custam 39. O inteiro custa mais que 21? | as duas barras do jogo, inteiras, com sessenta e três e trinta e nove e o cartão do plano ao lado: a aposta fica com quem assiste |
| 32 | `n3-maquina.tsx` | Desfazer o último · Desfazer o primeiro · Conferir | A máquina divide por 3 e depois soma 14. A entrada é maior ou menor que a saída 39? | a máquina do jogo com as caixas “÷ 3” e “+ 14”, a saída 39 e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 33 | `w3-separadores.tsx` | Pôr os separadores · Listar algumas · Contar sem listar | 4 peças iguais em 3 caixas, vazia vale. Comparado a 3⁴ = 81, dá... | a fila do jogo com seis posições vazias e os dois separadores na bandeja, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 34 | `w3-entre.tsx` | Passar de 120 · O que cabe · Os vizinhos | Antes de crescer: √120 passa de 11? | a malha do jogo com um quadradinho só e o alvo de cento e vinte quadradinhos, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 35 | `k4-guardar.tsx` | Encher caixas · Ver a sobra · Contar caixas | 50 ÷ 6 ≈ 8,3, que arredonda para 8. Bastam 8 caixas? | as caixas vazias do jogo e o montinho de cinquenta peças, com o cartão do plano ao lado: a aposta fica com quem assiste |
| 36 | `k5-unidade.tsx` | Tudo em gramas · Completar até o limite · Quanto falta | A caixa aguenta 4 kg e já tem 3235 g. Ainda cabe mais de três quartos de quilo? | a balança do jogo com o saco na caixa e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 37 | `k5-tempo.tsx` | Até as 21h · O que passa das 21h | O campeonato começa às 20h48 e dura 144 minutos sem pausa. Termina mais de duas horas depois das 21h? | a linha do tempo do campeonato com a linha das vinte e uma horas apagada e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 38 | `k5-retangulos.tsx` | Listar todos · Medir o contorno · Escolher o menor | Queremos listar todos os retângulos com 9 quadradinhos, sem sobras. O quadrado de 3 × 3 entra na lista? | a lista do jogo com o um por nove pronto e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 39 | `k4-trocas.tsx` | Trocar quando falta · Tirar por ordem · Conferir somando | Em 7050 − 2386, quantas trocas o quadro vai precisar? | o quadro de ordens do jogo com a conta armada e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 40 | `k4-produtos.tsx` | Cortar os lados · Quatro áreas · Somar | 47 × 23 passa de 1000? | o retângulo do jogo ainda sem cortes e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 41 | `k5-divisao.tsx` | Grupos grandes · Grupos menores · O que sobra | 6053 ÷ 9: o número de grupos passa de 600? | o estoque do jogo com os botões de grupos e o cartão do plano ao lado, parados: a aposta fica com quem assiste |
| 42 | `n3-magico.tsx` | Somar todos · Repartir em 3 · Completar | Distribua os números de 11 a 19 sem repetir, em três linhas de mesma soma. A soma de cada linha passa de 40? | a grade do jogo com os números dados e as peças na bandeja, e o cartão do plano ao lado, parados: a aposta fica com quem assiste |

## Objetos e diagramas

Todos faltam no acervo, menos os numerais. Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço que sai também fica cinza, a parte contada também ganha o número, a afirmação derrubada também é riscada). A notação que a fala explica (como aₙ₊₁ = aₙ + aₙ₋₁, f(x + y) ou a = bq + r com 0 ≤ r < b) aparece embaixo do objeto, com o nome de cada parte.

- **Aula 1**: `abertura-do-curso`, `jogo-de-cartas-do-dede`, `carta-de-algarismo`, `notacao-100a-10b-c`, `conta-da-troca`, `quadro-de-fronteira`, `tela-do-jogo-projetada`, `cartao-do-plano`, `casas-e-cartoes`, `cedula-da-eleicao`, `prova-em-linhas`, `numeral-grande`.
- **Aula 2**: `planilha-de-gastos`, `barra-do-pagamento`, `notacao-fracao-da-fracao`, `quadro-de-fronteira`, `caixa-da-rifa`, `conta-passo-a-passo`, `fracao-do-total`, `cartao-do-plano`, `barra-de-pecas`, `loja-online`, `etiqueta-de-preco`, `prova-em-linhas`, `notacao-1-menos-p`.
- **Aula 3**: `cronograma-de-estudos`, `calendario-do-mes`, `notacao-n-4q-r`, `quadro-de-fronteira`, `animacao-de-quatro-quadros`, `linha-do-tempo`, `conta-do-resto`, `cartao-do-plano`, `fila-de-simbolos`, `calendario-do-ano`, `prova-em-linhas`.
- **Aula 4**: `mapa-do-parque`, `regua`, `notacao-escala`, `quadrado-no-mapa`, `quadro-de-fronteira`, `dois-mapas-da-cidade`, `conversao-em-linhas`, `razao-das-escalas`, `cartao-do-plano`, `mapa-e-regua`, `app-de-transporte`, `prova-em-linhas`, `tabela-preco-distancia`.
- **Aula 5**: `leds-do-projeto`, `lista-de-multiplos`, `decomposicao-em-primos`, `quadro-de-fronteira`, `agenda-da-semana`, `cartao-do-plano`, `trilhas-dos-sinais`, `simulado-da-olimpiada`, `prova-em-linhas`.
- **Aula 6**: `notebook`, `bau-de-cristais`, `tabela-de-pares`, `notacao-sistema`, `quadro-branco`, `folha-do-treino`, `grafico-de-duas-curvas`, `quadro-de-fronteira`, `cartao-do-plano`, `tabela-do-jogo`, `sumula-da-gincana`, `prova-em-linhas`.
- **Aula 7**: `celular`, `tabela-dos-apps`, `notacao-funcoes`, `grafico-das-retas`, `quadro-de-fronteira`, `painel-do-canal`, `tabela-da-semana`, `equacao-do-dede`, `cartao-do-plano`, `tabela-do-jogo`, `planilha-da-poupanca`, `prova-em-linhas`, `reta-numerica`.
- **Aula 8**: `caderno-do-treino`, `dispositivo-de-briot-ruffini`, `notacao-divisao`, `cartao-do-resto`, `robo-da-equipe`, `metodo-do-dede`, `metodo-da-debinha`, `quadro-de-fronteira`, `cartao-do-plano`, `tabela-do-jogo`, `notebook`, `curva-da-plataforma`, `prova-em-linhas`.
- **Aula 9**: `escada-numerada`, `caminhos-da-escada`, `tabela-de-estados`, `notacao-recorrencia`, `notebook`, `tabela-da-debinha`, `letras-do-dede`, `quadro-de-fronteira`, `cartao-do-plano`, `tabela-do-jogo`, `quadro-branco`, `prova-em-linhas`, `paridade-dos-termos`.
- **Aula 10**: `painel-de-azulejos`, `lista-de-casos`, `quadro-de-fronteira`, `camada-em-l`, `notacao-inducao`, `piramide-de-latas`, `soma-emparelhada`, `prova-por-inducao`, `cartao-do-plano`, `bandeja-do-jogo`, `planilha-da-gincana`, `prova-em-linhas`.
- **Aula 11**: `mural-de-ganchos`, `aviso-do-gremio`, `tabela-de-pares`, `notacao-p-p-menos-um`, `quadro-de-fronteira`, `cronograma-de-estudos`, `lista-por-casos`, `fila-de-separadores`, `notacao-n-mais-dois`, `cartao-do-plano`, `fila-do-jogo`, `pacote-de-balas`, `prova-em-linhas`.
- **Aula 12**: `moletom-da-turma`, `tabela-de-pares`, `notacao-m-vezes-n`, `quadro-de-fronteira`, `quadro-de-monitorias`, `soma-por-linhas`, `notacao-mn-menos-k`, `cartao-do-plano`, `tabela-do-jogo`, `casas-de-algarismos`, `prova-em-linhas`, `divisao-em-casos`.
- **Aula 13**: `caixas-de-tamanho`, `camiseta-da-turma`, `notacao-k-r-menos-um`, `quadro-de-fronteira`, `lista-de-aniversarios`, `caixas-dos-meses`, `cartao-do-plano`, `caixas-do-jogo`, `cartoes-de-um-a-onze`, `prova-em-linhas`, `duplas-em-caixas`.
- **Aula 14**: `tablado-octogonal`, `diagonais-de-um-canto`, `notacao-s-de-n`, `quadro-de-fronteira`, `tablado-de-nove-lados`, `triangulo-colado`, `notacao-s-de-n-mais-um`, `cartao-do-plano`, `poligono-do-jogo`, `pecas-de-mosaico`, `prova-em-linhas`, `ponto-do-piso`.
- **Aula 15**: `projetor`, `imagem-na-parede`, `copias-da-imagem`, `notacao-k-ao-quadrado`, `quadro-de-fronteira`, `maquete-do-barco`, `vela-triangular`, `cartao-do-plano`, `triangulos-do-jogo`, `retangulos-na-malha`, `prova-em-linhas`.
- **Aula 16**: `mastro`, `cabo`, `triangulo-do-mastro`, `prova-do-quadrado`, `quadro-de-fronteira`, `tirolesa`, `triangulo-da-tirolesa`, `contas-do-dede`, `contas-da-debinha`, `cartao-do-plano`, `retangulo-do-jogo`, `barras`, `prateleira`, `esquadro`, `prova-em-linhas`.
- **Aula 17**: `celular`, `mapa-do-app`, `eixos`, `monitor`, `mapa-do-jogo`, `contas-da-debinha`, `contas-do-dede`, `quadro-de-fronteira`, `cartao-do-plano`, `malha-do-jogo`, `tendas`, `caixa-de-som`, `prova-em-linhas`.
- **Aula 18**: `formas-de-vela`, `jarra`, `formulas`, `cubo-em-tres`, `cavalieri`, `quadro-de-fronteira`, `contas-do-dede`, `contas-da-debinha`, `cartao-do-plano`, `prisma-do-jogo`, `potes`, `copos-redondos`, `prova-em-linhas`.
- **Aula 19**: `rampas`, `trena`, `triangulos-semelhantes`, `quadro-de-fronteira`, `mesa-digitalizadora`, `equilatero`, `desenho-da-debinha`, `formula-do-dede`, `cartao-do-plano`, `triangulo-do-jogo`, `painel-solar`, `suporte-triangular`, `prova-em-linhas`.
- **Aula 20**: `folha-de-respostas`, `tabela-de-casos`, `notacao`, `quadro-de-fronteira`, `dados-de-quatro-faces`, `tabela-de-pares`, `arvore-do-primeiro-dado`, `cartao-do-plano`, `moedas-do-jogo`, `planta-do-hotel`, `prova-em-linhas`.
- **Aula 21**: `regulamento`, `placa-solar`, `notacao`, `grupo-vazio`, `quadro-de-fronteira`, `jogo-do-dede`, `codigo-do-jogo`, `tabela-verdade`, `cartao-do-plano`, `placa-da-regra`, `cartao-virado`, `regra-da-biblioteca`, `prova-em-linhas`.
- **Aula 22**: `app-de-bicicletas`, `historico`, `notacao`, `quadro-de-fronteira`, `grupos-de-quimica`, `historico-do-dede`, `cartao-do-plano`, `monte-do-jogo`, `bandeira-do-alvo`, `arte-do-pinta`, `prova-em-linhas`.
- **Aula 23**: `planilha-da-viagem`, `prova-em-linhas`, `notacao`, `quadro-de-fronteira`, `predio-da-debinha`, `lista-de-andares`, `prova-do-dede`, `cartao-do-plano`, `montes-do-jogo`, `bandeira-do-alvo`, `caderno-da-olimpiada`.
- **Aula 24**: `notebook`, `tabela-de-valores`, `notacao-algebrica`, `quadro-de-fronteira`, `prova-curta`, `quadro-branco`, `cartao-do-plano`, `tabela-do-jogo`.
- **Aula 25**: `drone`, `eixos-tridimensionais`, `notacao-algebrica`, `quadro-de-fronteira`, `cartao-do-plano`, `desenho-do-jogo`.
- **Aula 26**: `prisma-de-acrilico`, `piramide-de-acrilico`, `areia-colorida`, `notacao-algebrica`, `prova-curta`, `quadro-de-fronteira`, `embalagem`, `cartao-do-plano`, `prisma-do-jogo`.
- **Aula 27**: `balanca-de-pratos`, `bateria`, `notacao-algebrica`, `quadro-de-fronteira`, `notebook`, `cadeado-de-simbolos`, `cartao-do-plano`, `balanca-do-jogo`.
- **Aula 28**: `celular`, `barra-de-medida`, `notacao-algebrica`, `quadro-de-fronteira`, `notebook`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 29**: `bloco-de-rifas`, `modelo-de-barras`, `notacao-algebrica`, `quadro-de-fronteira`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 30**: `planilha-do-gremio`, `dois-aros`, `notacao-uniao`, `quadro-de-fronteira`, `resultado-do-simulado`, `cartao-do-plano`, `aros-do-jogo`.
- **Aula 31**: `nota-do-lanche`, `barras-de-preco`, `notacao-sistema`, `quadro-de-fronteira`, `cardapio-da-cantina`, `plano-cartesiano`, `cartao-do-plano`, `barras-do-jogo`.
- **Aula 32**: `jogo-no-estudio`, `maquina-de-dois-passos`, `notacao-funcao`, `quadro-de-fronteira`, `tabela-de-tentativas`, `cartao-do-plano`, `maquina-do-jogo`.
- **Aula 33**: `caixas-da-robotica`, `fila-de-separadores`, `notacao-combinacao`, `quadro-de-fronteira`, `kits-do-gremio`, `lista-organizada`, `cartao-do-plano`, `fila-do-jogo`.
- **Aula 34**: `malha-de-azulejos`, `quadrados-vizinhos`, `notacao-raiz`, `quadro-de-fronteira`, `planta-da-horta`, `calculadora`, `cartao-do-plano`, `malha-do-jogo`.
- **Aula 35**: `planilha-da-viagem`, `vans-em-fila`, `notacao-divisao`, `quadro-de-fronteira`, `crachas-do-gremio`, `fila-de-multiplos`, `cartao-do-plano`, `caixas-do-jogo`.
- **Aula 36**: `tabela-de-massas`, `balanca-de-precisao`, `formula-com-legenda`, `quadro-de-fronteira`, `mala-de-mao`, `balanca-de-mala`, `conta-armada`, `reta-de-saltos`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 37**: `calendario-de-simulados`, `celular`, `formula-com-legenda`, `quadro-de-fronteira`, `notebook`, `linha-do-tempo`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 38**: `placas-de-grama`, `rolo-de-tela`, `lista-de-retangulos`, `formula-com-legenda`, `quadro-de-fronteira`, `notebook`, `inventario-do-jogo`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 39**: `planilha-da-formatura`, `projetor`, `quadro-de-ordens`, `formula-com-legenda`, `quadro-de-fronteira`, `caderno-de-treino`, `conta-armada`, `reta-numerica`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 40**: `painel-de-luzes`, `retangulo-de-areas`, `formula-com-legenda`, `quadro-de-fronteira`, `notebook`, `mapa-da-arquibancada`, `conta-armada`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 41**: `caixa-de-convites`, `pacotes`, `formula-com-legenda`, `prova-da-unicidade`, `calendario-de-simulados`, `estoque-de-grupos`, `quadro-de-fronteira`, `cartao-do-plano`, `cartao-do-jogo`.
- **Aula 42**: `monitor`, `grade-tres-por-tres`, `formula-com-legenda`, `quadro-de-fronteira`, `cartaz-do-desafio`, `cartao-do-plano`, `cartao-do-jogo`.

### Analogias desenhadas (2 a 3 s, mesmo traço, nada de imagem gerada)

| Aula | Desenho | Frase da fala |
| --- | --- | --- |
| 19 | A rampa pequena se amplia sobre a grande; os lados correspondentes ligados por “× k”; k · oposto / (k · hipotenusa) = oposto / hipotenusa; embaixo, “θ agudo: 0 < sen θ < 1” | “Por que o seno depende só do ângulo? Duas rampas com o mesmo teta formam triângulos semelhantes: um é o outro ampliado por um fator k. O oposto e a hipotenusa ficam os dois k vezes maiores, e a divisão não muda. Isso vale para todo ângulo agudo de um triângulo retângulo, e o seno fica entre zero e um.” |
| 33 | Embaixo da fila, “sensores 2, motores 1, peças 2”; setas de ida e de volta entre a fila e a distribuição; os 7 lugares numerados, 2 marcados | “Cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila. Então contar distribuições é escolher dois lugares para as barras entre sete.” |
| 37 | A casa da segunda-feira acende. Ao lado, um relógio: 60 no lugar do 7 e uma linha do tempo cortada na hora cheia, “antes” e “depois” | “Sábado mais dois dias: segunda-feira. No relógio é igual, com sessenta no lugar de sete. A hora cheia divide o intervalo em antes e depois dela.” |

## Mecanismos e transições

`aparecer`, `contorno` (progressivo ou pulsante), `contar` (cada item acende quando o número é falado, com o numeral grande), `mover` (origem e chegada visíveis), `copiar`, `separar-juntar` (grupos iguais, partes de um inteiro), `comparar` (lado a lado, mesma escala e mesmo estado inicial: os dois métodos, a afirmação e o caso que a derruba), `barra` (escala fixa), `trajeto` (trechos, pulos, caminhos), `troca-estado`, `lugar-vazio` (pulsando: a condição que falta, a casa que falta), `analogia`. Transições: `corte` para entrar e sair da analogia, `fusao` para passar da situação ao palco do jogo. Câmera parada nas contagens, nas contas e nas comparações; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses e os conjuntos de expressão que faltam no Dedé e na Debinha Visionário (as mesmas das outras faixas, no corpo de 15 a 17 anos).
2. O quadro de fronteira, o cartão do plano e a prova em linhas (três componentes só, com rótulos trocáveis), o `palco-do-jogo` com os 42 casos e os cenários mais usados (`bancada-de-projeto`, `sala-do-ensino-medio`, `quarto-do-dede-visionario`, `quarto-da-debinha-visionario`: 86 dos 107 clipes).
3. Os figurinos de escola (`dede-visionario-escola`, `debinha-visionario-escola`); depois os de cena.
4. Uma aula piloto inteira: a 9 (sequências definidas pelo próximo passo), para testar a voz, as pausas de 3 s, o quadro de fronteira, a comparação dos dois métodos, a notação, a previsão antes do jogo, a prova ou contraexemplo depois do Faça você, a troca das vozes do Zappy, do Dedé e da Debinha e o tempo dos gestos antes das outras 41.
