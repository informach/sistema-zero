"""Texto editorial da proposta; dados observacionais em analise-videos.json."""
SECTIONS=[]
def section(id,title,body):SECTIONS.append((id,title,body))

section('decisao','A família conduz. A imagem faz o raciocínio acontecer.', '''
<p class="intro">As aulas novas do Sistema Zero passam a ser narradas e animadas em flat 2D, com a nossa família desenhada em vetor, cenas montadas no EdiSVG e a aula finalizada no EdiAula. O HeyGen sai do processo: a professora continua sendo a voz da aula, e o desenho mostra o que a fala explica.</p>
<div class="grid"><article class="card"><span class="tag">01 · VÍNCULO</span><h3>Uma professora reconhecível</h3><p>Helena abre a questão em todas as faixas, acompanha a dúvida e devolve a vez ao aluno. Quando o conteúdo precisa da tela inteira, o professor sai do quadro e a voz continua conduzindo.</p></article><article class="card"><span class="tag">02 · EXPLICAÇÃO</span><h3>Movimento com função</h3><p>Cada movimento mostra uma relação: o par que se repete na fila, a parte da verba que sobra, a linha que o papel deixa à vista. O resultado fica parado tempo suficiente para ser comparado.</p></article><article class="card"><span class="tag">03 · CONTINUIDADE</span><h3>Uma família, três linguagens</h3><p>Dedé e Debinha crescem com o aluno até virarem André e Débora. O Zappy acompanha as atividades, como já faz hoje, e aparece no vídeo quando a cena precisa dele.</p></article></div>
<h3 style="margin-top:30px">Por onde começamos</h3>
<p>A primeira onda são os cursos que nascem nesta metodologia: <b>Pensamento computacional, Computação, Matemática, Educação financeira e o curso dos pais</b>. Eles já têm roteiros com a fala no formato do ElevenLabs e marcações de tela, e nenhum tem vídeo final publicado. Por isso, o primeiro vídeo publicado de cada um já sai em flat 2D, sem refação. Os cursos de criação de jogos atuais ficam como estão até serem substituídos.</p>
<p>O investimento vai para uma pequena linguagem reutilizável: personagens articulados, poses de boca, cenários modulares, planos de câmera, diagramas e gestos. É essa biblioteca que impede o custo do avatar de virar montagem artesanal. Com ela, cada aula nova reaproveita peças e só desenha o que é específico do conteúdo.</p>
<p>As três linguagens são <b>Descobrir fazendo</b> (Faísca, Explorador e Construtor), <b>Laboratório de ideias</b> (Inventor, Arquiteto e Visionário) e <b>Entender para aplicar</b> (Realizador, pais e educadores). Elas seguem as sete faixas do Guia de Perfis Pedagógicos: a idade orienta a oferta, e a observação do aluno orienta o apoio.</p>
''')

section('metodo','O que foi examinado e o que isso permite dizer.', '''
<p class="intro">A direção visual parte de 11 vídeos de referência (56 min 17 s, 1920 × 1080, 30 FPS), do Guia de Perfis Pedagógicos, do acervo da família e do código atual do EdiSVG e do EdiAula.</p>
<div class="table-wrap"><table><thead><tr><th>Camada de estudo</th><th>Como foi feita</th><th>Para que serve</th></tr></thead><tbody>
<tr><td>Estrutura completa</td><td>567 quadros, um a cada 6 s, percorridos em 33 folhas de contato.</td><td>Localizar ambientes, planos, mudanças de representação e finais.</td></tr>
<tr><td>Movimento em detalhe</td><td>352 quadros: 11 janelas de 8 s a 4 quadros por segundo, em 22 folhas.</td><td>Decompor um gesto, contorno, transporte de peça ou transição, com precisão de 0,25 s.</td></tr>
<tr><td>Trechos consultáveis</td><td>11 trechos de 8 s, sem áudio, junto de cada ficha.</td><td>Conferir cada mecanismo descrito sem abrir o vídeo original.</td></tr>
<tr><td>Contexto próprio</td><td>Guia de Perfis, roteiros dos cursos da primeira onda, acervo da família e código do EdiSVG/EdiAula.</td><td>Ajustar a linguagem à plataforma e separar o que a ferramenta já faz do que ainda precisa ser construído.</td></tr>
</tbody></table></div>
<p>A análise é visual. Voz, música e sincronia labial dos exemplos não foram avaliadas, porque a voz das nossas aulas já tem padrão próprio (ElevenLabs v4, contrato de voz do repositório). Os vídeos mostram o resultado final, e não a ferramenta usada pelo autor. Por isso, cada ficha separa o que se vê na tela da forma de reconstruir aquilo em SVG.</p>
<p>Duas capturas trazem material posterior à aula: V05 segue para outro assunto depois do encerramento e V06 inclui o começo do material seguinte. Os relógios das fichas usam o tempo da gravação original.</p>
<p class="mini">Bases: <a href="analise-videos.json">análise estruturada</a> · <a href="videos.json">inventário e hashes dos originais</a> · <a href="metodo.json">amostragem por vídeo</a> · <a href="VERIFICACAO.md">verificações</a>.</p>
''')

section('referencias','Onze vídeos, onze mecanismos para aproveitar.', '''
<p class="intro">Cada ficha traz a estrutura visual, as camadas, os momentos localizáveis, uma decomposição de oito segundos e a adaptação para as três linguagens. Os trechos mostram os exemplos fornecidos; a arte da proposta está nos capítulos seguintes.</p>
<div class="toolbar"><button type="button" id="abrir-analises">Expandir as 11 análises</button><button type="button" id="fechar-analises">Recolher análises</button><span class="mini">A impressão inclui todas as fichas.</span></div>
@@REFERENCES@@
''')

