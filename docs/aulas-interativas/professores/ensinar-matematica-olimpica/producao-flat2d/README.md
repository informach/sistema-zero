# Como ensinar matemática para olimpíadas em flat 2D: o acervo da produção

Curso para professores e educadores que preparam turmas de 5 a 17 anos: 10 aulas, 30 clipes, cerca de 33 minutos de vídeo (1980 s estimados pela fala, com as 50 pausas de participação; o tempo real vem do áudio gerado). O contrato de produção é o [Storyboard para produção no EdiSVG](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md); a direção visual é a da [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html), na linguagem Entender para aplicar (situação real, ideia, demonstração e aplicação). O review pedagógico e o que mudou estão em [REVIEW.md](REVIEW.md); o alinhamento com o Guia de Perfis, a BNCC e as provas, em [ALINHAMENTO.md](ALINHAMENTO.md). Este README é escrito pelo `storyboards.py`: as tabelas saem da fonte.

| Arquivo | O que tem |
| --- | --- |
| `aula-01.storyboard.md` … `aula-10.storyboard.md` | Os clipes de cada aula, linha a linha, com a âncora literal da fala, plano, imagem, atuação, o que fica parado, a função e as pausas |
| `cenas.json` | O contrato de cena dos 30 clipes, para montar no EdiSVG (planos, eventos, poses, figurinos, pausas e o último quadro) |
| `storyboards.py` | Escreve os storyboards, o `cenas.json`, este README e os lotes de voz a partir da fonte (`--check` confere) |
| `conferir.py` | A conferência do curso: clipes, âncoras, pausas, fala = `.elevenlabs.txt` = fonte, Na tela, vozes (com o Júlio no lugar da Helena), fala sem algarismo, as duas práticas (resposta fora do vídeo e do apoio, alternativas sem pista pelo tamanho), manifestos e o ALINHAMENTO |
| `ALINHAMENTO.md` | Cada aula com a turma da cena, o Guia de Perfis (a faixa da turma e o Realizador para quem assiste), a BNCC do problema e as provas, conferidas nos regulamentos |
| `REVIEW.md` | O review pedagógico: o que estava errado, o que mudou e as decisões |
| `../vozes/*-videos.elevenlabs.txt` | As falas do Zappy, do Dedé e da Debinha nos vídeos, um lote por personagem e por versão do acervo, uma fala por bloco, na ordem dos clipes |

## A fonte: fala e folha juntas

A fala e a folha do storyboard nascem juntas, frase a frase, em [`professores_video/`](../../../../aulas-interativas-tecnico/matematica-olimpica/producao/professores_video/__init__.py) (`m1.py` aulas 1 a 5, `m2.py` aulas 6 a 10). Cada segmento `F(...)` é um trecho da fala com a direção de voz e a linha da folha; a âncora é a primeira frase do trecho (ou a indicada), por isso nunca descola da fala. `Z(...)` é a fala do Zappy e `V(...)`, a do Dedé ou da Debinha da turma, cada um com a própria voz. O gerador monta a fala, o Na tela, os roteiros (`../aulas/NN-*.roteiro.md`), o `.elevenlabs.txt` e os manifestos; o `praticas-adultos/gerar.ts` põe as duas práticas do Faça você (`praticas-adultos/professores.txt`). Para mudar uma frase, uma cena ou uma prática:

```powershell
# 1. editar o segmento em docs/aulas-interativas-tecnico/matematica-olimpica/producao/professores_video/mN.py
#    ou a prática em docs/aulas-interativas-tecnico/matematica-olimpica/producao/praticas-adultos/professores.txt
$env:PYTHONIOENCODING = "utf-8"
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa professores
python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/storyboards.py
bunx biome format --write docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/cenas.json
python docs/aulas-interativas/professores/ensinar-matematica-olimpica/producao-flat2d/conferir.py
# só conferir, sem escrever:
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa professores --check
```

O `--faixa professores` regera só este curso (curso-editorial, roteiros, falas e manifestos), roda o `praticas-adultos/gerar.ts`, atualiza a linha dos professores no `catalogo-cursos.json` e formata os JSON. Não toca nas faixas das crianças, no curso para pais, na apostila, no README do curso, no `modulos.md` nem no `fontes.md`.

## Como cada aula funciona

