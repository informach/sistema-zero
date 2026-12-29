# Como acompanhar a preparação matemática em flat 2D: o acervo da produção

Curso para pais e responsáveis: 8 aulas, 24 clipes, cerca de 26 minutos de vídeo (1553 s estimados pela fala, com as 37 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (situação real, ideia, demonstração e aplicação), com a família dos cursos para pais. O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md); o alinhamento com o Guia de Perfis e com as provas, em [ALINHAMENTO.md](ALINHAMENTO.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-08.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 24 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json`, este README e os lotes de voz a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência do curso: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, vozes, fala sem algarismo e sem citação, as duas práticas (resposta fora do vídeo e do apoio, alternativas sem pista pelo tamanho), manifestos e o ALINHAMENTO |
| `ALINHAMENTO.md` | Cada aula com o Guia de Perfis (Explorador para a Debinha, Inventor para o Dedé, comum e Realizador para quem assiste), o que o curso prepara o adulto para fazer e as provas citadas, conferidas nos regulamentos |
| `REVIEW.md` | O review pedagógico: o que estava errado, o que mudou e as decisões |
| `../vozes/zappy-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt`, `../vozes/dede-videos.elevenlabs.txt` | As falas do Zappy, da Debinha e do Dedé nos vídeos, cada uma na voz de quem fala, uma por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`pais_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/pais_video/__init__.py) (`m1.py` aulas 1 a 4, `m2.py` aulas 5 a 8). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a da Debinha ou do Dedé, cada um com a própria voz. O gerador monta a fala, o Na tela, os roteiros (`../apoiar-a-preparacao-matematica-NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos; o `praticas-adultos/gerar.ts` põe as duas práticas do Faça você (`praticas-adultos/pais.txt`). Para mudar uma frase, uma cena ou uma prática:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/pais_video/mN.py
#    ou a prática em docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/pais.txt
$env:PYTHONIOENCODING = "utf-8"
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa pais
python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/cenas.json
bun docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts apoiar-a-preparacao-matematica
python docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa pais --check
```

O `--faixa pais` regera só este curso (curso-editorial, roteiros, falas e manifestos), roda o `praticas-adultos/gerar.ts`, atualiza a linha dos pais no `catalogo-cursos.json` e formata os JSON. Não toca nas faixas das crianças, no curso dos professores, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`.

## Como cada aula funciona

- **Clipe 1 (`video-N-ideia`)**: uma situação real aqui de casa (a pilha de problemas no sábado, a ajuda que resolve pelo filho, o aplicativo que copia, o rótulo de desatenção, o plano de uma hora por dia, a comparação com o colega, a prova longa na véspera, a nota da primeira fase), a pergunta com pausa para quem assiste pensar no que faria, e a ideia da aula numa frase curta, com um desenho que volta nas outras aulas (as três etiquetas, a escada de ajudas, as quatro gavetas, o caderno de três colunas). Termina passando a vez: uma pergunta sobre a casa de quem assiste.
- **Clipe 2 (`video-N-caso`)**: a demonstração com um problema de verdade da idade do filho, autoral, no estilo das provas (a Debinha, 8 anos, 3º ano: OBMEP Mirim 1 e Canguru P; o Dedé, 12 anos, 7º ano: OBMEP nível 1 e Canguru B). A criança tenta; quem assiste decide, na pausa, o que faria; a Helena mostra o que fez e o que aconteceu, sem dar a conta pela criança. Quem assiste não precisa saber resolver: a cena ensina a pergunta, não a resposta.
- **Clipe 3 (`video-N-aplicar`)**: o que fazer nesta semana, concreto e possível numa semana corrida, com a pausa final para quem assiste decidir quando e como. Depois, o Faça você: dois casos de outras famílias, com hipótese, apoio e resposta conferida pelo servidor; o vídeo nunca diz a resposta deles.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Entre os clipes, `[long pause]`, com uns 3 s para o corte. Quem assiste pode parar o player quando quiser; a fala não pede isso.
- **Professora e mãe**: a Helena conduz todos os clipes, com o figurino `helena-casa` nas cenas da família e `helena-aula` na abertura do curso. Nos planos `detalhe` e `comparacao`, só a voz conduz.
- **A família**: o Júlio é o pai e atua sem fala (as ideias dele são as que muitas famílias têm: a pilha de problemas, a conta dita, a desatenção, a prova longa na véspera, mais horas de estudo; nenhuma é ridicularizada). A Debinha (8 anos, versão criança do acervo) e o Dedé (12 anos, versão Inventor) vivem as cenas e, uma vez por aula, um deles diz uma frase curta com a própria voz: o que sente, quer ou planeja, nunca a resposta. A frase não acontece no clipe do Zappy, na abertura do curso nem na pausa, e a Helena não a repete.
- **Zappy**: para adultos, ele aparece raramente, em 2 dos 24 clipes: na abertura do curso e numa objeção da aula 3 (“Então é só proibir o celular?”). Na página, ele acompanha o Faça você. Ele nunca dá a resposta, nunca diz se algo está certo, nunca se mexe nem fala na pausa e nunca fica perto do resultado. Arte oficial, sem redesenho.
- **Texto na cena**: rótulos de até seis palavras, a 56 px ou mais (as etiquetas, os cartões, os degraus, as gavetas, as colunas do caderno, as fichas das provas), numerais grandes nos problemas e nas contas da criança. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um enunciado, um registro ou uma conta está sendo lido.

## Onde o Zappy, a Debinha e o Dedé falam

Cada frase é dita com a voz de quem fala. A Helena grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala (`../vozes/zappy-videos.elevenlabs.txt`, `../vozes/debinha-videos.elevenlabs.txt` e `../vozes/dede-videos.elevenlabs.txt`). Depois da fala do Zappy, a Helena responde pelo nome; a fala da Debinha ou do Dedé ela não repete nem conta. A voz da Debinha é de criança de 8 anos; a do Dedé, de um menino de 12. Ouvir um teste antes de gravar o curso: se soar como adulto imitando criança, a frase volta para a narração da Helena.

| Clipe | Quem | A fala | Função |
| --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “E se eu não souber resolver os problemas deles?” | fazer a pergunta de quem assiste |
| `video-1-caso` | Debinha | “Esse eu não sei fazer, mãe.” | o que ela sente |
| `video-2-ideia` | Dedé | “Pai, fala logo a conta, que eu tenho jogo às oito.” | o atalho que ele pede |
| `video-3-ideia` | Zappy | “Então é só proibir o celular?” | levantar a objeção |
| `video-3-caso` | Debinha | “Deixa eu trocar tudo de novo!” | o que ela quer fazer |
| `video-4-ideia` | Dedé | “Foi falta de atenção, mãe, eu sabia fazer tudo.” | o rótulo que ele dá ao erro |
| `video-5-ideia` | Debinha | “Hoje não dá, mãe, tem aniversário da vovó!” | o motivo do dia |
| `video-6-ideia` | Dedé | “Eu sou ruim nisso, o Lucas fez em cinco minutos.” | o que ele sente |
| `video-7-caso` | Dedé | “Vou fazer a segunda até o fim, nem que demore.” | o plano dele |
| `video-8-ideia` | Debinha | “O Dedé perdeu? Mas ele estudou tanto!” | o que ela entende do resultado |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) tem a Helena, o Júlio, a Debinha criança e o Dedé Inventor, de frente, com rig, e o Zappy na arte oficial. A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho e tênis vermelho no Dedé, rosa na Debinha, azul-marinho na camiseta do Júlio). O figurino é uma camada do rig e muda pela função da cena.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `debinha-crianca` | Debinha | Vestido rosa de gola clara com legging (o figurino do acervo, versão criança) | 1, 3, 5, 8 | existe |
| `debinha-pijama` | Debinha | Pijama rosa de manga comprida, com a mesma gola clara | 1 | **falta** |
| `dede-inventor` | Dedé | Camisa vermelha aberta sobre camiseta azul-marinho e tênis vermelho (o figurino do acervo, versão Inventor) | 2, 3, 4, 6, 7, 8 | existe |
| `dede-pijama` | Dedé | Camiseta azul-marinho larga e bermuda de pijama, tênis trocado por chinelo | 1 | **falta** |
| `helena-aula` | Helena | Como professora: casaco leve ocre com forro coral, blusa creme, calça verde-petróleo, pingente dourado e sapatilha caramelo | 1 | existe |
| `helena-casa` | Helena | Em casa: blusa creme de manga dobrada, calça verde-petróleo, pingente dourado e chinelo caramelo (sem o casaco) | 1, 2, 3, 4, 5, 6, 7, 8 | **falta** |
| `julio-casa` | Júlio | Em casa: camiseta azul-marinho, calça cáqui e chinelo (sem a sobrecamisa cinza de professor) | 1, 2, 4, 5, 7, 8 | **falta** |

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Helena (3), Júlio (7), Debinha (6), Dedé (13) | sim | rig atual |
| `apontar-d` | Helena (6), Júlio (6) | sim | rig atual |
| `apresentar` | Helena (42) | sim | rig atual |
| `escuta` | Helena (46) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Helena (8), Júlio (6), Debinha (3), Dedé (7) | **falta** | mão no queixo ou lápis encostado no queixo, olhar para a folha |
| `surpresa` | Debinha (1) | parcial | sobrancelhas altas, boca `O` pequena, cabeça um pouco para trás |
| `comemorar` | Dedé (3) | **falta** | na Debinha, um pulinho curto; no Dedé (12 anos), um punho fechado discreto e um sorriso; nos adultos, um aceno de cabeça |
| `sentado` | Helena (15), Júlio (2), Debinha (7), Dedé (20) | **falta** | sentado à mesa da cozinha, no sofá, na cama ou na escrivaninha, com a folha à frente |
| `olhos-fechados` | Debinha (1) | **falta** | olhos fechados, cabeça baixa, mão no rosto (a Debinha chorando na aula 1, sem exagero) |
| `falando` | Debinha (4), Dedé (4) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (2) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (2) | sim | arte oficial do Zappy, com os controles do projeto oficial |

Expressões usadas pela Helena: `curiosa`, `atencao`, `duvida`, `satisfeita`. Nenhum clipe pede vista de costas.

## Cenários

Fundos claros, áreas de cor controladas, a casa de uma família comum (nada de casa de revista), com a mesa da cozinha como lugar de estudo. O objeto da ação se diferencia do cenário pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `mesa-da-cozinha` | 1-caso, 2-ideia, 2-caso, 4-ideia, 4-caso, 5-caso, 6-caso, 7-caso, 8-caso | A mesa da cozinha onde se estuda: caderno, lápis, folhas de rascunho, copo de água, relógio de parede e um cronômetro de cozinha; a vista de cima da mesa para os registros |
| `quadro-da-helena` | 1-aplicar, 2-aplicar, 3-aplicar, 4-aplicar, 5-aplicar, 6-aplicar, 7-aplicar, 8-aplicar | O fundo claro do curso com a mesa da cozinha ao fundo, desfocada: a Helena de frente, falando com quem assiste, com espaço para os cartões, o caderno e o calendário da semana |
| `sala-da-familia` | 1-ideia, 3-caso, 5-ideia, 7-ideia, 8-ideia | A sala da casa da família (na aula 1, o clipe começa no fundo claro do curso, para a abertura): sofá, mesa de jantar com cadernos, estante baixa, geladeira visível pela porta da cozinha, janela com luz de fim de tarde |
| `quarto-do-dede` | 3-ideia, 6-ideia | O quarto do Dedé: cama, escrivaninha com o celular e a mochila da escola, porta aberta para o corredor |

## Objetos e diagramas

Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (a conta azul do colar também tem um losango, o cartão que não serve também ganha um X discreto, a gaveta aberta também muda de forma). Os desenhos que voltam entre as aulas são os mesmos componentes: as três etiquetas (aulas 1 e 3), a escada de ajudas (aula 2), as quatro gavetas (aulas 4 e 8), o caderno de três colunas (aulas 5, 6 e 8) e o calendário da semana.

- **Aula 1**: `abertura-do-curso`, `bilhete-da-escola`, `pilha-de-problemas`, `relogio-de-cozinha`, `tres-etiquetas`, `folha-do-problema`, `fila-de-bonequinhos`, `tres-cartoes`, `caderno-tres-linhas`, `provas-antigas`, `calendario-da-semana`.
- **Aula 2**: `caderno-do-dede`, `balao-de-pergunta`, `escada-de-ajudas`, `folha-do-problema`, `rascunho-do-dede`, `barras-do-preco`, `bloco-de-perguntas`.
- **Aula 3**: `celular-do-dede`, `duas-telas`, `tablet`, `balanca-no-tablet`, `cartao-da-aposta`, `folha-em-branco`, `icones-de-recursos`, `quatro-passos`.
- **Aula 4**: `folha-do-simulado`, `carimbo-desatencao`, `quatro-gavetas`, `folha-do-problema`, `lista-do-dede`, `folha-com-erro`, `duas-folhas`.
- **Aula 5**: `cartaz-da-rotina`, `cartaz-curto`, `colar`, `caderno-tres-colunas`, `calendario-da-semana`.
- **Aula 6**: `mochila`, `relogio-de-parede`, `dois-cadernos`, `folha-do-problema`, `barra-da-mesada`, `caderno-do-dede`, `balao-do-pedido`.
- **Aula 7**: `pilha-de-problemas`, `cronometro`, `tres-cartoes`, `fichas-das-provas`, `folha-do-ensaio`, `bilhete-da-escola`, `vespera`.
- **Aula 8**: `celular-com-a-nota`, `vagas-da-escola`, `prova-em-quadradinhos`, `folha-de-solucoes`, `quatro-gavetas`, `prova-corrigida`, `caderno-tres-colunas`, `percurso-do-curso`.

## Mecanismos e transições

`aparecer`, `contorno`, `contar` (cada item acende quando o número é falado), `mover` (origem e chegada visíveis), `separar-juntar` (as barras do preço, a barra da mesada, os grupos de erros), `comparar` (lado a lado, mesma escala), `trajeto` (pulos de três no colar, a volta para a questão marcada), `troca-estado`, `lugar-vazio` (pulsando: a etiqueta, o degrau, a gaveta ou o dia que quem assiste escolhe). Transições: `iris` só na saída da abertura; corte nas demais. Câmera parada nas leituras de enunciado, nas contas e nos registros; sem zoom contínuo.

## Ordem sugerida de produção

1. Os figurinos de casa (`helena-casa`, `julio-casa`, os pijamas da aula 1) e as poses que faltam (`escuta`, `pensar`, `sentado`), nas quatro pessoas da família.
2. Os componentes que voltam (as três etiquetas, a escada, as quatro gavetas, o caderno de três colunas, o calendário da semana) e os três cenários mais usados.
3. Uma aula piloto inteira: a 2 (perguntas que ajudam sem entregar a resposta), para testar a voz, as pausas de 3 s, a troca da voz do Dedé, a demonstração com o problema e o tempo dos gestos antes das outras 7.
4. A aula 1, com a abertura do curso e a fala do Zappy.