section('anatomia','A unidade da aula é uma ideia que muda de estado.', '''
<p class="intro">Os melhores recursos dos exemplos não dependem de movimento contínuo. Eles tornam visível uma mudança e dão tempo para perceber a consequência.</p>
<div class="grid two"><article class="card"><h3>1. Apresentar uma situação</h3><p>Alguém quer fazer algo, um objeto muda ou uma tarefa trava. O primeiro plano deixa reconhecer o problema antes de qualquer solução. O professor ocupa só o espaço do vínculo e da pergunta.</p><p class="mini">Nos pilotos: Debinha enfeitou o jardim; a mostra de fotos precisa de impressões; Dedé diante da folha em branco.</p></article><article class="card"><h3>2. Escolher o que observar</h3><p>Olhar, gesto, contraste ou contorno aponta uma região de cada vez, como a pata em V03, o campo em V05 ou o destino da peça em V08. O resto do quadro fica parado.</p><p class="mini">Regra: uma prioridade visual por momento.</p></article><article class="card"><h3>3. Mostrar uma transformação</h3><p>Um arco envolve o par; a verba se divide; o papel cobre quatro linhas. A imagem mostra o estado anterior, a transição e o estado resultante. A origem continua na tela enquanto serve de referência.</p><p class="mini">Referências: V08, V09, V10 e V11.</p></article><article class="card"><h3>4. Devolver o pensamento ao aluno</h3><p>A cena para numa pergunta ou num lugar vazio, e o Faça você continua dali. O vídeo não entrega a resposta que a atividade vai pedir.</p><p class="mini">Nos pilotos: os dois enfeites que faltam; o “?” do suporte; a ajuda que a família vai testar.</p></article></div>
<h3 style="margin-top:30px">O que não repetir dos exemplos</h3>
<div class="table-wrap"><table><thead><tr><th>O que aparece nos exemplos</th><th>Por que atrapalha</th><th>Como fazemos</th></tr></thead><tbody>
<tr><td>Apresentador grande por cima da ferramenta</td><td>Esconde controles, resultados ou relações.</td><td>O professor sai do quadro durante a operação ou ocupa uma área que comprovadamente não tem informação.</td></tr>
<tr><td>Troca de acabamento no meio do vídeo</td><td>A mudança de aparência em V04 quebra o universo visual.</td><td>Mesma biblioteca, espessura de traço, paleta e proporções em todas as cenas do curso.</td></tr>
<tr><td>Regra mostrada como mágica</td><td>Um termo que “troca de lado” esconde o motivo da operação.</td><td>A operação aparece nos dois membros e o registro intermediário fica, quando é ele o conceito.</td></tr>
<tr><td>Interface desenhada usada para ensinar o produto</td><td>Rótulos e comportamentos podem não bater com a plataforma.</td><td>Esquema desenhado para explicar uma relação; para ensinar um procedimento, captura real ou peças SVG extraídas do próprio editor.</td></tr>
<tr><td>Gesto e boca mexendo em toda pausa</td><td>Concorrem com a leitura e a observação.</td><td>Atuação pontual, repouso intencional e plano dedicado ao conteúdo.</td></tr>
</tbody></table></div>
''')

section('publicos','Três linguagens visuais para sete faixas.', '''
<p class="intro">A idade orienta a oferta; a observação orienta o apoio. Um adulto iniciante pode precisar de uma demonstração mais explícita que um adolescente experiente, e isso não pede infantilizar o desenho.</p>
<div class="table-wrap"><table><thead><tr><th>Dimensão</th><th>Descobrir fazendo · 5–10</th><th>Laboratório de ideias · 11–17</th><th>Entender para aplicar · 18+</th></tr></thead><tbody>
<tr><td>Faixas</td><td>Faísca, Explorador, Construtor</td><td>Inventor, Arquiteto, Visionário</td><td>Realizador, pais e educadores</td></tr>
<tr><td>Ponto de entrada</td><td>Situação concreta; observar e prever antes de nomear.</td><td>Projeto, escolha ou problema com consequência.</td><td>Objetivo explícito, caso realista e critério de decisão.</td></tr>
<tr><td>Composição</td><td>Objetos grandes, poucos focos, relação espacial evidente.</td><td>Bancada de trabalho, comparação e passagem gradual à notação.</td><td>Hierarquia editorial, diagramas e demonstração em tela ampla.</td></tr>
<tr><td>Família</td><td>Dedé e Debinha crianças.</td><td>Dedé e Debinha em três estágios de adolescência.</td><td>André e Débora no Realizador; família própria do curso nos cursos para pais.</td></tr>
<tr><td>Zappy</td><td>Observa, surpreende-se e faz uma pergunta curta.</td><td>Parceiro de teste ou contraponto, com humor breve.</td><td>Só nas atividades; no vídeo, raramente.</td></tr>
<tr><td>Texto e voz</td><td>A fala basta; palavras essenciais junto do objeto.</td><td>Termos definidos no contexto; o texto guarda o que será comparado.</td><td>Linguagem direta, resumos consultáveis.</td></tr>
<tr><td>Movimento</td><td>Uma mudança por vez, com consequência visível.</td><td>Relações entre estados, alternativas e depuração.</td><td>Sequência causal e operação verificável; pouca decoração.</td></tr>
<tr><td>Evidência de aprendizagem</td><td>Apontar, escolher, prever, fazer o gesto, explicar com apoio.</td><td>Justificar a previsão, testar a hipótese, transferir.</td><td>Aplicar, explicar o limite, decidir no caso novo.</td></tr>
</tbody></table></div>
<div class="note"><strong>Os primeiros segundos dos três pilotos.</strong>Cada aba anima o começo de um clipe real da primeira onda, com a fala do roteiro na legenda. A boca troca de pose nos trechos de fala e para nas pausas; o alinhamento exato à voz entra na produção, a partir do áudio.</div>
<div class="tabs" aria-label="Piloto da demonstração"><button type="button" data-audience="infantil" aria-pressed="true">Crianças · Computação</button><button type="button" data-audience="juvenil" aria-pressed="false">Adolescentes · Ed. financeira</button><button type="button" data-audience="adulto" aria-pressed="false">Pais · Pensar também se treina</button></div>
<div class="stage" id="audience-stage">@@LESSON_STAGE@@<div class="controls"><button type="button" id="lesson-play">Reproduzir</button><label class="sr-only" for="lesson-time">Tempo do fragmento</label><input id="lesson-time" type="range" min="0" max="12" step="0.033333" value="0"><output id="lesson-clock">0,0 / 12 s</output></div></div>
<div class="demo-copy"><div><div class="eyebrow" id="audience-kicker"></div><h3 id="audience-title"></h3><p id="audience-copy"></p></div><div class="card"><p id="audience-camera"></p><p id="audience-acting"></p><p id="audience-action"></p></div></div>
''')

section('criancas','Crianças: fazer perceber antes de pedir o nome.', '''
<p class="intro">Entre 5 e 10 anos, a aula precisa de continuidade visual, personagens próximos e relações concretas, sem usar a mesma fala ou a mesma tarefa para as três faixas.</p>
@@CHILD_PROFILES@@
<h3 style="margin-top:30px">Direção de arte · Descobrir fazendo</h3>
<p>Formas arredondadas, contorno consistente, fundos claros e áreas de cor controladas. O amarelo do Zappy e o azul da marca organizam a atenção; o quadro inteiro não disputa saturação. O objeto da ação se distingue do cenário pela forma, pela posição e pelo contraste. A cor reforça, mas nunca é a única indicação de “certo”, “errado”, “aberto” ou “fechado”.</p>
<p>Dedé e Debinha usam o desenho infantil oficial, com o cabelo e os óculos do acervo. A roupa é de criança e de cada um: Dedé de camiseta azul-marinho com estrela e tênis vermelho, Debinha de vestido rosa com legging. Helena e Júlio continuam adultos nas três linguagens: muda a atuação e a composição, nunca a idade deles.</p>
<h3 style="margin-top:30px">Atuação, câmera e ritmo</h3>
<p>Plano conjunto de personagem e objeto para estabelecer a ação; detalhe só depois que a localização está clara. O olhar antecipa a área de interesse, o gesto confirma e o conteúdo muda. Ao revelar um resultado, gestos e fundo param para permitir a comparação. Uma reação curta do Zappy pode marcar a surpresa, longe do resultado.</p>
<p>Na Faísca, o gesto do professor é parte da resposta: “uma palma para a flor, mãos ao alto para a abelha”. Por isso, o elenco infantil tem poses de corpo inteiro para bater palma, levantar as mãos, apontar e esperar. A pausa em que a criança aponta junto é marcada na folha de exposição e não recebe boca mexendo.</p>
<div class="note green"><strong>Como fica no piloto de Computação</strong>A fila do jardim aparece figura por figura, o dedo de Helena percorre os pares e os dois últimos lugares continuam vazios. Completar a fila é o Faça você; o vídeo para antes.</div>
''')

