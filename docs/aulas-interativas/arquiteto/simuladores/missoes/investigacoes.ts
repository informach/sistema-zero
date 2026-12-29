import {
  estatistico,
  geometrico,
  turma,
} from '../../../../../packages/core/src/activity-games/explorador/simulador/laboratorios'
import { programar } from '../../../../aulas-interativas-tecnico/computador/experiencias'
import type { Missao, Programa } from '../../../../aulas-interativas-tecnico/computador/missao'

type Tema = NonNullable<Missao['lab']>
type Curso = Record<string, Missao>
type Questao = [texto: string, correta: string, alternativa: string]
function testar(
  lab: Tema,
  nome: string,
  demonstracao: string,
  fala: string,
  dica: string,
  a: unknown,
  b: unknown,
  [texto, correta, alternativa]: Questao,
): Missao {
  const app: Programa = geometrico(lab)
    ? 'Geometria'
    : estatistico(lab)
      ? 'Planilha'
      : 'Laboratório'
  const certa = nome.length % 2
  const opcoes = certa ? [alternativa, correta] : [correta, alternativa]
  return {
    lab,
    nome,
    demonstracao,
    fala,
    dica,
    apps: app,
    passos: [
      ['Registrar a primeira versão', app, fala, dica, 'laboratorio'],
      ['Comparar versões', app, fala, dica, 'comparou'],
      [
        'Justificar',
        app,
        'Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.',
        dica,
        'explicou',
      ],
      [
        'Concluir',
        '',
        'Use os dados das versões para responder à pergunta abaixo.',
        dica,
        'respondeu',
      ],
    ],
    faz: [a, b]
      .map((x) => `investigar ${JSON.stringify(x)}`)
      .concat(`revisarLab V1 → V2 · ${correta}`),
    confere: [
      ['comparou', 'sim', dica],
      ['explicou', 'sim', 'Abra Minhas versões e salve sua justificativa.'],
    ],
    perguntas: [{ texto, certa, opcoes, dica }],
    fim: `${correta}. ${dica}`,
  }
}
const listas = programar(
  'Uma regra para a lista inteira',
  'Na entrada eu leio uma lista. A seta me leva à pergunta sobre o primeiro item. A saída só recebe o que passar no filtro. Se não houver outro item, termino.',
  'Emita, em ordem, só os saldos abaixo de cinco. Cada entrada identifica uma lista. Percorra todas, incluindo a que começa no limite.',
  'Pergunte se há item antes de ler. Depois de decidir se emite, avance um item nos dois caminhos.',
  [1, 2, 3],
  [
    ['temItem', 0, 2, 0],
    ['ler', 0, 3, 0],
    ['menor', 5, 4, 5],
    ['emitir', 0, 5, 0],
    ['proximo', 0, 1, 0],
  ],
  [],
  'O filtro não altera os saldos. Apenas separa os postos que precisam de reposição.',
  [
    ['temItem', 0, 2, 0],
    ['ler', 0, 0, 0],
  ],
)
listas.fluxo = {
  ...listas.fluxo!,
  listas: [
    [3, 5, 8, 1],
    [5, 0, 4, 6],
    [9, 7, 2, 2],
  ],
  exige: 'emitir',
}
listas.confere = [
  ['estrutura', 'sim', listas.dica],
  ...['3,1', '0,4', '2,2'].map((s, i): NonNullable<Missao['confere']>[number] => [
    `lista:${i}`,
    s,
    `Confira a saída da lista ${i + 1}. Mantenha a ordem e as repetições.`,
  ]),
]
listas.passos![1]![4] = 'lista:0 + lista:1 + lista:2'
const pilha = programar(
  'A pilha das chamadas',
  'Uma função chama outra cópia de si com um problema menor. Guardo o valor atual. Quando chego à parada, volto pela pilha e uso o que guardei.',
  'Some de um até a entrada, incluindo a entrada. Para zero devolva zero. Use uma chamada com variação negativa e some ao voltar.',
  'Separe o caso zero. Chamar guarda a entrada. Somar e retornar recupera uma parcela e segue para a continuação.',
  [0, 2, 4, 6],
  [
    ['menor', 1, 3, 2],
    ['chamar', -1, 1, 3],
    ['somarRetorno', 0, 0, 0],
  ],
  [0, 3, 10, 21],
  'Cada chamada reduz o problema. A pilha preserva os termos que ainda faltam.',
  [
    ['menor', 1, 0, 2],
    ['chamar', -1, 1, 0],
  ],
)
pilha.fluxo!.exige = 'chamar'
pilha.confere!.push(['estrutura', 'sim', pilha.dica])
const rede = [1, 2, 0, 3, 0, 3, 3, 3]
const cat = [1, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0]
export const algoritmos: Curso = {
  '1-4': listas,
  '3-3': pilha,
  '4-4': testar(
    'grafo',
    'Duas rotas até a feira',
    'Vou desenhar uma ligação e simular o caminho. Se a praça fechar, o mapa ainda precisa oferecer outra saída.',
    'Ligue A a B e C por rotas diferentes. Em B e C, a rota dois vai a D. Registre os dois caminhos até D, sem mudar o mapa.',
    'Monte as ligações primeiro. Entre os testes, limpe só o caminho e alterne a saída de A.',
    [rede, [0, 1]],
    [rede, [1, 1]],
    [
      'O que preserva o acesso quando a praça fecha?',
      'Uma rota que não passe pela praça',
      'Dois nomes para a mesma rota',
    ],
  ),
  '5-3': testar(
    'catraca',
    'Um acesso por validação',
    'A mesma tentativa de passar pode ter dois resultados. Vou olhar o estado da catraca antes do evento e o estado logo depois.',
    'Em A, só validar libera B. Em B, validar mantém, passar leva a C e expirar fecha. De C tudo fecha. Registre a expiração e depois uma passagem válida.',
    'Cada linha é o estado antes da ação. Teste Validar e Expirar. Limpe o caminho e teste Validar e Passar.',
    [cat, [0, 2]],
    [cat, [0, 1]],
    [
      'Por que guardar o estado?',
      'O efeito depende do que ocorreu antes',
      'Passar sempre libera a catraca',
    ],
  ),
  '6-3': testar(
    'estoque',
    'Quem atualiza primeiro?',
    'Como autora, preparo a retirada. Como revisora, confiro se os dois atendentes usaram o mesmo saldo antigo. Vou mudar só a ordem de leitura.',
    'Escolha duas retiradas que caibam em cinco peças. Registre a sequência zero, simultânea, e depois a um, com atualização entre as leituras.',
    'Mantenha as duas quantidades. Confira o saldo esperado e o saldo gravado por B.',
    [2, 1, 0],
    [2, 1, 1],
    [
      'Qual é a responsabilidade de quem revisa?',
      'Conferir se a segunda leitura inclui a primeira retirada',
      'Somar só os valores iniciais',
    ],
  ),
  '11-4': testar(
    'pesquisa',
    'Duas respostas da IA',
    'Duas respostas simuladas analisam os mesmos tempos da feira. Uma fala de todos. Outra declara quais registros usou. Vou conferir o alcance de cada frase.',
    'Registre as primeiras quatro linhas e depois o censo, com intervalo de três minutos. Mantenha os tempos. Compare a média dos dois grupos.',
    'Confira quantos turnos a seleção inicial representa. As duas respostas são fictícias.',
    [turma, 1, 3, 0, 0],
    [turma, 0, 3, 0, 0],
    [
      'IA A diz “todos esperam pouco”. IA B diz “observei só o começo da manhã”. Qual ressalva é sustentada?',
      'B limita a conclusão ao grupo observado',
      'A primeira amostra descreve todos os turnos',
    ],
  ),
  '15-3': testar(
    'projeto',
    'Revise o plano de resgate',
    'Vou partir do caminho do totem. Uma rota nova tem custo maior. Em vez de começar de novo, vou recuperar meu primeiro plano e mudar a recarga.',
    'Escolha energia, recarga e custo de rota até sete. Registre. Aumente o custo e ajuste a recarga ou a energia para ainda conseguir chegar.',
    'A soma da energia com a recarga deve cobrir o novo trajeto. Explique qual parte do plano você preservou.',
    [3, 1, 4],
    [3, 3, 6],
    [
      'Como verificar a nova solução?',
      'Comparar o custo maior com a energia disponível',
      'Repetir a primeira rota sem mudar o custo',
    ],
  ),
}
function fabrica(round: 4 | 5, nome: string): Missao {
  const fala =
    'Abra a Oficina de Ideias. Combine fornecedor e equipe, teste a encomenda e confira prazo, caixa e lucro antes de entregar.'
  const dica =
    'Conte dias inteiros. O material regional leva mais um dia. Se o prazo falhar, experimente mudar apenas a equipe.'
  return {
    nome,
    apps: 'Oficina de Ideias',
    oficina: { round },
    demonstracao:
      round === 4
        ? 'Na fábrica de cadernos, multiplico o custo unitário pelo lote e somo as diárias. Uma equipe barata pode precisar de mais dias.'
        : 'A encomenda parece lucrativa. Só que o cliente paga no fim. Vou conferir o dinheiro disponível antes da entrega e o dia em que o material chega.',
    fala,
    dica,
    passos: [['Atender ao pedido', 'Oficina de Ideias', fala, dica, 'oficina']],
    faz: [round === 4 ? 'oficina 1,1' : 'oficina 1,2'],
    confere: [['oficina', 'sim', dica]],
    fim: 'Uma encomenda viável cobre os gastos antes de receber e respeita o prazo e o lucro mínimo.',
  }
}
export const dinheiro: Curso = {
  '3-4': fabrica(4, 'O pedido do clube de leitura'),
  '6-4': fabrica(5, 'Uma encomenda para a mostra'),
  '5-4': testar(
    'jurosDuplos',
    'Quando os saldos se separam?',
    'Nos dois planos simulados, o primeiro acréscimo usa o mesmo capital. Agora vou avançar um mês e conferir qual saldo virou a base da conta seguinte.',
    'Escolha capital e taxa. Registre um mês. Avance dois ou mais meses sem alterar a taxa nem o capital. Compare as colunas.',
    'Nos simples, o acréscimo usa o capital inicial. Nos compostos, confira a linha anterior.',
    [500, 3, 1],
    [500, 3, 6],
    [
      'Por que os resultados se separam?',
      'Os compostos usam o saldo acumulado',
      'A taxa mensal mudou entre as colunas',
    ],
  ),
  '12-4': testar(
    'carteira',
    'Dois destinos para a mesma quantia',
    'Simulo uma queda em um ativo e uma alta no outro. Vou manter essas variações e mudar só a divisão do dinheiro. É uma hipótese, não uma previsão.',
    'Escolha variações diferentes. Registre tudo em A ou em B. Depois distribua os quatrocentos reais entre os dois, mantendo as variações.',
    'Confira o total. Uma carteira dividida também pode perder valor.',
    [400, -20, 10],
    [200, -20, 10],
    [
      'O que a experiência permite concluir?',
      'A divisão altera a exposição ao cenário',
      'Dividir garante ganho em qualquer cenário',
    ],
  ),
  '13-3': testar(
    'prazo',
    'Receitas na mesma data',
    'Para comparar dois pagamentos, levo o de hoje até a data do outro. Na linha do tempo vou seguir a coluna de juros simples, mês por mês.',
    'A taxa simples é de dez por cento ao ano. Registre hoje e depois o mês doze. Compare o saldo final com uma oferta de mesmo valor que o capital inicial, paga só no final.',
    'Compare valores na mesma data e mantenha a taxa e o capital entre os testes.',
    [200, 0],
    [200, 12],
    [
      'Qual comparação faz sentido?',
      'Saldo convertido e oferta na data final',
      'Ignorar o tempo porque as duas ofertas usam reais',
    ],
  ),
}
const p = [
  [5, 4],
  [11, 4],
  [8, 9],
]
function construir(
  tipo: Tema,
  nome: string,
  demo: string,
  meta: string,
  dica: string,
  q: Questao,
): Missao {
  const segundo =
    tipo === 'poligono'
      ? p
      : tipo === 'compasso'
        ? [
            [5, 4],
            [9, 4],
            [8, 9],
          ]
        : [
            [5, 4],
            [11, 4],
            [8, 7],
          ]
  return testar(
    tipo,
    nome,
    demo,
    meta,
    dica,
    [p, tipo === 'compasso' ? 6 : 5, tipo],
    [segundo, tipo === 'poligono' ? 8 : tipo === 'compasso' ? 6 : 5, tipo],
    q,
  )
}
const equacao = (nome: string, demo: string) =>
  testar(
    'fatores',
    nome,
    demo,
    'Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.',
    'Quando um fator zera, o produto zera. Um terreno com lado zero não tem área positiva.',
    [2, 2, 5],
    [5, 2, 5],
    [
      'Qual é a restrição para dois comprimentos positivos?',
      'x precisa superar as duas raízes',
      'Qualquer raiz serve como comprimento',
    ],
  )
