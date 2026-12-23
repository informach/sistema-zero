"""Módulo 1 e começo do módulo 2 do curso para professores e educadores: aulas 1 a 5 (fala e folha do storyboard; ver
`__init__.py`).

Mapear o ponto de entrada com três mapas separados (Arquiteto, 8º ano), planejar a explicação do objeto ao símbolo
(Construtor, 4º ano), desenhar uma experiência que ensina (Faísca, preparação de base), criar problemas de três níveis
pela decisão que pedem (Inventor, 6º ano) e dar pistas em degraus depois de perguntar como o aluno pensou (Explorador,
3º ano).

A aula 1, clipe 1, abre o curso (STORYBOARD-EDISVG.md, "A abertura do curso"): o Júlio se apresenta como professor que
prepara turmas para olimpíadas, o Zappy fala uma frase com a própria voz, o Júlio responde pelo nome, as três coisas do
curso aparecem em desenho, como a aula funciona e "Vamos começar?".

Problemas de verdade da idade da turma (autorais, no estilo das provas, todos conferidos): a pizza de oito pedaços (três
oitavos contra um quarto; a Ana comeu mais), as caixas de seis ovos (quarenta e cinco ovos pedem oito caixas), os
tapetes de seis quadradinhos (dois tapetes; girar não faz outro), a lanchonete em três níveis (doze, onze e, no
avançado, nove itens com a prova do limite) e as quatro notas de dez e três moedas de um real (quarenta e três reais).

Vozes: o Zappy só na abertura (aula 1, clipe 1). O Dedé fala na aula 1, clipe 2, na aula 4, clipe 1, e na aula 5,
clipe 1; a Debinha, na aula 2, clipe 1, e na aula 3, clipe 1.
"""
from . import BC, BI, DA, BA, DC, DI, C, F, J, V, X, Z, Zp  # noqa: F401