section('adolescentes','Adolescentes: espaço para hipótese e autoria.', '''
<p class="intro">O amadurecimento aparece no tipo de problema, na autonomia e na justificativa pedida. Alongar o personagem e trocar a paleta não basta.</p>
@@TEEN_PROFILES@@
<h3 style="margin-top:30px">Direção de arte · Laboratório de ideias</h3>
<p>Flat 2D com proporções que se aproximam das adultas a cada estágio. A cena é uma bancada de projeto: objeto, estado e hipótese ocupam áreas fixas. Base azul e superfícies claras, com magenta e violeta como acentos de trabalho. Grades e painéis entram quando ajudam a comparar.</p>
<p>Dedé e Debinha têm três versões: Inventor, Arquiteto e Visionário. Muda a proporção do corpo, o desenho do rosto, a postura, a amplitude do gesto e a roupa, que amadurece com eles: camisa aberta e jaqueta jeans aos 11–12, moletom e cardigã aos 13–14, jaqueta e blazer aos 15–17. O cabelo, os óculos e a cor de cada um continuam. Aos 11–12 anos o desenho não antecipa uma aparência adulta; aos 15–17 não volta à miniatura infantil.</p>
<h3 style="margin-top:30px">Atuação, câmera e ritmo</h3>
<p>O jovem aparece propondo, verificando ou revendo uma decisão. As expressões são mais contidas e o humor vem da situação. O Zappy pergunta “Como você verificaria isso?” em vez de comemorar cada clique. Discordância aparece com respeito, sem ridicularizar quem errou.</p>
<p>O plano de comparação é a ferramenta principal: duas condições com o mesmo estado inicial, cálculo ao lado do resultado, hipótese ao lado do teste. A câmera fica parada durante a leitura de números, de código ou de um fluxo. Anotação nunca cobre a informação usada para justificar a previsão.</p>
<div class="note green"><strong>Como fica no piloto de Educação financeira</strong>A verba de R$ 180 vira uma barra em escala fixa. A reserva se separa, as impressões ocupam a sua parte e o espaço do suporte fica pontilhado com um “?”. Por fim, os cartões do painel e do varal ficam ao lado do trecho livre, na mesma escala, e a pergunta fica com o estudante: quais cabem sem mexer na reserva?</div>
''')

section('adultos','Adultos: clareza, aplicação e respeito ao iniciante.', '''
<p class="intro">O Realizador vai de 18 anos em diante. Pais e educadores são papéis com cursos próprios; não são uma faixa etária, nem pessoas necessariamente experientes em tecnologia.</p>
<div class="grid"><article class="card"><span class="tag">REALIZADOR</span><h3>Aplicar com critério</h3><p>Objetivo dito no começo, problema, relação e comparação de casos. Uma demonstração operacional deixa reproduzir os passos e reconhecer o resultado.</p></article><article class="card"><span class="tag">PAIS</span><h3>Apoiar sem tomar a tarefa</h3><p>A cena mostra o que observar na criança, que pergunta fazer e como reconhecer uma dificuldade de operação. A ajuda nunca vira o adulto fazendo pela criança.</p></article><article class="card"><span class="tag">EDUCADORES</span><h3>Observar e intervir</h3><p>A aula explicita o que a atividade torna observável, que respostas são evidência e que apoio oferecer antes de antecipar a solução.</p></article></div>
<h3 style="margin-top:30px">Direção de arte · Entender para aplicar</h3>
<p>Fundo claro, azul profundo para a estrutura, títulos precisos e espaço livre. O amarelo mantém o vínculo com a marca em detalhes. O flat adulto continua acolhedor, com o mesmo traço da família, sem cara de anúncio, sem expressões exageradas e sem decoração disputando espaço com os diagramas.</p>
<p>No Realizador, André e Débora protagonizam os exemplos. Em <i>Pensar também se treina</i>, Helena conta como mãe uma semana imaginada com Júlio, Debinha (8 anos) e Dedé (12 anos). Nas falas diretas, Debinha e Dedé falam com a própria voz, com a idade deles (8 e 12 anos), ouvida num teste antes de gravar. Só quem fala articula a boca.</p>
<h3 style="margin-top:30px">Operação e acessibilidade</h3>
<p>Plano amplo da ferramenta, controle destacado, gesto completo e retorno visível. Quando a aula ensina a própria plataforma, a tela é captura real ou vem em peças SVG extraídas do editor, com as posições medidas nele. Interface desenhada de memória não entra.</p>
<div class="note green"><strong>Como fica no piloto dos pais</strong>Helena abre o curso, a família entra pela cena da quinta à noite e a folha do Dedé mostra cinco pedidos “urgentes”. O papel desliza, cobre quatro linhas e a primeira fica legível. A estratégia aparece; a fala explica por que ela ajuda.</div>
''')