export const investigacoes: Curso = {
  '3-4': programar(
    'O termo seguinte',
    'Para desenhar uma escada começo com uma peça. Cada degrau novo dobra o total e acrescenta uma peça. Vou reaplicar a regra ao que acabou de sair.',
    'Transforme cada termo no dobro mais um. Confira os primeiros e teste um termo distante.',
    'O valor de entrada é o termo anterior. A ordem das operações importa.',
    [1, 3, 7, 15, 63],
    [
      ['multiplicar', 2, 2, 0],
      ['somar', 1, 0, 0],
    ],
    [3, 7, 15, 31, 127],
    'A regra recursiva calcula um termo a partir do anterior.',
  ),
  '9-3': equacao(
    'Onde o produto zera?',
    'Vou procurar as interseções da parábola com o eixo horizontal. Na forma fatorada, cada parêntese explica uma raiz.',
  ),
  '10-3': testar(
    'inclinar',
    'A reta e o ponto de partida',
    'O coeficiente multiplica a entrada. Vou deixar o termo fixo quieto e comparar a saída quando avanço uma unidade.',
    'Escolha um coeficiente diferente de zero e um termo fixo. Registre um x e seu vizinho à direita, sem mudar a regra.',
    'A diferença entre as duas saídas dá a variação por unidade.',
    [2, 3, 0],
    [2, 3, 1],
    ['Onde a reta cruza o eixo vertical?', 'No termo fixo', 'Sempre na origem'],
  ),
  '11-4': testar(
    'encomenda',
    'Qual é a margem da feira?',
    'Com dois lotes diferentes, vou dividir o custo pela quantidade e também comparar o lucro como parte da receita. O maior lucro pode ter a menor margem.',
    'Registre os dois lotes. Compare o custo por caderno e a margem de cada um.',
    'Divida o lucro pela receita do próprio lote antes de comparar.',
    [48],
    [72],
    [
      'O maior lucro em reais sempre tem a maior margem?',
      'Não, a base da comparação muda',
      'Sim, a receita não importa',
    ],
  ),
  '12-4': testar(
    'inversa',
    'Mais equipes, menos horas?',
    'Com equipes iguais e trabalho divisível, duplico as equipes e comparo o tempo. Vou conferir se o produto continua igual.',
    'Mantenha o trabalho total. Registre duas quantidades diferentes de equipes e compare as horas.',
    'Compare equipes vezes horas, admitindo ritmos iguais.',
    [2, 24],
    [4, 24],
    ['O que fica constante?', 'O produto das grandezas', 'A diferença entre elas'],
  ),
  '14-4': construir(
    'mediatriz',
    'Um posto à mesma distância',
    'Primeiro marco o ponto médio de A e B. A perpendicular por ele é a mediatriz. Vou procurar um terceiro ponto que fique tão perto de A quanto de B.',
    'Mova C até igualar AC e BC. Registre dois lugares diferentes na mesma mediatriz, sem mexer em A e B.',
    'Acompanhe a diferença entre as distâncias e mantenha C fora de AB.',
    [
      'Por que os dois pontos servem?',
      'Ambos pertencem à mediatriz',
      'Qualquer ponto acima da base serve',
    ],
  ),
  '15-4': construir(
    'quadrilatero',
    'O que resiste ao arraste?',
    'O quarto vértice acompanha os outros três para manter os lados opostos paralelos. Vou dividir a figura por uma diagonal e observar os triângulos.',
    'Registre um paralelogramo. Mova C e registre uma segunda figura. Compare os lados opostos.',
    'A diagonal é comum e as paralelas produzem pares de ângulos alternos iguais.',
    [
      'Qual argumento sustenta a igualdade dos lados opostos?',
      'Os dois triângulos são congruentes',
      'A figura parece um quadrado',
    ],
  ),
  '16-3': construir(
    'bissetriz',
    'A direção do meio',
    'Vou abrir o ângulo em A e traçar a bissetriz. Ela divide o ângulo em dois de mesma medida. Será que também divide o lado oposto ao meio?',
    'Registre duas aberturas diferentes movendo C. Observe onde a linha auxiliar encontra o lado oposto.',
    'Compare o ângulo inteiro com a medida de cada metade.',
    ['O que a bissetriz garante?', 'Ângulos iguais', 'Segmentos opostos de mesma medida'],
  ),
  '16-4': construir(
    'diagonal',
    'O encontro das diagonais',
    'Posso calcular o centro de uma diagonal pela média das coordenadas. Vou verificar a outra sem supor que os comprimentos sejam iguais.',
    'Registre o encontro das diagonais. Mova um vértice e registre de novo. Compare os pontos médios.',
    'A média dos extremos de AC coincide com a média dos extremos de BD.',
    ['O que as diagonais compartilham?', 'O mesmo ponto médio', 'Sempre o mesmo comprimento'],
  ),
  '17-4': construir(
    'compasso',
    'Seis passos de compasso',
    'Com o centro em A, abro o compasso até B. Marco essa mesma distância na borda, repito a marcação até fechar e ligo as marcas consecutivas.',
    'Escolha seis lados. Registre duas aberturas diferentes movendo B. Compare o lado com o raio.',
    'O giro completo tem seis partes iguais. Cada setor forma um triângulo equilátero.',
    [
      'Como repetir a construção em outro tamanho?',
      'Usar o novo raio entre marcas consecutivas',
      'Manter a abertura antiga',
    ],
  ),
  '18-4': construir(
    'cilindro',
    'Quanto cabe no recipiente?',
    'A vista superior circular mostra o raio. Para descobrir a capacidade, também preciso da altura. Multiplico a área da base pela altura.',
    'Registre um cilindro e mova C para mudar a altura. Mantenha AB e compare a capacidade em litros.',
    'Cada mil centímetros cúbicos equivalem a um litro.',
    ['Mantido o raio, dobrar a altura faz o quê?', 'Dobra o volume', 'Quadruplica o volume'],
  ),
  '23-3': testar(
    'notacao',
    'Do pixel à escala do mapa',
    'Na notação científica, escrevo um fator entre um e dez, sem chegar a dez, vezes uma potência de dez. Expoente negativo indica divisões sucessivas.',
    'Registre uma medida com expoente negativo. Aumente o expoente em uma unidade, mantenha o fator e registre de novo.',
    'Compare a posição da vírgula. Em metros, dez elevado a menos seis representa um micrômetro.',
    [4, -6],
    [4, -5],
    [
      'Aumentar o expoente em uma unidade faz o quê?',
      'Multiplica a medida por dez',
      'Soma dez à medida',
    ],
  ),
  '23-4': testar(
    'raizes',
    'Uma raiz entre duas marcas',
    'Uma área de oito quadradinhos tem lado entre dois e três. Uma aproximação na reta não torna o decimal exibido uma igualdade exata.',
    'Use uma área sem raiz inteira. Registre um palpite fora da marca da raiz. Mantenha a área e refine o lado até o centésimo mais próximo.',
    'Cem centésimos valem uma unidade. Compare o quadrado do palpite com a área.',
    [2, 150],
    [2, 141],
    [
      'O decimal arredondado representa o quê?',
      'Uma aproximação da raiz irracional',
      'A raiz exata em todos os casos',
    ],
  ),
  '24-3': testar(
    'dispersao',
    'Um tempo fora da curva',
    'Se uma pessoa demorou muito mais, a média pode mudar bastante. Vou comparar a mediana e agrupar os tempos por faixas.',
    'Registre os dados. Altere apenas uma célula da planilha. Selecione o censo e frequência por intervalo. Registre e explique a mudança.',
    'A frequência conta as pessoas em cada faixa. Compare a amplitude antes e depois.',
    [turma, 0, 3, 0, 0],
    [[...turma.slice(0, 11), 42], 0, 3, 2, 0],
    [
      'Para mostrar quantas pessoas caem em cada faixa, o que usar?',
      'Frequências por intervalo',
      'Uma linha unindo turnos sem ordem',
    ],
  ),
  '25-3': testar(
    'pesquisa',
    'A fila da feira representa quem?',
    'Vou investigar a espera na mesma feira da aula de computação. Se só ouço quem chegou cedo, perco o outro turno. Vou comparar o recorte com todos os dados.',
    'Registre uma amostra e depois o censo, com as mesmas células e intervalos de três minutos. Escolha um gráfico e registre uma limitação da amostra.',
    'Experimente duas pessoas por turno. Um censo inclui os doze registros.',
    [turma, 3, 3, 2, 0],
    [turma, 0, 3, 2, 0],
    [
      'Que ressalva acompanha um relatório por amostra?',
      'O resultado depende da seleção dos registros',
      'Uma amostra sempre reproduz o censo',
    ],
  ),
  '25-4': testar(
    'gráfico',
    'O eixo que exagera',
    'Dois gráficos podem usar os mesmos números e parecer muito diferentes. Vou olhar de onde começa a altura de cada coluna.',
    'Em colunas, registre o gráfico com eixo começando em dois. Volte o eixo a zero e registre sem mudar os dados nem a amostra.',
    'Compare a altura das colunas com os valores escritos sobre elas.',
    [turma, 0, 3, 0, 2],
    [turma, 0, 3, 0, 0],
    [
      'Qual versão mostra as proporções pelas alturas?',
      'Colunas que começam em zero',
      'Colunas com a base cortada',
    ],
  ),
  '26-4': testar(
    'dizima',
    'Do período à fração',
    'Se um algarismo se repete, multiplico por dez e subtraio o original. A parte repetida desaparece. Para duas casas, multiplico por cem.',
    'Registre um período de um algarismo e outro de dois. Confira os denominadores. Os parênteses marcam o trecho que se repete.',
    'O denominador vem da potência de dez menos um. Compare nove e noventa e nove.',
    [3, 1],
    [27, 2],
    [
      'Por que subtrair o original?',
      'Para cancelar a parte que se repete',
      'Para arredondar o resultado',
    ],
  ),
  '30-3': construir(
    'poligono',
    'Um algoritmo de giros',
    'Escolho quantos lados quero, divido uma volta por esse número e repito o mesmo avanço e o mesmo giro. No fim, preciso voltar ao início.',
    'Registre um polígono e depois outro com mais lados. Compare o giro externo.',
    'A soma dos giros externos é uma volta.',
    ['Ao aumentar o número de lados, o giro externo fica como?', 'Menor', 'Maior'],
  ),
  '31-3': construir(
    'paralelas',
    'Ângulos no cruzamento',
    'Vou prolongar duas paralelas e passar uma transversal. Se deslizo um cruzamento até o outro, os ângulos correspondentes se sobrepõem.',
    'Registre duas inclinações de AC movendo C. Compare os ângulos correspondentes e os suplementares.',
    'Cada par de suplementares forma um ângulo raso.',
    [
      'Por que os correspondentes coincidem?',
      'As retas são paralelas e a transversal mantém a direção',
      'Toda interseção produz ângulos retos',
    ],
  ),
  '31-4': construir(
    'circulo',
    'Do arco ao ângulo inscrito',
    'Um ângulo tem vértice no centro. O outro tem vértice sobre a circunferência. Vou marcar os mesmos extremos do arco e comparar os dois.',
    'Arraste C para orientar o raio AD. Registre dois arcos menores distintos. Compare o ângulo central com o inscrito.',
    'Observe o vértice do ângulo inscrito no arco maior.',
    ['Quanto mede o inscrito em relação ao central?', 'A metade', 'O dobro'],
  ),
  '33-3': testar(
    'medir',
    'Densidade em duas escalas',
    'Massa e volume são grandezas diferentes. Vou dividir gramas por centímetros cúbicos e comparar duas amostras.',
    'Registre uma massa e um volume. Dobre os dois e registre de novo. Escolha valores que caibam nos controles.',
    'Comece com até duzentos e cinquenta gramas e vinte e cinco centímetros cúbicos.',
    [50, 10],
    [100, 20],
    ['Por que a densidade ficou igual?', 'A razão foi preservada', 'Os volumes eram iguais'],
  ),
  '37-3': equacao(
    'As medidas possíveis do terreno',
    'Um retângulo perde uma faixa em cada direção. A área que sobra é o produto dos comprimentos restantes. Vou expandir e fatorar para conferir as duas formas.',
  ),
}