- **Clipe 1 (`video-N-ideia`)**: uma situação real de sala, numa turma de uma idade (a lista da prova mais difícil, a conta armada que ninguém sabe ler, o aplicativo que só brilha, o nível avançado feito com número grande, o “tente de novo”, a resposta certa com nota baixa, o acerto da sexta, a folha mais fácil, o gabarito errado, a unidade que era uma lista), a pergunta com pausa para quem assiste e a ideia da aula numa frase curta, com um desenho (os três mapas, os três passos, as seis partes, os três degraus, a escada de pistas, a rubrica de três evidências, o calendário do assunto, as camadas da tarefa, as quatro conferências, as oito partes da unidade). Termina passando a vez: uma pergunta sobre a turma de quem assiste.
- **Clipe 2 (`video-N-caso`)**: a demonstração com um problema de verdade da idade da turma, autoral ou clássico, no estilo das provas. A turma tenta e erra do jeito comum; quem assiste decide, na pausa, o que perguntaria; o Júlio mostra a pergunta que fez (nunca a conta pronta), o que a turma fez com ela e como registrou a evidência.
- **Clipe 3 (`video-N-aplicar`)**: o que fazer nesta semana com a própria turma, com a pausa final para quem assiste decidir. Depois, o Faça você: dois casos de outras turmas, com hipótese, apoio e resposta conferida pelo servidor; o vídeo nunca diz a resposta deles.
- **Pausa de participação**: cada `[short pause]` da fala é uma pausa de 3 s na edição. A imagem fica parada, o Júlio fica em `escuta` com a boca em repouso, e nada se revela antes do fim. Entre os clipes, `[long pause]`, com uns 3 s para o corte.
- **O professor**: o Júlio conduz todos os clipes, com o figurino de professor do acervo (`julio-aula`). Nos planos `detalhe` e `comparacao`, só a voz conduz. A Helena não aparece neste curso.
- **A turma**: o Dedé e a Debinha na versão da faixa da turma da aula (tabela abaixo). A turma em volta aparece em silhuetas simples, sem rosto, para que toda criança com rosto seja um dos dois. Uma vez por aula, um deles diz uma frase curta com a própria voz (o que sente, aposta ou objeta, nunca a resposta); nunca no clipe do Zappy, na abertura do curso nem na pausa, e o Júlio não a repete.
- **Zappy**: para adultos, ele aparece só na abertura do curso (1 dos 30 clipes), com a pergunta de quem nunca preparou uma turma. Na página, ele acompanha o Faça você. Ele nunca dá a resposta, nunca se mexe nem fala na pausa. Arte oficial, sem redesenho.
- **Texto na cena**: rótulos de até seis palavras, a 56 px ou mais, numerais grandes nos problemas e nas contas da turma. A fala diz tudo; nenhuma frase escrita é necessária para entender a cena. A câmera fica parada enquanto um enunciado, um registro ou uma conta está sendo lido.

## As turmas das cenas

| Aula | Faixa | Idade e ano | Provas da idade | Acervo |
| --- | --- | --- | --- | --- |
| 1 | Arquiteto | 13 e 14 anos, 8º ou 9º ano | OBMEP nível 2 e Canguru B (8º ano) ou C (9º ano) | `dede-arquiteto`, `debinha-arquiteto` |
| 2 | Construtor | 9 e 10 anos, 4º ou 5º ano | OBMEP Mirim 2 e Canguru P (4º ano) ou E (5º ano) | `dede-crianca`, `debinha-crianca` |
| 3 | Faísca | 5 e 6 anos, educação infantil e 1º ano | preparação de base: nenhuma das três provas tem nível para esta idade | `dede-crianca`, `debinha-crianca` |
| 4 | Inventor | 11 e 12 anos, 6º ou 7º ano | OBMEP nível 1 e Canguru E (6º ano) ou B (7º ano) | `dede-inventor`, `debinha-inventor` |
| 5 | Explorador | 7 e 8 anos, 3º ano | OBMEP Mirim 1 e Canguru P | `dede-crianca`, `debinha-crianca` |
| 6 | Visionário | 15 a 17 anos, Ensino Médio | OBMEP nível 3 e Canguru J (1º e 2º anos) ou S (3º ano) | `dede-visionario`, `debinha-visionario` |
| 7 | Inventor | 11 e 12 anos, 6º ou 7º ano | OBMEP nível 1 e Canguru E (6º ano) ou B (7º ano) | `dede-inventor`, `debinha-inventor` |
| 8 | Construtor | 9 e 10 anos, 4º ou 5º ano | OBMEP Mirim 2 e Canguru P (4º ano) ou E (5º ano) | `dede-crianca`, `debinha-crianca` |
| 9 | Arquiteto | 13 e 14 anos, 8º ou 9º ano | OBMEP nível 2 e Canguru B (8º ano) ou C (9º ano) | `dede-arquiteto`, `debinha-arquiteto` |
| 10 | Visionário | 15 a 17 anos, Ensino Médio | OBMEP nível 3 e Canguru J (1º e 2º anos) ou S (3º ano) | `dede-visionario`, `debinha-visionario` |

