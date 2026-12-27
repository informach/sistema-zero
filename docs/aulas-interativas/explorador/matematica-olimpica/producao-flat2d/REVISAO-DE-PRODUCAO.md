# Detetives dos números e das formas

## Revisão geral para 7 e 8 anos

A fonte das falas é `docs/aulas-interativas-tecnico/matematica-olimpica/producao/explorador_video/`. Os 79 clipes das 32 aulas passaram pela conferência de roteiro, pausas, vozes e âncoras. A conferência após a aula 32 registra 167 convites à participação. Os testes dos jogos passaram nos 24 arquivos da faixa. A validação visual e o teste de interação de cada aula aparecem abaixo conforme a produção avança.

- Removemos a leitura dos comandos de navegação. Depois de esperar a resposta, a professora confirma uma descoberta ou dá a primeira pista para jogar.
- Uma pergunta sobre o 132 agora distingue as dezenas soltas das que já entraram na centena. Para doze flores, a criança mostra três grupos de quatro com três dedos.
- Antes de gravar, comparar as instruções ao manifesto e jogar inclusive uma tentativa errada. Usar peças que a criança consiga contar, respeitar o tempo para ela pensar e reapresentar o problema se a parte começar em outro dia.
- Para remontar, rodar o gerador da aula com Python em `scripts/cursos/estudio/` e seguir a receita do estúdio com o curso `matematica-olimpica-explorador`. O identificador do vídeo isolado pode se repetir entre faixas. Conferir o curso e a fala ao selecionar a gravação.

## Como retomar a edição

O ZIP de cada aula fica em `Editaveis/matematica-olimpica-explorador`. Para editar uma entrega em outro computador, transfira o ZIP inteiro. Abra o EdAula com a pasta de mídia ao lado e mantenha os arquivos EdSVG referenciados. O repositório guarda as receitas e as artes. O áudio gravado acompanha o pacote editável.

Para alterar uma animação na fonte, use o gerador da aula em `scripts/cursos/estudio/`. Por exemplo, `python -B scripts/cursos/estudio/area_explorador.py` recria os desenhos e as três receitas da aula 11. Revise as alterações antes de montar e verifique novamente as pausas e as vozes sempre que trocar a gravação.

| Aula | Gerador | Aula | Gerador |
| --- | --- | --- | --- |
| 1 | `figurinhas_explorador.py` | 7 | `tabela_explorador.py` |
| 2 | `saltos_explorador.py` | 8 | `pesquisa_explorador.py` |
| 3 | `camadas_explorador.py` | 9 | `equilibrio_explorador.py` |
| 4 | `barras_explorador.py` | 10 | `bairro_explorador.py` |
| 5 | `regua_explorador.py` | 11 | `area_explorador.py` |
| 6 | `caminhos_explorador.py` | 12 | `matematica_trem_explorador.py` |
| 13 | `matematica_caixas_explorador.py` | 14 | `matematica_codigo_explorador.py` |
| 15 | `matematica_guardar_explorador.py` | 16 | `matematica_unidade_explorador.py` |
| 17 | `matematica_tempo_explorador.py` | 18 | `matematica_retangulos_explorador.py` |
| 19 | `matematica_milhar_explorador.py` | 20 | `matematica_reta_explorador.py` |
| 21 | `matematica_troca_explorador.py` | 22 | `matematica_fileiras_explorador.py` |
| 23 | `matematica_repartir_explorador.py` | 24 | `matematica_fracoes_explorador.py` |
| 25 | `matematica_solidos_explorador.py` | 26 | `matematica_planas_explorador.py` |
| 27 | `matematica_espelho_explorador.py` | 28 | `matematica_horas_explorador.py` |
| 29 | `matematica_medidas_explorador.py` | 30 | `matematica_chance_explorador.py` |
| 31 | `matematica_sucos_explorador.py` | 32 | `matematica_pistas_explorador.py` |

## Aula 1 · Contar, comparar e transformar quantidades