section('familia','Redesenhar a família é criar um acervo de atuação.', '''
<p class="intro">A família do acervo é a referência de identidade. O desenho flat preserva rosto, cabelo e óculos, veste cada personagem de acordo com a idade, o sexo e a função, e acrescenta a estrutura para animar.</p>
<div class="table-wrap"><table><thead><tr><th>Personagem</th><th>Marcas de identidade</th><th>Construção para animar</th></tr></thead><tbody>
<tr><td>Helena e Júlio</td><td>Helena: cachos escuros e óculos de tartaruga; como professora, casaco leve ocre com forro coral, blusa creme, calça ajustada verde-petróleo e pingente dourado. Júlio: cabelo curto castanho e óculos pretos retangulares; sobrecamisa cinza sobre a camiseta azul-marinho dos professores e calça cáqui.</td><td>Frente e três quartos, gestos de condução (apontar, apresentar, palma, mãos ao alto, escuta), expressões e dez poses de boca.</td></tr>
<tr><td>Dedé e Debinha · crianças</td><td>Dedé: cabelo preto, óculos pretos, camiseta azul-marinho com estrela e tênis vermelho. Debinha: cabelo castanho ondulado com franja, óculos magenta, vestido rosa de gola clara, legging e sapatilha rosa.</td><td>Proporção infantil, curiosidade, dúvida e descoberta; as mesmas poses de gesto do professor para a criança imitar.</td></tr>
<tr><td>Dedé e Debinha · adolescentes</td><td>Os mesmos rostos, cabelos e óculos, em três estágios: 11–12, 13–14 e 15–17. Dedé continua no azul e no tênis vermelho; Debinha, no rosa.</td><td>Muda anatomia, rosto, atuação e roupa: camisa aberta, moletom e jaqueta para ele; jaqueta jeans com saia, cardigã com jeans e blazer para ela.</td></tr>
<tr><td>André e Débora · adultos</td><td>André: camisa azul-marinho por dentro da calça preta, com cinto. Débora: camisa rosa por dentro da calça azul-marinho, cinto fino e sapatilha creme. Mesmos rostos, cabelos e óculos.</td><td>Proporções adultas, gestos e papéis do Realizador.</td></tr>
<tr><td>Família dos cursos para pais</td><td>Helena, Júlio, Debinha (8) e Dedé (12).</td><td>Usar Debinha criança e Dedé Inventor nas cenas da família atual.</td></tr>
<tr><td>Zappy</td><td>Arte oficial, sem redesenho.</td><td>Usa os controles de fala, asas e voo do projeto oficial no EdiSVG.</td></tr>
</tbody></table></div>
<p>Quem faz reconhecer o mesmo Dedé aos 6 e aos 16 anos é o rosto, o cabelo e os óculos, mais uma cor-assinatura: azul-marinho e tênis vermelho na linha de Dedé, rosa na de Debinha, azul-marinho na camiseta do Júlio. A roupa muda com a idade, o sexo e a função, e cada cena pode trocá-la (casaco, avental, uniforme da escola, roupa de festa) sem redesenhar o personagem: o figurino é uma camada própria do rig.</p>
<div class="note"><strong>Doze desenhos da família, <a href="#vivi">Vivi, psicóloga convidada</a>, e o Zappy oficial.</strong>Cada desenho é SVG com peças separadas e foi importado e validado no formato do EdiSVG. <a href="revisao-visual.html">Compare cada um com a imagem de referência, de perto, com as mãos e os cenários.</a></div>
@@CAST_GALLERY@@
<h3 style="margin-top:30px">Como o desenho se completa</h3>
<ol><li><b>Vistas.</b> Frente pronta; três quartos para Helena, Júlio e o estágio de cada piloto. Perfil e costas só quando uma cena pedir. Espelhar a frente não cria outra vista.</li><li><b>Poses de gesto.</b> Palma, mãos ao alto, apresentar, apontar com os dois braços, escuta e pensar, com mãos desenhadas para cada pose.</li><li><b>Expressões.</b> Curiosidade, dúvida, descoberta, atenção e satisfação, cada uma como um conjunto de olhos, sobrancelhas, boca e inclinação.</li><li><b>Família dos pais.</b> Júlio, Debinha criança e Dedé Inventor contracenam com Helena.</li><li><b>Teste de atuação.</b> Uma fala curta, um apontar, um olhar para o objeto e uma reação por personagem, sem emendas no cotovelo nem óculos fora do nariz.</li></ol>
<p>O desenho é feito com curvas simples e peças intencionais. A vetorização automática de uma imagem 3D gera milhares de fragmentos de sombra, impossíveis de articular; imagens geradas servem só como referência de aparência.</p>
''')

section('rig','Cabeça, olhos, boca e braços com controles separados.', '''
<p class="intro">Um SVG pode ser editável e ainda assim difícil de animar. A estrutura separa as peças, guarda os pivôs e troca uma expressão sem redesenhar o corpo.</p>
<div class="lab"><div class="stage"><svg id="rig-svg" viewBox="0 0 960 760" role="img" aria-label="Personagem vetorial com olhos, boca e braço articulados"><rect width="960" height="760" fill="#edf3fc"/><path d="M55 716H905" stroke="#bdcbe0" stroke-width="2"/><g id="rig-host">@@RIG_INITIAL@@</g><g fill="#52637e" font-size="23"><text x="555" y="125">CABEÇA + CABELO</text><text x="555" y="171">OLHOS + PÁLPEBRAS</text><text x="555" y="217">BOCAS SUBSTITUÍVEIS</text><text x="555" y="355">OMBRO → COTOVELO</text><text x="555" y="401">MÃO INDEPENDENTE</text><text x="555" y="620">QUADRIL → JOELHO</text></g><g stroke="#9cafca" fill="none"><path d="M340 117H525M295 164H525M285 211H525M358 350H525M352 397H525M285 614H525"/></g></svg></div>
<div class="lab-controls"><label>Personagem<select id="rig-character">@@CAST_OPTIONS@@</select></label><label>Lado do gesto<select id="rig-side"><option value="d">À direita da imagem</option><option value="e">À esquerda da imagem</option></select></label><div class="toolbar"><button type="button" data-rig-mode="blink">Piscar</button><button type="button" data-rig-mode="look">Olhar</button><button type="button" data-rig-mode="gesture">Apontar</button><button type="button" data-rig-mode="talk">Bocas</button></div><label>Fechamento dos olhos<input id="rig-blink" type="range" min="0" max="1" step=".02" value="0"></label><label>Direção do olhar<input id="rig-look" type="range" min="-6" max="6" step=".2" value="0"></label><label>Gesto do braço<input id="rig-gesture" type="range" min="0" max="1" step=".02" value="0"></label><label>Pose de boca<select id="rig-mouth"><option>rest</option><option>MBP</option><option>A</option><option>E</option><option>I</option><option>O</option><option>U</option><option>FV</option><option>L</option><option>SZ</option></select></label><div class="toolbar"><button type="button" id="rig-pause">Pausar</button><button type="button" id="rig-reset">Repouso</button></div><p class="lab-state" id="rig-state" aria-live="polite">Controles do laboratório: cada um move só a sua peça.</p></div></div>
@@RIG_TEMPLATES@@
<div class="table-wrap"><table><thead><tr><th>Peça</th><th>Construção</th><th>Teste de aceitação</th></tr></thead><tbody>
<tr><td>Corpo e membros</td><td>Grupos aninhados: tronco, braço, antebraço, mão; coxa, canela e pé. Pivôs explícitos e áreas de encaixe sob as mangas.</td><td>Gesto extremo sem fissura, sem inversão de camada e sem pé deslizando.</td></tr>
<tr><td>Cabeça e cabelo</td><td>Cabelo de trás atrás do pescoço e cabelo da frente sobre o rosto; a cabeça leva rosto, óculos e boca juntos.</td><td>Inclinar não desloca os óculos; o cabelo não atravessa as mãos.</td></tr>
<tr><td>Olhos</td><td>Branco, íris e pupila, máscara de pálpebra e olho fechado. O olhar anda dentro do limite; a sobrancelha comunica a intenção.</td><td>A piscada fecha sem expor peças; os olhos se leem no tamanho final.</td></tr>
<tr><td>Boca</td><td>Dez poses alinhadas: repouso, MBP, A, E, I, O, U, FV, L e SZ.</td><td>Trocas sem salto de posição; repouso nas pausas; o canto da boca não sai do rosto.</td></tr>
<tr><td>Mãos</td><td>Aberta, apresentar e apontar, com lado anatômico registrado no arquivo; palma e mãos ao alto entram com as poses de gesto.</td><td>O dedo indica o objeto certo sem cobri-lo; o gesto tem preparação e volta ao repouso.</td></tr>
<tr><td>Expressão</td><td>Conjunto de olhos, sobrancelha, boca, inclinação e postura, separado da velocidade do corpo.</td><td>Dúvida e curiosidade legíveis sem caricatura; a expressão não muda sozinha durante a fala.</td></tr>
</tbody></table></div>
<h3>Da narração para a boca</h3>
<p>A voz é gerada no ElevenLabs a partir do texto aprovado do roteiro, pelo endpoint que devolve o áudio junto com o tempo de cada caractere. Esse tempo alimenta uma tabela de poses para o português: vogais abertas em A, E e O; I e U nas fechadas; MBP nos encontros de lábios; FV nos dentes; L e SZ nas consoantes que mostram a língua ou os dentes. Cada pose dura no mínimo dois quadros, e as pausas marcadas no roteiro voltam ao repouso. Nos planos próximos, a equipe ajusta à mão as poses que ficarem visivelmente fora; nos planos médios e gerais, a tabela basta.</p>
<p>A cena tem um relógio único e todos os controles são calculados a partir dele. A mesma cena em 4,2 s mostra o mesmo estado no preview e no render, venha de onde vier. Piscadas e gestos são marcados na cena, sem aleatoriedade, para que duas exportações saiam iguais.</p>
<pre>personagem/helena/frente
  sombra
  cabelo-tras
  perna-e / coxa → canela → pe
  perna-d / coxa → canela → pe
  tronco
  braco-e / ombro → antebraco → mao
  braco-d / ombro → antebraco → mao
  cabeca [pivo no pescoço]
    rosto / orelhas
    olhos-e-d / pupilas / palpebras
    sobrancelhas / nariz / bocas
    oculos / cabelo-frente</pre>
<p class="mini">Os arquivos SVG marcam as peças com <code>data-part</code> e <code>data-viseme</code>. Na importação para o EdiSVG, essas marcas viram nomes de grupo, e a hierarquia é preservada.</p>
''')