## Onde o Zappy, o Dedé e a Debinha falam

Cada frase é dita com a voz de quem fala. O Júlio grava o clipe inteiro com a frase, para dar o tempo, e a montagem troca só aquele trecho pela tomada de quem fala. Os lotes ficam em `../vozes/`, um por personagem e por versão do acervo, porque o curso passa por turmas de idades diferentes: a voz tem a idade da turma da cena (criança de 5 a 10 anos na versão criança; 11 a 12, 13 a 14 e 15 a 17 anos nas versões Inventor, Arquiteto e Visionário). Depois da fala do Zappy, o Júlio responde pelo nome; a fala do Dedé ou da Debinha ele não repete nem conta. Ouvir um teste antes de gravar: se soar como adulto imitando criança ou adolescente, a frase volta para a narração do Júlio.

| Clipe | Quem | A fala | Função | Lote |
| --- | --- | --- | --- | --- |
| `video-1-ideia` | Zappy | “E se eu nunca tiver preparado ninguém para olimpíada?” | fazer a pergunta de quem assiste | `zappy-videos.elevenlabs.txt` |
| `video-1-caso` | Dedé (Arquiteto) | “Professor, eu sou bom em geometria, mas fração eu nunca entendi.” | o rótulo que ele mesmo se dá | `dede-arquiteto-videos.elevenlabs.txt` |
| `video-2-ideia` | Debinha (criança) | “Professor, o resto é o que a gente joga fora?” | a dúvida dela | `debinha-crianca-videos.elevenlabs.txt` |
| `video-3-ideia` | Debinha (criança) | “Olha, professor, ele gira e muda de cor!” | o que ela viu | `debinha-crianca-videos.elevenlabs.txt` |
| `video-4-ideia` | Dedé (Inventor) | “Professor, o avançado é igual ao básico, só com número grande.” | a objeção dele | `dede-inventor-videos.elevenlabs.txt` |
| `video-5-ideia` | Dedé (criança) | “Tentei de novo e deu errado de novo.” | o que ele sente | `dede-crianca-videos.elevenlabs.txt` |
| `video-6-caso` | Dedé (Visionário) | “Professor, se eu mostrar dez tentativas que não dão, já vale como prova?” | a objeção dele | `dede-visionario-videos.elevenlabs.txt` |
| `video-7-ideia` | Debinha (Inventor) | “Esse é igual ao de segunda, eu já sei de cor!” | o que ela percebeu | `debinha-inventor-videos.elevenlabs.txt` |
| `video-8-ideia` | Dedé (criança) | “Professor, por que a minha folha é diferente?” | o que ele sente | `dede-crianca-videos.elevenlabs.txt` |
| `video-9-ideia` | Debinha (Arquiteto) | “Professor, a letra B e a letra D estão certas, olha.” | a objeção dela | `debinha-arquiteto-videos.elevenlabs.txt` |
| `video-10-aplicar` | Debinha (Visionário) | “Professor, minha mãe quer saber se eu vou ganhar medalha.” | a pergunta da família | `debinha-visionario-videos.elevenlabs.txt` |

## Elenco e figurino

O acervo flat 2D (`art/aulas/flat-2d/prototipos/`, projetos em `art/aulas/flat-2d/edisvg/`) tem o Júlio, o Dedé e a Debinha nas quatro versões de idade, de frente, com rig, e o Zappy na arte oficial. A identidade é o rosto, o cabelo e os óculos, mais a cor-assinatura (azul-marinho no Júlio; azul-marinho e tênis vermelho na linha do Dedé; rosa na da Debinha). Todos usam o figurino do acervo da versão.