- Gerador `figurinhas_explorador.py`. Helena abre no centro. A lupa acompanha a fala do Zappy. Dez figurinhas se juntam, dez pacotes formam a caixa e cada algarismo de 124 aparece sob o grupo correspondente. Dedé mostra dois dedos durante a participação.
- Debinha monta 136 e Dedé monta 631. A mesa fica à frente das pernas e o destaque nas centenas só aparece depois da pausa. No jogo, a criança vê um primeiro toque guiado e resolve o restante. Na festa, cada pacote permite contar dez balas. As três soltas ficam fora dos pacotes.
- O teste `explorador-casas.spec.ts` erra uma dezena, preserva a centena, corrige para 532, tenta iniciar com zero e termina com 540. Em 390 px, material acima das casas, com cartões de 54 px. Em 1280 px, os dois painéis lado a lado.
- O alinhamento de “detetive” começou tarde. Antecipamos o corte na gravação da Helena, ouvimos a entrada do Zappy e conferimos o diálogo do Dedé. Para respeitar os 2.000 objetos do EdiSVG, a parte escondida do maço de figurinhas usa só contornos.
- Ajustamos a segunda ocorrência de “sete” do Dedé e verificamos os 84 quadros de diálogo dele e os 57 do Zappy no ZIP reaberto. O MP4 tem 3 min 50,2 s em 1080p30, −18,4 LUFS e pico de −2,5 dBTP. Os cortes em 103,67 e 179,60 s têm 3,20 e 3,21 s de silêncio. Conferimos as 82 legendas e reabrimos o EdAula com os três EdiSVG.

## Aula 2 · Blocos repetidos e sequências que crescem

- Em `saltos_explorador.py`, Debinha apresenta o sapinho de brinquedo. A animação mostra a partida no 1, os pousos em 3, 5 e 7, três arcos e a mão aberta da Debinha. Quatro pontos ajudam a conferir os intervalos entre os dedos. As bandeirinhas ilustram posições que fecham cada grupo.
- No jogo, o +3 faz o sapo saltar. A reta tem duas alturas para os números no celular. O segundo caso mostra os fins dos grupos até 30. Em `explorador-saltos.spec.ts` verificamos os três pousos, a tentativa com 17, a correção para 14, a seleção fora do primeiro grupo, o círculo e a correção para quadrado. Testes de toque em 390 px e mudança para 1280 px.
- A regra de pausa do curso usa toda a instrução. O teste do gerador identifica uma âncora manual que terminaria cedo. Isso corrigiu duas pausas aqui, uma na 13 e outra na 27. Na participação, apenas peças explicitamente marcadas com `junto` podem pulsar. Conferimos as seis palmas da Debinha, a pausa entre os grupos e o destaque de cada pecinha. Um único som por contato.
- Corrigimos o alinhamento de “cinco”, “sete” e “pulos” na voz do Zappy e a emenda do Dedé. O MP4 tem 3 min 05,73 s em 1080p30 com −18,2 LUFS e pico de −2,6 dBTP. Os dois cortes têm 3,23 e 3,17 s de silêncio. Verificamos as 69 legendas e os 220 quadros de diálogo ao reabrir o pacote com os três EdiSVG.

## Aula 3 · Os cubinhos escondidos

- `camadas_explorador.py` usa a projeção do jogo, com amarelo no topo, azul na frente e rosa na lateral. A mudança de vista revela a fila escondida e as alturas das torres. A última cena separa as duas camadas do cubo e indica a peça do fundo depois da pausa.
- O título, a explicação e o erro trabalhado refletem a experiência do Explorador. Mantivemos a chave `formas-e-posicoes` e os temas complementares da apostila. Os botões de vista e a primeira torre recebem o toque na tela do vídeo. No celular, os controles ficam abaixo das peças.
- `explorador-vistas.spec.ts` percorre as vistas e as respostas incorretas 7, 14, 3 e 18, toca as três colunas e chega a 10, 20 e 15. Conferimos o MP4 de 2 min 56,2 s em 1080p30, a fala de cada convidado e o ZIP reaberto com os três EdiSVG. Houve 180 quadros de diálogo, 61 legendas e duas margens de corte com 3,26 e 3,23 s de silêncio. Volume de −18,4 LUFS e pico de −2,6 dBTP.

## Aula 4 · O pedaço que falta

- `barras_explorador.py` alinha as barras com os adesivos e mostra Debinha acompanhando as três casas durante a pausa. Helena diz que os dois potes têm quantidades iguais. As três bolinhas soltas saem antes de repartir as dez restantes.
- A demonstração reproduz as duas rodadas. O toque no cinco revela as opções verdes. O toque na peça azul de quatro libera as cartas. A tela de 390 px tem barras de 44 px de altura. A dica da corrida explica o sentido da seta e a resposta confirma quantas crianças ficam à frente da Debinha.
- `explorador-barras.spec.ts` verifica as escolhas curtas e compridas, o encaixe, a retirada, a corrida e a conclusão. Passaram os 373 testes de Matemática. Conferimos o MP4 de 2 min 49,73 s em 1080p30, os 61 trechos de legenda e os três EdiSVG do ZIP reaberto. Silêncios de 3,21 e 3,25 s nos cortes, volume de −18,4 LUFS e pico de −2,5 dBTP.