section('camera','A câmera escolhe o que precisa ser visto agora.', '''
<p class="intro">Em 2D, o enquadramento é uma transformação do grupo da cena. Primeiro se decide a informação, depois o plano e só então o movimento.</p>
<div class="tabs" aria-label="Planos de câmera"><button type="button" data-camera="geral" aria-pressed="true">Geral</button><button type="button" data-camera="medio" aria-pressed="false">Médio</button><button type="button" data-camera="proximo" aria-pressed="false">Próximo</button><button type="button" data-camera="detalhe" aria-pressed="false">Detalhe</button><button type="button" data-camera="comparacao" aria-pressed="false">Comparação</button><button type="button" data-camera="superior" aria-pressed="false">Superior</button></div>
<div class="stage" id="camera-stage">@@CAMERA_STAGE@@</div><div class="toolbar"><button type="button" id="camera-play">Demonstrar aproximação</button><label class="check"><input id="camera-guides" type="checkbox" checked>Ver guias de segurança</label></div><p id="camera-description"></p>
<div class="table-wrap"><table><thead><tr><th>Plano</th><th>Quando usar</th><th>O que controlar</th></tr></thead><tbody>
<tr><td>Geral / conjunto</td><td>Estabelecer ambiente, personagens e a relação entre os objetos.</td><td>O objeto central não vira detalhe irreconhecível; o sentido da ação se mantém entre cortes.</td></tr>
<tr><td>Médio</td><td>Condução do professor e gesto dirigido a um objeto próximo.</td><td>Mãos e rosto na área segura; o professor não invade o conteúdo.</td></tr>
<tr><td>Próximo</td><td>Dúvida, reação ou fala curta em que a expressão importa.</td><td>Nunca sustentar enquanto a voz explica algo fora do quadro.</td></tr>
<tr><td>Detalhe</td><td>Número, figura, campo ou peça difícil de perceber no todo.</td><td>Localizar primeiro no todo e voltar ao contexto depois.</td></tr>
<tr><td>Comparação</td><td>Antes e depois, hipótese e resultado, cálculo e consequência.</td><td>Escala e estado inicial iguais; animar só o lado que está em discussão.</td></tr>
<tr><td>Superior / esquema</td><td>Trajeto, tabuleiro, posição e relação espacial.</td><td>Vista desenhada para isso, nunca o desenho frontal achatado.</td></tr>
</tbody></table></div>
<h3>Continuidade e camadas</h3><p>O <b>mundo</b>, que recebe translação e escala, fica separado do <b>quadro de interface</b>, com título, legenda e orientação. Assim, uma aproximação não aumenta a legenda nem a empurra para fora da tela.</p>
<p>Para centralizar um ponto <code>(cx, cy)</code> com escala <code>z</code> num quadro 1920 × 1080, o grupo do mundo recebe <code>translate(960 − cx × z, 540 − cy × z) scale(z)</code>. A aproximação interpola centro e escala com aceleração e desaceleração suaves; o corte direto vale quando não há deslocamento a acompanhar.</p>
<p>Com dois personagens, cada um mantém o seu lado e a direção dos olhares entre planos. Quando a fala aponta um objeto, olhar e gesto convergem para ele. Em quadro de procedimento, a câmera fica parada: mexer durante um arrasto ou a leitura de uma barra apaga a relação que queremos mostrar. Zoom contínuo “para dar vida” não entra.</p>
<p class="mini">O EdiSVG já tem posições média e próxima e guias em 1920 × 1080 (<code>presenterFraming.ts</code>). As guias desta página são as mesmas margens de segurança.</p>
''')