| Figurino | Quem | Roupa | Aulas | Situação no acervo |
| --- | --- | --- | --- | --- |
| `debinha-arquiteto` | Debinha | Versão Arquiteto: cardigã rosa sobre blusa creme, jeans e tênis claro | 1, 9 | existe |
| `debinha-crianca` | Debinha | Versão criança: vestido rosa com gola clara, legging azul-marinho e sapatilha rosa | 2, 3, 5, 8 | existe |
| `debinha-inventor` | Debinha | Versão Inventor: jaqueta jeans clara sobre camiseta rosa, saia rosa-escuro com legging | 4, 7 | existe |
| `debinha-visionario` | Debinha | Versão Visionário: blazer rosa-antigo sobre blusa creme, calça azul-marinho e tênis branco | 6, 10 | existe |
| `dede-arquiteto` | Dedé | Versão Arquiteto: moletom azul-marinho com capuz, jeans e tênis vermelho | 1, 9 | existe |
| `dede-crianca` | Dedé | Versão criança: camiseta azul-marinho com estrela amarela, calça escura e tênis vermelho | 2, 3, 5, 8 | existe |
| `dede-inventor` | Dedé | Versão Inventor: camisa vermelha aberta sobre camiseta azul-marinho, jeans e tênis vermelho | 4, 7 | existe |
| `dede-visionario` | Dedé | Versão Visionário: jaqueta verde-oliva sobre camiseta azul-marinho, calça escura e tênis vermelho | 6, 10 | existe |
| `julio-aula` | Júlio | Professor: sobrecamisa cinza aberta sobre camiseta azul-marinho, calça cáqui e sapato marrom (o figurino do acervo) | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 | existe |

A turma em silhuetas (as carteiras ocupadas em volta do Dedé e da Debinha, sem rosto, no tamanho da idade da cena) **falta** no acervo: um componente de silhuetas por idade (pequena, média e adolescente), sem boca e sem olhos, em tons neutros.

## Poses, expressões e vistas

| Pose | Quem usa (vezes) | Existe? | Como fazer |
| --- | --- | --- | --- |
| `repouso` | Júlio (5), Dedé (criança) (1), Debinha (criança) (2), Dedé (Inventor) (1) | sim | rig atual |
| `apontar-e` | Júlio (8), Debinha (criança) (1) | sim | rig atual |
| `apontar-d` | Júlio (11), Dedé (criança) (2), Debinha (criança) (1) | sim | rig atual |
| `apresentar` | Júlio (47) | sim | rig atual |
| `escuta` | Júlio (67) | **falta** | a mesma da Faísca: cabeça inclinada, mãos juntas na cintura, boca `rest` |
| `pensar` | Júlio (9), Dedé (criança) (5), Debinha (criança) (4), Dedé (Inventor) (3), Debinha (Inventor) (2), Dedé (Arquiteto) (3), Debinha (Arquiteto) (2), Dedé (Visionário) (3), Debinha (Visionário) (3) | **falta** | mão no queixo ou lápis encostado no queixo, olhar para a folha |
| `contar-dedos` | Dedé (criança) (2), Debinha (criança) (1) | **falta** | a mão aberta à frente do corpo, os dedos levantando um a um (nas crianças, a previsão mostrada nos dedos) |
| `sentado` | Júlio (10), Dedé (criança) (12), Debinha (criança) (15), Dedé (Inventor) (6), Debinha (Inventor) (8), Dedé (Arquiteto) (5), Debinha (Arquiteto) (3), Dedé (Visionário) (4), Debinha (Visionário) (4) | **falta** | sentado na carteira, na mesa baixa da educação infantil ou na mesa dos professores, com a folha à frente; no Júlio, também agachado ao lado de uma carteira |
| `falando` | Dedé (criança) (2), Debinha (criança) (2), Dedé (Inventor) (1), Debinha (Inventor) (1), Dedé (Arquiteto) (1), Debinha (Arquiteto) (1), Dedé (Visionário) (1), Debinha (Visionário) (1) | sim | as dez bocas do rig articulam a frase; o corpo fica no gesto da frase, e só a boca de quem fala se mexe |
| `saudacao` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `pensando` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |
| `falando` | Zappy (1) | sim | arte oficial do Zappy, com os controles do projeto oficial |

Expressões usadas pelo Júlio: `curiosa`, `atencao`, `duvida`, `satisfeita`. Nenhum clipe pede vista de costas.

## Cenários

Fundos claros, áreas de cor controladas, uma escola comum (nada de escola de revista). O objeto da ação se diferencia do cenário pela forma e pela posição.

| Cenário | Clipes | O que precisa ter |
| --- | --- | --- |
| `sala-de-aula` | 1-ideia, 1-caso, 2-ideia, 2-caso, 4-ideia, 4-caso, 5-ideia, 5-caso, 6-ideia, 6-caso, 7-ideia, 7-caso, 8-ideia, 8-caso, 9-ideia, 10-caso | Uma sala de aula comum (na aula 1, o clipe começa no fundo claro do curso, para a abertura): quadro branco, mesa do professor, carteiras em fileiras ou em grupos, janela com luz de manhã; a turma em volta em silhuetas simples, sem rosto, e o Dedé e a Debinha na frente. A idade aparece no tamanho das carteiras e no que está no mural |
| `quadro-do-julio` | 1-aplicar, 2-aplicar, 3-aplicar, 4-aplicar, 5-aplicar, 6-aplicar, 7-aplicar, 8-aplicar, 9-aplicar, 10-aplicar | O fundo claro do curso com o quadro branco da sala ao fundo, desfocado: o Júlio de frente, falando com quem assiste, com espaço para os cartões, a folha do plano e o calendário da semana |
| `sala-da-educacao-infantil` | 3-ideia, 3-caso | A sala da Faísca: tapete colorido, mesa baixa redonda, caixas de material, quadradinhos grandes de EVA e folhas de papel para traçar; a turma em silhuetas pequenas sentada no tapete |
| `sala-dos-professores` | 9-caso, 10-ideia | A sala dos professores: mesa grande com provas e listas impressas, notebook, calendário escolar na parede e um mural com o cartaz das olimpíadas |