## Aula 5 · O que uma medida realmente conta

- `regua_explorador.py` mostra o lápis do dois ao sete, o elevador e o Dedé acompanhando a contagem. Em vez de contar marcas, iluminamos os intervalos. A comparação das cordas mostra os 50 cm a mais. O fim da aula alinha as mãos a duas referências da mesa e indica o encontro entre o mindinho e o polegar.
- A régua da atividade mostra só as marcas de centímetro. Demonstramos o toque na fita rosa, a ida até o zero, a troca de cada metro e a localização da sobra. O teste `explorador-regua.spec.ts` cobre toque, erro, correção, troca fora de ordem, repetição e arraste na tela larga. Passaram os 373 testes de Matemática.
- No MP4 de 3 min 05,83 s em 1080p30, conferimos 63 legendas, 3,25 e 3,22 s de silêncio nas emendas e 153 quadros de diálogo com Zappy e Dedé após reabrir o ZIP com três EdiSVG. O volume ficou em −18,5 LUFS e o pico em −2,4 dBTP.

## Aula 6 · Localizar, girar e mudar de perspectiva

- Cada seta corresponde a uma casa vizinha. A criança pode antecipar o caminho, conferir a contagem e comparar a direita de quem está de frente com a de quem está de costas. A câmera mantém o cruzamento visível na ida à árvore e na volta. Separei os dois personagens para o cabelo da Debinha não cobrir o Dedé.
- A mão direita de frente fica à esquerda de quem assiste. O vídeo e o jogo usam o mesmo Dedé de costas. O teste em tela de 390 × 844 passou pelo mapa, pelas duas orientações e pelo quarto. Testei colocar a mesa do lado errado e corrigir antes de conferir. Ampliei as peças, ajustei as pistas e o espaço do quarto.
- Três partes em 3min10,07s. Ouvi as duas emendas de 3,17 e 3,20 s. São 68 legendas, −18,2 LUFS e pico de −2,4 dB. Reabri o pacote e conferi 149 quadros de diálogo do Zappy e do Dedé.

## Aula 7 · Contar com organização

- A sorveteria mostra como fixar um sabor e variar as coberturas. A Debinha acompanha a criança com os dedos. A lanchonete distingue as nove casas dos oito lanches permitidos.
- Toque no símbolo para preencher uma linha ou na casa para criar só um par. O cadeado proíbe o coração no quadrado. O exemplo de seis reais prepara a escolha de preços sem resolver os da atividade. No celular, testei os três desafios com erros, correções e a soma final.
- A Helena deixou de repetir a interjeição da fala do Dedé. Ajustei o começo da gravação substituída e a articulação do convidado. A verificação das trocas também procura fala isolada dentro do que a transcrição marcou como silêncio.
- Ouvi o MP4 inteiro, conferi as sete pausas, as 73 legendas e as duas emendas de 3,29 e 3,21 s. O vídeo dura 3min26,93s em 1080p30, com −18,3 LUFS e pico de −2,6 dB. Reabri o EdAula com os três EdSVG.

## Aula 8 · Ler dados antes de calcular

- A pesquisa da Debinha começa com uma escolha por pessoa. O voto da vovó muda apenas a barra do gato. A banca do Dedé expõe o erro de somar as linhas das frutas e o total outra vez.
- Mostrei o toque em cada barra e as duas bananas da segunda rodada, sem escolher a resposta. No celular ampliei as áreas de toque e reorganizei a tabela. Testei a atividade em 390 × 844 e 1280 × 800, incluindo erros, toque repetido, escolha de outra barra, tentativa de somar uma maçã no lugar da banana e correção do total. Os 26 testes da lógica passaram.
- Ouvi os 2min50,83s da montagem final. Corrigi o alinhamento na troca de voz do Dedé e retirei um respiro partido na última pausa. Conferi as seis pausas de participação e as emendas de 3,21 e 3,35 s. O vídeo tem 58 legendas, áudio de −18,4 LUFS e pico de −2,6 dB. Reabri o EdAula e os três EdSVG.

## Aula 9 · Igualdades que se mantêm