section('movimento','Cada animação tem entrada, mudança e repouso.', '''
<p class="intro">O repertório é pequeno e preciso. Reutilizar mecanismos reduz trabalho e deixa a linguagem consistente; a razão pedagógica de cada um continua sendo da cena.</p>
<div class="table-wrap"><table><thead><tr><th>Mecanismo</th><th>Construção em SVG</th><th>Regra de direção</th></tr></thead><tbody>
<tr><td>Apontar e olhar</td><td>Rotação de braço e antebraço; troca de mão; pupila e cabeça orientadas.</td><td>Preparar, manter o alvo visível e recolher. O braço não balança durante a frase.</td></tr>
<tr><td>Piscada</td><td>Máscara de pálpebra e olho fechado, marcados na linha do tempo.</td><td>Breve, fora do instante importante de uma expressão.</td></tr>
<tr><td>Contorno progressivo</td><td>Traço com comprimento normalizado, revelado por tracejado ou máscara.</td><td>Envolver a parte que interessa, como o par na fila ou a pata em V03; nunca tudo ao mesmo tempo.</td></tr>
<tr><td>Barra e escala</td><td>Retângulos em escala fixa, divididos por valor.</td><td>A escala não muda durante a comparação; a parte desconhecida fica pontilhada.</td></tr>
<tr><td>Trajeto e arco</td><td>Caminho geométrico com revelação e marcador temporal.</td><td>Números e escala fixos, como em V10; os passos anteriores ficam quando servem para comparar.</td></tr>
<tr><td>Cópia de peça</td><td>Uma instância sai da paleta e segue o trajeto; o original fica.</td><td>O destino é sinalizado antes.</td></tr>
<tr><td>Troca de pose</td><td>Substituição de grupos para poses muito diferentes; interpolação só entre caminhos de mesma topologia.</td><td>Conferir emendas, ordem e número de pontos.</td></tr>
<tr><td>Paralaxe discreta</td><td>Planos de fundo com deslocamentos diferentes.</td><td>Só para ambientar; para quando há leitura ou comparação.</td></tr>
</tbody></table></div>
<h3>Transição também comunica estrutura</h3><p>Corte para trocar de representação; fusão curta para passar de um caso ao outro (o jardim que vira noite no piloto 1); deslocamento para continuidade espacial; íris para mudar de ambiente com tom lúdico. A íris de V01 fecha a cena anterior num círculo e não é zoom de câmera; a versão abaixo reconstrói esse mecanismo com uma máscara circular.</p>
<div class="toolbar"><label>Transição<select id="transition-kind"><option value="iris">Íris circular</option><option value="fade">Fusão</option><option value="slide">Deslocamento</option><option value="cut">Corte</option></select></label><button type="button" id="transition-play">Demonstrar transição</button></div><div class="stage" id="transition-stage">@@TRANSITION_STAGE@@<div class="controls"><span class="mini">Posição</span><label class="sr-only" for="transition-time">Tempo da transição</label><input id="transition-time" type="range" min="0" max="2" step=".033333" value="0"><output id="transition-clock">0,0 / 2 s</output></div></div>
<h3>Folha de exposição do fragmento do piloto 1</h3><p>Esta é a marcação da aba de Computação do capítulo 5. Na produção, os tempos saem do áudio gerado.</p>
<div class="table-wrap"><table><thead><tr><th>Tempo</th><th>Fala</th><th>Ação</th><th>O que fica parado</th></tr></thead><tbody><tr><td>0,0–2,7 s</td><td>Debinha enfeitou o jardim. Uma flor, uma abelha.</td><td>Helena fala olhando a fila; Debinha olha a fila.</td><td>Cordão, figuras e lugares vazios.</td></tr><tr><td>2,9–6,1 s</td><td>Outra flor, outra abelha. Percebeu o pedacinho que volta?</td><td>Helena aponta; o dedo percorre as quatro figuras; um arco envolve cada par.</td><td>Figuras e câmera.</td></tr><tr><td>6,2–8,8 s</td><td>Vou bater uma palma para a flor e levantar as mãos para a abelha.</td><td>Os nomes dos gestos aparecem sobre cada figura; Helena gesticula.</td><td>Fila e arcos.</td></tr><tr><td>9,2–12,0 s</td><td>Vamos repetir? Agora faltam dois enfeites.</td><td>Os dois lugares vazios pulsam; Helena volta ao repouso.</td><td>Tudo; nada é preenchido.</td></tr></tbody></table></div>
<label class="check no-print"><input id="reduce-motion" type="checkbox">Reduzir movimento nas demonstrações desta página</label><p class="mini">A preferência do sistema vale na abertura. Com a redução ligada, os botões mostram o estado final e os controles de posição deixam consultar os intermediários. Nada toca sozinho, e iniciar um exemplo pausa o anterior.</p>
''')

section('roteiros','Três pilotos com roteiros que já existem.', '''
<p class="intro">Os pilotos são o primeiro vídeo de três cursos da primeira onda, cada um numa linguagem, e nenhum deles tem vídeo gravado. A fala é a do roteiro, sem mudança de texto; o storyboard abaixo transforma as marcações “Na tela” em planos, movimento e função.</p>
<p>Os tempos são estimados pelo número de palavras de cada fala e ficam definitivos quando o áudio for gerado. Depois de aprovado, cada storyboard volta para o roteiro do curso como a nova seção “Na tela”, para que a fonte continue sendo uma só.</p>
@@STORYBOARDS@@
<div class="note"><strong>O vídeo explica a ideia e passa a vez.</strong>Nos três pilotos, a cena termina numa pergunta, num lugar vazio ou numa estratégia a testar. O Faça você, as pistas do Zappy e as atividades continuam como estão no roteiro; o vídeo não antecipa as respostas nem a ordem dos testes.</div>
<h3>Como o piloto vira o curso inteiro</h3><p>Cada aula é organizada em unidades de questão → observação → transformação → síntese → vez do aluno. Professor, cenário e diagramas se repetem dentro do curso; o que muda é o conteúdo da transformação. A duração nasce do roteiro e da fala, sem cortar para caber num tempo fixo.</p>
''')

