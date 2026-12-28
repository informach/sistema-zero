# Estação da Mata · Orientações para a equipe

Curso de Computação do Construtor, 9 e 10 anos. Os planos, as falas e as orientações são material de produção. A turma passa uma semana de expedição na Estação da Mata, uma base de pesquisa no meio da reserva, e termina com o boletim da estação. A criança participa por figuras, escuta, gestos, toques e explicações faladas. Cada aula combina dois vídeos curtos com um bloco obrigatório de dois momentos: o primeiro momento retoma a ideia do primeiro vídeo e o segundo muda o caso, com a ideia do segundo vídeo. Nenhuma leitura longa, escrita ou resposta oral é obrigatória.

## Como os vídeos falam

Cada vídeo segue o mesmo molde: uma situação concreta da expedição, a ideia, uma analogia quando ela ajuda, um aquecimento com resposta, uma pergunta de porquê ou de caso novo com pausa real e um convite. A ideia é ensinada noutro objeto (o armário de escaninhos, a lista de músicas, as cadeiras do pátio, as lanternas, o T mandado pelo rádio, a foto da borboleta, o convite do sapo, as figurinhas) e a atividade fica para a transferência: o vídeo não entrega a resposta do Faça você, não nomeia os controles da atividade e não dita uma sequência de testes. O primeiro vídeo de cada aula termina com a conferência visual da previsão, depois de dar tempo para a criança responder e o segundo convida para os dois momentos. Palavras novas (matriz, registro, grafo, pixel, sistema operacional, arquivo local e remoto) chegam depois da situação que as explica.

Professora: Helena, que coordena a expedição. Dedé e Debinha atuam sem voz própria; a Helena narra o que eles fazem. O Zappy não aparece nem fala nos vídeos. Cada fala já vem com as tags de voz e com `[short pause]` onde a criança aponta, faz um gesto, lê em voz alta ou explica; na gravação, essas pausas viram silêncio com a imagem parada, como manda o [storyboard](../producao-flat2d/README.md). As falas, o Na tela, os títulos e as retomadas são gerados a partir de [`producao-flat2d/gerador/dados.py`](../producao-flat2d/gerador/README.md): edite lá, e não nos roteiros.

## Referências e progressão

O Guia de Perfis Pedagógicos do Construtor (9 e 10 anos), nas seções Chegada, Computação, Apoios e Observação, orienta projetos pequenos, manipulação concreta, explicação por diferentes meios e revisão de uma parte com apoio. Apresentar o conceito antes do nome técnico. Pedir previsão e evidência antes de oferecer a correção completa. Alternar os papéis de planejar e testar. As falas são opcionais e admitem releitura. Evitar pressão de tempo, código textual obrigatório e avaliação pela habilidade de digitar. A seção sobre inteligência artificial orienta conferir uma sugestão com uma fonte, uma demonstração ou um teste e registrar quando uma ideia veio de auxílio externo (aulas 5 e 10).

## Experiências e acompanhamento

Usar a primeira experiência para experimentar a representação e a segunda para mudar uma condição ou depurar. Na lista, experimentar a retirada e a inserção antes de conferir. Na rede, procurar as duas ligações possíveis. Na rega, executar a sugestão da ferramenta antes de corrigi-la. No ateliê, guardar o arquivo em um dispositivo acompanhado e comparar cartaz e apresentação. Nenhuma ação publica conteúdo fora da tela. As páginas de pesquisa, licenças e arquivos de campo são simulados. Completar a investigação da aula 10 com navegação orientada, conforme o roteiro.

## Importação

Ver [sequência](../nativo/curso.json) e [módulos](../nativo/modulos.md). A voz da professora está em [aulas-construtor.elevenlabs.txt](../vozes/aulas-construtor.elevenlabs.txt), as 28 partes na ordem dos manifestos e separadas por `[long pause]`. Os textos que o Zappy lê na atividade ficam em [zappy-atividades.elevenlabs.txt](../vozes/zappy-atividades.elevenlabs.txt), para a voz do Zappy. Cada aula contém dois vídeos planejados, ainda por gravar, e uma prática nativa obrigatória de dois momentos; a produção em flat 2D, plano a plano, está em [producao-flat2d](../producao-flat2d/README.md), e o review do curso em [REVIEW.md](../producao-flat2d/REVIEW.md). A história de cada momento no manifesto é a fala do vídeo sem as tags, e o `conferir.py` da produção recusa qualquer diferença entre roteiro, voz, manifesto, storyboard e `cenas.json`. A avaliação ocorre no servidor e aceita as alternativas previstas em cada roteiro. O curso não altera biblioteca, simulado ou registros de alunos.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).