- A balança inclina quando sai a primeira peça. Dedé abre os braços no mesmo nível e aponta para o abacaxi quando o prato desce. A caixa fechada pesa o mesmo que três bolinhas, sem supor o que há dentro dela.
- A demonstração usa o roxo e o amarelo do jogo. Mostra a retirada de peças, a contagem, a vez das duas caixas e os controles das três somas, sem escolher as respostas. No celular os números e o resultado ficam na mesma linha. Os 26 testes de lógica e os dois testes de navegador em 390 × 844 e 1280 × 800 passaram, inclusive erro, correção e finalização.
- Ouvi os 3min33,27s do MP4. Reposicionei os limites de “laranjas” e “Ele pode dizer isso?” para preservar a pergunta antes do silêncio. Conferi as seis pausas de participação, os cortes de 3,20 e 3,30 s e as 79 legendas. Áudio a −18,4 LUFS e pico de −2,6 dB. Reabri o EdAula com seus três EdSVG e verifiquei os 95 quadros do diálogo.

## Aula 10 · Caminhos possíveis, curtos e permitidos

- As três rotas do bairro mostram onde muda a curva. A mão segue o caminho laranja. No fim, Dedé conta cinco pontos e Helena marca os quatro intervalos do mesmo desenho.
- Ampliei a atividade no celular, deixei a estrela e a contagem visíveis e esclareci como variar o percurso. Testei os seis caminhos, a repetição, desfazer e a rota da escola com o bebedouro em 390 × 844 e 1280 × 800. Passaram os dois testes no navegador e os 18 testes da lógica.
- Ouvi o MP4 inteiro de 3min26,80s e reconferi a retomada da contagem e a troca com Dedé. Retirei um riso no tempo de resposta. Conferi as seis pausas, os cortes com 3,15 e 3,22 s e as 76 legendas. Áudio de −18,3 LUFS com pico de −2,6 dB. Reabri o EdAula e os três EdSVG e conferi os 139 quadros do diálogo.

## Aula 11 · Compor sem perder a geometria

- A casinha da Debinha mostra o que acontece com uma peça deitada e em pé. Uma mão gira junto e depois percorre os dois contornos. A barra do Dedé introduz a retirada de um pedaço.
- Mostrei a peça laranja, o botão Girar e o encaixe no celular e no computador. O destaque para a escolha numérica abrange todas as opções. A linha do segundo desafio inclui a parte laranja até a criança tirá-la. Ajustei a bandeja e os números na atividade. Os 18 testes da lógica e as duas execuções no navegador passaram, incluindo erros, devolução, giro e as duas contagens.
- Ouvi os 3min19,40s do MP4. Conferi sete pausas e as duas emendas de 3,20 e 3,19 s. São 74 legendas, áudio de −18,4 LUFS e pico de −2,6 dB. Reabri o EdAula e os três EdSVG e conferi os 73 quadros de diálogo do Zappy e os 87 da Debinha.

## Aula 12 · Padrões em números, tabelas e desenhos

- O trem ganha dois vagões. No cofrinho, seis dias dão cinco saltos. Dedé confunde o lugar com o total e Helena confere os pares com a criança.
- As duas primeiras rodadas agora partem de cinco peças e ganham três. Ajustados os rótulos no celular e as sobras após acertar. Testados erro e recuperação, nove saltos até 32 e a sequência decrescente com o pino e a escolha da regra. 19 testes de núcleo e dois percursos de navegador, em 390 e 1280.
- MP4 ouvido por inteiro, 3min48s, −18,3 LUFS, 82 legendas, cortes com 3,24 e 3,25 s de silêncio. Editável reaberto com três EdSVG e fala do Dedé conferida.

## Aula 13 · Garantir exige olhar o pior caso

- A quarta bola muda de caixa e continua dividindo o espaço. Dedé mostra três dedos. Na gaveta da Debinha, os dois caminhos da terceira meia formam um par. A rodada com quatro caixas inclui o contador e os cartões, sem escolher a resposta pela criança.
- As caixas ocupam duas linhas no celular. A pista ensina a mover a última peça. Testados recuperação de erro, distribuição, alternativas 8 e 12 e acerto com 9. Passaram 19 testes da lógica, o teste do componente e dois percursos de navegador em 390 e 1280.
- Ouvi o MP4 completo. Após separar os dois toques, confirmei áudio e legendas idênticos. Duração de 3min10s, −18,3 LUFS, 67 legendas e 3,18 e 3,23 s de silêncio entre as partes. Conferi a troca da Helena com o Dedé e os três EdSVG no ZIP reaberto. A checagem de ponteiros detectou o erro na primeira montagem da parte 2 em 78,63 s e passou na entrega.

## Aula 14 · Códigos e números escondidos