section('producao','A ferramenta já tem a base. O fluxo se fecha com os pilotos.', '''
<p class="intro">O código do Informach Apps já tem autoria, rig, narração e a ligação com o EdiAula. O trabalho é ligar essas peças numa cadeia sem HeyGen e conferir o arquivo final.</p>
<div class="table-wrap"><table><thead><tr><th>O que existe no código</th><th>O que isso dá</th><th>O que fazemos</th></tr></thead><tbody>
<tr><td>Importação e serialização <code>.edisvg</code> (<code>scripts/cursos/lib/edisvg.ts</code>)</td><td>Criar cenas por programa, com IDs estáveis e trilhas.</td><td>Os 12 desenhos da família, a Vivi e as cenas dos pilotos passam por essa etapa.</td></tr>
<tr><td>Rig em <code>apps/edisvg/src/shared/rig.ts</code> e <code>packages/edi-motion/src/rig</code></td><td>Ossos, vínculos, deformação e interpolação.</td><td>Ligar os pivôs dos personagens ao rig e testar os gestos dos pilotos.</td></tr>
<tr><td>Pipeline de narração e palavras (<code>pipelineEngine.ts</code>, <code>narration.ts</code>)</td><td>Áudio e tempo das palavras para distribuir as cenas.</td><td>Acrescentar a tabela de poses de boca do capítulo 10 e levar o áudio para o arquivo exportado.</td></tr>
<tr><td>Render de vínculo RGBA → WebM VP9 com alfa (<code>src/main/linkRender.ts</code>)</td><td>Personagem com fundo transparente sobre a aula, com atualização versionada.</td><td>Usar nas cenas em que o personagem fica sobre captura real.</td></tr>
<tr><td>Export comum MP4/WebM com fundo opaco</td><td>Cena completa já composta.</td><td>Usar nas cenas totalmente vetoriais, que são a maioria.</td></tr>
<tr><td><code>preparar-pastas.py</code> e <code>editar-parte.sh</code> (aula automática do EdiAula)</td><td>Montagem de pastas e partes, hoje esperando um <code>HeyGen.mp4</code>.</td><td>Trocar a entrada por uma mídia de aula com origem declarada (<code>aula.mp4</code> + <code>origem.json</code>).</td></tr>
<tr><td><code>cena_video.py</code> (FFmpeg)</td><td>Composição de vídeo e cartela.</td><td>Continua para as capturas reais da plataforma.</td></tr>
</tbody></table></div>
<h3>Fluxo de cada aula</h3>
<ol><li><b>Roteiro.</b> O texto do ElevenLabs e as marcações “Na tela” já existem; o storyboard da aula entra no próprio roteiro.</li><li><b>Voz.</b> Gerar a fala da professora e, quando houver, as intervenções de Dedé ou Debinha, com o tempo de cada caractere. Pronúncia de nomes e termos segue o contrato de voz.</li><li><b>Cena.</b> Montar no EdiSVG a partir do acervo: personagens, cenário, objetos e diagramas. Números e geometria vêm do roteiro, nunca de um gerador de imagem.</li><li><b>Atuação e câmera.</b> Marcar olhar, gesto, piscada, plano e o tempo que o resultado fica parado. Boca pela tabela de poses.</li><li><b>Montagem no EdiAula.</b> Juntar narração, cenas e capturas reais; legendas a partir do texto aprovado.</li><li><b>Revisão.</b> Pedagogia, arte, áudio e leitura no player do celular e do computador.</li><li><b>Publicação.</b> Pelo fluxo de cursos de sempre (<code>docs/operations/cursos-passo-a-passo.md</code>), com a capa da parte.</li></ol>
<h3>Voz, pausas e som</h3>
<p>Helena é a professora e a voz de todas as aulas, de Faísca a Realizador, no ElevenLabs. Júlio entra mais adiante, nas aulas de design e na formação de professores. Para crianças, frases concretas e espaço para responder, sem voz artificialmente infantil. Para adolescentes, a hipótese tratada com naturalidade. Para adultos, objetivo, condição e limite ditos com precisão. Acelerar a voz não resolve uma cena longa demais.</p>
<p>Efeito sonoro só confirma uma mudança ou orienta uma ação, e nunca revela a resposta de uma previsão. Música baixa só na abertura e no fecho. Quando a pergunta vai para o aluno, o professor fica em escuta e a cena mostra o que é preciso para pensar. Legendas são revistas depois do áudio aprovado.</p>
<h3>Contrato da cena</h3>
<pre>{
  "curso": "computacao-faisca",
  "clipe": "computacao-faisca-a01-p01",
  "linguagem": "descobrir-fazendo",
  "duracao": "do-audio",
  "assets": ["helena/frente@1", "debinha/crianca/frente@1", "jardim/cordao@1"],
  "voz": {"arquivo": "aulas-faisca.elevenlabs.txt", "trecho": "a01-p01"},
  "camera": [{"de": 0, "plano": "conjunto"}, {"de": 2.9, "plano": "detalhe", "alvo": "fila"}],
  "eventos": [
    {"em": 3.1, "alvo": "dedo", "estado": "percorre-fila"},
    {"em": 4.4, "alvo": "arco-par-1", "estado": "revelado"},
    {"em": 9.2, "alvo": "lugares-vazios", "estado": "pulsa"}
  ],
  "revisao": {"pedagogia": "pendente", "arte": "pendente"}
}</pre>
<p class="mini">Esse JSON organiza cada cena e é convertido para o formato do EdiSVG pelo <code>edisvg.ts</code>.</p>
<p>Analogias e “memes” dos roteiros são desenhados em vetor, no mesmo traço da aula. Vídeo gerado por IA não entra na linguagem principal: personagens, diagramas e objetos são autorais, e a plataforma aparece por captura real.</p>
''')

section('acervo','Organizar para reutilizar e corrigir uma vez.', '''
<p class="intro">O repositório guarda referência, fonte vetorial, metadados e estado de aprovação. Uma imagem do acervo e um personagem pronto para animar são coisas diferentes, e cada uma tem o seu lugar.</p>
<pre>art/aulas/
  catalogo.json                 # referências do acervo
  flat-2d/
    prototipos.json             # 12 desenhos da família + Vivi + Zappy oficial
    prototipos/*.svg            # fonte vetorial, peças separadas
    edisvg/*.edisvg             # projetos importados no EdiSVG
    ilustracoes/*.svg           # cenários e objetos
    desenho-personagens.py      # gerador dos desenhos
  personagens/{id}/{idade}/{vista}/     # a partir dos pilotos
    fonte.svg  rig.edisvg  manifest.json
    poses/  bocas/  expressoes/
  cenarios/  objetos/  diagramas/  cenas/{curso}/</pre>
<div class="grid two"><article class="card"><h3>Manifesto de cada peça</h3><p>ID estável, nome, faixa, vista, versão, referência de origem, autoria e revisão, paleta, dimensões, pivôs, dependências e estado: referência, desenho, aprovado em arte ou pronto para render.</p></article><article class="card"><h3>Componentes de cena</h3><p>Cartão de pergunta, entrada do professor, objeto em foco, comparação de estados, fila e padrão, barra de valores, reta numérica, fluxo, captura com destaque e fecho com a vez do aluno.</p></article></div>
<h3 style="margin-top:30px">Perfil SVG de produção</h3><p>Grupos, caminhos e formas básicas; IDs únicos por instância, coordenadas coerentes e pivôs documentados. Nenhuma imagem raster nos personagens, nenhum filtro caro, link remoto ou dependência escondida. Texto da cena com a fonte da marca empacotada na autoria e convertida em contorno na saída, com o texto original guardado no roteiro.</p>
<p>Biblioteca dos pilotos: Helena, Júlio, Debinha criança, Dedé criança, Debinha Arquiteto, Júlio, Debinha e Dedé, com o Zappy oficial. Cenários do jardim, do céu, da bancada e da sala. Objetos e diagramas: fila e cordão, barra de valores, folha com papel, ciclo de quatro passos. As outras idades e vistas entram curso a curso.</p>
''')