## Objetos e diagramas

Objetos grandes, contorno firme, números grandes; a cor nunca é a única pista (o pedaço da Ana tem um losango e o do Beto, um círculo; a casa clara do tabuleiro tem um ponto; o cartão que não serve ganha um X discreto; as letras marcam os vértices). Os desenhos que voltam entre as aulas são os mesmos componentes: o caderno de registro (aulas 1, 5, 7, 8 e 10), a escada de pistas (aulas 5 e 10), a folha do plano e o calendário da semana.

- **Aula 1**: `abertura-do-curso`, `aviso-da-coordenacao`, `lista-de-provas`, `tres-mapas`, `folha-do-diagnostico`, `duas-pizzas`, `caderno-de-registro`, `provas-antigas`, `calendario-da-semana`.
- **Aula 2**: `conta-armada`, `tres-passos`, `folha-do-problema`, `caixa-de-ovos`, `desenho-das-caixas`, `expressao-com-papeis`, `folha-do-plano`.
- **Aula 3**: `tablet-das-formas`, `seis-partes`, `quadradinhos-de-eva`, `tapetes-tracados`, `folha-dos-tapetes`, `calendario-da-semana`.
- **Aula 4**: `tres-listas`, `tres-degraus-de-nivel`, `quadro-da-lanchonete`, `tabela-de-lanches`, `prova-do-limite`, `folha-do-plano`.
- **Aula 5**: `folhas-corrigidas`, `escada-de-pistas`, `folha-do-problema`, `notas-e-moedas`, `caderno-de-registro`, `bloco-de-pistas`.
- **Aula 6**: `prova-da-segunda-fase`, `tres-evidencias`, `tabuleiro-sem-cantos`, `domino`, `folha-do-plano`.
- **Aula 7**: `quadro-dos-apertos`, `calendario-do-assunto`, `folha-do-campeonato`, `tabela-dos-jogos`, `envelope-reservado`, `caderno-de-registro`.
- **Aula 8**: `duas-folhas`, `cinco-camadas`, `figura-dos-triangulos`, `caderno-de-registro`, `ficha-do-regulamento`.
- **Aula 9**: `lista-projetada`, `quatro-conferencias`, `item-das-moedas`, `espaco-das-moedas`, `teste-no-fundo-da-sala`, `folha-do-plano`.
- **Aula 10**: `lista-de-trinta`, `oito-partes`, `folha-do-problema`, `arvore-de-escolhas`, `caderno-de-registro`, `recado-para-a-familia`, `revisao-do-plano`.

## Mecanismos e transições

`aparecer`, `contorno`, `contar` (cada item acende quando o número é falado), `mover` (origem e chegada visíveis: a pizza sobre a pizza, o tapete girado sobre o outro, o dominó pelo tabuleiro), `separar-juntar` (o caso “uma de cada” que vira dois), `comparar` (lado a lado, mesma escala), `troca-estado`, `lugar-vazio` (pulsando: o cartão, o degrau, a camada ou o dia que quem assiste escolhe). Transições: `iris` só na saída da abertura; corte nas demais. Câmera parada nas leituras de enunciado, nas contas e nos registros; sem zoom contínuo.

## Ordem sugerida de produção

1. As poses que faltam (`escuta`, `pensar`, `sentado`, `contar-dedos`) no Júlio e nas versões do Dedé e da Debinha que o curso usa, e o componente da turma em silhuetas.
2. Os componentes que voltam (o caderno de registro, a escada de pistas, a folha do plano, o calendário da semana) e os dois cenários mais usados.
3. Uma aula piloto inteira: a 5 (dar pistas graduais e diagnosticar sem adivinhar), para testar a voz do Júlio, as pausas de 3 s, a troca da voz do Dedé criança, a demonstração com o problema e o tempo dos gestos antes das outras 9.
4. A aula 1, com a abertura do curso e a fala do Zappy.