- O bilhete do Dedé mostra por que tirar duas bolinhas e repartir as oito restantes. A Debinha recebe duas pistas. O valor do sol aparece nas duas antes de calcular o da nuvem.
- A balança inclina ao retirar um cubo e volta ao equilíbrio quando sai o par. No celular, também é possível usar Tirar 1 de cada lado. A estrela repete o valor nas duas pistas. As compras destacam só os dois lápis extras e o desafio final troca a quantidade de cadernos.
- Percursos com erro e nova tentativa em 390 e 1280 px. Ouvi o MP4 inteiro, conferi os dois projetos do ZIP e as 82 legendas. Corte em 55,83 s com 3,22 s de silêncio. Duração de 3 min 34 s, áudio a −18,4 LUFS.

## Aula 15 · Escolher e conferir as quatro operações

- Dedé usa uma terceira garagem para os dois carrinhos que ficaram de fora. Com a Debinha, a mesma sobra de dois adesivos não completa outro envelope. Compare os dois casos antes de tocar nas caixas.
- A primeira rodada conta as caixas usadas. A segunda pergunta e destaca só as cheias. A pista descreve o conteúdo da caixa, pois a ordem dos toques é livre. No celular, o monte fica acima das caixas. Conferi a atividade com toques em 390 e 1280 px, erro e nova tentativa, além dos 29 testes de lógica e componentes.
- Use o silêncio entre o fim da fala guia e o início de “olha” na troca com o Zappy. No MP4 final ouvi toda a aula e conferi os 79 quadros do diálogo no ZIP. São 59 legendas e 2 min 34 s a −18,4 LUFS. Corte em 50,27 s com 3,14 s de silêncio.

## Aula 16 · A unidade importa

- Na feira, comparar os pacotes na mesma unidade. O ponteiro volta ao zero antes da troca. Dois saltos de 100 g mostram a diferença. No exemplo da bicicleta, completar dez casas de 100 g e dobrar a barra para dois quilos.
- No jogo, distinguir o peso do saco e quanto se acrescentou. Demonstrar o toque para adicionar e retirar, a devolução ao exceder o limite e o ajuste com 50 g. Deixar o cartão final para a criança. Na tela estreita ficam separados o mostrador, a caixa, a pergunta e os controles.
- Passaram 29 testes e dois percursos com toque, erro e recuperação em 390 e 1280 px, mais arraste em 1280. Ouvi os 2 min 57 s e conferi 241 quadros de diálogo no ZIP. São 72 legendas, −18,3 LUFS e 3,29 s de silêncio no corte de 62,43 s.

## Aula 17 · Semanas, meses e intervalos de tempo

- O ponteiro acompanha o desenho do Dedé. A linha do tempo separa o que passou antes das três do que ainda falta. A criança acompanha a volta da semana e conta as mudanças de casa até a festa.
- Separei as pistas de Dedé e Debinha para evitar duas referências incompatíveis de hoje. O jogo destaca os trechos depois das dez e traz a passagem de um mês ao outro. Quatro rodadas, erro, nova tentativa e conclusão conferidos em 390 e 1280 px. 29 testes de lógica e de interface passaram.
- Ouvi o vídeo completo de 4 min 39 s. Corrigi o alinhamento de aniversário na fala da Debinha. Conferi o diálogo no pacote extraído, os três projetos SVG, as 116 legendas e as duas janelas de corte de 3,10 e 3,36 s. Áudio em −18,3 LUFS.

## Aula 18 · Como saber que não existe uma escolha melhor

- Uma placa, um lado, uma peça da cerca. A volta aparece na ordem da contagem e a Debinha acompanha o gesto. O Dedé guarda a primeira ideia e testa uma segunda. Na tela do jogo, a demonstração passa por Guardar, mudar linhas, reconhecer as sobras e identificar um retângulo já guardado que só virou de lado.
- A lista indica quantas formas faltam. No celular fica abaixo dos controles. A marca amarela percorre os lados e a lista conserva o total enquanto a contagem avança. Testes em 390 e 1280 px cobrem as duas rodadas, duplicata, rotação, sobras, escolha antes da hora, erro e conclusão. Passaram também os 29 testes de lógica e de interface do grupo.
- Revi a articulação do Dedé e separei os toques em menos e mais. Conferi os dois EdSVG no pacote extraído, inclusive os 83 quadros da fala do Dedé. Ouvi os 2 min 58 s do MP4. Há 69 legendas, 3,23 s livres no corte e áudio em −18,3 LUFS.