AULAS = {
 # ───────────── Aula 1 · Mapear currículo, nível e ponto de entrada (turma do 8º ano, Arquiteto)
 1: dict(
  id='mapear-curriculo-nivel-e-ponto-de-entrada',
  turma='arquiteto',
  objetivo='Decidir por onde começar a preparação de uma turma com três mapas separados (a prova que o regulamento define para o ano, o que o perfil da faixa pede e a evidência de um diagnóstico curto) e registrar o que cada aluno fez, sem rótulo.',
  teoria='Três referências diferentes organizam o começo da preparação. O regulamento da olimpíada diz qual prova e qual nível a turma faz, pelo ano escolar. O perfil da faixa, no Guia de Perfis do Sistema Zero, diz o que cabe na idade e quanto apoio dar. Só a observação da turma mostra o que precisa ser ensinado. Antes da primeira lista, um diagnóstico curto, com problemas que olham coisas diferentes (figura, número, leitura de uma situação), separa o que cada aluno já faz sozinho do que pede retomada. O registro descreve ações (desenhou, contou um por um, comparou os números sem olhar o tamanho), não rótulos. Uma lacuna num assunto não tira o desafio dos outros: retome o que falta e mantenha o que a turma já resolve.',
  experiencia='Monte um diagnóstico de três problemas curtos para a sua turma (um de figura, um de número e um que peça para ler uma situação) e escreva, para cada um, o que vai observar e o que fará se a turma travar ali.',
  criterio='Os três problemas observam coisas diferentes; o ponto de partida nasce do que foi observado, não do ano escolar nem de um rótulo.',
  clipes=[
   C('A lista da prova mais difícil', 'arquiteto', [J, Zp, DA, BA], 'sala-de-aula',
     ['abertura-do-curso', 'aviso-da-coordenacao', 'lista-de-provas', 'tres-mapas'],
     'os três mapas, Prova, Perfil e Turma, lado a lado e nenhum marcado, enquanto quem assiste pensa em qual fica de fora na sua turma', [
    F('w', 'Oi, eu sou o Júlio. Sou professor de matemática e preparo turmas para a OBMEP, a OBMEP Mirim e o Canguru.', 'medio', 'Fundo claro do curso; o Júlio de frente, com o figurino de professor. Três fichas discretas aparecem ao lado quando as provas são nomeadas: “OBMEP”, “Mirim”, “Canguru”.', 'j:apresentar/curiosa', 'Júlio', 'apresentar-se', 'aparecer', 'abertura'),
    F('e', 'Este curso é para quem prepara uma turma, de cinco a dezessete anos, e quer que a preparação ensine matemática, e não só treine prova.', 'medio', 'Ao lado do Júlio, uma fila de carteiras de tamanhos diferentes, da menor à maior, sem ninguém sentado.', 'j:apontar-d/atencao', 'fichas', 'dizer do que é o curso', 'aparecer', 'abertura'),
    Z('E se eu nunca tiver preparado ninguém para olimpíada?', 'medio', 'O Zappy entra voando, aceso, e pousa na ponta da fila de carteiras, longe do Júlio.', 'j:repouso/curiosa', 'carteiras', 'fazer a pergunta de quem assiste'),
    F('p', 'Boa pergunta, Zappy! Não precisa ter preparado. Você vai aprender a descobrir por onde a turma começa, a perguntar sem entregar a conta e a organizar o treino até a prova.', 'medio', 'Três desenhos aparecem um de cada vez, quando nomeados: uma lupa sobre uma folha; um balão de pergunta; um calendário com semanas marcadas até uma data.', 'j:apontar-d/atencao z:pensando', 'carteiras', 'contar o que vai fazer', 'aparecer', 'abertura'),
    F('e', 'Em cada aula, você assiste a uma cena com uma turma de uma idade, e depois decide o que faria em dois casos.', 'medio', 'Os três desenhos ficam pequenos, em fila; ao lado, um vídeo e, depois dele, a tela do Faça você com dois cartões.', 'j:apresentar/satisfeita z:saudacao', 'desenhos', 'contar como a aula funciona', 'aparecer', 'abertura'),
    F('c', 'Vamos começar?', 'conjunto', 'A abertura sai da tela; entra a sala de aula do oitavo ano numa manhã de março.', 'j:apresentar/curiosa', 'nada', 'passar à história', 'troca-estado', 'abertura', transicao='iris'),
    F('w', 'No começo do ano, a coordenação avisou: a escola ia inscrever o oitavo ano na OBMEP.', 'conjunto', 'Sala de aula; um aviso da coordenação aparece no mural, com “OBMEP · 8º ano”. A turma em silhuetas nas carteiras; o Dedé e a Debinha na primeira fila.', 'j:apresentar/curiosa d:sentado b:sentado', 'turma', 'situar', 'aparecer', 'aviso-da-coordenacao'),
    F('t', 'Eu separei os problemas mais difíceis das provas antigas do nível dois e dei três na primeira aula. Quase ninguém passou da primeira linha.', 'conjunto', 'O Júlio distribui uma lista grossa; as folhas ficam quase em branco; o Dedé apoia a cabeça na mão; a Debinha vira a folha e volta.', 'j:pensar/duvida d:pensar b:pensar', 'quadro', 'mostrar o efeito', 'troca-estado', 'lista-de-provas'),
    F('c', 'Se fosse a sua turma, por onde você começaria a preparação?', 'medio', 'A pilha de folhas quase em branco parada sobre a mesa do professor.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'lista-de-provas', pausa=3),
    F('n', 'Eu tinha olhado um mapa só, a prova. Para decidir o começo, são três mapas separados.', 'medio', 'O Júlio de frente; a pilha some; três cartões em branco aparecem ao lado dele.', 'j:apresentar/atencao', 'cartões', 'dizer a ideia', 'troca-estado', 'tres-mapas'),
    F('n', 'O regulamento diz qual prova e qual nível a turma faz. O perfil da faixa diz o que cabe na idade e quanto apoio dar. E só um diagnóstico curto mostra o que esta turma já sabe.', 'detalhe', 'Os três cartões ganham rótulo quando nomeados: “Prova”, com o regulamento; “Perfil”, com o desenho de um adolescente; “Turma”, com uma lupa.', '', 'cartões', 'nomear os três mapas', 'aparecer', 'tres-mapas'),
    F('c', 'Na sua turma, qual desses três mapas costuma ficar de fora?', 'detalhe', 'Os três cartões parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-mapas', pausa=3),
    X('u', 'Guarde a sua resposta e clique em Próxima parte.'),
   ]),
   C('A pizza de oito pedaços', 'arquiteto', [J, DA, BA], 'sala-de-aula',
     ['folha-do-diagnostico', 'duas-pizzas', 'caderno-de-registro'],
     'as duas pizzas do mesmo tamanho e o registro de três linhas parados, enquanto quem assiste pensa no diagnóstico da sua turma', [
    F('w', 'Na semana seguinte, eu dei um diagnóstico de três problemas curtos: um de figura, um de contagem e um de frações.', 'conjunto', 'Sala de aula; cada aluno com uma folha de três problemas curtos; o Júlio passa entre as carteiras.', 'j:apresentar/curiosa d:sentado b:sentado', 'turma', 'situar', 'aparecer', 'folha-do-diagnostico'),
    F('t', 'O de figura saiu bem para quase todos. O de frações, não. Era este:', 'detalhe', 'A folha do diagnóstico em detalhe: o problema de figura com vistos; o de frações em destaque, sem marca.', '', 'folha', 'mostrar onde travou', 'contorno', 'folha-do-diagnostico'),
    F('e', 'Uma pizza foi cortada em oito pedaços iguais. A Ana comeu três pedaços, e o Beto comeu um quarto da pizza. Quem comeu mais?', 'detalhe', 'O enunciado em letra grande, com uma pizza de contorno ao lado, sem cortes desenhados.', '', 'folha', 'apresentar o problema', 'aparecer', 'folha-do-diagnostico'),
    F('t', 'Metade da turma marcou o Beto. Na folha do Dedé, estava escrito: quatro é mais que três.', 'medio', 'A folha do Dedé: “Beto”, e embaixo “4 > 3”. Nada é riscado.', 'j:sentado/atencao d:sentado', 'folha', 'mostrar o erro comum', 'aparecer', 'folha-do-diagnostico'),
    V(DA, 'Professor, eu sou bom em geometria, mas fração eu nunca entendi.', 'medio', 'O Dedé fala, encostado na cadeira; a folha fica parada.', 'j:escuta/curiosa', 'folha', 'o rótulo que ele mesmo se dá', tom='[thoughtful]'),
    F('c', 'O que você pediria a ele agora, sem dizer qual fração é maior?', 'medio', 'A folha do Dedé parada sobre a carteira.', 'j:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-diagnostico', pausa=3),
    F('n', 'Eu pedi: desenhe as duas pizzas do mesmo tamanho e pinte o que cada um comeu.', 'medio', 'O Júlio aponta a folha; o Dedé pega o lápis.', 'j:apontar-d/atencao d:sentado', 'folha', 'a pergunta que devolve a decisão', 'aparecer', 'duas-pizzas'),
    F('e', 'Ele cortou uma pizza em oito e a outra em quatro, pintou, e pôs uma sobre a outra. O quarto do Beto cobria só dois pedaços da Ana.', 'detalhe', 'O desenho do Dedé, traço a traço: duas pizzas do mesmo tamanho, uma em oitavos com três pintados de rosa e com um losango, outra em quartos com um pintado de azul e com um círculo; a de quartos desliza sobre a de oitavos e cobre dois pedaços.', '', 'pizzas', 'mostrar o que ele fez', 'mover', 'duas-pizzas'),
    F('n', 'No caderno, eu anotei três linhas, sem rótulo. Figura: resolve sozinho. Frações: compara o número de pedaços sem olhar o tamanho de cada um. Com as duas pizzas do mesmo tamanho: compara certo.', 'detalhe', 'Um caderno com três linhas, escritas uma de cada vez: “Figura: sozinho”, “Frações: conta pedaços”, “Mesmo inteiro: compara certo”.', '', 'pizzas', 'registrar a evidência', 'aparecer', 'caderno-de-registro'),
    F('p', 'Com isso, eu não troquei o desafio de geometria por exercício fácil. Mantive os problemas de figura do nível dois e abri uma retomada curta de frações, sempre com o mesmo inteiro desenhado.', 'medio', 'O Júlio de frente; ao lado, duas pilhas: “Figura: nível 2” e “Frações: retomada”, do mesmo tamanho.', 'j:apresentar/satisfeita', 'caderno', 'decidir o começo', 'aparecer', 'caderno-de-registro'),
    F('c', 'E na sua turma: o diagnóstico separa o que cada um já faz sozinho do que precisa de retomada?', 'medio', 'Volta ao caderno de três linhas, parado.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-de-registro', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Nesta semana: três problemas antes da lista', None, [J], 'quadro-do-julio',
     ['folha-do-diagnostico', 'provas-antigas', 'caderno-de-registro', 'calendario-da-semana'],
     'o calendário da semana sem nenhum dia marcado, ao lado da folha de três problemas em branco, enquanto quem assiste escolhe o problema que vai travar primeiro', [
    F('w', 'Nesta semana, antes da primeira lista de olimpíada, faça um diagnóstico curto: três problemas, cada um olhando uma coisa diferente.', 'medio', 'O Júlio de frente; a folha de três problemas, pequena, no canto.', 'j:apresentar/curiosa', 'folha', 'retomar', 'aparecer', 'folha-do-diagnostico'),
    F('e', 'Um de figura, um de número e um que peça para ler uma situação, todos curtos e da idade da turma. As provas antigas da OBMEP e as soluções ficam no site oficial.', 'detalhe', 'Três quadros na folha ganham ícone quando nomeados: um triângulo, um número, um balão de texto. Ao lado, uma prova antiga e uma folha de soluções, sem texto legível.', '', 'folha', 'onde achar os problemas', 'aparecer', 'provas-antigas'),
    F('n', 'Para cada problema, anote o que cada aluno fez, e não uma nota: desenhou, contou um por um, comparou os números sem olhar o tamanho.', 'detalhe', 'O caderno de registro com uma linha por aluno e três colunas vazias.', '', 'folha', 'o que fazer', 'aparecer', 'caderno-de-registro'),
    F('t', 'E confira no regulamento do ano qual nível a sua turma faz. O nível sai do ano escolar; o ponto de partida sai do diagnóstico.', 'medio', 'O caderno fica no centro; ao lado, a ficha “Prova” da cena anterior, pequena.', 'j:apresentar/atencao', 'caderno', 'dizer o critério', 'nenhum', 'caderno-de-registro'),
    F('c', 'Pense agora: em qual dos três problemas a sua turma vai travar primeiro?', 'medio', 'Um calendário da semana aparece ao lado da folha, com os dias sem marca.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'calendario-da-semana', pausa=3),
    X('u', 'Agora, no Faça você, dois casos de outras turmas esperam a sua decisão. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 2 · Planejar a explicação: concreto, representação e símbolo (turma do 4º ano, Construtor)
 2: dict(
  id='planejar-a-explicacao-concreto-representacao-e-simbolo',
  turma='construtor',
  objetivo='Planejar uma explicação que vai do objeto ao desenho e do desenho ao símbolo, dizendo o que cada número representa, com um exemplo resolvido e um caso novo com menos apoio.',
  teoria='Uma explicação começa pela situação que torna a ideia necessária, não pela notação. O caminho tem três passos ligados: o objeto (as caixas, as peças, o material da sala), o desenho que guarda o que o objeto mostrou e o símbolo que resume o desenho. Em cada passo, diga o papel de cada número (o que é grupo, o que é sobra, o que é a resposta) e tire do quadro o que só enfeita. Não suponha que a turma passa sozinha de uma representação para outra: a ponte é ensinada. Depois de um exemplo resolvido inteiro, ofereça um caso novo com menos apoio, primeiro com o desenho e depois sem o objeto. Para os menores, manipular é parte do raciocínio; para os maiores, o desenho também revela uma estrutura difícil.',
  experiencia='Escreva a explicação de um problema da sua turma em três passos (o objeto, o desenho e o símbolo), com o papel de cada número escrito ao lado, uma pergunta de previsão e um caso novo com menos apoio.',
  criterio='A passagem do desenho para o símbolo é ensinada, cada número tem o seu papel dito, e o caso novo retira uma parte do apoio.',
  clipes=[
   C('A conta certa, a resposta errada', 'construtor', [J, DC, BC], 'sala-de-aula',
     ['conta-armada', 'tres-passos'],
     'os três passos, Objeto, Desenho e Símbolo, em fila e nenhum marcado, enquanto quem assiste pensa na sua última explicação', [
    F('w', 'Em outubro, eu ensinei ao quarto ano a divisão com resto, na conta armada, passo a passo, no quadro.', 'conjunto', 'Sala do quarto ano; no quadro, uma conta de divisão armada com o resto circulado; a turma em silhuetas; o Dedé e a Debinha na frente.', 'j:apontar-e/atencao d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'conta-armada'),
    F('e', 'Na lista, todo mundo armou as contas direitinho, com o quociente e o resto no lugar.', 'medio', 'Os cadernos da Debinha e do Dedé com contas armadas e vistos.', 'j:repouso/satisfeita d:sentado b:sentado', 'quadro', 'mostrar o acerto', 'aparecer', 'conta-armada'),
    F('t', 'Aí eu apontei o resto de uma conta e perguntei à turma o que aquele número era, na história do problema. Silêncio.', 'medio', 'O Júlio aponta o resto circulado no quadro; a turma parada.', 'j:apontar-e/curiosa d:pensar b:pensar', 'conta', 'mostrar onde travou', 'contorno', 'conta-armada'),
    V(BC, 'Professor, o resto é o que a gente joga fora?', 'medio', 'A Debinha fala, com a mão meio levantada; o quadro fica parado.', 'j:escuta/curiosa', 'quadro', 'a dúvida dela'),
    F('c', 'Por que uma turma que acerta a conta não sabe dizer o que o resto é?', 'medio', 'O resto circulado parado no quadro.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'conta-armada', pausa=3),
    F('n', 'Porque o símbolo chegou antes do significado. Uma explicação tem três passos ligados: o objeto, o desenho e o símbolo.', 'medio', 'O Júlio de frente; três quadros em fila ganham rótulo quando nomeados: “Objeto”, “Desenho”, “Símbolo”, ligados por setas.', 'j:apresentar/atencao', 'quadro', 'dizer a ideia', 'aparecer', 'tres-passos'),
    F('n', 'E em cada passo você diz o papel de cada número: o que é grupo, o que é sobra, o que é a resposta.', 'detalhe', 'Três etiquetas pequenas aparecem embaixo dos quadros: “grupo”, “sobra”, “resposta”.', '', 'passos', 'dizer a condição', 'aparecer', 'tres-passos'),
    F('c', 'Na sua última explicação, o símbolo chegou antes ou depois do desenho?', 'detalhe', 'Os três passos parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-passos', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('As caixas de ovos', 'construtor', [J, DC, BC], 'sala-de-aula',
     ['folha-do-problema', 'caixa-de-ovos', 'desenho-das-caixas', 'expressao-com-papeis'],
     'o desenho das caixas e a expressão com o papel de cada número parados, enquanto quem assiste pensa no problema que vai explicar', [
    F('w', 'Na semana seguinte, eu comecei por um problema, e não pela conta.', 'conjunto', 'Sala de aula; o Júlio com uma caixa de ovos vazia na mão; a turma em silhuetas.', 'j:apresentar/curiosa d:sentado b:sentado', 'turma', 'situar', 'aparecer', 'cena'),
    F('e', 'A cantina recebeu quarenta e cinco ovos e vai guardar todos em caixas de seis. Quantas caixas, no mínimo, ela precisa?', 'detalhe', 'O enunciado em letra grande, com uma caixa de seis lugares desenhada ao lado.', '', 'turma', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Antes de qualquer conta, a turma apostou. Muitos disseram sete.', 'medio', 'Um cartaz de apostas no quadro com o “7” repetido várias vezes, sem nada riscado.', 'j:escuta/atencao d:pensar b:pensar', 'enunciado', 'mostrar o erro comum', 'aparecer', 'folha-do-problema'),
    F('c', 'Antes de mostrar a conta, o que você poria na mesa da turma?', 'medio', 'O cartaz de apostas parado.', 'j:escuta/curiosa', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-problema', pausa=3),
    F('n', 'Eu pus caixas de verdade e tampinhas no lugar dos ovos. O Dedé e a Debinha encheram uma caixa, depois outra, contando de seis em seis.', 'medio', 'O Dedé e a Debinha enchem caixas de seis lugares com tampinhas; cada caixa cheia vai para a fila; as tampinhas soltas diminuem.', 'j:apontar-d/atencao d:contar-dedos b:sentado', 'caixas', 'o objeto', 'contar', 'caixa-de-ovos'),
    F('e', 'Sete caixas cheias, e três tampinhas sobrando na mesa. Eu perguntei: e esses três ovos, vão para onde?', 'detalhe', 'Sete caixas cheias em fila; três tampinhas soltas ao lado, com contorno.', 'j:escuta/atencao', 'caixas', 'a pergunta do professor', 'contorno', 'caixa-de-ovos'),
    F('p', 'Eles mesmos pegaram a oitava caixa. Aí a turma desenhou o que fez: sete caixas cheias, uma caixa com três.', 'detalhe', 'O desenho no caderno, traço a traço: sete retângulos com seis bolinhas e um oitavo com três bolinhas.', '', 'caixas', 'o desenho', 'aparecer', 'desenho-das-caixas'),
    F('n', 'Só no fim veio o símbolo, com o papel de cada número escrito embaixo: sete caixas cheias, três ovos que sobram, e a resposta, oito caixas.', 'detalhe', 'Embaixo do desenho, a expressão “45 = 6 × 7 + 3” e, sob cada número, uma etiqueta: “caixas cheias”, “ovos que sobram”; ao lado, “resposta: 8 caixas”.', '', 'desenho', 'o símbolo', 'aparecer', 'expressao-com-papeis'),
    F('n', 'No dia seguinte, um caso novo, sem as caixas: um barco leva oito pessoas por viagem, e trinta crianças vão atravessar o rio. A turma desenhou sozinha.', 'medio', 'Um barquinho desenhado no quadro; nos cadernos, desenhos de viagens, sem resposta à vista.', 'j:apresentar/satisfeita d:sentado b:sentado', 'desenho', 'tirar uma parte do apoio', 'troca-estado', 'desenho-das-caixas'),
    F('c', 'E no problema que você vai explicar nesta semana: qual é o objeto, qual é o desenho e qual é o papel de cada número?', 'medio', 'Volta à expressão com as etiquetas, parada.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'expressao-com-papeis', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: uma explicação em três passos', None, [J], 'quadro-do-julio',
     ['folha-do-plano', 'tres-passos'],
     'a folha do plano com os três passos em branco e a pergunta de previsão parada, enquanto quem assiste escolhe o objeto da sua explicação', [
    F('w', 'Nesta semana, escolha um problema que a sua turma vai resolver e escreva a explicação antes da aula.', 'medio', 'O Júlio de frente; uma folha de plano ao lado.', 'j:apresentar/curiosa', 'folha', 'retomar', 'aparecer', 'folha-do-plano'),
    F('n', 'Três passos, um embaixo do outro: o objeto que a turma vai mexer, o desenho que guarda o que o objeto mostrou, e o símbolo, com o papel de cada número escrito ao lado.', 'detalhe', 'Na folha, os três passos aparecem um de cada vez: “Objeto”, “Desenho”, “Símbolo · papel de cada número”.', '', 'folha', 'o que fazer', 'aparecer', 'tres-passos'),
    F('n', 'Antes do objeto, uma pergunta de previsão. Depois do símbolo, um caso novo com menos apoio.', 'detalhe', 'Acima dos passos, um balão “Quanto você aposta?”; abaixo, um cartão “Caso novo” com uma parte apagada.', '', 'folha', 'a previsão e o caso novo', 'aparecer', 'folha-do-plano'),
    F('t', 'E tire do quadro o que só enfeita. Desenho bonito que não mostra a relação disputa a atenção com a matemática.', 'medio', 'Um desenho enfeitado ao lado da folha ganha um X discreto, sem sumir.', 'j:pensar/atencao', 'folha', 'o que evitar', 'troca-estado', 'folha-do-plano'),
    F('c', 'No problema que você escolheu, qual vai ser o objeto?', 'medio', 'A folha do plano parada, com os passos em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'folha-do-plano', pausa=3),
    X('u', 'No Faça você, dois casos para escolher a ponte entre o objeto e o símbolo. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 3 · Desenhar uma experiência que ensina (turma da Faísca, preparação de base)
 3: dict(
  id='desenhar-uma-experiencia-que-ensina',
  turma='faisca',
  objetivo='Desenhar uma experiência a partir da pergunta matemática: o que a turma prevê, o que muda (uma coisa por vez), o que observa, como guarda o que já fez, o que explica e qual caso novo vem depois, com menos apoio.',
  teoria='Uma experiência começa pela pergunta matemática, não pelo efeito. Antes de entregar o material ou o aplicativo, defina o que a turma vai prever, o que pode mudar (uma coisa por vez na primeira investigação), o que vai observar, como guarda os estados para comparar e que explicação vai pedir. Deixe claras as condições do modelo (sem buraco, sem sobrepor, girar não faz outro). Um recurso confere uma montagem ou um número, mas não atribui compreensão por toques ou cliques. A experiência termina com outro caso, com parte do apoio retirada. Com crianças de cinco e seis anos, manipular é o raciocínio: a explicação pode ser um gesto, um apontar ou um desenho.',
  experiencia='Planeje uma experiência para a sua turma com seis partes escritas: a pergunta de previsão, o que muda, o que se observa, como os estados ficam guardados, a explicação que você vai pedir e o caso novo com menos apoio.',
  criterio='Cada interação tem função na pergunta matemática, a condição do modelo é dita, os estados ficam guardados para comparar e há um caso novo com menos apoio.',
  clipes=[
   C('O aplicativo que só brilhava', 'faisca', [J, DC, BC], 'sala-da-educacao-infantil',
     ['tablet-das-formas', 'seis-partes'],
     'as seis partes da experiência em fila, nenhuma marcada, enquanto quem assiste pensa na última experiência que levou para a turma', [
    F('w', 'Um dia, eu levei para a turma da educação infantil um aplicativo de formas que giram, mudam de cor e fazem barulho.', 'conjunto', 'Sala da Faísca; o Júlio sentado na mesa baixa com um tablet; o Dedé e a Debinha em volta; a turma em silhuetas no tapete.', 'j:sentado/curiosa d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'tablet-das-formas'),
    F('e', 'Todo mundo tocou em tudo, o tempo todo, e se divertiu muito.', 'medio', 'Mãos pequenas tocam a tela; as formas giram e trocam de cor.', 'j:repouso/curiosa d:apontar-d b:apontar-e', 'mesa', 'mostrar o efeito', 'troca-estado', 'tablet-das-formas'),
    V(BC, 'Olha, professor, ele gira e muda de cor!', 'medio', 'A Debinha fala, apontando o tablet; a tela fica parada.', 'j:escuta/curiosa', 'tablet', 'o que ela viu'),
    F('t', 'No fim, eu perguntei o que a turma tinha descoberto sobre as formas. Ninguém soube mostrar nada além do brilho.', 'medio', 'O tablet desligado na mesa; o Dedé dá de ombros.', 'j:pensar/duvida d:pensar b:repouso', 'tablet', 'mostrar o problema', 'troca-estado', 'tablet-das-formas'),
    F('c', 'O que faltou, para essa brincadeira ensinar alguma coisa?', 'medio', 'O tablet parado, de tela apagada.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'tablet-das-formas', pausa=3),
    F('n', 'Faltou a pergunta matemática. Uma experiência começa por ela, não pelo efeito.', 'medio', 'O Júlio de frente; o tablet some; um balão de pergunta aparece ao lado dele.', 'j:apresentar/atencao', 'mesa', 'dizer a ideia', 'troca-estado', 'seis-partes'),
    F('n', 'Seis partes: o que a turma prevê, o que muda, uma coisa por vez, o que observa, como guarda o que fez, o que explica, e um caso novo, com menos apoio.', 'detalhe', 'Seis cartões aparecem em fila, um de cada vez, quando nomeados: “Prever”, “Mudar uma coisa”, “Observar”, “Guardar”, “Explicar”, “Caso novo”.', '', 'balão', 'nomear as partes', 'aparecer', 'seis-partes'),
    F('c', 'Na última experiência que você levou para a turma, qual dessas partes faltou?', 'detalhe', 'Os seis cartões parados, nenhum marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'seis-partes', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Seis quadradinhos, um tapete', 'faisca', [J, DC, BC], 'sala-da-educacao-infantil',
     ['quadradinhos-de-eva', 'tapetes-tracados', 'folha-dos-tapetes'],
     'a folha com os tapetes traçados parada e os quatro quadradinhos do caso novo ao lado, ainda soltos, enquanto quem assiste pensa na condição da sua experiência', [
    F('w', 'Na semana seguinte, eu voltei com seis quadradinhos de EVA para cada dupla, e uma pergunta.', 'conjunto', 'Mesa baixa; seis quadradinhos grandes de EVA na frente do Dedé e da Debinha; o Júlio sentado junto.', 'j:sentado/curiosa d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'quadradinhos-de-eva'),
    F('e', 'Com os seis quadradinhos, monte um tapete inteiro, em fileiras certinhas, sem buraco. De quantos jeitos diferentes dá para montar?', 'detalhe', 'Os seis quadradinhos soltos, de cima; um tapete de exemplo, só de contorno, sem quadradinhos dentro.', '', 'mesa', 'apresentar o problema', 'aparecer', 'quadradinhos-de-eva'),
    F('n', 'Antes de mexer, cada um mostrou nos dedos quantos jeitos achava que tinha.', 'medio', 'O Dedé mostra quatro dedos; a Debinha mostra dois; ninguém mexe nas peças.', 'j:escuta/atencao d:contar-dedos b:contar-dedos', 'peças', 'a previsão', 'aparecer', 'quadradinhos-de-eva'),
    F('e', 'O Dedé montou uma fileira comprida, de seis. Depois, duas fileiras de três. Aí girou esse tapete na mesa e contou como mais um.', 'detalhe', 'De cima: uma fileira de seis; ao lado, duas fileiras de três; o Dedé gira o tapete de duas fileiras e ele vira três fileiras de duas.', '', 'peças', 'mostrar o erro comum', 'mover', 'quadradinhos-de-eva'),
    F('c', 'O que você faria agora, sem dizer se girar vale ou não?', 'detalhe', 'Os tapetes parados na mesa.', 'j:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'quadradinhos-de-eva', pausa=3),
    F('n', 'Eu pedi que cada tapete fosse traçado numa folha, para não se perder. E perguntei: se você virar a folha, o tapete muda?', 'medio', 'A Debinha contorna cada tapete com giz de cera numa folha grande; o Júlio vira a folha devagar.', 'j:apontar-d/atencao b:sentado d:sentado', 'folha', 'guardar e pôr a condição', 'troca-estado', 'tapetes-tracados'),
    F('p', 'O Dedé virou a folha, olhou, e ele mesmo pôs um tapete em cima do outro. Eram o mesmo tapete.', 'detalhe', 'O tapete de duas fileiras de três desliza sobre o de três fileiras de duas, girado, e cobre igual; um losango marca os dois iguais.', '', 'folha', 'mostrar a descoberta', 'mover', 'tapetes-tracados'),
    F('n', 'Na folha, ficaram os tapetes que eram diferentes de verdade, e cada um explicou apontando: este é comprido, este é gordinho.', 'detalhe', 'A folha com os tapetes traçados, parada; os dedos do Dedé e da Debinha apontam um de cada vez.', '', 'folha', 'a explicação da idade', 'aparecer', 'folha-dos-tapetes'),
    F('t', 'E o caso novo veio sem a folha pronta: com quatro quadradinhos, de quantos jeitos dá? Com cinco e seis anos, a explicação é um gesto ou um desenho, e isso basta.', 'medio', 'Quatro quadradinhos soltos na mesa; a folha anterior virada para baixo.', 'j:apresentar/atencao d:sentado b:sentado', 'peças', 'tirar uma parte do apoio', 'troca-estado', 'quadradinhos-de-eva'),
    F('c', 'E na experiência que você vai levar: qual é a condição que a turma precisa ouvir antes de começar?', 'medio', 'Volta à folha dos tapetes traçados, parada.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'folha-dos-tapetes', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: uma experiência com começo, meio e outro caso', None, [J], 'quadro-do-julio',
     ['seis-partes', 'calendario-da-semana'],
     'os seis cartões da experiência com espaços em branco e o calendário da semana parados, enquanto quem assiste escreve a pergunta de previsão', [
    F('w', 'Nesta semana, antes de levar um material ou um aplicativo para a turma, escreva as seis partes numa folha.', 'medio', 'O Júlio de frente; os seis cartões da cena anterior, pequenos, com espaços em branco.', 'j:apresentar/curiosa', 'cartões', 'retomar', 'aparecer', 'seis-partes'),
    F('n', 'A pergunta de previsão, o que muda, uma coisa por vez, o que se observa, como cada estado fica guardado, a explicação que você vai pedir e o caso novo.', 'detalhe', 'Os seis cartões acendem um de cada vez.', '', 'cartões', 'o que fazer', 'contar', 'seis-partes'),
    F('t', 'Se for um aplicativo, ele pode conferir uma montagem ou um número. A compreensão, quem vê é você, na previsão e na explicação.', 'medio', 'Um tablet pequeno ao lado dos cartões, com um visto na tela; o cartão “Explicar” ganha contorno.', 'j:apresentar/atencao', 'cartões', 'dizer o limite do recurso', 'contorno', 'seis-partes'),
    F('t', 'Com a turma da educação infantil, ainda não há prova de olimpíada. É preparação de base: prever, testar e explicar.', 'medio', 'Os cartões “Prever”, “Mudar uma coisa” e “Explicar” ganham um losango discreto.', 'j:repouso/atencao', 'cartões', 'ser honesto com a prova', 'troca-estado', 'seis-partes'),
    F('c', 'Escreva agora: qual vai ser a pergunta de previsão da sua experiência?', 'medio', 'O calendário da semana aparece ao lado dos cartões, sem dia marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'calendario-da-semana', pausa=3),
    X('u', 'No Faça você, dois casos de outras turmas para decidir o que pedir. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 4 · Criar problemas realmente básicos, intermediários e avançados (turma do 6º ano, Inventor)
 4: dict(
  id='criar-problemas-realmente-basicos-intermediarios-e-avancados',
  turma='inventor',
  objetivo='Escrever três problemas do mesmo tema que mudam a decisão matemática (aplicar uma relação, organizar casos com uma restrição, provar um limite e construir o caso que o atinge) e explicar a diferença, sem subir o nível só com números maiores.',
  teoria='O nível de um problema depende do que ele pede para decidir, do que já foi ensinado e das restrições. Um problema básico aplica uma relação dita; um intermediário combina relações ou pede para organizar casos, como uma restrição que tira algumas combinações; um avançado pede uma escolha de estratégia, uma generalização, uma prova ou um limite com a construção do caso que o atinge. Números maiores, mais peças ou um desenho em 3D não sobem o nível. Variar só os números consolida um procedimento, mas não ensina uma estratégia nova. No avançado, combine com a turma o que conta como solução completa: mostrar que dá e mostrar que não dá para fazer melhor.',
  experiencia='Escreva três problemas do mesmo tema para a sua turma, um básico, um intermediário e um avançado, e explique em uma frase, para cada um, qual decisão nova ele pede.',
  criterio='Cada nível muda a decisão matemática, e não só o tamanho da conta; o avançado pede um argumento além do número.',
  clipes=[
   C('O avançado com número grande', 'inventor', [J, DI, BI], 'sala-de-aula',
     ['tres-listas', 'tres-degraus-de-nivel'],
     'os três degraus Aplicar, Organizar casos e Provar e construir parados, nenhum marcado, enquanto quem assiste pensa na sua última lista avançada', [
    F('w', 'No sexto ano, eu montei três listas de contagem: básica, intermediária e avançada.', 'conjunto', 'Sala do sexto ano; três pilhas de folhas na mesa do professor, com etiquetas “Básico”, “Intermediário” e “Avançado”.', 'j:apresentar/curiosa d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'tres-listas'),
    F('e', 'Na básica, três sucos e quatro sanduíches. Na avançada, trinta sucos e quarenta sanduíches.', 'detalhe', 'Duas folhas lado a lado: “3 sucos, 4 sanduíches” e “30 sucos, 40 sanduíches”, com a mesma pergunta embaixo.', '', 'listas', 'mostrar como o nível foi feito', 'comparar', 'tres-listas'),
    F('t', 'Quem resolveu a básica resolveu a avançada do mesmo jeito, só com uma conta maior.', 'medio', 'O Dedé entrega as duas folhas resolvidas ao mesmo tempo.', 'j:pensar/duvida d:repouso b:sentado', 'listas', 'mostrar o efeito', 'troca-estado', 'tres-listas'),
    V(DI, 'Professor, o avançado é igual ao básico, só com número grande.', 'medio', 'O Dedé fala, segurando as duas folhas; nada mais se mexe.', 'j:escuta/curiosa', 'folhas', 'a objeção dele', tom='[thoughtful]'),
    F('c', 'Se o número grande não muda o nível, o que muda?', 'medio', 'As duas folhas paradas lado a lado.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'tres-listas', pausa=3),
    F('n', 'Muda a decisão que o problema pede. Pense em três degraus.', 'medio', 'O Júlio de frente; uma escada de três degraus aparece ao lado dele.', 'j:apresentar/atencao', 'listas', 'dizer a ideia', 'aparecer', 'tres-degraus-de-nivel'),
    F('n', 'No básico, aplicar uma relação dita. No intermediário, organizar casos, por exemplo com uma restrição. No avançado, escolher uma estratégia, provar um limite e construir o caso que chega nele.', 'detalhe', 'Os degraus ganham rótulo quando nomeados: “Aplicar”, “Organizar casos”, “Provar e construir”.', '', 'escada', 'nomear os níveis', 'aparecer', 'tres-degraus-de-nivel'),
    F('c', 'A sua última lista avançada pedia uma decisão nova, ou só uma conta maior?', 'detalhe', 'A escada parada, nenhum degrau marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-degraus-de-nivel', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('A lanchonete em três níveis', 'inventor', [J, DI, BI], 'sala-de-aula',
     ['quadro-da-lanchonete', 'tabela-de-lanches', 'prova-do-limite'],
     'a tabela de quatro por cinco e a frase do limite paradas no quadro, enquanto quem assiste pensa no tema dos seus três problemas', [
    F('w', 'No mês seguinte, eu refiz as três listas com o mesmo tema, a lanchonete da escola, e com decisões diferentes.', 'conjunto', 'Sala de aula; no quadro, o desenho de uma lanchonete com copos de suco e sanduíches.', 'j:apresentar/curiosa d:sentado b:sentado', 'quadro', 'situar', 'aparecer', 'quadro-da-lanchonete'),
    F('e', 'Básico: três sucos e quatro sanduíches. Quantos lanches diferentes, de um suco e um sanduíche? A turma fez uma tabela e chegou a doze.', 'detalhe', 'Uma tabela de três linhas e quatro colunas; cada casa acende quando é contada, até o 12.', '', 'quadro', 'o básico', 'contar', 'tabela-de-lanches'),
    F('e', 'Intermediário: o suco de laranja não pode ir com o sanduíche de queijo. A turma riscou uma casa da tabela: onze.', 'detalhe', 'Na mesma tabela, a casa laranja com queijo ganha um X e um contorno; o total muda para 11.', '', 'tabela', 'o intermediário', 'troca-estado', 'tabela-de-lanches'),
    F('e', 'Avançado: a lanchonete quer oferecer pelo menos vinte lanches diferentes com o menor número de itens no cardápio. Quantos itens, no mínimo?', 'detalhe', 'O enunciado do avançado em letra grande no quadro; a tabela anterior fica pequena, no canto.', '', 'tabela', 'o avançado', 'aparecer', 'quadro-da-lanchonete'),
    F('t', 'A Debinha achou quatro sucos e cinco sanduíches, vinte lanches, nove itens, e parou aí.', 'medio', 'O caderno da Debinha: “4 × 5 = 20” e “9 itens”, com um ponto final.', 'j:sentado/atencao b:sentado', 'quadro', 'mostrar a solução parcial', 'aparecer', 'tabela-de-lanches'),
    F('c', 'O que ainda falta na solução dela, e que pergunta você faria?', 'medio', 'O caderno da Debinha parado.', 'j:escuta/curiosa b:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'tabela-de-lanches', pausa=3),
    F('n', 'Eu perguntei: e com oito itens, dá? Ela testou quatro e quatro, três e cinco, dois e seis.', 'medio', 'No caderno, três tabelas pequenas aparecem uma de cada vez: 4 por 4, 3 por 5, 2 por 6.', 'j:apontar-d/atencao b:sentado', 'caderno', 'a pergunta do professor', 'aparecer', 'prova-do-limite'),
    F('p', 'E viu que o máximo, com oito itens, é dezesseis lanches. A solução completa tem as duas partes: o cardápio de nove itens que dá vinte, e a razão de oito não bastar.', 'detalhe', 'Duas caixas no quadro: “Construção: 4 sucos e 5 sanduíches” e “Limite: com 8 itens, no máximo 16”.', '', 'caderno', 'o que o avançado pede', 'aparecer', 'prova-do-limite'),
    F('n', 'É isso que separa os níveis: no básico, aplicar; no intermediário, tirar o caso proibido; no avançado, construir e provar que não dá para fazer melhor.', 'medio', 'O Júlio de frente; ao lado, a escada da cena anterior com os três problemas da lanchonete, um em cada degrau.', 'j:apresentar/satisfeita', 'quadro', 'sintetizar', 'aparecer', 'tres-degraus-de-nivel'),
    F('c', 'Qual tema da sua turma aguenta esses três degraus?', 'medio', 'Volta às duas caixas, construção e limite, paradas.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'prova-do-limite', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: um tema, três decisões', None, [J], 'quadro-do-julio',
     ['tres-degraus-de-nivel', 'folha-do-plano'],
     'a escada de três degraus com os espaços em branco parada, enquanto quem assiste escolhe o tema', [
    F('w', 'Nesta semana, escolha um tema da sua turma e escreva três problemas, um em cada degrau.', 'medio', 'O Júlio de frente; a escada de três degraus com espaços em branco.', 'j:apresentar/curiosa', 'escada', 'retomar', 'aparecer', 'tres-degraus-de-nivel'),
    F('n', 'Ao lado de cada um, uma frase: qual decisão nova ele pede. Se a frase do avançado for só que os números são maiores, ele ainda não é avançado.', 'detalhe', 'Ao lado de cada degrau, uma linha em branco; a frase “números maiores” aparece no degrau de cima e ganha um X discreto.', '', 'escada', 'o que fazer', 'troca-estado', 'tres-degraus-de-nivel'),
    F('t', 'No avançado, combine com a turma o que é uma solução completa: mostrar que dá, e mostrar que não dá para fazer melhor.', 'medio', 'As duas caixas “Construção” e “Limite” aparecem pequenas ao lado do degrau de cima.', 'j:apresentar/atencao', 'escada', 'dizer o critério', 'aparecer', 'prova-do-limite'),
    F('c', 'Pense agora: qual tema você vai usar, e qual vai ser a restrição do intermediário?', 'medio', 'A escada parada com os espaços em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-degraus-de-nivel', pausa=3),
    X('u', 'No Faça você, dois casos para decidir o que realmente muda o nível. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 5 · Dar pistas graduais e diagnosticar sem adivinhar (turma do 3º ano, Explorador)
 5: dict(
  id='dar-pistas-graduais-e-diagnosticar-sem-adivinhar',
  turma='explorador',
  objetivo='Diante de uma resposta errada, perguntar como o aluno pensou antes de concluir a causa, dar pistas em degraus (sobre a tarefa, sobre a representação e só depois sobre a relação), registrar a ajuda usada e propor um caso novo.',
  teoria='Uma resposta isolada não diz a causa do erro: o mesmo número pode vir de caminhos diferentes. Antes de corrigir, peça que o aluno mostre como pensou. Depois, dê pistas em degraus: primeiro sobre a tarefa (o que a pergunta quer saber), depois sobre a representação (desenhe, marque, organize) e só no fim sobre a relação, de preferência com outro exemplo. A solução completa só aparece depois de uma tentativa encerrada. Registre qual degrau foi usado e ofereça um caso novo, sem a mesma ajuda. Separe o apoio de acesso (ler junto, operar o aparelho) da pista sobre a solução. Uma recomendação de retomada é uma hipótese que o professor confere e ajusta; "tente de novo" sem informação não ajuda.',
  experiencia='Escolha um problema da próxima lista e escreva, antes da aula, a pergunta que você fará para ver como o aluno pensou, as três pistas em degraus e um caso novo que não repita a resposta.',
  criterio='As pistas têm gradação real (tarefa, representação, relação), a primeira não entrega a conta, e o registro separa a ajuda usada do que o aluno fez.',
  clipes=[
   C('Tente de novo', 'explorador', [J, DC, BC], 'sala-de-aula',
     ['folhas-corrigidas', 'escada-de-pistas'],
     'a escada de pistas parada, com o balão Como você pensou na frente e nenhum degrau marcado, enquanto quem assiste pensa na correção da sua turma', [
    F('w', 'No terceiro ano, eu corrigia as listas com um X e um bilhete: tente de novo.', 'conjunto', 'Sala do terceiro ano; o Júlio na mesa do professor com uma pilha de folhas; em cada uma, um X e um bilhete.', 'j:sentado/atencao d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'folhas-corrigidas'),
    F('t', 'No dia seguinte, os mesmos erros voltavam, nas mesmas questões.', 'medio', 'As folhas voltam para a mesa com os mesmos X nos mesmos lugares.', 'j:pensar/duvida d:repouso b:repouso', 'folhas', 'mostrar o efeito', 'troca-estado', 'folhas-corrigidas'),
    V(DC, 'Tentei de novo e deu errado de novo.', 'medio', 'O Dedé fala, devolvendo a folha; a folha fica parada.', 'j:escuta/curiosa', 'folha', 'o que ele sente', tom='[thoughtful]'),
    F('c', 'O que falta num tente de novo?', 'medio', 'O bilhete “tente de novo” parado sobre a folha.', 'j:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'folhas-corrigidas', pausa=3),
    F('n', 'Falta informação. E, para dar a informação certa, eu preciso saber como ele pensou, antes de adivinhar a causa.', 'medio', 'O Júlio de frente; o bilhete some; um balão “Como você pensou?” aparece ao lado dele.', 'j:apresentar/atencao', 'folha', 'dizer a ideia', 'troca-estado', 'escada-de-pistas'),
    F('n', 'Depois, as pistas vêm em degraus. Primeiro, sobre a tarefa. Depois, sobre a representação. Só no fim, sobre a relação.', 'detalhe', 'Uma escada de três degraus aparece embaixo do balão, um degrau por vez: “Tarefa”, “Representação”, “Relação”.', '', 'balão', 'nomear a escada', 'aparecer', 'escada-de-pistas'),
    F('c', 'Na sua correção de hoje, qual degrau veio primeiro?', 'detalhe', 'A escada parada, nenhum degrau marcado.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'escada-de-pistas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Quatro notas e três moedas', 'explorador', [J, DC, BC], 'sala-de-aula',
     ['folha-do-problema', 'notas-e-moedas', 'escada-de-pistas', 'caderno-de-registro'],
     'o caderno de registro com o degrau usado parado, ao lado da escada de pistas, enquanto quem assiste escolhe o problema da próxima lista', [
    F('w', 'Na lista da Mirim, a Debinha empacou neste problema, de uma prova para o terceiro ano.', 'conjunto', 'Sala de aula; o Júlio agachado ao lado da carteira da Debinha; a folha no meio.', 'j:sentado/curiosa b:sentado', 'carteira', 'situar', 'aparecer', 'folha-do-problema'),
    F('e', 'A Lia tem quatro notas de dez reais e três moedas de um real. Quanto dinheiro ela tem?', 'detalhe', 'O enunciado em letra grande, com quatro notas e três moedas desenhadas só de contorno.', '', 'carteira', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Ela escreveu sete.', 'detalhe', 'Na folha da Debinha, um “7” grande; nada é riscado.', '', 'enunciado', 'mostrar a resposta errada', 'aparecer', 'folha-do-problema'),
    F('c', 'Antes de corrigir, o que você perguntaria a ela?', 'detalhe', 'O “7” parado na folha.', 'j:escuta/curiosa b:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-problema', pausa=3),
    F('n', 'Eu perguntei como ela pensou. Ela apontou as notas e as moedas e juntou: quatro mais três.', 'medio', 'A Debinha aponta as quatro notas e as três moedas, uma de cada vez; o Júlio olha, sem escrever nada.', 'j:escuta/atencao b:apontar-d', 'folha', 'ver como ela pensou', 'contar', 'notas-e-moedas'),
    F('n', 'Então ela contou coisas, não dinheiro. O primeiro degrau foi sobre a tarefa: a pergunta quer saber quantas coisas, ou quanto dinheiro?', 'medio', 'O degrau “Tarefa” da escada acende; ao lado, as palavras “quanto dinheiro” do enunciado ganham contorno.', 'j:apontar-d/atencao b:pensar', 'folha', 'o primeiro degrau', 'contorno', 'escada-de-pistas'),
    F('e', 'Ela ficou em dúvida. Segundo degrau, a representação: desenhe as notas e as moedas, e escreva quanto vale cada uma.', 'medio', 'O degrau “Representação” acende; a Debinha desenha as notas com “10” e as moedas com “1”.', 'j:escuta/atencao b:sentado', 'escada', 'o segundo degrau', 'aparecer', 'notas-e-moedas'),
    F('p', 'Ela contou de dez em dez nas notas e de um em um nas moedas, e chegou lá sozinha. O terceiro degrau nem foi preciso.', 'detalhe', 'Cada nota acende quando é contada, de dez em dez; depois cada moeda, de um em um, até o 43; o degrau “Relação” continua apagado.', '', 'escada', 'mostrar o que ela fez', 'contar', 'notas-e-moedas'),
    F('n', 'No caderno, a ajuda ficou anotada: pista de tarefa e de desenho. E, no dia seguinte, um caso novo, sem a mesma ajuda: duas notas de cinco e seis moedas de um real.', 'detalhe', 'O caderno de registro: “Pista: tarefa e desenho”, “Relação: não precisou”, “Caso novo: amanhã”.', '', 'escada', 'registrar e propor o caso novo', 'aparecer', 'caderno-de-registro'),
    F('c', 'E na sua turma: depois da pista, o caso novo vem sem a mesma ajuda?', 'medio', 'Volta ao caderno de registro, parado.', 'j:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-de-registro', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: uma pergunta e três pistas no papel', None, [J], 'quadro-do-julio',
     ['bloco-de-pistas', 'escada-de-pistas'],
     'o bloquinho com a pergunta e as três pistas em branco, parado, enquanto quem assiste escolhe o problema', [
    F('w', 'Nesta semana, escolha um problema da próxima lista e prepare, antes da aula, uma pergunta e três pistas.', 'medio', 'O Júlio de frente; um bloquinho ao lado.', 'j:apresentar/curiosa', 'bloco', 'retomar', 'aparecer', 'bloco-de-pistas'),
    F('n', 'A pergunta é para ver como o aluno pensou. As pistas seguem os degraus: a tarefa, a representação, e só no fim a relação.', 'detalhe', 'No bloquinho, quatro linhas aparecem uma de cada vez: “Como você pensou?”, “Tarefa”, “Representação”, “Relação”.', '', 'bloco', 'o que fazer', 'aparecer', 'bloco-de-pistas'),
    F('t', 'Ler o enunciado junto é apoio de leitura, e não pista. Anote os dois em separado.', 'medio', 'Ao lado do bloquinho, duas etiquetas: “Leitura” e “Pista”, separadas por uma linha.', 'j:apresentar/atencao', 'bloco', 'separar acesso de pista', 'aparecer', 'bloco-de-pistas'),
    F('c', 'Qual vai ser o problema, e qual será a sua primeira pista sobre a tarefa?', 'medio', 'O bloquinho parado com as linhas em branco.', 'j:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'bloco-de-pistas', pausa=3),
    X('u', 'No Faça você, dois casos para escolher a pista certa. Clique em Próxima parte.'),
   ]),
  ]),
}