section('qualidade','Aprovar a aprendizagem, a imagem e o arquivo final.', '''
<p class="intro">Uma aula está pronta quando ajuda o aluno, conserva a identidade da família e passa pelo fluxo real até o player.</p>
<div class="table-wrap"><table><thead><tr><th>Revisão</th><th>Pergunta</th><th>Critério de aprovação</th></tr></thead><tbody>
<tr><td>Pedagogia</td><td>O aluno prevê, explica ou aplica a relação num caso novo?</td><td>Respostas do Faça você e observação da equipe pedagógica; interesse sozinho não basta.</td></tr>
<tr><td>Faixas e apoios</td><td>As bordas (5–6, 9–10, 11–12, 15–17) acessam a tarefa?</td><td>Dificuldade de leitura, de conceito e de operação registradas separadamente.</td></tr>
<tr><td>Identidade</td><td>A família é reconhecível e a idade parece a certa?</td><td>Comparação lado a lado com o acervo, incluindo atuação, proporção e figurino.</td></tr>
<tr><td>Vetores e rig</td><td>As peças continuam editáveis e articuladas?</td><td>Sem raster no personagem, sem IDs em conflito, sem juntas abertas.</td></tr>
<tr><td>Voz e boca</td><td>A fala é clara e a boca acompanha?</td><td>Escuta humana do render; pausas, pronúncia e sincronia corrigidas.</td></tr>
<tr><td>Render e player</td><td>O arquivo final conserva tempo, alfa, fontes e áudio?</td><td>Ida e volta EdiSVG–EdiAula, exportação e reprodução no celular e no computador.</td></tr>
<tr><td>Manutenção</td><td>Corrigir uma frase exige refazer quanto?</td><td>Uma frase nova regera a voz e o trecho da cena, sem reanimar a aula inteira.</td></tr>
</tbody></table></div>
<h3>Leitura no tamanho real do player</h3><p>Um quadro Full HD reduzido no celular encolhe o texto: tamanho exibido ≈ tamanho na cena × largura do player ÷ 1920. Uma letra de 40 px vira cerca de 7,5 px num player de 360 px. Por isso, os textos dentro da cena têm no mínimo 56 px, os rótulos têm até seis palavras e a legenda fica com o player. Quando uma cena precisa de muito texto, ela é dividida em dois planos.</p>
<h3>Acessibilidade desde o roteiro</h3><p>A fala explica a relação essencial, mesmo quando a mudança é visual. Legendas revistas, transcrição e, nos diagramas, uma versão consultável na página da aula, seguindo a <a href="https://www.w3.org/WAI/media/av/">orientação de mídia acessível da W3C</a>. A cor nunca é a única pista: rótulo, posição e forma acompanham. Sem flashes, e com animação que para durante a leitura.</p>
<h3>Teste dos pilotos</h3><p>Cada piloto é publicado em staging, no curso dele, e acompanhado pela equipe pedagógica com três pessoas da faixa: três crianças da Faísca, três adolescentes do Arquiteto e três responsáveis. Antes, a equipe registra o que cada um já sabe; durante, as pausas, os pedidos de ajuda e para onde vai a atenção; depois, o Faça você e uma pergunta de transferência. O interesse é anotado à parte. Esses registros decidem os ajustes antes da produção do curso inteiro.</p>
''')

section('economia','Implantação e custo de autoria.', '''
<p class="intro">Sem o HeyGen, a etapa do avatar sai das aulas novas. O custo passa a ser o acervo, feito uma vez, e a autoria de cada aula: voz, cena, revisão e render.</p>
<div class="grid two"><article class="card"><h3>Investimento inicial</h3><p>Poses de gesto, expressões e vistas dos personagens, a família dos pais, cenários e componentes de cena, a tabela de bocas e a troca da entrada HeyGen nos scripts do EdiAula.</p></article><article class="card"><h3>Custo de cada aula</h3><p>Voz no ElevenLabs, montagem da cena, atuação, revisão e render. As horas de cada etapa são medidas nos pilotos e viram a referência dos cursos.</p></article></div>
<h3 style="margin-top:35px">Sequência de implantação</h3>
<div class="table-wrap"><table><thead><tr><th>Etapa</th><th>Entrega</th><th>Quando avança</th></tr></thead><tbody>
<tr><td>1 · Elenco dos pilotos</td><td>Poses de gesto e expressões de Helena, Júlio, Debinha criança e Arquiteto, Dedé criança; Dedé Inventor e a família reunida.</td><td>Família reconhecida lado a lado com o acervo.</td></tr>
<tr><td>2 · Cadeia técnica</td><td>Tabela de bocas no EdiSVG, áudio no arquivo exportado e entrada neutra no EdiAula.</td><td>Um trecho de 20 s sai do EdiSVG, passa pelo EdiAula e toca no player com voz e boca.</td></tr>
<tr><td>3 · Três pilotos</td><td>Os três clipes do capítulo 13, completos, publicados em staging.</td><td>Teste da equipe pedagógica registrado e ajustes feitos.</td></tr>
<tr><td>4 · Primeira onda</td><td>Pensamento computacional, Computação, Matemática, Educação financeira e o curso dos pais, aula a aula, nessa ordem.</td><td>Cada curso revisado e publicado pelo fluxo de cursos.</td></tr>
<tr><td>5 · Substituição dos cursos de jogos</td><td>Os novos cursos de criação de jogos já nascem nesta linguagem.</td><td>Quando cada curso novo for escrito.</td></tr>
</tbody></table></div>
<h3 style="margin-top:30px">Comparar com os números da operação</h3><p class="mini">Preencha com as horas e custos medidos nos pilotos e com o custo atual por minuto aprovado. A conta mostra a diferença por minuto e em quantos minutos o investimento se paga.</p>
<form id="cost-form"><div class="cost-grid"><label>Investimento inicial · R$<input id="cost-initial" type="number" min="0" step=".01" inputmode="decimal"></label><label>Processo atual · R$/min<input id="cost-old" type="number" min="0" step=".01" inputmode="decimal"></label><label>Novo processo · R$/min<input id="cost-new" type="number" min="0" step=".01" inputmode="decimal"></label><label>Volume previsto · minutos<input id="cost-volume" type="number" min="0" step="1" inputmode="numeric"></label></div></form><output class="cost-output" id="cost-result">Preencha investimento e os dois custos por minuto para comparar.</output>
''')

section('fontes','Fontes.', '''
<ol class="source-list"><li><a href="analise-videos.json">Análise dos 11 vídeos</a>, com marcos temporais e adaptações; tempos da captura original.</li><li><a href="../../../art/aulas/catalogo.json">Catálogo das referências da família</a> e <a href="../../../art/aulas/flat-2d/prototipos.json">catálogo dos desenhos flat</a>.</li><li>Roteiros dos pilotos: <a href="../../../docs/aulas-interativas/faisca/computacao/roteiros/aula-1.md">Computação Faísca, aula 1</a> · <a href="../../../docs/aulas-interativas/arquiteto/educacao-financeira/roteiros/olitef-arquiteto-fundamentos-a01.roteiro.md">Educação financeira Arquiteto, aula 1</a> · <a href="../../../docs/aulas-interativas/pais/pensar-tambem-se-treina/pensar-tambem-se-treina-aula-1.roteiro.md">Pensar também se treina, aula 1</a>.</li><li>Guia de Perfis Pedagógicos do Sistema Zero, edição de 06/12/2026.</li><li><a href="https://www.w3.org/TR/SVG2/struct.html">W3C · estrutura de SVG</a>: grupos, definições e instâncias.</li><li><a href="https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps">ElevenLabs · fala com tempo por caractere</a>, base da tabela de bocas.</li><li><a href="https://www.w3.org/WAI/media/av/">W3C WAI · mídia acessível</a>: legendas, transcrição, descrição e player.</li><li><a href="https://pubmed.ncbi.nlm.nih.gov/27789532/">Brame, 2016 · Effective Educational Videos</a>: carga cognitiva, sinalização e aprendizagem ativa.</li></ol>
<p class="mini">Fonte editorial, estilos e gerador desta página estão nesta pasta. A página abre localmente, sem bibliotecas externas.</p>
''')