## Aula 19 · Números até o milhar

- A mesma coleção mostra o valor de cada casa. No 11, um pacote e uma solta explicam como os dois algarismos iguais podem ter valores diferentes. Zappy se refere ao 318 completo. O vídeo acompanha os dez álbuns de cem e depois mostra as duas trocas do 199 para o 200.
- No jogo, a placa tem dez por dez quadradinhos e o cubo mostra dez camadas. A montagem mantém as casas alinhadas no celular. Os controles de cada algarismo vão de 0 a 9. Abrir peças e trocar dez continuam nas contas armadas. O vídeo completa a montagem de 243 e a ordenação antes de indicar Conferir. As respostas das perguntas de cada rodada ficam para a criança.
- Passaram as três rodadas com erro e correção em 390 e 1280 px, os sete testes de conteúdo e interação do grupo e a verificação de tipos do member-shell. Ouvi os 4 min 17 s e conferi os dois projetos extraídos, os 119 quadros da fala do Zappy, as 100 legendas e os 3,28 s livres para o corte. Áudio em −18,3 LUFS.

## Aula 20 · A reta dos números e a conta de cabeça

- A Debinha acompanha os sete saltos. O Zappy espera a pergunta antes de responder. A compensação de 45 + 19 prepara a criança para escolher o caminho de 45 + 29. A seta mostra por que se volta uma unidade.
- O jogo diferencia os saltos de dez e de um. O marcador mostra a posição e a bandeira oculta o número no desafio. O vídeo localiza as setas e Conferir. Testes em 390 e 1280 px cobrem ultrapassar, voltar, errar e corrigir nas três rodadas. Passaram os sete testes do grupo.
- Ouvi os 3 min 44 s do MP4 e conferi os dois EdSVG extraídos, incluindo os 84 quadros da fala do Zappy. São 88 legendas, 3,26 s para o corte e áudio em −18,4 LUFS.

## Aula 21 · Somar e tirar com troca

- As bolinhas da Debinha mostram o que significa marcar mais uma dezena no alto da conta. A criança abre as mãos com ela. O Dedé pede ajuda, abre uma barra e monta a torre. Dá para contar as peças que saíram e as que ficaram.
- Na soma, a criança troca sem acrescentar peças. A conta aguarda a troca para mostrar o resultado. Na subtração, o exemplo corrige uma unidade tirada a mais. A história de compra mostra como reabrir um trecho, com a escolha do valor inicial para a criança.
- Passaram os testes de tipo, sete de lógica e interação e as três rodadas em 390 e 1280 px, inclusive erro, correção e edição da história. Conferi os dois EdSVG extraídos, os 85 quadros da fala do Dedé e as 87 legendas no teste de corte. Ouvi os 3 min 27 s do MP4. O corte tem 3,18 s e o áudio ficou em −18,3 LUFS.

## Aula 22 · Vezes e a tabuada

- O Zappy propõe mudar a quantidade em um vaso. A soma 4 + 4 + 2 mostra por que não dá para contar três grupos de quatro ali. O Dedé mostra três dedos, um por vaso, quando os grupos voltam a ser iguais. A Debinha vira uma cartela. Os doze adesivos ficam visíveis no giro.
- O jogo mostra onde começar. Os contadores ficam lado a lado quando cabem. Cada nova fileira já traz uma peça, e quatro toques no segundo controle levam a cinco lápis por fileira. O vídeo acompanha as duas montagens e a história dos potes até a pergunta.
- Passaram sete testes de conteúdo e interação e as três rodadas em 390 e 1280 px, com dez peças por linha, inversão, erro e correção. Corrigi a marcação da fala da Debinha. Conferi os dois EdSVG extraídos, os 77 quadros de diálogo do Zappy e os 58 da Debinha. Ouvi os 3 min 50 s do MP4. Há 94 legendas, 3,24 s no corte e áudio em −18,6 LUFS.

## Aula 23 · Repartir, metade, dobro e triplo

- Os biscoitos chegam aos três pratos um por vez. O décimo sexto mostra o que acontece quando é impossível dar uma volta completa. A Debinha abre uma mão ao contar. Os carrinhos do Dedé mostram metade, dobro e triplo a partir do mesmo oito.
- No jogo, os pratos têm contorno e sinal de mais. A demonstração corrige 5, 4 e 3 para 4, 4 e 4. A segunda rodada separa a metade de 14 da pergunta sobre o dobro de 14. A terceira retoma as maçãs inteiras para explicar a sobra. A última distingue o total de figurinhas e o número de amigos.
- Corrigi as entradas de “cada prato” e “para achar a metade” após as pausas. Ouvi os 4 min 16 s do MP4, validei as bordas das 106 legendas, os dois EdSVG extraídos, 72 quadros do Zappy, −18,4 LUFS e 3,25 s livres no corte. Passaram sete testes de lógica e interação e as quatro rodadas em 390 e 1280 px com correções.

## Aula 24 · Partes do inteiro

- O Dedé compara dois cortes do mesmo bolo e aponta uma terça parte. A sobreposição das três fatias mostra por que a divisão é justa. Depois de comparar duas barras do mesmo tamanho, a Debinha pergunta se precisa cortar os morangos. Os vinte morangos vão inteiros aos quatro potes, um por vez.
- O jogo tem uma marca de seleção além da mudança de cor. A Helena mostra como pintar, apagar e conferir. As colunas da malha separam cinco grupos. Quando a pergunta muda para décima parte, o destaque passa para cada quadrinho.
- Testadas as duas rodadas em 390 e 1280 px com erros e correções, além dos sete testes de lógica e interação. Ajustei as marcações de voz e ouvi os 3 min 12 s do MP4. Conferi 75 legendas, 3,17 s livres no corte, −18,6 LUFS, dois EdSVG extraídos e 80 quadros da fala da Debinha.

## Aula 25 · Sólidos e a caixa aberta

- Na rampa a bola gira, a caixa desliza e a lata muda de comportamento quando deitada. A Debinha aponta a tampa e um dedo percorre seu contorno. O Zappy pergunta pelo cubo. A retomada distingue as faces planas da superfície curva da esfera.
- Os seis quadrados da rede se fecham e abrem. No cubo montado um ponto percorre a aresta até o vértice. O jogo mostra como formar pares com dois toques, trocar o objeto e conferir. A segunda rodada pede o papel aberto. Melhorei dado, lata e bola. Os lugares recebem um item por vez, inclusive pelo toque no espaço vazio sob a figura.
- Ouvi os 3 min 44 s do MP4. Conferi as 91 legendas, os 3,26 s de silêncio no corte, −18,4 LUFS, dois EdSVG extraídos e 87 quadros do Zappy. Passaram os sete testes de lógica e interação e os cenários de toque e correção nas duas rodadas em 390 e 1280 px.

## Aula 26 · Figuras planas e figuras congruentes

- A folha testa os cantos do quadrado do Dedé. O dedo desenha a figura na pausa. Dois trilhos se prolongam e as laterais do trapézio se encontram. A Debinha compara os triângulos por rotação e sobreposição. O Zappy pergunta pelo maior.
- No jogo, os dois grupos ficam lado a lado. As respostas trazem os desenhos. Mostrei o triângulo invertido e o contorno do quadrado. A segunda rodada tem uma demonstração de quatro casas para a direita, começando na vizinha da azul. Mostrei o toque para apagar e o jogo agora sinaliza a casa errada com um X.
- Passaram os sete testes de lógica e interação e os seis cenários em 390 e 1280 px das aulas 24 a 26. Ouvi os 3 min 45 s do MP4. Conferi 92 legendas, −18,4 LUFS, 3,33 s de silêncio na emenda e, nos dois EdSVG extraídos, 65 quadros do Dedé e 102 do Zappy.

## Aula 27 · Espelho, dobra e deslize

- Conte da linha para fora nos dois sentidos. A asa que desliza fica diferente do reflexo. Debinha demonstra como juntar as mãos. Para sustentar o contato sem o som de batida, use `palmas-juntas` com a duração em segundos, incluindo a volta ao repouso. O teste de gesto verifica todos os quadros de contato.
- A folha dobra, as duas camadas aparecem de perfil e a abertura revela os dois furos. A criança vê como pintar e apagar, prever o sentido da seta e incluir os pontos escuros na contagem. O jogo mostra uma seta diante do espelho e marca com X os furos incorretos. Sete testes de lógica e interação e duas resoluções por toque com correções, a 390 e 1280 px.
- Ouvi os 3 min 11 s do MP4, conferi 79 legendas, 3,27 s de silêncio no corte, −18,4 LUFS, os dois EdSVG extraídos e 112 quadros de diálogo de Zappy e Dedé.

## Aula 28 · Horas, minutos e segundos

- Usei o início do desenho do Dedé para contar os risquinhos e depois os grupos de cinco. A Debinha pergunta pela hora de telefonar. O ponteiro anda até completar a hora e volta no exemplo do filme. Mostrei o fim de um minuto no contador.
- O jogo mantém os algarismos visíveis e usa menos espaço vertical no celular. Mostrei as três rodadas, com o toque em mais e menos cinco minutos, o avanço no digital e as duas primeiras voltas de cinco minutos do desafio. Sete testes de lógica e interação e três rodadas por toque com erros e correções a 390 e 1280 px. O gerador rejeita desenhos diferentes com o mesmo nome.
- Ouvi os 3 min 44 s do MP4 e conferi 91 legendas, 3,27 s de silêncio no corte, −18,3 LUFS, os dois EdSVG extraídos e 165 quadros de diálogo de Zappy e Debinha.

## Aula 29 · Litro, quilo e metro

- O mesmo copo enche cinco vezes. A cada despejo a água sobe 200 mL. A maçã e a melancia vão para a balança. O pacote mostra o peso em gramas e o sódio em uma porção em miligramas.
- A Debinha compara quatro fitas de 25 cm com o metro. O Zappy pergunta pela formiga. A régua mostra o zero e a contagem de cinco intervalos em close. O lápis aparece em outra escala.
- A jarra e a fita da atividade mostram o total. O desafio usa ilustrações de objetos e instrumentos nos dois lados. Testei excesso, retirada, troca de pares e as três perguntas a 390 e 1280 px. Passaram sete testes de lógica e interação.
- Ouvi os 3 min 46 s do MP4 e conferi 93 legendas, 3,23 s de silêncio no corte, −18,3 LUFS, os dois EdSVG extraídos e 88 quadros do Zappy.

## Aula 30 · Vai sair? A chance

- A Debinha tira a bola azul e mostra três dedos com a criança na contagem. A vermelha passa de fora para dentro do saco de Dedé. A comparação termina com uma vermelha e cem verdes, todas visíveis.
- O jogo limita o total, mostra quanto já entrou, explica o empate e deixa corrigir com o menos e o mais. Mostrei os controles no lugar e o efeito de tirar uma verde. Sete testes de lógica e interação e duas rodadas com erros e correções a 390 e 1280 px.
- Ouvi os 3 min 03 s do MP4 e conferi 77 legendas, 3,23 s de silêncio no corte, −18,2 LUFS, os dois EdSVG extraídos e 132 quadros de diálogo de Debinha e Zappy.

## Aula 31 · A pesquisa da turma

- Cada voto da turma passa do cartão para o risquinho e depois para a coluna do suco. A Debinha mostra três dedos. Na pesquisa do Dedé, a diferença aparece nos quadradinhos que sobram depois de formar pares. A tabela mostra as mesmas seis pessoas em dois turnos.
- Corrigi a quantidade de cartões da atividade para treze na orientação de cena. Marcar a maçã e subir a coluna são ações distintas. Cada voto conserva sua altura no gráfico. Mostrei o mais, o menos, Conferir e a nova tabela sem dar a solução. Sete testes de lógica e interação e dois testes por toque a 390 e 1280 px, com excesso de votos, troca de coluna e correção de turno.
- Ouvi os 3 min 37 s do MP4 e conferi 91 legendas, 3,28 s de silêncio no corte, −18,4 LUFS, os dois EdSVG extraídos e 72 quadros de diálogo do Zappy.

## Aula 32 · Pistas, pares e verdade

- As caixas se abrem depois da tabela. Dedé aponta a pista. O décimo boneco forma o quinto par sem cobrir o nono. Debinha abre as mãos em close e encosta as palmas sem som de batida. Retirei uma inspiração na pausa anterior ao primeiro par.
- O teste dos três potes mostra as placas verdadeiras em cada hipótese. Mostrei os quatro jogos sem entregar as soluções. Corrigi a referência a Júlio, dei nome aos bichos e desenhei as três caixas da última rodada. O botão de voz compacto preserva espaço para as pistas.
- Sete testes de lógica e interação e as quatro rodadas com erros e correções a 390 e 1280 px passaram. A verificação de tipos de member-shell passou. Ouvi os 4 min 43 s do MP4 e conferi 117 legendas, 3,28 s e 3,31 s de silêncio nos cortes, −18,3 LUFS, os três EdSVG extraídos e 61 quadros de diálogo do Zappy.
- Fechamento de 27/12. Conferi os 32 MP4 da entrega em 1080p30, áudio e vídeo com duração compatível, VTT e ZIP contra os projetos de origem com conferir_cortes.py. Nenhuma pendência nessa conferência. A publicação depende da edição final.
