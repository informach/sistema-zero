// Matemática · Realizador · Avançado
function initialBoard() {
  return structuredClone({})
}
function firstHint() {
  return guidance()[0]
}
function nextHint() {
  return guidance()[1]
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
}

const noteV = (t) => '<div class="meterText">' + t + '</div>',
  join = (n, f) => range(n).map(f).join('')
function brief() {
  return (
    '<div class="briefV"><b>Aplicação prática</b><br>' +
    esc(bridges[game][0]) +
    '<br>Use as rodadas para testar uma ideia antes de decidir.</div>'
  )
}
function reportLink() {
  return '<button class="memoLink" onclick="makeReport()">Revisar meu registro</button>'
}
function makeReport() {
  const n = book.notes[game],
    a = reportV(n)
  const end = !!get('claim')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button><h2>Registro de estratégias</h2><p>Revise as evidências e explique a decisão com suas palavras. Este registro fica no navegador.</p><div class="memoV">' +
    esc(a.join('\n\n')) +
    '</div>' +
    flex(btn('Voltar ao diário', 'diary(' + end + ')') + btn('Salvar texto', 'exportMemo()')) +
    '</div>'
  library.scrollTop = 0
}
function exportMemo() {
  send({ type: 'exportDiary', game: game + 1, text: library.querySelector('.memoV').innerText })
}

function speakBoard() {
  if (win && !showDraft) return get('instruction').innerText
  return [get('board').querySelector('.cap')?.textContent, boardText()].filter(Boolean).join('. ')
}
function upgrade() {
  solutionLink()
  const board = get('board')
  for (const field of board.querySelectorAll('input[type=number]')) {
    field.title = 'De ' + field.min + ' a ' + field.max
    field.setAttribute(
      'aria-label',
      field.parentElement.innerText.trim() + ', de ' + field.min + ' a ' + field.max,
    )
  }
  const art = board.querySelector('svg.model')
  if (art) {
    const labels = [...art.querySelectorAll('text')].map((t) => t.textContent).join(', ')
    art.removeAttribute('aria-hidden')
    art.setAttribute('role', 'img')
    art.setAttribute(
      'aria-label',
      board.querySelector('.cap').innerText +
        '. ' +
        [labels, boardText()].filter(Boolean).join('. '),
    )
  }
  for (const b of board.querySelectorAll('button')) {
    const glyph = b.textContent.trim()
    if ((glyph === '−' || glyph === '+') && !b.hasAttribute('aria-label'))
      b.setAttribute('aria-label', glyph === '+' ? 'Aumentar valor' : 'Diminuir valor')
    if (b.closest('.slotKeys') && glyph !== 'Desfazer')
      b.setAttribute(
        'aria-pressed',
        String((S.used || []).includes([...b.parentNode.children].indexOf(b))),
      )
    if (b.closest('.strip2,.matrix,.truthV'))
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  }
}
function useModel(el) {
  const n = get('num')
  ans = n.value = el.dataset.v
  el.remove()
  save()
  repeatQ()
  mobileCheck()
  get('check').focus({ preventScroll: true })
}
function journalRecord() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    tests = n.tests || [],
    last = tests.at(-1)
  if (
    last &&
    last.id === id &&
    last.ans === ans &&
    last.strategy === n.strategy &&
    JSON.stringify(last.S) === JSON.stringify(S)
  ) {
    if (library.open && get('records'))
      announce('Este teste já está guardado. Mude um valor para comparar.')
    else msg('Este teste já está guardado. Mude um valor para comparar.')
    return false
  }
  delete n.pick
  if (tests.length === 2) {
    const { id: keyId, evidence, ans: answerI, strategy } = tests[0]
    n.past ??= []
    n.past.push({ id: keyId, evidence, ans: answerI, strategy })
  }
  n.tests = [
    ...tests,
    structuredClone({ id, S, ans, evidence: evidenceNow(), strategy: n.strategy }),
  ].slice(-2)
  save()
  if (library.open && get('records')) {
    get('records').innerHTML = snapshots()
    announce('Teste guardado no diário.')
  }
  return true
}
function announce(text) {
  let node = get('journalStatus')
  if (!node) {
    node = document.createElement('span')
    node.id = 'journalStatus'
    node.className = 'saveStatus'
    node.setAttribute('role', 'status')
    get('records').appendChild(node)
  }
  node.innerText = text
}
function reportV(n) {
  const lines = [
    'Matemática · Realizador · Avançado',
    games[game][0],
    'Aplicação prática · ' + bridges[game][0],
  ]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
  for (const k of all(game)) {
    const r = book.draft[k]
    if (!r || !data[k].rubric.length || !r.ans) continue
    lines.push(
      [
        data[k].q,
        'Minha explicação · ' + r.ans,
        ...(r.S.reviewed || []).map((j) => 'Critério marcado · ' + data[k].rubric[j]),
      ].join('\n'),
    )
  }
  for (const [j, x] of (n.tests || []).entries())
    lines.push(
      [
        'Teste ' + letters[j] + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  for (const [j, x] of (n.past || []).entries())
    lines.push(
      [
        'Teste anterior ' + (j + 1) + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  if (n[1]) lines.push('O que mudei\n' + n[1])
  if (n.pick != null)
    lines.push('Evidência escolhida · ' + ['Teste A', 'Teste B', 'Os dois testes'][n.pick])
  if (n[2]) lines.push('Minha análise e os apoios que usei\n' + n[2])
  if (n.solved)
    lines.push('Decisão · ' + bridges[game][1] + '\nArgumento selecionado · ' + reasons[game][0])
  if (n.final) lines.push('Minha explicação\n' + n.final)
  return lines
}

const walkR = {
  decimal: [
    'Primeiro algarismo',
    'Que números de dois algarismos diferentes saem de 0, 1 e 8?',
    '10 · 18 · 80 · 81',
    'Separe os casos pelo primeiro algarismo. Liste os finais possíveis para cada início válido.',
    'Teste começar por zero. Quantas casas tem o valor que aparece?',
  ],
  igualdade: [
    'Transferência',
    'Uma caixa tem o dobro da outra. Transferir 3 unidades iguala as duas.',
    '2x − 3 = x + 3 → x = 6',
    'Antes havia 12 e 6. Depois há 9 em cada. A soma se conserva.',
    'Escreva os dois saldos após a transferência usando a menor quantidade como x.',
  ],
  invariante: [
    'Quantidade conservada',
    'Posso ir de (2, 5) a (4, 3) somando um ao primeiro e tirando um do segundo?',
    '(2, 5) → (3, 4) → (4, 3)',
    'Cada passo soma zero ao total. Aqui dois passos bastam para atingir o alvo.',
    'Compare a soma inicial com a soma no alvo antes de fazer os movimentos.',
  ],
  'trocas-posicionais': [
    'Valor de posição',
    'Como escrever 43 usando uma dezena a menos?',
    '4 × 10 + 3 = 3 × 10 + 13',
    'Uma dezena vale dez unidades. Contar em unidades permite conferir a troca.',
    'Expresse a centena e as dezenas na mesma unidade.',
  ],
  'multiplicar-decompor': [
    'Propriedade distributiva',
    'Como calcular 15 grupos de 12?',
    '15 × (10 + 2) = 150 + 30',
    'Separar cada grupo em duas partes preserva a quantidade total.',
    'Localize as duas partes na figura e confira se cobrem o retângulo.',
  ],
  'divisao-euclidiana': [
    'Capacidade',
    'Cada caixa comporta 6 garrafas. Quantas caixas levam 20?',
    '20 = 3 × 6 + 2',
    'Três caixas ficam cheias. As duas garrafas restantes precisam de uma quarta caixa.',
    'Multiplique a capacidade pelo número de veículos e compare com a demanda.',
  ],
  operacoes: [
    'Divisão completa',
    'Alguém organizou 4 lotes de 5 com 7 unidades soltas. Pode melhorar?',
    '4 × 5 + 7 = 5 × 5 + 2',
    'Retire outro lote do resto. A conta só termina quando o resto é menor que o divisor.',
    'Tente formar mais um grupo com o que sobrou.',
  ],
  fila: [
    'Contagem em duas direções',
    'Quem está em terceiro de uma ponta e segundo da outra ocupa que lugar em qual fila?',
    '3 + 2 − 1 = 4',
    'Uma pessoa aparece nas duas contagens. São quatro pessoas na fila, com a pessoa indicada em terceiro de um dos lados.',
    'Marque a pessoa em comum e conte quem fica de cada lado.',
  ],
  relogio: [
    'Intervalos',
    'Há três avisos separados por 4 minutos. Quando soa o último em relação ao primeiro?',
    '0 → 4 → 8 min',
    'Entre três instantes há dois espaços de tempo.',
    'Coloque o primeiro sinal no instante zero.',
  ],
  calendario: [
    'Datas e duração',
    'Quantas noites há de segunda à quinta da mesma semana?',
    'Seg → Ter → Qua → Qui',
    'Quatro datas delimitam três noites. Cada seta representa uma passagem.',
    'Observe o que muda quando você inclui a data de partida.',
  ],
  regua: [
    'Medições',
    'Seis réguas de 5 cm cobrem o mesmo que três de 10 cm?',
    '6 × 5 = 3 × 10 = 30 cm',
    'Compare os comprimentos na mesma unidade e confira as condições da medição.',
    'Multiplique o tamanho de cada peça pelo número de repetições.',
  ],
  'medidas-unidades': [
    'Unidade de medida',
    'Uma parede mede 15 módulos curtos ou 5 longos.',
    '15 ÷ 5 = 3',
    'Cada módulo longo substitui três curtos porque a parede continua a mesma.',
    'Agrupe as unidades pequenas até coincidir com as grandes.',
  ],
  mdc: [
    'Máximo divisor comum',
    'Como cortar 16 e 24 cm em trechos iguais sem sobras?',
    'Divisores comuns · 1, 2, 4 e 8',
    'O maior dos comprimentos comuns é 8 cm. Verificar a lista completa prova o máximo.',
    'Um corte sem sobra precisa dividir as duas tiras e também a diferença entre elas.',
  ],
  algoritmos: [
    'Algoritmo de Euclides',
    'Por que 26 e 10 têm os mesmos divisores comuns que 10 e 6?',
    '26 − 2 × 10 = 6 ↔ 2 × 10 + 6 = 26',
    'Um divisor comum divide cada combinação inteira dos dois valores. A operação inversa garante a volta.',
    'Expresse r em função de a e b. Depois reconstrua a a partir de b e r.',
  ],
  fracoes: [
    'Partes do restante',
    'De 80 itens, retiro um quarto e depois metade do que ficou.',
    '80 × 3/4 × 1/2 = 30',
    'Ficam 60 após a primeira retirada e 30 ao final. Multiplique pelas frações que permanecem.',
    'Identifique a base de cada retirada e compare as frações que sobram.',
  ],
  porcentagem: [
    'Variação sucessiva',
    'O que acontece ao subir e depois baixar 10% a partir de 200?',
    '200 × 1,10 × 0,90 = 198',
    'O aumento foi de 20 e a queda foi de 22. Compare sempre com a base da etapa.',
    'Represente cada taxa por um fator e multiplique os dois.',
  ],
  perimetro: [
    'Bordas externas',
    'Compare retângulos de 8 peças com uma e duas linhas.',
    '2 × (8 + 1) = 18 · 2 × (4 + 2) = 12',
    'As bordas entre duas peças ficam no interior. Com mais contatos sobra menos contorno.',
    'Conte só os lados expostos e confira se a área se manteve.',
  ],
  extremos: [
    'Mínimo global',
    'Qual é o menor perímetro retangular com 18 quadrados e lados inteiros?',
    '1 × 18 → 38 · 2 × 9 → 22 · 3 × 6 → 18',
    'A lista termina quando inverter os lados apenas repete uma opção já vista.',
    'Liste os divisores até os lados trocarem de ordem.',
  ],
  dados: [
    'Sensibilidade a extremos',
    'Os tempos 2, 3 e 4 recebem mais uma observação de 31.',
    'Média 3 → 10 · Mediana 3 → 3,5',
    'A média usa toda a soma. Com quatro dados, a mediana é a média dos dois termos centrais da lista ordenada.',
    'Calcule as duas medidas antes e depois. Compare a distância entre cada par.',
  ],
  conjuntos: [
    'Regiões exclusivas',
    'De 18 pessoas, 8 têm A, 7 têm B e 2 têm ambos.',
    'Só A 6 · Ambos 2 · Só B 5 · Fora 5',
    'Separe a interseção antes de somar. As quatro regiões precisam recompor o grupo.',
    'Retire quem está em ambos de cada grupo antes de somar as regiões.',
  ],
  contagem: [
    'Pares ordenados',
    'Quantos pares distintos saem de A, B e C sem repetir letras?',
    'AB, AC, BA, BC, CA, CB',
    'Se a ordem não importa, AB e BA contam juntos. Seis códigos formam três pares.',
    'Compare um código e seu inverso. Conte quantas vezes o mesmo par aparece.',
  ],
  'repeticao-combinatoria': [
    'Objetos idênticos',
    'Duas peças iguais são colocadas em duas caixas identificadas.',
    '(2, 0) · (1, 1) · (0, 2)',
    'Escolher A depois B ou B depois A deixa a mesma distribuição. Conte estados finais.',
    'Compare duas sequências de depósitos que terminam com o mesmo conteúdo.',
  ],
  gavetas: [
    'Garantia mínima',
    'Quantas cartas em três caixas garantem três na mesma?',
    '3 × 2 + 1 = 7',
    'Seis podem ficar duas a duas. A sétima obriga alguma caixa a chegar a três.',
    'Tente evitar o limite em todas as caixas. Depois acrescente uma peça.',
  ],
  combinatoria: [
    'Contagem pelo complemento',
    'Com cinco pessoas e um par incompatível, quantas duplas são válidas?',
    '5 × 4 ÷ 2 − 1 = 9',
    'Retire das dez duplas a única proibida. Em grupos maiores, conte todos os modos de completar o par proibido.',
    'Conte os trios sem ordem e depois fixe o par proibido. Quem pode ocupar a vaga restante?',
  ],
  logica: [
    'Negação',
    'Como negar que todos os pedidos foram entregues?',
    'Existe ao menos um pedido pendente.',
    'Um pedido entregue e outro pendente derrubam a frase original e também a ideia de que nenhum foi entregue.',
    'Monte um conjunto misto. Verifique as palavras “todo”, “algum” e “nenhum”.',
  ],
  probabilidade: [
    'Resultados equiprováveis',
    'Ao lançar duas moedas justas e independentes, uma cara é tão provável quanto duas?',
    'Uma cara · 2/4. Duas caras · 1/4.',
    'Há duas ordens para uma cara e uma coroa. Agrupar resultados muda a frequência.',
    'Conte pares ordenados de faces para cada soma.',
  ],
  condicional: [
    'Independência',
    'Num dado justo, A é sair 1 e B é sair 2. Os eventos são independentes?',
    'P(A e B) = 0 ≠ 1/6 × 1/6',
    'Aqui os eventos são disjuntos. Para verificar independência, compare a interseção com o produto.',
    'Liste os resultados de cada evento, inclusive os que aparecem nas duas listas.',
  ],
  caminhos: [
    'Rotas pela malha',
    'Para ir de (0,0) a (2,1) com passos à direita ou para cima, quantas rotas passam por (1,0)?',
    '→ → ↑ ou → ↑ →',
    'Fixar o primeiro passo deixa duas opções. A terceira rota começa para cima e evita o ponto.',
    'Divida o trajeto no ponto indicado. Combine os trechos e confira pelo total.',
  ],
  ciclo: [
    'Período',
    'Uma escala repete A, B, C, D. A posição 14 tem a mesma letra que a 22?',
    '22 − 14 = 8 = 2 × 4',
    'A diferença representa dois blocos completos. As posições têm a mesma letra.',
    'Compare a diferença entre posições com o comprimento do bloco.',
  ],
  recorrencia: [
    'Estado de uma sequência',
    'Comece em 0 e 1 e use o resto da soma por 2.',
    '0, 1, 1, 0, 1, 1, …',
    'A dupla 0 e 1 retorna após três passos. Como a regra só usa a dupla, o ciclo recomeça.',
    'Marque o retorno de dois termos consecutivos na mesma ordem.',
  ],
  'quadrados-magicos': [
    'Contagem repetida',
    'Duas listas somam 17 e 20. Juntas, sem repetições, somam 30. Um número aparece nas duas.',
    '17 + 20 − 30 = 7',
    'O excesso corresponde à cópia adicional do termo comum.',
    'Compare a soma de todas as casas com a das quatro linhas que passam pelo centro.',
  ],
  equacao: [
    'Domínio das soluções',
    'Uma medida satisfaz x² = 49. O que muda se x é uma distância?',
    '7² = 49 e (−7)² = 49',
    'Os dois valores resolvem a equação nos reais. Uma distância descarta o negativo.',
    'Teste também o oposto do valor encontrado e depois aplique a restrição.',
  ],
  sistemas: [
    'Equações equivalentes',
    'As equações x + y = 2 e 3x + 3y = 6 representam a mesma condição?',
    '3 × (x + y) = 3 × 2',
    'Todo par da primeira satisfaz a segunda. Se só um lado mudar, as condições entram em conflito.',
    'Dobre os dois lados da primeira equação e compare com cada segunda equação.',
  ],
  potencias: [
    'Teste pelo quadrado',
    'A raiz de 16 + 1 vale 4 + 1?',
    '5² = 25 ≠ 17',
    'O quadrado da soma tem uma parcela extra, duas vezes o produto das parcelas.',
    'Eleve a resposta sugerida ao quadrado e compare com o radicando.',
  ],
  radicais: [
    'Raiz principal',
    'Quanto vale √((−8)²)?',
    '√64 = 8',
    'O resultado da raiz quadrada principal é sempre não negativo.',
    'Teste um valor positivo, o oposto e zero. Que operação produz os mesmos resultados?',
  ],
  funcao: [
    'Mínimo de uma função',
    'Quanto vale o mínimo de (x − 1)² + 9?',
    'x = 1 → 0 + 9',
    'Todo quadrado real é não negativo. Além de achar um limite inferior, mostre que ele pode ser atingido.',
    'Procure a entrada que zera o quadrado.',
  ],
  funcional: [
    'Função aditiva',
    'Se g é aditiva e g(1) = 8, quanto vale g(3/4)?',
    '4g(3/4) = g(3) = 24',
    'Some a fração quatro vezes e use a regra para inteiros. Divida por quatro ao final.',
    'Some p/q consigo mesmo q vezes. Justifique a regra também para zero e negativos.',
  ],
  polinomio: [
    'Fatoração',
    'Como fatorar x² − 7x + 12?',
    '(x − 3)(x − 4)',
    'Os números somam 7 e multiplicam 12. Cada fator se anula em uma das raízes.',
    'Escolha fatores do termo constante e confira o coeficiente de x ao expandir.',
  ],
  paridade: [
    'Coloração',
    'Um dominó pode cobrir duas casas da mesma cor num tabuleiro alternado?',
    'Cada peça cobre 1 clara e 1 escura.',
    'Uma cobertura completa usaria quantidades iguais das duas cores.',
    'Conte quantas casas de cada cor precisam ser cobertas.',
  ],
  divisibilidade: [
    'Consecutivos',
    'Por que o produto de dois inteiros consecutivos é par?',
    'n e n + 1 têm restos 0 e 1 em alguma ordem.',
    'Um dos fatores é par. Para a soma é preciso um argumento próprio.',
    'Escreva o trio em torno do número central e veja também os restos por três.',
  ],
  inducao: [
    'Prova por indução',
    'Como provar que a soma dos n primeiros ímpares vale n²?',
    '1 = 1² · k² + (2k + 1) = (k + 1)²',
    'Confira o início. Suponha a regra para k e some o próximo termo para demonstrar a passagem.',
    'Adicione k + 1 aos dois lados da hipótese e coloque o fator comum em evidência.',
  ],
  area: [
    'Decomposição',
    'Um retângulo 6 por 4 é dividido por uma diagonal. Qual a área de cada parte?',
    '6 × 4 ÷ 2 = 12',
    'As duas partes coincidem após um giro de meia volta.',
    'Tente completar uma figura com outra cópia do triângulo.',
  ],
  proporcao: [
    'Fator de área',
    'Uma foto 4 por 6 é ampliada pelo fator 3.',
    '24 → 12 × 18 = 216',
    'O fator aparece uma vez na largura e outra na altura.',
    'Conte quantas cópias da figura original cabem em cada direção.',
  ],
  semelhanca: [
    'Razão de áreas',
    'Dois triângulos semelhantes têm lados na razão 1 para 3.',
    'Área menor ÷ maior = 1/3 × 1/3',
    'A base e a altura correspondentes mudam pela mesma razão.',
    'Verifique o paralelismo do segmento e compare a altura e a base dos dois triângulos.',
  ],
  poligonos: [
    'Ângulos e média',
    'Um quadrilátero com soma interna de 360° precisa ser um retângulo?',
    '70° + 110° + 70° + 110° = 360°',
    'Um paralelogramo inclinado mantém a soma e tem ângulos diferentes.',
    'Experimente alterar um ângulo e compensar em outro.',
  ],
  angulos: [
    'Ângulo suplementar',
    'Um ângulo de 65° está junto de outro sobre uma reta. Qual é a outra abertura?',
    '180° − 65° = 115°',
    'A soma dos dois forma um ângulo raso.',
    'Escreva duas somas iguais a 180° que incluam o mesmo ângulo interno.',
  ],
  trigonometria: [
    'Altura máxima',
    'Uma base de 6 e um lado de 4 limitam a altura de um triângulo.',
    'Área ≤ 6 × 4 ÷ 2 = 12',
    'A projeção vertical atinge o comprimento do lado quando ele fica perpendicular à base.',
    'Teste a abertura entre os lados e identifique o limite do seno.',
  ],
  coordenadas: [
    'Ponto médio',
    'Qual o meio de um segmento de (2, 2) a (6, 8)?',
    '((2 + 6)/2, (2 + 8)/2) = (4, 5)',
    'Faça a média de cada coordenada. Confira as distâncias com os deslocamentos horizontal e vertical.',
    'Calcule o meio da diagonal e compare as distâncias aos três pontos.',
  ],
  pitagoras: [
    'Recíproca de Pitágoras',
    'Um triângulo de lados 5, 12 e 13 é retângulo?',
    '25 + 144 = 169 = 13²',
    'A igualdade entre os quadrados garante o ângulo reto oposto ao maior lado.',
    'Identifique o maior lado e teste a condição da recíproca.',
  ],
  analitica3d: [
    'Reta e plano',
    'Uma reta tem z = 1 + t. Em qual ponto do parâmetro cruza z = 4?',
    '1 + t = 4 → t = 3',
    'Resolva a condição do plano. Uma coordenada constante pode satisfazê-la sempre ou nunca.',
    'Observe o valor da terceira coordenada para todo t.',
  ],
  circulo: [
    'Medidas circulares',
    'Se o raio triplica, como variam as medidas?',
    '2π(3r) = 3 × 2πr · π(3r)² = 9πr²',
    'A potência do raio determina o efeito da escala.',
    'Substitua o novo raio nas fórmulas de comprimento e área.',
  ],
  espacial: [
    'Volume cilíndrico',
    'O que ocorre se só a altura de um cilindro triplica?',
    'πr² × 3h = 3V',
    'O volume é o produto da área da base pela altura. Considere cada fator separadamente.',
    'Aplique o fator do raio duas vezes e depois o da altura.',
  ],
  transformacoes: [
    'Ordem das operações',
    'Andar dois passos para a frente e então girar 90° dá no mesmo que girar e depois andar?',
    'Deslocamento para norte ou para leste',
    'Mantenha o mesmo ponto de partida e compare os destinos de cada sequência.',
    'Fixe um espelho vertical e acompanhe a ponta e a marca da mesma seta.',
  ],
  cubos: [
    'Perfis de altura',
    'Duas pilhas alinhadas em profundidade têm alturas 3 e 1. O que aparece de frente?',
    'Altura visível = máximo(3, 1) = 3',
    'A pilha menor fica oculta. Uma projeção mostra o máximo em cada alinhamento.',
    'Mantenha uma pilha alta em cada linha e coluna. Mude as outras.',
  ],
  'oficina-pecas': [
    'Total de cubos',
    'Uma peça ocupa três células embaixo e duas em cima. Quantos cubos há?',
    '3 + 2 = 5',
    'Conte cada camada uma vez. Gire a peça para conferir os cubos ocultos.',
    'Separe os subtotais por peça e confira o total pela capacidade do alvo.',
  ],
}
const heroArt = `<svg class="blueprint" viewBox="0 0 510 176" aria-hidden="true" fill="none">
<defs>
<linearGradient id="plane" x1=".3" y1="0" x2=".75" y2="1"><stop stop-color="#f5fdff"/><stop offset="1" stop-color="#b0dcff"/></linearGradient>
<radialGradient id="ball" cx=".28" cy=".16" r=".86"><stop stop-color="#fff9b2"/><stop offset=".58" stop-color="#ffc24b"/><stop offset="1" stop-color="#fa8317"/></radialGradient>
<linearGradient id="cone" x1="0" y1=".3" x2="1" y2=".7"><stop stop-color="#70ffef"/><stop offset=".48" stop-color="#33d9da"/><stop offset="1" stop-color="#0e9cc9"/></linearGradient>
<pattern id="mesh" width="54" height="28" patternUnits="userSpaceOnUse"><path d="m0 0 54 28m-54 0 54-28" stroke="#d2eeff" stroke-width=".8" opacity=".28"/></pattern>
<linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".36" stop-color="white"/></linearGradient>
<mask id="floor"><rect y="0" width="510" height="180" fill="url(#fade)"/></mask>
</defs>
<path d="M0 135 280 1 510 90V176H0Z" fill="url(#mesh)" mask="url(#floor)"/>
<g stroke="#d9efff" opacity=".7" stroke-dasharray="4 5"><path d="M35 141 324 -5M135 185 479 14M102 40l299 151M388 4v134l78 39M161 30v125"/></g>
<g fill="#d9f7ff"><circle cx="161" cy="77.5" r="3"/><circle cx="388" cy="59" r="3"/><circle cx="455" cy="26" r="3"/><circle cx="84" cy="116" r="3"/></g>
<path d="M144 122 242 72l111 51-101 51Z" fill="#093991" opacity=".33"/>
<g stroke-linejoin="round" stroke-width="1.1"><path d="m195 57 59-30 59 30-59 30Z" fill="#f5fbff" stroke="#fff"/><path d="M195 57v65l59 30V87Z" fill="url(#plane)" stroke="#e7faff"/><path d="m254 87 59-30v65l-59 30Z" fill="#85bafc" stroke="#c6e7ff"/></g>
<path d="M195 122l59-30V27m0 65 59 30" stroke="#306eda" stroke-dasharray="4 4" opacity=".65"/>
<g stroke="#fff" opacity=".76"><path d="m199 44 56-28 58 29m-123 14v57"/><path d="m185 59h10m-10 57h10M195 41l6 7m109 1 6-7"/></g>
<ellipse cx="361" cy="123" rx="60" ry="19" fill="#043490" opacity=".35"/>
<path d="M333 112 378 23l45 89c12 29-100 29-90 0Z" fill="url(#cone)"/>
<path d="M333 112c10-19 81-19 90 0M378 23v92h46" stroke="#f0ffff" stroke-dasharray="4 3" opacity=".72"/>
<path d="M333 112c-10 29 102 29 90 0" stroke="#49eeeb"/>
<ellipse cx="163" cy="145" rx="49" ry="12" fill="#043490" opacity=".46"/>
<circle cx="178" cy="116" r="33" fill="url(#ball)"/>
<ellipse cx="178" cy="116" rx="33" ry="12" transform="rotate(-20 178 116)" stroke="#fff9d8" stroke-dasharray="3 3" opacity=".83"/>
<g stroke="#effbff" stroke-width="2" stroke-linecap="round"><path d="M105 52h17m-8.5-8.5v17M437 75l11 11m0-11-11 11M304 148h12m-6-6v12"/></g>
</svg>`
const areaArt = [
  '<rect x="5" y="7" width="38" height="34" rx="7" fill="currentColor"/><path d="M24 7v34M5 24h38" opacity=".4"/><path d="M10 16h9m-4.5-4.5v9M29 16h9M11 29l7 7m0-7-7 7m18-5h9m-9 4h9"/>',
  '<g transform="rotate(-42 24 26)"><rect x="3" y="16" width="43" height="18" rx="3" fill="currentColor"/><path d="M10 16v9m6-9v5m6-5v9m6-9v5m6-5v9m6-9v5"/></g><path d="M9 37h32V12Z" fill="currentColor" stroke="currentColor"/><path d="M24 33h12V23Z"/>',
  '<path d="M9 34V21c0-6 7-6 10-3l10 10c4 4 10 2 10-4V10" stroke="currentColor" stroke-dasharray="3 4" stroke-width="3"/><g fill="currentColor"><circle cx="9" cy="36" r="6"/><path d="M29 13a10 10 0 0 1 20 0q0 6-10 17-10-11-10-17Z" transform="translate(-3)"/><circle cx="36" cy="13" r="3.5" fill="white"/></g>',
  '<path d="M6 5v36h37M16 6v34m10-34v34m10-34v34M6 10h35M6 20h35M6 30h35" stroke="currentColor" opacity=".25"/><path d="m6 34 12-13 9 5L41 8" stroke="currentColor" stroke-width="3"/><g fill="currentColor"><circle cx="6" cy="34" r="4"/><circle cx="18" cy="21" r="4"/><circle cx="27" cy="26" r="4"/><circle cx="41" cy="8" r="4"/></g>',
  '<g fill="currentColor"><path d="M4 14 23 4l19 10-19 10Z" opacity=".55"/><path d="M4 14v21l19 10V24Z" opacity=".82"/><path d="M42 14v21L23 45V24Z"/></g>',
].map(
  (x) =>
    '<svg class="artR" viewBox="0 0 48 48" fill="none" stroke="white" stroke-linecap="round" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">' +
    x +
    '</svg>',
)
const purpose = [
  'Organizar os números possíveis e explicar quando o zero pode vir primeiro.',
  'Testar uma transferência e identificar o que permanece constante.',
  'Reagrupar quantidades e decidir como atender a uma demanda inteira.',
  'Corrigir uma divisão incompleta e justificar o limite do resto.',
  'Distinguir posições, datas e sinais do tempo entre eles.',
  'Escolher uma unidade de medida e provar que um corte é o maior possível.',
  'Comparar operações sucessivas sobre o que sobra ou sobre um novo preço.',
  'Comparar plantas de mesma área e provar qual usa menos material.',
  'Avaliar o impacto de uma medição extrema em um relatório.',
  'Conferir um levantamento em que a mesma pessoa aparece em duas listas.',
  'Decidir quando a ordem distingue resultados e quando ela duplica a contagem.',
  'Usar o pior caso e contar o complemento de uma restrição.',
  'Testar afirmações e distinguir eventos independentes de eventos incompatíveis.',
  'Construir trajetos e descontar os que passam por um ponto bloqueado.',
  'Reconhecer uma repetição e investigar as condições que fixam um padrão.',
  'Conferir soluções e verificar quais atendem às condições do problema.',
  'Testar propriedades de raízes e encontrar um contraexemplo.',
  'Justificar um mínimo e investigar como uma regra determina outros valores.',
  'Usar soma e produto para verificar uma fatoração.',
  'Passar de observações particulares a uma prova válida para todos os casos.',
  'Relacionar decomposição, semelhança e variação de área.',
  'Distinguir uma condição necessária de uma garantia geométrica.',
  'Verificar distâncias e localizar uma trajetória por suas coordenadas.',
  'Comparar escalas e investigar que informação uma vista deixa de mostrar.',
  'Planejar o encaixe de seis peças e comunicar a montagem por diferentes vistas.',
]
const filter = '',
  pendingOnly = false
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
function filterMap() {
  const search = fold(filter).trim().split(/\s+/)
  let n = 0
  document.querySelectorAll('.stop').forEach((el, i) => {
    const keywords = fold(
      [
        String(i + 1).padStart(2, '0'),
        contextIndex[i],
        games[i][0],
        islands[Math.floor(i / 5)],
        purpose[i],
        ...all(i).map((k) => data[k].t + ' ' + data[k].q),
      ].join(' '),
    )
    el.hidden =
      !(/^\d{1,2}$/.test(filter.trim())
        ? Number(filter) === i + 1
        : search.every((s) => keywords.includes(s))) ||
      (pendingOnly && !isActive(i))
    if (!el.hidden) n++
  })
  mapHighlight()
  document.querySelectorAll('.areaR').forEach((s) => {
    s.hidden = !s.querySelector('.stop:not([hidden])')
  })
  get('nothing').hidden = n !== 0
  document.querySelector('.rAreas').classList.toggle('filtered', !!(filter || pendingOnly))
  get('resetSearch').hidden = !filter
  get('nothing').firstChild.textContent =
    pendingOnly && !games.some((_, i) => isActive(i))
      ? 'Você concluiu todos os jogos. '
      : 'Nenhum jogo encontrado. '
  get('pending').setAttribute('aria-pressed', pendingOnly)
  get('found').textContent = filter || pendingOnly ? n + ' de 25 jogos' : '25 jogos'
}
function menu() {
  closeCalculator()
  send({ type: 'stopNarration' })
  library.close()
  get('play').hidden = true
  const home = get('trail')
  home.hidden = false
  const finals = games.filter((_, i) => book.notes[i]?.solved || book.notes[i]?.earned).length,
    total = games.reduce((s, _, g) => s + totalDone(g), 0),
    recent = book.recent?.[0]
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next,
    start =
      next < 0
        ? 'Rever'
        : book.retests[focus]
          ? 'Retomar revisão'
          : totalDone(focus) === 3
            ? 'Desafio final'
            : book.last[focus]
              ? 'Continuar'
              : 'Começar'
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="rWrap">
 <div class="rHead"><div class="eyebrow"><div class="bookR">${ui['book-open']}</div>Matemática <i>${ui['chevron-right']}</i> Realizador <i>${ui['chevron-right']}</i> <b>Avançado</b></div>
 <div class="tallyR"><div class="rProgress"><div>Rodadas <strong class="score">${total} / 75</strong></div><progress max="75" value="${total}" aria-label="Rodadas concluídas"></progress></div><div class="rProgress"><div>Desafios finais<strong class="score">${finals} / 25</strong></div><progress aria-label="Desafios concluídos" max="25" value="${finals}"></progress></div></div></div>
 <div class="feature">${heroArt}<div class="nextR"><div class="kicker"><b>Jogo ${String(focus + 1).padStart(2, '0')}</b> ${islands[Math.floor(focus / 5)]}</div>
 <div class="nextTitle">${games[focus][0]}</div><div class="purposeR">${purpose[focus]}</div>
 <button id="goMap" onclick="resumeGame(${focus})">${start} ${ui['arrow-right']}</button></div></div>
 <div class="toolsR"><div class="titleR"><h1>Mapa de atividades</h1><span id="found" aria-live="polite"></span></div>
 <div class="findR">${ui.search}<input id="searchR" type="search" value="${esc(filter)}" oninput="filter=this.value;filterMap()" placeholder="Buscar assunto ou aplicação" aria-label="Buscar por assunto ou aplicação"><button id="resetSearch" aria-label="Limpar busca" onclick="filter=get('searchR').value='';filterMap();get('searchR').focus()">${ui.x}</button></div>
 <button id="pending" onclick="pendingOnly=!pendingOnly;filterMap()">${ui['circle-check']}Pendentes</button><button onclick="mapHelp()">${ui.compass}Como usar</button></div>
 <div class="rAreas">${islands
   .map(
     (name, k) =>
       `<div class="areaR a${k}"><div class="areaName">${areaArt[k]}<h2>${name}</h2></div><div class="areaGroup">${range(
         5,
       )
         .map((j) => {
           const g = k * 5 + j,
             res = totalDone(g),
             done = !isActive(g),
             status = goalText(g) || 'Não iniciado'
           const started = book.last[g] || res > 0,
             num = String(g + 1).padStart(2, '0')
           return `<button title="${purpose[g]}" aria-label="${g + 1}. ${games[g][0]}. ${status}. ${purpose[g]}" class="stop" ${g === next ? 'aria-current="step"' : ''} onclick="resumeGame(${g})"><span class="numR${done ? ' completeR' : ''}">${done ? ui.check : num}</span><span class="topicR"><strong>${games[g][0]}</strong>${
             book.retests[g]
               ? '<em>Em revisão</em>'
               : res === 3 && !done
                 ? '<em>Desafio final</em>'
                 : started && !done
                   ? '<span class="trackR">' +
                     rounds(g)
                       .map(
                         (a) =>
                           '<i><u style="width:' +
                           (100 * a.filter(complete).length) / a.length +
                           '%"></u></i>',
                       )
                       .join('') +
                     '</span>'
                   : ''
           }</span>${g === next ? ui.play : ui['chevron-right']}</button>`
         })
         .join('')}</div></div>`,
   )
   .join('')}</div>
 <div id="nothing" hidden>Nenhum jogo encontrado. <button onclick="filter='';pendingOnly=false;mapY=0;menu()">Ver todos</button></div>
 <div class="rFoot">${ui['circle-check']}<div id="storageStatus">Diário e rascunhos neste navegador</div><span></span><button class="voiceR" onclick="guideGame()">${ui['volume-2']}Ouvir</button></div></div>`
  if (!stored) storageUnavailable()
  filterMap()
  home.scrollTop = mapY
  if (game >= 0) {
    const from = home.querySelectorAll('.stop')[game]
    if (from && !from.hidden) {
      from.focus({ preventScroll: true })
      if (from.getBoundingClientRect().bottom > innerHeight || from.getBoundingClientRect().top < 0)
        from.scrollIntoView({ block: 'nearest' })
    } else get('searchR').focus({ preventScroll: true })
  }
}
function mapHelp() {
  openBox(
    '<h2>Como usar o mapa</h2><p>Escolha um assunto ou procure uma aplicação, como “corte”, “ônibus” ou “área”. Você pode começar por qualquer jogo.</p><p>Ao iniciar um jogo, as estrelas mostram o progresso das três rodadas. Ao concluir uma etapa, use <b>Continuar</b> para chegar à próxima. Você pode interromper e voltar quando quiser.</p><p>Use a calculadora e as dicas quando quiser. Abra um exemplo resolvido para conhecer o método. Em telas pequenas, toque no livro ao lado da lâmpada. Guarde dois testes no diário para comparar estratégias. As explicações podem ser escritas ou orais. Não há gravação de voz.</p><p>No desafio final, escolha uma conclusão e o argumento que a sustenta.</p><button onclick="library.close()">Voltar ao mapa</button>',
  )
}
function closeCalculator() {
  get('calcR')?.remove()
}
function calculator() {
  if (get('calcR')) return closeCalculator()
  const el = document.createElement('dialog')
  el.id = 'calcR'
  el.setAttribute('aria-label', 'Calculadora')
  let v = '0',
    left = null,
    op = '',
    fresh = true,
    trace = ''
  const ops = ['+', '−', '×', '÷']
  el.innerHTML =
    '<div class="calcTop"><b>Calculadora</b><button aria-label="Fechar">' +
    ui.x +
    '</button></div><div class="readCalc"><span></span><output aria-live="polite">0</output></div><div class="keysCalc">' +
    [
      'C',
      '±',
      '%',
      '÷',
      '7',
      '8',
      '9',
      '×',
      '4',
      '5',
      '6',
      '−',
      '1',
      '2',
      '3',
      '+',
      '0',
      ',',
      '⌫',
      '=',
    ]
      .map(
        (k) =>
          '<button type="button" class="' +
          (k === '=' ? 'eq' : ops.includes(k) ? 'op' : '') +
          '">' +
          k +
          '</button>',
      )
      .join('') +
    '</div>' +
    (get('num') && !win && !library.open ? '<button id="insertCalc">Usar na resposta</button>' : '')
  document.body.append(el)
  const display = () => {
    el.querySelector('output').textContent = v.replace('.', ',')
    el.querySelector('.readCalc span').textContent = trace.replaceAll('.', ',')
    if (get('insertCalc'))
      get('insertCalc').disabled = !Number.isFinite(+v) || !!op || v.includes('e')
  }
  function press(k) {
    if (k === 'C' || !Number.isFinite(+v)) {
      left = null
      op = trace = ''
      v = '0'
      fresh = true
      if (k === 'C') return display()
    }
    if (/^[0-9]$/.test(k) || k === ',') {
      if (fresh || v.includes('e')) {
        v = '0'
        fresh = false
        if (!op) trace = ''
      }
      if (k === ',') {
        if (!v.includes('.')) v += '.'
      } else if (v.length < 13) v = v === '0' ? k : v + k
    } else if (k === '±') {
      v = String(-Number(v))
      fresh = false
    } else if (k === '%') {
      v = String(+((Number(v) * (op === '+' || op === '−' ? left : 1)) / 100).toPrecision(12))
      fresh = false
    } else if (k === '⌫') {
      v = v.includes('e') ? '0' : v.slice(0, -1)
      if (!v || v === '-') v = '0'
      fresh = false
    } else if (ops.includes(k) || k === '=') {
      if (op && (!fresh || k === '=')) {
        const n = Number(v),
          val = op === '+' ? left + n : op === '−' ? left - n : op === '×' ? left * n : left / n
        trace = left + ' ' + op + ' ' + v + ' ='
        v = Number.isFinite(val) ? String(+val.toPrecision(12)) : 'Divisão inválida'
      }
      op = k === '=' || !Number.isFinite(+v) ? '' : k
      left = Number(v)
      fresh = true
      if (op) trace = v + ' ' + op
    }
    display()
  }
  el.querySelector('.calcTop button').onclick = () => el.close()
  el.querySelector('.keysCalc').onclick = (e) => {
    if (e.target.tagName === 'BUTTON') press(e.target.textContent)
  }
  el.onkeydown = (e) => {
    if (e.key === 'Escape') return
    const key =
      { '/': '÷', '*': '×', '-': '−', '.': ',', Enter: '=', Backspace: '⌫', Delete: 'C' }[e.key] ||
      e.key
    if (/^[0-9+×÷=−%,⌫C]$/.test(key) && !(e.key === 'Enter' && e.target.matches('button'))) {
      e.preventDefault()
      press(key)
    }
  }
  if (get('insertCalc'))
    get('insertCalc').onclick = () => {
      get('num').value = v.replace('.', ',')
      get('num').dispatchEvent(new Event('input'))
      el.close()
      get('num').focus()
    }
  el.onclose = () => el.remove()
  el.showModal()
  el.tabIndex = -1
  el.focus()
}
function pendingGame() {
  for (let i = 1; i < games.length; i++) {
    const g = (game + i) % games.length
    if (isActive(g)) return g
  }
  return -1
}
function nextGame() {
  const g = pendingGame()
  library.close()
  if (g < 0) menu()
  else resumeGame(g)
}
function worked() {
  book.aid ??= {}
  book.aid[id] = true
  book.examples ??= {}
  book.examples[id] = true
  save()
  const [name, q, math, ex] = workedData()
  openBox(`<div class="workedR"><div class="labelR">${ui['book-open']} Exemplo resolvido</div><h2>${name}</h2><p>${q}</p><div class="calcExample">${math}</div><p>${ex}</p>
 <div class="taskR"><strong>Agora, na sua atividade</strong><p>${esc(D.q)}</p>${firstHint() || D.hint}</div><div class="flex"><button class="voiceR" onclick="say(this.closest('.workedR').innerText.split('Ouvir exemplo')[0])">${ui['volume-2']} Ouvir exemplo</button><button class="primary" onclick="library.close()">Voltar à atividade</button></div></div>`)
}
function addSupports() {
  const side = get('question').parentElement
  side.querySelectorAll('.aboutR,.learnR').forEach((el) => {
    el.remove()
  })
  if (!win && !review) {
    const label = walkR[D.t][0]
    const n = get('num')
    if (n) {
      get('instruction').textContent = label
      n.setAttribute('aria-label', label)
      const fraction = ['condicional', 'probabilidade'].includes(D.t)
      n.inputMode = fraction ? 'text' : 'decimal'
      n.placeholder =
        D.t === 'probabilidade' ? 'Ex. 1/2 ou 0,5' : fraction ? 'Fração ou decimal' : 'Sua resposta'
      const val = modelValue()
      if (
        Number.isFinite(val) &&
        Number.isInteger(val) &&
        String(val) !== String(ans) &&
        !side.querySelector('.fromPanel')
      )
        n.insertAdjacentHTML(
          'afterend',
          '<button type="button" class="fromPanel" onclick="useModel(this)" data-v="' +
            val +
            '">Usar ' +
            val +
            '</button>',
        )
      n.addEventListener('input', mobileCheck)
    }
    get('tray').insertAdjacentHTML(
      'afterend',
      '<button type="button" class="learnR" onclick="worked()">' +
        ui['book-open'] +
        'Ver exemplo resolvido' +
        ui['chevron-right'] +
        '</button>',
    )
  }
  const icon = get('tray').querySelector('.purple')
  if (icon)
    icon.innerHTML =
      ui['notebook-pen'] +
      ((book.notes[game]?.tests || []).length === 2 ? 'Comparar A e B' : 'Diário de testes')
}
function guideGame() {
  if (document.querySelector('.feature').hidden) {
    say(get('nothing').innerText)
    return
  }
  let g = 0,
    txt = ''
  for (let i = 0; i < games.length; i++) if (isActive(i)) g++
  txt =
    g === 0
      ? 'Você concluiu todos os jogos.'
      : g === 1
        ? 'Falta um jogo.'
        : 'Faltam ' + g + ' jogos.'
  say(
    'Matemática, Realizador, avançado. ' +
      txt +
      ' ' +
      get('goMap').innerText +
      ' ' +
      document.querySelector('.nextTitle').innerText +
      '. ' +
      document.querySelector('.purposeR').innerText +
      '. ' +
      [...document.querySelectorAll('.stop:not([hidden])')]
        .map((x) => x.innerText.replaceAll('\n', ' '))
        .join('. '),
  )
}
function gameOf(k) {
  return games.findIndex((x, g) => all(g).includes(k))
}
function goalText(g) {
  if (!isActive(g)) return 'Concluído'
  if (book.retests[g]) return 'Revisão'
  if (totalDone(g) === 3) return 'Desafio final'
  if (!book.last[g]) return ''
  const r = rounds(g).findIndex((list) => !list.every(complete))
  return 'Rodada ' + (r + 1) + ' de 3'
}
const contextIndex = games.map((g, i) =>
  [bridges[i][0], ...all(i).map((j) => walkR[data[j].t][0])].join(' '),
)
let showDraft = false
function seeDraft() {
  showDraft = !showDraft
  draw()
  stage.scrollTop = 0
  get('viewTest')?.focus({ preventScroll: true })
}
function solutionLink() {
  const b = get('board')
  if (win && D.kind === 'numeric' && demonstration()) {
    get('tray').insertAdjacentHTML(
      'afterbegin',
      '<button id="viewTest" onclick="seeDraft()">' +
        (showDraft ? 'Ver resolução' : 'Ver meu painel') +
        '</button>',
    )
    if (showDraft) b.querySelector('.cap').textContent = 'Meu painel antes de conferir'
  }
}

const tealI = '#078675',
  blueI = '#2059eb',
  iceI = '#e3ebfb',
  goldI = '#eb9222'
let proposed
function workedData() {
  if (D.t === 'oficina-pecas' && D.j === 1)
    return [
      'Orientação das peças',
      'Uma peça em L ocupa duas casas da base e uma no topo. Como inverter as camadas?',
      'Tombe duas vezes na mesma direção.',
      'Meia volta troca a posição das camadas. Confira o modelo antes de encaixar.',
    ]
  if (D.t === 'oficina-pecas' && D.j === 2)
    return [
      'Vistas de um sólido',
      'Um bloco tem 4 de largura, 3 de altura e 2 de profundidade.',
      'Frente 4 × 3 • Topo 4 × 2',
      'A largura aparece nas duas vistas. A altura só aparece na frente e a profundidade aparece de cima.',
    ]
  return walkR[D.t]
}
function guidance() {
  if (D.kind === 'pieces') return [fitAdviceA(), tip]
  if (D.t === 'oficina-pecas' && D.j === 2)
    return [tip, 'Mantenha a largura e a altura e mude apenas a quantidade de fileiras.']
  return [walkR[D.t][4], walkR[D.t][3]]
}
function responseTip() {
  if (D.kind !== 'numeric') return ''
  return 'Some os cubos das seis peças. Verifique as duas camadas do bloco.'
}
function boardText() {
  const b = get('board')
  if (D.kind === 'pieces') {
    const l = S.ar || Array(18).fill(0)
    return (
      'Peça ' +
      (S.sel || 1) +
      ' · Base · ' +
      l
        .slice(0, 9)
        .map((x) => x || '–')
        .join(' ') +
      ' · Topo · ' +
      l
        .slice(9)
        .map((x) => x || '–')
        .join(' ')
    )
  }
  if (D.t === 'oficina-pecas')
    return !D.j
      ? 'Peça ' + ((S.v || 0) + 1) + ' · ' + pieces[S.v || 0].celulas.length + ' cubos'
      : ['Perspectiva', 'Frente', 'Topo'][S.face || 0] + ' · Fileiras ' + (S.u || 1)
  return (
    describeA() +
      [
        ...b.querySelectorAll(
          '.meterText,.eqI,.statI,.ixValue,.ixState,.barsI>div,.cellsA button.on',
        ),
      ]
        .map((x) => x.innerText)
        .join(' • ') || b.innerText.slice(0, 230)
  )
}
const digitsI = () => D.q.match(/\d+/g)?.map(Number) || []
function modelValue() {
  return S.touched ? proposed : null
}
function demonstration() {
  return D.kind === 'numeric'
}
function desk() {
  return D.t === 'oficina-pecas' ? workshop(D.j) : interactiveI(false)
}
function solutionPanel() {
  proposed = null
  const solution = win && !showDraft && demonstration()
  get('board').classList.toggle('solvedR', solution)
  if (!solution) return desk()
  if (D.t === 'oficina-pecas') {
    return panel(
      'Uma forma de resolver',
      '<div class="pieceTotals">' +
        pieces
          .map(
            (p, i) =>
              '<div>' +
              blocks(
                3,
                3,
                2,
                range(18).map((k) =>
                  p.celulas.some(([x, y, z]) => x + 3 * y + 9 * z === k) ? i + 1 : 0,
                ),
              ) +
              '<b>P' +
              (i + 1) +
              ' · ' +
              p.celulas.length +
              '</b></div>',
          )
          .join('') +
        '</div>' +
        noteV('6 + 2 + 2 + 1 + 4 + 3 = 18 cubos'),
    )
  }
  return interactiveI(solution)
}
const cardsI = (...pairs) =>
  '<div class="statRowI">' +
  pairs
    .map(([l, v]) => '<div class="statI"><small>' + l + '</small><b>' + v + '</b></div>')
    .join('') +
  '</div>'
const eqI = (s) => '<div class="eqI">' + s + '</div>'
const choiceI = (values, k = 'v', v = S[k]) =>
  flex(values.map((x, i) => btn(x, 'edit({' + k + ':' + i + '})', i === v)).join(''))
const matI = (w, h, cell) =>
  '<div class="meshI" style="--w:' +
  w +
  ';--h:' +
  h +
  ';max-width:' +
  Math.min(360, 38 * w) +
  'px">' +
  join(w * h, (k) => '<i style="background:' + cell(k, k % w, Math.floor(k / w)) + '"></i>') +
  '</div>'
const scalesI = (list) =>
  '<div class="barsI">' +
  list
    .map(
      ([l, n], j) =>
        '<div><span>' +
        l +
        '</span>' +
        bar(
          Math.abs(n),
          Math.max(1, ...list.map((p) => Math.abs(p[1]))),
          l,
          [blueI, tealI, goldI][j % 3],
        ) +
        '<b>' +
        fmt(n) +
        '</b></div>',
    )
    .join('') +
  '</div>'
function knobI(v, min, max, l, inc = 1) {
  return (
    '<div class="knobI">' +
    btn(
      '−',
      'edit({v:' + Math.max(min, v - inc) + '})',
      false,
      (v <= min ? 'disabled ' : '') + 'aria-label="Diminuir ' + l + '"',
    ) +
    '<label>' +
    l +
    ' <input type="number" value="' +
    v +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    inc +
    '" onchange="if(this.value!==\'\'&&this.validity.valid)nativeInput({v:Number(this.value)});else this.value=' +
    v +
    '"></label>' +
    btn(
      '+',
      'edit({v:' + Math.min(max, v + inc) + '})',
      false,
      (v >= max ? 'disabled ' : '') + 'aria-label="Aumentar ' + l + '"',
    ) +
    '</div>'
  )
}
const polyA = (p, c = blueI) =>
  '<polygon points="' + p + '" fill="' + c + '" stroke="white" stroke-width="2"/>'
const diskA = (x, y, r, c) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  c +
  '" stroke="#ffffff" stroke-width="2"/>'
const cellsA = (w, n, f) => '<div class="cellsA" style="--cols:' + w + '">' + join(n, f) + '</div>'
const lineA = (n, i, label) =>
  svg(
    line(26, 98, 374, 98, '#c5d5f4', 6) +
      join(n, (k) => {
        const x = 26 + (k * 348) / (n - 1)
        return (
          point(x, 98, k === i ? 12 : 7, k === i ? goldI : k < i ? tealI : blueI) +
          txt(x, k % 2 ? 148 : 64, label(k))
        )
      }),
  )
function addDigit(j) {
  let z = [...(S.z || []), j],
    found = S.found || []
  const repeated = z.length === 3 && found.includes(z.join(''))
  if (z.length === 3 && z[0] !== 0) found = [...new Set([...found, z.join('')])].sort()
  edit({ z, found, repeated })
}
function moveA(dir) {
  const [, , w, h] = digitsI(),
    r = (S.route || '') + dir,
    done = r.length === w + h
  edit({
    route: r,
    repeated: done && !!S.routes?.includes(r),
    routes: done ? [...new Set([...(S.routes || []), r])] : S.routes || [],
  })
}
function interactiveI() {
  const ns = digitsI(),
    [a, b, c, d] = ns,
    t = D.t,
    V = (x) => S.v ?? x,
    v = V(0),
    w = S.w ?? 0
  const make = (title, img, info, controls = '') =>
    panel(title, img + (info ? noteV(info) : ''), controls)
  const choose = (...labels) => choiceI(labels, 'v', v),
    alt = (...labels) => choiceI(labels, 'w', w),
    K = knobI,
    E = eqI,
    C = cardsI
  const test = (title, img, instr, n, min, max, label) =>
    make(title, img, instr, K(n, min, max, label))
  const pair = (l, x, m, y) => C([l, x], [m, y])
  switch (t) {
    case 'decimal': {
      const z = S.z || [],
        f = S.found || [],
        done = z.length === 3,
        dup = done && z[0] === 0
      return make(
        'Monte um número de três algarismos',
        C(...['Centena', 'Dezena', 'Unidade'].map((x, i) => [x, z[i] ?? '–'])) +
          flex(
            ns
              .map((x) =>
                btn(
                  x,
                  'addDigit(' + x + ')',
                  z.includes(x),
                  z.includes(x) || done ? 'disabled' : '',
                ),
              )
              .join('') +
              btn('Desfazer', 'edit({z:S.z.slice(0,-1)})', false, z.length ? '' : 'disabled') +
              btn('Novo número', 'edit({z:[]})', false, z.length ? '' : 'disabled'),
          ),
        (dup
          ? 'Zero à esquerda deixa só duas casas. '
          : done
            ? S.repeated
              ? 'Já estava na lista. Tente outra ordem. '
              : 'Número registrado. '
            : 'Escolha os algarismos na ordem. ') +
          '<br>Distintos · ' +
          (f.join(' · ') || 'nenhum ainda'),
      )
    }
    case 'igualdade': {
      const x = V(a + 2),
        u = w ? a : 0
      return make(
        'Experimente um saldo inicial',
        scalesI([
          ['Maior', 3 * x - u],
          ['Menor', x + u],
        ]),
        'Diferença · ' + fmt(Math.abs(2 * x - 2 * u)) + ' peças',
        alt('Antes', 'Transferir ' + a) + K(x, Math.ceil(a / 3), 20, 'Menor no início'),
      )
    }
    case 'invariante':
      return test(
        'Uma troca por vez',
        C(['Primeiro', 3 + v], ['Segundo', 9 - v], ['Soma', 12]),
        'Alvo (5, 8) · Cada troca altera os dois valores.',
        v,
        0,
        12,
        'Trocas',
      )
    case 'trocas-posicionais':
      return make(
        'Represente 243 de outra forma',
        C(['Centenas', 2 - v], ['Dezenas', 4 + v * 10], ['Unidades', 3]),
        2 - v + ' × 100 + ' + (4 + 10 * v) + ' × 10 + 3',
        choose('Sem troca', 'Trocar uma', 'Trocar duas'),
      )
    case 'multiplicar-decompor': {
      const x = V(7)
      return test(
        'Mude o corte no retângulo',
        svg(
          box(18, 30, 14 * x, 128, blueI) +
            box(18 + 14 * x, 30, 14 * (14 - x), 128, tealI) +
            join(13, (i) => line(32 + i * 14, 30, 32 + i * 14, 158, '#ffffff70', 1)) +
            txt(18 + x * 7, 22, x) +
            txt(18 + x * 14 + (14 - x) * 7, 22, 14 - x) +
            txt(276, 100, '26 linhas'),
        ),
        '26 × ' + x + ' + 26 × ' + (14 - x) + ' = ' + 26 * x + ' + ' + (14 - x) * 26,
        x,
        1,
        13,
        'Colunas à esquerda',
      )
    }
    case 'divisao-euclidiana': {
      const n = V(175),
        m = n * 7
      return test(
        'Planeje o transporte',
        pair('Lugares', fmt(m), 'Passageiros', '1.234'),
        m < 1234 ? 1234 - m + ' pessoas sem lugar' : m - 1234 + ' lugares livres',
        n,
        1,
        250,
        'Veículos',
      )
    }
    case 'operacoes': {
      const x = V(3)
      return make(
        'Reagrupe a mesma quantidade',
        C(['Grupos', x + w], ['Por grupo', a], ['Soltos', w ? 0 : a]),
        x + w + ' × ' + a + ' + ' + (w ? 0 : a) + ' = ' + (x + 1) * a,
        alt('Inicial', 'Formar outro grupo') + K(x, 1, 12, 'Grupos iniciais'),
      )
    }
    case 'fila': {
      const n = V(10)
      return test(
        'Localize a mesma pessoa pelos dois lados',
        cellsA(
          7,
          n,
          (k) =>
            '<span class="' +
            (k === 4 && k === n - 7 ? 'both' : k === 4 ? 'hi' : k === n - 7 ? 'lo' : '') +
            '">' +
            (k + 1) +
            '</span>',
        ),
        '5ª da esquerda · posição 5<br>7ª da direita · posição ' + (n - 6),
        n,
        7,
        14,
        'Pessoas',
      )
    }
    case 'relogio':
      return test(
        'Percorra os sinais',
        lineA(a, v, (k) => k * b + ' s'),
        'Toque ' + (v + 1) + ' de ' + a + ' · ' + v + ' intervalos de ' + b + ' s',
        v,
        0,
        a - 1,
        'Avanços',
      )
    case 'calendario':
      return test(
        'Atravesse a mudança de mês',
        lineA(6, v, (k) => ['28/4', '29/4', '30/4', '1/5', '2/5', '3/5'][k]),
        v + 1 + ' datas visitadas · ' + v + ' dias decorridos',
        v,
        0,
        5,
        'Avanços',
      )
    case 'regua':
    case 'medidas-unidades': {
      const is = t === 'regua',
        x = V(is ? 12 : 1),
        n = is ? 8 : 6,
        m = is ? 10 : 1,
        r = is ? 15 : x,
        total = is ? x : 12,
        sc = 338 / Math.max(total * m, r * n)
      return test(
        'Alinhe as duas medições',
        svg(
          txt(200, 26, total + ' × ' + m + (is ? ' cm' : ' un.')) +
            join(total, (j) => box(31 + j * m * sc, 36, m * sc - 2, 42, blueI)) +
            join(n, (j) => box(31 + j * r * sc, 101, r * sc - 2, 42, tealI)) +
            txt(200, 175, n + ' × ' + r + (is ? ' cm' : ' un.')),
        ),
        total * m + ' e ' + n * r + (is ? ' centímetros' : ' unidades pequenas'),
        x,
        1,
        is ? 16 : 5,
        is ? 'Peças de 10 cm' : 'Tamanho do bloco grande',
      )
    }
    case 'mdc': {
      const x = V(4)
      return test(
        'Procure cortes sem sobra',
        svg(
          [a, b]
            .map((n, k) => {
              const y = 32 + 86 * k,
                u = 340 / b
              return (
                txt(200, y - 8, n + ' cm') +
                box(30, y, n * u, 38, '#ffd59d') +
                join(Math.floor(n / x), (j) =>
                  box(30 + j * x * u, y, x * u - 1.5, 38, k ? tealI : blueI),
                )
              )
            })
            .join(''),
        ),
        'Sobras · ' + (a % x) + ' cm e ' + (b % x) + ' cm',
        x,
        1,
        a,
        'Corte em cm',
      )
    }
    case 'algoritmos': {
      const x = V(42),
        y = 18,
        r = x % y,
        q = Math.floor(x / y),
        div = (u, v) =>
          range(u)
            .map((j) => j + 1)
            .filter((k) => u % k === 0 && v % k === 0)
            .join(', ')
      return make(
        'Divisores comuns antes e depois',
        E(w ? x + ' − ' + q + ' × 18 = ' + r : q + ' × 18 + ' + r + ' = ' + x),
        [x + ', 18 → ' + div(x, y), '18, ' + r + ' → ' + div(y, r)].join('<br>'),
        alt('Reconstruir a', 'Calcular r') + K(x, 18, 96, 'Valor de a'),
      )
    }
    case 'fracoes': {
      const l = [a, a / 2, a / 3],
        r = [a, (2 * a) / 3, a / 3]
      return make(
        'Compare as duas sequências',
        scalesI([
          ['Pessoa A', l[v]],
          ['Pessoa B', r[v]],
          ['Inicial', a],
        ]),
        [
          'Mesmo ponto de partida.',
          'A usa metade. B usa um terço.',
          'A usa ⅓ do restante. B usa ½ do restante.',
        ][v],
        choose('Início', '1ª retirada', '2ª retirada'),
      )
    }
    case 'porcentagem': {
      const x = V(100)
      return test(
        'Acompanhe o valor de referência',
        scalesI([
          ['Inicial', x],
          ['Após alta', x * 1.2],
          ['Após queda', x * 0.96],
        ]),
        'Aumento de ' + fmt(x * 0.2) + ' · redução de ' + fmt(x * 0.24),
        x,
        1,
        2000,
        'Base inicial',
      )
    }
    case 'perimetro':
    case 'extremos': {
      const n = t === 'extremos' ? 12 : a,
        h = v + 1,
        l = n / h
      return make(
        'Mantenha a área e mude os lados',
        matI(l, h, (i, x, y) => ((x + y) % 2 ? tealI : blueI)),
        l + ' × ' + h + ' · Contorno de ' + 2 * (l + h) + ' unidades',
        choiceI(
          range(t === 'extremos' ? 3 : 2).map((i) => i + 1 + (i ? ' linhas' : ' linha')),
          'v',
          v,
        ),
      )
    }
    case 'dados': {
      const x = V(20),
        m = (a + b + c + x) / 4,
        r = (a + b + c) / 3
      return make(
        'Efeito da quarta medida',
        E([a, b, c, x].join(' · ')) +
          pair('Média', fmt(r) + ' → ' + fmt(m), 'Mediana', b + ' → ' + fmt((b + c) / 2)),
        'Compare as mudanças nas duas medidas.',
        K(x, c, 160, 'Novo valor') + flex(btn('Testar ' + d, 'edit({v:' + d + '})', x === d)),
      )
    }
    case 'conjuntos': {
      const x = V(1),
        out = a - b - c + x
      return test(
        'Separe quem participa dos dois grupos',
        svg(
          diskA(146, 95, 90, '#c6d9ff') +
            diskA(254, 95, 90, '#86e4d399') +
            txt(110, 86, 'Só A') +
            txt(110, 115, b - x) +
            txt(290, 86, 'Só B') +
            txt(290, 115, c - x) +
            txt(200, 86, 'A e B') +
            txt(200, 115, x),
        ),
        out < 0
          ? 'A união excede o grupo em ' + -out + '.'
          : 'Nos grupos · ' + (a - out) + ' de ' + a + ' · Fora · ' + out,
        x,
        0,
        Math.min(b, c),
        'Em ambos',
      )
    }
    case 'contagem': {
      const n = a,
        arr = range(n).map((i) => letters[i]),
        q = arr[v]
      return make(
        'Fixe a primeira letra',
        E(
          arr
            .filter((l) => l !== q)
            .map((l) => q + l)
            .join(' · '),
        ),
        w
          ? 'Inversos · ' +
              arr
                .filter((l) => l !== q)
                .map((l) => l + q)
                .join(' · ')
          : 'Há ' + (n - 1) + ' finais possíveis com início em ' + q + '.',
        choiceI(arr, 'v', v) + alt('Só códigos', 'Mostrar inversos'),
      )
    }
    case 'repeticao-combinatoria': {
      const h = S.h || '',
        counts = Array.from('ABC', (x) => [x, [...h].filter((y) => y === x).length])
      return make(
        'Distribua as quatro peças',
        C(...counts),
        'Ordem · ' +
          (h || 'escolha uma caixa') +
          (S.prev
            ? '<br>Anterior · ' +
              S.prev +
              ' → ' +
              [...'ABC'].map((x) => [...S.prev].filter((i) => i === x).length).join(', ')
            : ''),
        flex(
          [...'ABC']
            .map((x) =>
              btn(
                'Caixa ' + x,
                "edit({h:'" + h + x + "'})",
                false,
                h.length === 4 ? 'disabled' : '',
              ),
            )
            .join('') + btn('Recomeçar', "edit({prev:S.h?.length===4?S.h:S.prev,h:''})"),
        ),
      )
    }
    case 'gavetas': {
      const n = V((a - 1) * b - 2),
        l = range(b).map((i) => Math.floor((n + i) / b))
      return test(
        'Distribua da forma mais equilibrada',
        cellsA(
          b,
          b,
          (i) => '<span class="' + (l[i] >= a ? 'both' : 'hi') + '">' + l[i] + '</span>',
        ),
        'Maior quantidade em uma caixa · ' + Math.max(...l) + '<br>Objetivo · pelo menos ' + a,
        n,
        1,
        b * a + 2,
        'Peças',
      )
    }
    case 'combinatoria': {
      const r = S.picks || [],
        bad = r.includes(0) && r.includes(1),
        m = (a * (a - 1) * (a - 2)) / 6
      return make(
        'A e B não podem trabalhar juntos',
        cellsA(5, a, (k) =>
          btn(
            letters[k],
            "mark('picks'," + k + ')',
            r.includes(k),
            r.length >= 3 && !r.includes(k) ? 'disabled' : '',
          ),
        ),
        (r
          .map((k) => letters[k])
          .sort()
          .join(' + ') || 'Escolha três pessoas') +
          (bad ? ' · par proibido' : r.length === 3 ? ' · grupo válido' : '') +
          '<br>Sem restrição · ' +
          a +
          ' × ' +
          (a - 1) +
          ' × ' +
          (a - 2) +
          ' ÷ 6 = ' +
          m,
        flex(btn('Fixar A e B', 'edit({picks:[0,1]})') + btn('Limpar', 'edit({picks:[]})')),
      )
    }
    case 'logica': {
      const z = S.cards || []
      return make(
        'Toque para trocar o padrão',
        cellsA(4, 4, (k) =>
          btn(
            '<span class="triangleA"></span>',
            "mark('cards'," + k + ')',
            !z.includes(k),
            'aria-label="Triângulo ' + (k + 1) + ', ' + (z.includes(k) ? 'liso' : 'listrado') + '"',
          ),
        ),
        'Listrados · ' +
          (4 - z.length) +
          ' de 4<br>Todos? ' +
          (z.length ? 'Não' : 'Sim') +
          ' · Nenhum? ' +
          (z.length === 4 ? 'Sim' : 'Não'),
      )
    }
    case 'probabilidade': {
      let x = V(5),
        n = 0,
        str = cellsA(6, 36, (i) => {
          const l = (i % 6) + 1,
            k = 1 + Math.floor(i / 6),
            hit = k + l === x
          if (hit) n++
          return '<span class="' + (hit ? 'hi' : '') + '">' + l + '·' + k + '</span>'
        })
      return test(
        'Cada casa mostra um par de faces',
        str,
        'Soma ' + x + ' · ' + n + ' de 36 pares',
        x,
        2,
        12,
        'Soma',
      )
    }
    case 'condicional': {
      const m = [[2, 4, 6], [3, 6], [6], [1, 5]][v]
      return make(
        'Filtre as faces de um dado',
        cellsA(
          6,
          6,
          (i) => '<span class="' + (m.includes(i + 1) ? 'hi' : '') + '">' + (i + 1) + '</span>',
        ),
        'Faces selecionadas · ' + m.join(', ') + ' · Chance ' + m.length + '/6',
        choose('Par', 'Múltiplo de 3', 'Ambos', 'Nenhum'),
      )
    }
    case 'caminhos': {
      let x = 0,
        y = 0,
        r = S.route || '',
        routes = S.routes || [],
        L = 290 / c,
        X = (i) => 55 + i * L,
        Y = (i) => 158 - i * 64,
        z =
          join(c + 1, (i) => line(X(i), 30, X(i), 158, '#cedbf3')) +
          join(3, (i) => line(55, Y(i), 345, Y(i), '#cedbf3'))
      for (const e of r) {
        const u = x,
          h = y
        e === 'R' ? x++ : y++
        z += line(X(u), Y(h), X(x), Y(y), tealI, 7)
      }
      z +=
        point(X(c - 1), 94, 11, goldI) +
        point(X(x), Y(y), 9, blueI) +
        txt(45, 183, '(0,0)') +
        txt(340, 22, '(' + c + ',2)') +
        txt(X(c - 1), 75, '(' + (c - 1) + ',1)')
      const hits = routes.filter((p) => p.slice(0, c).split('U').length === 2).length
      return make(
        'Trace rotas diferentes até o destino',
        svg(z),
        (r.length === c + 2
          ? (S.repeated ? 'Rota repetida. Tente outra ordem.' : 'Rota salva.') + '<br>'
          : '') +
          'Distintas · ' +
          routes.length +
          ' · Pelo ponto · ' +
          hits +
          ' · Fora · ' +
          (routes.length - hits),
        flex(
          btn('→', "moveA('R')", false, x === c ? 'disabled' : '') +
            btn('↑', "moveA('U')", false, y === 2 ? 'disabled' : '') +
            btn('Desfazer', 'edit({route:S.route.slice(0,-1)})', false, r ? '' : 'disabled') +
            btn('Nova rota', "edit({route:'',repeated:false})", false, r ? '' : 'disabled'),
        ),
      )
    }
    case 'ciclo': {
      const n = V(a),
        symbols = ['★', '●', '■'],
        name = ['Estrela', 'Círculo', 'Quadrado']
      return make(
        'Compare as posições do bloco',
        cellsA(3, 6, (k) =>
          btn(k + a + ' ' + symbols[(k + a - 1) % 3], 'edit({v:' + (k + a) + '})', k + a === n),
        ),
        name[(n - 1) % 3] +
          ' · Posição ' +
          n +
          ' · Deslocamento ' +
          (n - a) +
          '<br>Resto do deslocamento por 3 · ' +
          ((n - a) % 3),
      )
    }
    case 'recorrencia': {
      const l = [1, 2]
      while (l.length < v + 2) l.push((l.at(-2) + l.at(-1)) % 3)
      return test(
        'Avance um termo por vez',
        cellsA(
          6,
          l.length,
          (k) => '<span class="' + (k >= v ? 'hi' : k < 2 ? 'lo' : '') + '">' + l[k] + '</span>',
        ),
        'Par atual (' +
          l.slice(-2).join(', ') +
          ') · Próximo resto de (' +
          l.slice(-2).join(' + ') +
          ') ÷ 3',
        v,
        0,
        16,
        'Passos',
      )
    }
    case 'quadrados-magicos': {
      const indices = [
          [3, 4, 5],
          [1, 4, 7],
          [0, 4, 8],
          [2, 4, 6],
        ]
          .slice(0, v + 1)
          .flat(),
        m = [8, 1, 6, 3, 5, 7, 4, 9, 2]
      return make(
        'Conte quantas vezes cada casa entra',
        cellsA(
          3,
          9,
          (k) =>
            '<span class="' +
            (k === 4 ? 'both' : indices.includes(k) ? 'hi' : '') +
            '">' +
            (k === 4 ? 'c' : m[k]) +
            '</span>',
        ),
        'Soma das linhas · ' + 15 * (v + 1) + ' · Centro contado ' + (v + 1) + '×',
        choose('Horizontal', '+ Vertical', '+ Diagonal', '+ Outra diagonal'),
      )
    }
    case 'equacao':
    case 'radicais': {
      const is = t === 'equacao',
        x = V(is ? b : 3)
      return make(
        is ? 'Teste uma solução real' : 'Compare a entrada com a raiz principal',
        C(
          ['x', x],
          ['x²', x * x],
          [is ? 'Igual a ' + a + '?' : '√(x²)', is ? (x * x === a ? 'Sim' : 'Não') : Math.abs(x)],
        ),
        is
          ? x > 0
            ? 'Medida positiva'
            : 'Fora das medidas positivas'
          : x === Math.abs(x)
            ? 'Mesmo valor'
            : 'Valores diferentes',
        K(x, -12, 12, 'Valor de x') + flex(btn('Trocar sinal', 'edit({v:' + -x + '})')),
      )
    }
    case 'sistemas': {
      const x = V(1),
        y = 4 - x
      return make(
        'Escolha um par da primeira equação',
        pair('x', x, 'y', y),
        x + ' + (' + y + ') = 4<br>2 × (' + x + ') + 2 × (' + y + ') = 8 ' + (w ? '≠ 9' : '✓'),
        alt('Comparar com 8', 'Comparar com 9') + K(x, -5, 9, 'Valor de x'),
      )
    }
    case 'potencias': {
      const x = V(c)
      return test(
        'Confira a raiz pelo caminho inverso',
        scalesI([
          ['Soma', a + b],
          ['Quadrado', x * x],
        ]),
        x +
          '² ' +
          (x * x === a + b ? '=' : '≠') +
          ' ' +
          a +
          ' + ' +
          b +
          ' · Diferença ' +
          fmt(Math.abs(x * x - a - b)),
        x,
        0,
        16,
        'Candidato',
      )
    }
    case 'funcao': {
      const x = V(a - 3),
        f = (n) => (n - a) ** 2 + b,
        X = (n) => 200 + 30 * (n - a),
        Y = (n) => 153 - (n - a) ** 2 * 5
      return test(
        'Localize o ponto mais baixo',
        svg(
          line(25, 164, 375, 164, '#aabede') +
            join(50, (k) => {
              const n = a - 5 + k / 5
              return line(X(n), Y(n), X(n + 0.2), Y(n + 0.2), blueI, 4)
            }) +
            join(11, (i) => txt(50 + i * 30, 185, a - 5 + i)) +
            point(X(x), Y(x), 8, goldI) +
            txt(X(x), Y(x) - 12, f(x)),
        ),
        'x = ' + x + ' · (' + x + ' − ' + a + ')² + ' + b + ' = ' + f(x),
        x,
        a - 5,
        a + 5,
        'Valor de x',
      )
    }
    case 'funcional': {
      const p = V(2),
        q = S.q ?? 5
      return make(
        'Repita a mesma fração',
        E(q + ' × f(' + p + '/' + q + ') = f(' + p + ')'),
        'Se f(n) = 3n nos inteiros, o lado direito vale ' + 3 * p + '.',
        K(p, -8, 8, 'Numerador p') + step('q', 'Denominador q', q, 1, 9),
      )
    }
    case 'polinomio': {
      const x = V(2),
        y = S.y ?? 4
      return make(
        'Teste dois fatores',
        E('(x − ' + x + ')(x − ' + y + ')') + pair('Soma', x + y, 'Produto', x * y),
        'Expansão · x² − ' + (x + y) + 'x + ' + x * y + '<br>Alvo · x² − ' + a + 'x + ' + b,
        step('v', 'Primeiro', x, 1, 12) + step('y', 'Segundo', y, 1, 12),
      )
    }
    case 'paridade': {
      const n = V(4),
        k = n * n
      return test(
        'Compare tabuleiros pares e ímpares',
        matI(n, n, (i, x, y) => ((x + y) % 2 ? iceI : blueI)),
        'Azuis · ' + Math.ceil(k / 2) + ' · Claras · ' + Math.floor(k / 2) + ' · Total · ' + k,
        n,
        3,
        7,
        'Lado',
      )
    }
    case 'divisibilidade': {
      const x = V(4),
        m = [x - 1, x, x + 1]
      return make(
        'Varie o inteiro central',
        C(...m.map((j) => [j + ' ÷ 3', 'Resto ' + (((j % 3) + 3) % 3)])),
        m.join(w ? ' × ' : ' + ') + ' = ' + (w ? (x - 1) * x * (x + 1) : 3 * x),
        alt('Soma', 'Produto') + K(x, -10, 10, 'Centro'),
      )
    }
    case 'inducao': {
      const x = V(4),
        s = (x * (x + 1)) / 2
      return make(
        'Construa a passagem de k para k + 1',
        matI(x + 1, x + 1, (i, j, l) => (j > l ? 'transparent' : l === x ? tealI : blueI)),
        w
          ? 'k(k + 1)/2 + (k + 1)<br>Qual fator aparece nas duas parcelas?'
          : s + ' + ' + (x + 1) + ' = ' + (s + x + 1) + ' · Verde indica a nova linha.',
        alt('Caso numérico', 'Caso geral') + K(x, 1, 10, 'Valor de k'),
      )
    }
    case 'area': {
      const u = 60 + w * 66
      return make(
        'Componha duas cópias do triângulo',
        svg(
          box(60, 25, 205, 134, iceI) +
            polyA(u + ',25 60,159 265,159') +
            (v ? polyA(u + ',25 ' + (u + 205) + ',25 265,159', tealI) : '') +
            line(u, 25, u, 159, goldI, 3) +
            txt(159, 184, 'Base') +
            txt(29, 100, 'Altura'),
        ),
        v
          ? 'Compare a base e a altura do paralelogramo com as do retângulo.'
          : 'A altura em laranja é perpendicular à base.',
        alt('Vértice no canto', 'Mover vértice') + choose('Uma peça', 'Juntar uma cópia'),
      )
    }
    case 'proporcao': {
      const x = V(1)
      return test(
        'Amplie uma planta de 3 por 2',
        matI(3 * x, 2 * x, (i, j, k) =>
          (Math.floor(j / 3) + Math.floor(k / 2)) % 2 ? tealI : blueI,
        ),
        3 * x + ' × ' + 2 * x + ' · Área ' + 6 * x * x + ' · Original 6',
        x,
        1,
        4,
        'Fator',
      )
    }
    case 'semelhanca':
      return make(
        'Ligue os pontos médios',
        svg(
          polyA('50,170 160,14 350,170', iceI) +
            polyA('105,92 160,14 255,92') +
            (v
              ? polyA('50,170 105,92 200,170', tealI) +
                polyA('200,170 255,92 350,170', tealI) +
                polyA('105,92 255,92 200,170', goldI)
              : '') +
            line(105, 92, 255, 92, blueI),
        ),
        v
          ? 'Compare as quatro partes pelos comprimentos dos lados.'
          : 'O segmento é paralelo à base. Compare as alturas.',
        choose('Segmento médio', 'Dividir em partes'),
      )
    case 'poligonos': {
      let m = V(0),
        rad = Math.PI / 180,
        ps = [[115, 95]],
        x = 132,
        y = 95 - 32 * Math.sin((m * Math.PI) / 180)
      const pts = range(6).map((i) => {
        const u = (-60 + i * 60 + (i % 3 === 1 ? m : 0)) * rad
        x += 68 * Math.cos(u)
        y += 68 * Math.sin(u)
        return [x, y]
      })
      return make(
        'Deforme o hexágono',
        svg(
          polyA(pts.map((p) => p.join(',')).join(' '), iceI) +
            pts
              .map(([x, y], i) =>
                txt(
                  200 + (x - 200) * 1.35,
                  100 + (y - 95) * 1.15,
                  [120 - m, 120 + m, 120][i % 3] + '°',
                ),
              )
              .join(''),
        ),
        'Soma · 720° · Média · 120°',
        flex(
          [0, 10, 20]
            .map((i) => btn('Variação ' + i + '°', 'edit({v:' + i + '})', m === i))
            .join(''),
        ),
      )
    }
    case 'angulos': {
      const x = V(55),
        y = 60,
        u = 115 / Math.tan((x * Math.PI) / 180),
        p = 50 + u,
        Q = p + 115 / Math.tan((y * Math.PI) / 180)
      return test(
        'Prolongue a base do triângulo',
        svg(
          polyA('50,155 ' + p + ',40 ' + Q + ',155', iceI) +
            line(Q, 155, 373, 155, tealI) +
            txt(94, 146, x + '°') +
            txt(p, 26, 180 - x - y + '°') +
            txt(Q - 38, 146, '60°') +
            txt(Q + 43, 145, 'β'),
        ),
        'Ângulo externo β · 180° − 60°<br>Outros internos · ' + x + '° + ' + (120 - x) + '°',
        x,
        40,
        80,
        'Ângulo à esquerda',
      )
    }
    case 'trigonometria': {
      const x = V(50),
        r = (x * Math.PI) / 180,
        h = 5 * Math.sin(r),
        p = 150 + 130 * Math.cos(r),
        y = 158 - 26 * h
      return make(
        'Ajuste a abertura entre os lados',
        svg(
          polyA('150,158 332,158 ' + p + ',' + y, iceI) +
            line(p, 158, p, y, tealI) +
            line(150, 158, p, y, blueI) +
            txt(p, y - 9, 'h = ' + fmt(h)) +
            txt(241, 182, 'Base 7'),
        ),
        'Área ≈ ' + fmt((7 * h) / 2),
        K(x, 10, 170, 'Ângulo em graus', 5) + flex(btn('Testar 90°', 'edit({v:90})')),
      )
    }
    case 'coordenadas': {
      const x = V(25),
        k = x / 100,
        p = 100 + 200 * k,
        q = 168 - 150 * k
      return make(
        'Desloque M sobre a diagonal',
        svg(
          polyA('100,168 300,168 300,18', iceI) +
            line(p, q, 300, 168, tealI) +
            point(p, q, 7, goldI) +
            txt(83, 180, 'A') +
            txt(318, 180, 'B') +
            txt(318, 24, 'C') +
            txt(p - 15, q - 5, 'M'),
        ),
        'M · x = ' +
          fmt(4 * k) +
          ' e y = ' +
          fmt(3 * k) +
          '<br>MA ≈ ' +
          fmt(5 * k) +
          ' · MB ≈ ' +
          fmt(Math.hypot(4 - 4 * k, 3 * k)) +
          ' · MC ≈ ' +
          fmt(5 - 5 * k),
        K(x, 0, 100, 'Percurso em %', 5),
      )
    }
    case 'pitagoras': {
      const x = V(9)
      return test(
        'Compare os quadrados dos lados',
        svg(
          [6, 8, x]
            .map(
              (l, j) =>
                box([12, 112, 238][j], 154 - l * 12, l * 12, l * 12, [blueI, tealI, goldI][j]) +
                txt([12, 112, 238][j] + 6 * l, 180, l + '²'),
            )
            .join(''),
        ),
        '36 + 64 ' + (x * x === 100 ? '=' : '≠') + ' ' + x * x,
        x,
        8,
        13,
        'Maior lado',
      )
    }
    case 'analitica3d': {
      const x = V(0),
        p = 200 + x * 26
      return make(
        'Veja a reta de lado no plano xz',
        svg(
          box(30, w ? 144 : 38, 340, 16, '#a8e5da') +
            line(30, 152, 370, 152, blueI, 4) +
            line(174, 170, 174, 20, '#a0b3cc', 2) +
            point(p, 152, 9, goldI) +
            txt(279, w ? 130 : 29, w ? 'Plano z = 0' : 'Plano z = 2') +
            txt(155, 24, 'z') +
            txt(383, 158, 'x'),
        ),
        'Ponto (' + (1 + x) + ', ' + x + ', 0) · ' + (w ? 'No plano' : 'Fora do plano'),
        alt('Plano z = 2', 'Plano z = 0') + K(x, -5, 5, 'Parâmetro t'),
      )
    }
    case 'circulo':
    case 'espacial': {
      const cyl = t === 'espacial',
        r = v ? 2 : 1,
        h = w ? 1 : 2,
        draw = (x, R, H, color) =>
          cyl
            ? box(x - R, 154 - H, 2 * R, H, color) +
              '<ellipse cx="' +
              x +
              '" cy="154" rx="' +
              R +
              '" ry="' +
              R / 3 +
              '" fill="' +
              color +
              '"/><ellipse cx="' +
              x +
              '" cy="' +
              (154 - H) +
              '" rx="' +
              R +
              '" ry="' +
              R / 3 +
              '" fill="#97d9ec" stroke="' +
              color +
              '" stroke-width="2"/>'
            : diskA(x, 95, R, color) + line(x, 95, x + R, 95, 'white', 3)
      return make(
        'Compare original e alteração',
        svg(draw(95, 39, 114, blueI) + draw(285, 39 * r, 57 * h, tealI)),
        cyl
          ? 'Área da base × ' +
              r * r +
              ' · Altura × ' +
              fmt(h / 2) +
              ' · Volume × ' +
              fmt((r * r * h) / 2)
          : 'Comprimento × ' + r + ' · Área × ' + r * r,
        choose('Raio inicial', 'Dobrar raio') +
          (cyl ? alt('Altura inicial', 'Metade da altura') : ''),
      )
    }
    case 'transformacoes': {
      const x = V(90),
        arrow = (X, m) =>
          '<g transform="translate(' +
          X +
          ' 80) ' +
          m +
          '">' +
          polyA('-60,-14 17,-14 17,-35 65,0 17,35 17,14 -60,14') +
          point(-42, -6, 6, '#ffd471') +
          '</g>'
      return make(
        'Giro horário e espelho vertical',
        svg(
          arrow(98, 'scale(-1 1) rotate(' + x + ')') +
            arrow(300, 'rotate(' + x + ') scale(-1 1)') +
            txt(98, 177, 'Giro → espelho') +
            txt(300, 177, 'Espelho → giro'),
        ),
        'Partida · seta para a direita com marca acima à esquerda. Giro de ' + x + '°.',
        flex([0, 90, 180, 270].map((i) => btn(i + '°', 'edit({v:' + i + '})', i === x)).join('')),
      )
    }
    case 'cubos': {
      const m = S.m || [2, 2, 2, 2],
        ar = range(8).map((i) => (m[i % 4] > Math.floor(i / 4) ? 1 : 0)),
        [a, b, c, d] = m
      return make(
        'Altere a altura de cada pilha',
        blocks(2, 2, 2, ar),
        'Frente · ' +
          Math.max(a, c) +
          ' e ' +
          Math.max(b, d) +
          ' · Lado · ' +
          Math.max(a, b) +
          ' e ' +
          Math.max(c, d) +
          ' · Cubos · ' +
          sum(m),
        cellsA(2, 4, (k) =>
          btn(
            'Pilha ' + (k + 1) + ' · ' + m[k],
            'edit({m:[' + m.map((x, i) => (i === k ? (x + 1) % 3 : x)) + ']})',
            m[k] === 2,
          ),
        ),
      )
    }
    default:
      throw Error(t)
  }
}
function reflectA() {
  const promptsA = {
    decimal: [
      'Quais números você conseguiu formar?',
      'Como você agrupou os números?',
      'Que início precisa ser descartado?',
      'Como provar que a lista está completa?',
    ],
    igualdade: [
      'Como ficaram os dois saldos?',
      'Quanto a diferença mudou?',
      'Qual conta confirma a transferência?',
      'Como mostrar que só há uma solução?',
    ],
    relogio: [
      'Quantos intervalos você contou?',
      'Onde começa a contagem do tempo?',
      'O que muda ao contar os toques?',
      'Que regra vale para qualquer número de toques?',
    ],
    operacoes: [
      'Ainda cabe um grupo? Por quê?',
      'Como corrigir a divisão?',
      'Qual igualdade confirma a troca?',
      'Que regra vale para qualquer divisor positivo?',
    ],
    mdc: [
      'Como conferir as duas sobras?',
      'Que comprimentos servem para as duas tiras?',
      'Como descartar cortes maiores?',
      'Como provar que esse é o maior corte?',
    ],
    fracoes: [
      'O que restou em cada ordem?',
      'Qual é a base da segunda retirada?',
      'Como conferir usando frações?',
      'Por que a conclusão vale nas duas ordens?',
    ],
    perimetro: [
      'Que bordas você contou?',
      'Como os contatos alteram a borda?',
      'Qual desenho tem o maior contorno?',
      'Que regra explica a diferença?',
    ],
    dados: [
      'O que mudou em cada medida?',
      'Qual medida foi mais sensível?',
      'Que cálculo confirma a diferença?',
      'Como explicaria o efeito do valor extremo?',
    ],
    conjuntos: [
      'Como separou os grupos?',
      'Qual região contaria duas vezes?',
      'Como conferiu a soma das regiões?',
      'Como explicar o cálculo a outra pessoa?',
    ],
    contagem: [
      'Que escolhas são permitidas?',
      'O que muda ao inverter o código?',
      'Como você evitou repetições?',
      'Por que a ordem altera a contagem?',
    ],
    gavetas: [
      'Como adiar o limite?',
      'Por que uma peça a menos pode falhar?',
      'Como confirmar a garantia?',
      'Qual argumento prova o mínimo?',
    ],
    combinatoria: [
      'Quantos grupos seriam possíveis sem restrição?',
      'Como contou os trios proibidos?',
      'Algum trio foi contado duas vezes?',
      'Como verificar a contagem pelo complemento?',
    ],
    caminhos: [
      'Como separou as rotas?',
      'Como combinar os dois trechos?',
      'Como conferir o total de caminhos?',
    ],
    ciclo: [
      'Que distância separa as repetições?',
      'O que indica o resto da divisão?',
      'Como avançar sem desenhar o bloco?',
      'Que regra vale para qualquer posição?',
    ],
    equacao: [
      'Quais valores você testou?',
      'O sinal muda o quadrado?',
      'O que é admissível como medida?',
      'Como provar que não há outra solução real?',
    ],
    potencias: [
      'Que conta testa a afirmação?',
      'O que ocorre ao elevar a soma ao quadrado?',
      'Qual parcela explica a diferença?',
      'Por que a regra proposta falha?',
    ],
    funcao: [
      'Qual valor você encontrou?',
      'Quando o quadrado zera?',
      'Como sabe que é um mínimo?',
      'Como provar que o limite é atingido?',
    ],
    polinomio: [
      'Como você escolheu os fatores?',
      'Que raízes anulam o produto?',
      'A soma e o produto conferem?',
      'Como verificar a fatoração por expansão?',
    ],
  }
  return promptsA[D.t]?.[D.variant - 1] || 'Como você chegou à sua conclusão?'
}
function localMathA(s) {
  return D.t === 'dados'
    ? s
        .replace(/(\d)\.(\d+)/g, '$1,$2')
        .replace(/,0\b/g, '')
        .replaceAll('; ', '. ')
        .replaceAll('=', ' = ')
    : s
}
function describeA() {
  let s = '',
    v = S.v ?? 0
  switch (D.t) {
    case 'poligonos':
      s = 'Ângulos ' + (120 - v) + '°, ' + (120 + v) + '° e 120°, duas vezes'
      break
    case 'area':
      s = (S.w ? 'Vértice deslocado' : 'Vértice no canto') + ' · ' + (v ? 'Duas peças' : 'Uma peça')
      break
    case 'semelhanca':
      s = v ? 'Quatro triângulos' : 'Um triângulo menor'
      break
    case 'transformacoes': {
      const names = ['direita', 'baixo', 'esquerda', 'cima'],
        m = (S.v ?? 90) / 90
      s =
        'Giro antes do espelho · ' +
        names[(6 - m) % 4] +
        '. Espelho antes do giro · ' +
        names[(2 + m) % 4]
      break
    }
    case 'caminhos':
      s =
        'Passos · ' +
        ([...(S.route || '')].map((x) => (x === 'R' ? 'direita' : 'cima')).join(', ') ||
          'na origem')
      break
    case 'recorrencia': {
      const a = [1, 2]
      while (a.length < v + 2) a.push((a.at(-1) + a.at(-2)) % 3)
      s = 'Termos · ' + a.join(', ')
      break
    }
    case 'regua':
    case 'medidas-unidades':
    case 'mdc':
      s = [...get('board').querySelectorAll('svg text')].map((x) => x.textContent).join(' e ')
      break
    case 'gavetas': {
      const [a, b] = digitsI(),
        n = S.v ?? (a - 1) * b - 2
      s =
        'Caixas · ' +
        range(b)
          .map((i) => Math.floor((n + i) / b))
          .join(', ')
      break
    }
    case 'cubos':
      s = 'Pilhas · ' + (S.m || [2, 2, 2, 2]).join(', ')
      break
    case 'decimal':
      s = 'Escolha · ' + ((S.z || []).join('') || 'sem algarismos')
      break
  }
  return s ? s + ' • ' : ''
}

function concisePrompt() {
  return D.q
}
get('retry').insertAdjacentHTML(
  'beforebegin',
  '<button id="shortExample" onclick="worked()" aria-label="Ver exemplo resolvido" title="Ver exemplo resolvido">' +
    ui['book-open'] +
    '</button>',
)
function mapHighlight() {
  const rows = [...document.querySelectorAll('.stop')],
    visible = rows.flatMap((b, i) => (b.hidden ? [] : [i])),
    last = book.recent?.[0]
  const top = document.querySelector('.feature')
  top.hidden = !visible.length
  if (!visible.length) return
  const g =
    visible.includes(last) && isActive(last)
      ? last
      : (visible.find(isActive) ?? (visible.includes(last) ? last : visible[0]))
  const r = book.retests[g],
    seen = (k) => (r ? r.done?.includes(k) : complete(k)),
    k = book.last[g]?.id,
    first = all(g).includes(k) && !seen(k) ? k : all(g).find((id) => !seen(id)),
    idx = rounds(g).findIndex((list) => list.includes(first))
  const title = games[g][0]
  let info = islands[Math.floor(g / 5)]
  if (!isActive(g)) info = 'Concluído'
  else if (idx === -1) info = 'Desafio final'
  else if (book.last[g]) {
    const items = rounds(g)[idx]
    info =
      'Rodada ' + (idx + 1) + ' de 3 · Etapa ' + (items.indexOf(first) + 1) + ' de ' + items.length
  }
  const label = !isActive(g)
    ? 'Rever'
    : r
      ? 'Retomar'
      : first == null
        ? 'Desafio final'
        : book.last[g]
          ? 'Continuar'
          : 'Começar'
  top.querySelector('.kicker').innerHTML =
    '<b>Jogo ' + String(g + 1).padStart(2, '0') + '</b>' + info
  top.querySelector('.nextTitle').textContent = title
  top.querySelector('.purposeR').textContent = purpose[g]
  const c = get('goMap')
  c.innerHTML = label + ' ' + ui['arrow-right']
  c.onclick = () => resumeGame(g)
  c.setAttribute('aria-label', label + ' · ' + title)
  rows.forEach((el, i) => {
    const on = g === i && isActive(i)
    if (on) el.setAttribute('aria-current', 'step')
    else el.removeAttribute('aria-current')
    const arrow = el.querySelector(':scope>svg')
    if (arrow) arrow.outerHTML = on ? ui.play : ui['chevron-right']
  })
}
function stageContinuation() {
  if (win || review) return
  const box = get('board')
  for (const el of box.querySelectorAll(
    '.queueI button:not(:disabled),.comboI button,.rectI button,.walkI button',
  ))
    el.setAttribute('aria-pressed', String(el.classList.contains('on')))
  const knobs = box.querySelectorAll('.knobI input')
  knobs.forEach((n) => {
    n.inputMode = Number(n.min) < 0 ? 'text' : 'numeric'
    n.setAttribute('aria-label', n.parentElement.textContent.trim())
    n.addEventListener('focus', () => n.select())
    n.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        n.blur()
      }
    })
  })
  if (!openQ() && get('num')) {
    const input = get('num')
    input.addEventListener('input', () => {
      const el = get('feedback')
      if (!el.hidden) repeatQ()
    })
  }
  if (openQ() && get('written')) {
    const f = get('written')
    f.placeholder = 'Minha conclusão e o que a sustenta…'
    f.setAttribute('aria-describedby', 'normal')
  }
  const field = get('num')
  if (!field) return
  field.setAttribute('aria-describedby', 'normal')
  if (D.t === 'probabilidade' || D.t === 'condicional') {
    field.inputMode = 'text'
    field.placeholder = 'Fração ou decimal'
  }
}
function attemptSummary(n) {
  const a = n.tests || []
  if (a.length < 2) return ''
  const [A, B] = a
  if (A.id !== B.id)
    return 'Os testes são de etapas diferentes. Compare o método e os dados de cada problema.'
  if (A.ans !== B.ans && A.ans !== '' && B.ans !== '' && data[A.id].kind === 'numeric') {
    const from = number(A.ans),
      to = number(B.ans)
    if (Number.isFinite(from) && Number.isFinite(to)) {
      if (from === to)
        return 'As duas respostas têm o mesmo valor. Compare as representações usadas.'
      const diff = to - from
      return (
        'A resposta ' +
        (diff > 0 ? 'aumentou' : 'diminuiu') +
        ' em ' +
        Math.abs(diff).toLocaleString('pt-BR', { maximumFractionDigits: 10 }) +
        '. O que mudou no painel?'
      )
    }
  }
  return A.evidence !== B.evidence
    ? 'Compare as mudanças do painel. Alguma quantidade permaneceu igual?'
    : 'O painel ficou igual. Compare as estratégias e as respostas registradas.'
}
function historyI(n) {
  const rest = n.past || []
  if (!rest.length) return ''
  return (
    '<details class="pastI"><summary>Testes anteriores (' +
    rest.length +
    ')</summary>' +
    rest
      .slice()
      .reverse()
      .map(
        (x) =>
          '<section><strong>' +
          esc(games[gameOf(x.id)][0]) +
          '</strong><p>' +
          esc(data[x.id].q) +
          '</p><p>' +
          traceDisplay(x) +
          '</p>' +
          (x.ans ? '<p>Resposta · ' + esc(x.ans) + '</p>' : '') +
          '</section>',
      )
      .join('') +
    '</details>'
  )
}
function evidenceNow() {
  let text = boardText()

  const control = get('board').querySelector('.knobI input')
  if (control) text = control.parentElement.innerText.trim() + ' ' + control.value + ' • ' + text
  const aid = [book.aid?.[id] ? 'dica' : '', book.examples?.[id] ? 'exemplo' : ''].filter(Boolean)
  return text.replace(/\s+/g, ' ') + (aid.length ? ' • Apoio usado · ' + aid.join(' e ') : '')
}

function plainI(x) {
  const s = String(x).trim().replaceAll('−', '-')
  if (/^[1-9]\d{0,2}(?:\.\d{3})+,\d+$/.test(s)) return s.replaceAll('.', '')
  if (
    /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(s) &&
    ['trocas-posicionais', 'poligonos', 'angulos'].includes(D.t)
  )
    return s.replaceAll('.', '')
  return s
}

const finalFeedback = [
  [
    'Uma senha preserva as três casas. Teste uma que comece por zero.',
    'Fixe o 4 na primeira casa. Os outros dois dígitos podem trocar de lugar?',
  ],
  [
    'Cada caixa retirada de um estoque entra no outro. Observe a mudança nas duas pontas.',
    'Transfira 16 caixas e compare os novos saldos. Eles ficaram iguais?',
  ],
  [
    'Mesmo uma única encomenda restante precisa ser entregue.',
    'O resto conta encomendas. Quantas delas cabem em uma única viagem?',
  ],
  [
    'O limite do resto depende do tamanho do pacote. Com dez itens ainda cabe um pacote de oito.',
    'Um pacote retira oito itens soltos de uma vez. O que sobra dos dez?',
  ],
  [
    'O sensor já faz uma leitura às 8h. Inclua esse instante na lista.',
    'A leitura inicial acontece antes de qualquer intervalo da medição. Conte também a última.',
  ],
  [
    'Um divisor comum pode ter vários fatores primos. Confira se um múltiplo de sete divide os dois cabos.',
    'A diferença é de 28 m. Confira se 28 divide exatamente os dois comprimentos.',
  ],
  [
    'Experimente os dois fatores sucessivos. O produto deles é igual a 1?',
    'Na segunda etapa o orçamento já aumentou. Qual base deve ser usada para calcular a queda?',
  ],
  [
    'O retângulo de 3 por 8 é uma possibilidade. Compare com o de 4 por 6.',
    'Percorra a volta completa. Cada dimensão horizontal ou vertical aparece duas vezes.',
  ],
  [
    'Depois da mudança, qual tempo continua na terceira posição da lista ordenada?',
    'A média usa a soma de todos os tempos. Observe o efeito dos 40 minutos extras.',
  ],
  [
    'As sete pessoas que usam os dois meios aparecem nas duas parcelas. Quantas pessoas distintas há?',
    'Após separar os grupos exclusivos, ainda é preciso incluir a interseção uma vez.',
  ],
  [
    'A dupla não tem cargos diferentes. Trocar a ordem dos nomes muda quem participa?',
    'Depois de escolher uma pessoa, retire-a da lista antes da segunda escolha.',
  ],
  [
    'Divida os chamados de modo a evitar cinco em qualquer equipe. Quantos cabem no máximo?',
    'O enunciado pede pelo menos uma equipe com cinco. Verifique a capacidade total se cada uma receber só quatro.',
  ],
  [
    'Duas caras podem ocorrer juntas. Compare essa chance com o produto das chances individuais.',
    'Duas faces opostas de uma moeda têm a mesma chance e nunca saem juntas num lançamento. Compare a interseção com o produto.',
  ],
  [
    'Uma rota que passa pelo centro não pode pertencer ao grupo que evita o centro.',
    'As rotas pelo centro já fazem parte do total. Qual operação deixa apenas as outras?',
  ],
  [
    'Hoje é o ponto de partida. O primeiro avanço é amanhã.',
    'O resto conta deslocamentos. Comece em B e avance uma letra de cada vez.',
  ],
  [
    'Teste os dois valores na equação e depois confira quais representam medidas físicas.',
    'Calcule o produto de dois fatores negativos iguais. Observe o sinal do resultado.',
  ],
  [
    'Ao elevar ao quadrado, o sinal da entrada se perde. Verifique qual sinal a raiz principal permite.',
    'A equação com uma incógnita ao quadrado admite dois sinais. O símbolo √ indica uma única raiz principal.',
  ],
  [
    'A constante representa uma parcela da perda. Qual entrada zera a outra parcela?',
    'Compare a perda para t igual a zero e para t igual a oito.',
  ],
  [
    'Confira também a soma dos lados de cada par. O produto sozinho permite outras medidas.',
    'Dois pares de mesma soma podem ter produtos diferentes. Compare 6 e 7 com 5 e 8.',
  ],
  [
    'Mesmo depois de cem verificações, o caso 101 exige justificativa. Procure um argumento que possa ser repetido.',
    'O primeiro caso dá o início. Falta explicar como a validade passa de um caso ao seguinte.',
  ],
  [
    'O desenho cresce tanto na largura como na altura. Conte as cópias em uma fileira e o número de fileiras.',
    'Organize uma malha de três linhas e três colunas. Qual operação conta as células?',
  ],
  [
    'Base vezes altura dá a área de um retângulo. Compare um triângulo com a metade desse retângulo.',
    'À medida que o ângulo se aproxima de 180°, o triângulo fica mais baixo. Onde a altura é máxima?',
  ],
  [
    'Uma reta também pode estar contida no plano ou ser paralela a ele. Confira a terceira coordenada.',
    'Substitua t por zero e depois por um. A terceira coordenada depende dessas escolhas?',
  ],
  [
    'Uma vista frontal revela largura e altura. Qual outra vista mostra a profundidade?',
    'Imagine empilhar outra caixa idêntica atrás da primeira. O que muda para quem olha de frente?',
  ],
  [
    'As peças são rígidas. Os cubos de uma mesma peça precisam permanecer unidos.',
    'Uma rotação muda a direção da peça. Compare seu comprimento com as três dimensões do alvo.',
  ],
]
function feedbackA() {
  const [a, b, c, d] = digitsI(),
    V = (n) => S.v ?? n,
    v = V(0),
    w = S.w ?? 0
  if (!S.touched) return ''
  switch (D.t) {
    case 'decimal': {
      const f = S.found || [],
        n = f.length
      if (S.z?.[0] === 0)
        return 'O zero na primeira casa reduz o número a menos de três algarismos. O que muda se ele for para a dezena?'
      if (n === 4)
        return 'Você registrou quatro números distintos. Por que cada centena válida só admite dois finais?'
      if (!n)
        return 'Ainda não há números completos no painel. Se resolveu mentalmente, confira a lista por centena.'
      return (
        'Sua lista tem ' +
        n +
        (n === 1 ? ' número.' : ' números.') +
        ' Experimente inverter as duas últimas casas de cada número e depois mudar a centena.'
      )
    }
    case 'igualdade': {
      const x = V(a + 2),
        gap = 2 * (x - a)
      return !w
        ? 'O teste mostra os saldos iniciais. Compare os dois depois de transferir ' + a + '.'
        : gap === 0
          ? 'Os dois estoques ficaram com ' +
            (x + a) +
            '. Explique por que uma transferência afeta a diferença duas vezes.'
          : 'Após a troca, os saldos ainda diferem em ' +
            Math.abs(gap) +
            '. ' +
            (gap > 0 ? 'Experimente reduzir' : 'Experimente aumentar') +
            ' o saldo inicial da coleção menor.'
    }
    case 'invariante':
      return (
        'Seu par é (' +
        (3 + v) +
        ', ' +
        (9 - v) +
        '). Compare a soma dele com a do alvo e explique por que outros passos preservam essa relação.'
      )
    case 'trocas-posicionais':
      return (
        'Centenas · ' +
        (2 - v) +
        '. Dezenas · ' +
        (4 + 10 * v) +
        '. Qual termo compensou a mudança do outro?'
      )
    case 'multiplicar-decompor':
      return V(7) === 10
        ? 'O corte separa as colunas em 10 e 4. Confira se cada linha conservou as 14 posições.'
        : 'O corte escolhido também preserva o produto. Para reproduzir o enunciado, separe 10 colunas à esquerda.'
    case 'divisao-euclidiana': {
      const n = V(175),
        r = n * 7 - 1234
      return r < 0
        ? 'Com ' +
            n +
            ' veículos, faltam ' +
            -r +
            ' lugares. O que você faria com as pessoas restantes?'
        : r >= 7
          ? 'Sobram pelo menos sete lugares. Veja se há como retirar um veículo.'
          : 'Todos cabem. Mostre o que acontece ao retirar um veículo.'
    }
    case 'operacoes':
      return w
        ? 'Você reduziu o resto a zero. Explique por que aumentar o quociente em um preserva o dividendo.'
        : 'Ainda restam ' + a + ' unidades. Verifique se esse resto é menor que o tamanho do grupo.'
    case 'fila':
      return V(10) === 11
        ? 'As marcas coincidiram. Que pessoa entraria duas vezes na soma das posições?'
        : 'As duas marcas ainda indicam pessoas diferentes. Ajuste a fila até coincidirem.'
    case 'relogio':
      return v === a - 1
        ? 'O painel chegou ao último toque. Relacione os ' +
            v +
            ' intervalos à duração em segundos.'
        : 'A simulação chegou ao toque ' +
            (v + 1) +
            ' de ' +
            a +
            '. Confira os intervalos até o último.'
    case 'calendario':
      return (
        'Você passou por ' +
        (v + 1) +
        ' datas em ' +
        v +
        ' avanços. O que cada contagem inclui no dia de partida?'
      )
    case 'regua':
      return V(12) === 12
        ? 'As tiras terminam juntas. Justifique com dois produtos em centímetros.'
        : 'Seu teste alterou a primeira contagem. Volte a 12 peças de 10 cm e compare com a outra medição.'
    case 'medidas-unidades':
      return V(1) === 2
        ? 'As duas medidas coincidem. Explique por que usar uma unidade maior exige menos repetições.'
        : 'As duas fitas não terminam no mesmo ponto. Ajuste a unidade grande, preservando o comprimento.'
    case 'mdc': {
      const x = V(4)
      if (a % x || b % x)
        return (
          'O corte de ' + x + ' cm deixa sobra. Verifique quais comprimentos dividem as duas tiras.'
        )
      return (
        'O corte de ' +
        x +
        ' cm funciona nas duas tiras. Mostre se é o maior possível, usando também a diferença dos comprimentos.'
      )
    }
    case 'algoritmos':
      return (
        'Com a = ' +
        V(42) +
        ', os divisores comuns coincidem. Use as duas formas da igualdade para justificar isso para qualquer par.'
      )
    case 'fracoes':
      return v === 2
        ? 'As sobras coincidiram em ' +
            a / 3 +
            '. Compare os dois produtos das frações que permanecem.'
        : 'O painel ainda não aplicou as duas retiradas. Qual é a nova base da segunda operação em cada ordem?'
    case 'porcentagem':
      return (
        'A queda foi calculada sobre ' +
        fmt(V(100) * 1.2) +
        '. Compare esse valor com a base do aumento para explicar o saldo.'
      )
    case 'perimetro':
    case 'extremos':
      return (
        'O desenho tem ' +
        (v + 1) +
        (v ? ' linhas.' : ' linha.') +
        (D.t === 'extremos'
          ? ' Como garantir que você examinou todos os pares de lados inteiros?'
          : ' Qual é o efeito das bordas compartilhadas sobre o contorno?')
      )
    case 'dados':
      return V(20) === d
        ? 'Você usou a nova medida do enunciado. Compare o quanto mudou cada medida de centro.'
        : 'Você simulou ' +
            V(20) +
            '. Para responder ao caso original, use ' +
            d +
            ' como quarta medida.'
    case 'conjuntos':
      return V(1) === d
        ? 'A interseção coincide com o levantamento. Confira se as quatro regiões recompõem as ' +
            a +
            ' pessoas.'
        : 'Pessoas na interseção testada · ' +
            V(1) +
            '. O levantamento informa ' +
            d +
            '. Compare os dois cenários.'
    case 'contagem':
      return (
        'Com ' +
        letters[v] +
        ' no início há ' +
        (a - 1) +
        ' finais. Ao inverter as duas letras, o que se repete quando a ordem deixa de importar?'
      )
    case 'repeticao-combinatoria':
      return S.h?.length === 4
        ? 'Você distribuiu pela ordem ' +
            S.h +
            '. Tente mudar a ordem sem mudar os totais das caixas.'
        : 'Ainda há peças para distribuir. Compare duas sequências completas antes de contar os estados finais.'
    case 'gavetas': {
      const n = V((a - 1) * b - 2),
        lim = (a - 1) * b
      return n <= lim
        ? 'Com ' +
            n +
            ' peças o painel ainda evita o limite. Quanto cabe no total se nenhuma caixa puder chegar a ' +
            a +
            '?'
        : n === lim + 1
          ? 'A distribuição equilibrada atingiu o limite. Explique por que nenhuma outra consegue evitá-lo e teste uma peça a menos.'
          : 'Seu teste já atingiu o limite. Retire uma peça por vez para localizar a primeira quantidade que garante o resultado.'
    }
    case 'combinatoria':
      return [0, 1].every((k) => S.picks?.includes(k))
        ? 'O par proibido está fixo. Quantas escolhas restam para a terceira pessoa?'
        : 'Para contar o complemento, fixe A e B e varie a terceira vaga.'
    case 'logica':
      return S.cards?.length && S.cards.length < 4
        ? 'O conjunto misto permite testar “todo” e “nenhum” ao mesmo tempo. Qual cartão derruba cada afirmação?'
        : 'Tente manter um cartão liso e outro listrado. O que fica falso nesse caso?'
    case 'probabilidade':
      return (
        'Você selecionou a soma ' +
        V(5) +
        '. Compare os pares das somas 2 e 7 e explique por que a ordem dos dados importa.'
      )
    case 'condicional':
      return (
        'O filtro mostra ' +
        ['os pares', 'os múltiplos de três', 'a interseção', 'as faces fora dos dois eventos'][v] +
        '. Verifique separadamente o produto das chances e a existência de uma face em comum.'
      )
    case 'caminhos': {
      const n = S.routes?.length || 0,
        total = ((c + 2) * (c + 1)) / 2
      return n === total
        ? 'O registro cobre todos os caminhos. Explique como combinar os trechos antes e depois do ponto.'
        : 'Trajetos completos no registro · ' +
            n +
            '. Para provar a contagem, separe os que passam pelo ponto e procure uma forma de contar todos sem desenhá-los.'
    }
    case 'ciclo':
      return v === a
        ? 'O deslocamento é zero. Procure outra posição dentro da janela com o mesmo resto.'
        : (v - a) % 3 === 0
          ? 'A diferença corresponde a um bloco completo. Explique o que o resto revela.'
          : 'O deslocamento deixa resto ' +
            ((v - a) % 3) +
            '. Qual resto faz o símbolo voltar à posição inicial do bloco?'
    case 'recorrencia':
      return v >= 8
        ? 'Compare o par nas posições 9 e 10 com o par inicial. O que obriga os termos seguintes a se repetirem?'
        : 'Confira se voltou a aparecer a dupla inicial na mesma ordem. Um único termo repetido basta?'
    case 'quadrados-magicos':
      return v === 3
        ? 'As quatro linhas somam 60. Ao comparar com 45, quantas cópias extras do centro aparecem?'
        : 'Linhas somadas · ' +
            (v + 1) +
            '. Inclua as quatro que passam pelo centro e acompanhe a contagem repetida.'
    case 'equacao':
      return V(b) ** 2 === a
        ? 'O valor testado satisfaz a equação. Verifique seu oposto e explique o efeito da restrição de comprimento.'
        : 'O quadrado do valor testado difere de ' +
            a +
            '. Procure um par de opostos que satisfaça a equação.'
    case 'sistemas':
      return 'O ponto escolhido atende à primeira condição. Para decidir sobre todas as soluções, dobre a equação inteira e compare os termos constantes.'
    case 'potencias':
      return (
        'A raiz sugerida é ' +
        c +
        '. Compare ' +
        c +
        '² com ' +
        (a + b) +
        ' e procure na expansão o termo que explica a diferença.'
      )
    case 'radicais':
      return V(3) < 0
        ? 'O sinal mudou no seu teste. Descreva uma expressão válida também para entradas positivas e zero.'
        : 'Teste uma entrada negativa. Casos positivos sozinhos não demonstram a igualdade para todos os reais.'
    case 'funcao':
      return V(a - 3) === a
        ? 'O quadrado zerou. Justifique por que nenhuma outra entrada real produz um valor menor.'
        : 'O quadrado ainda acrescenta ' +
            (V(a - 3) - a) ** 2 +
            ' à constante. Procure o ponto em que esse acréscimo desaparece.'
    case 'funcional':
      return (
        'Você testou o denominador ' +
        (S.q ?? 5) +
        '. Explique como somar q parcelas idênticas e inclua o caso de um numerador negativo.'
      )
    case 'polinomio': {
      const x = V(2),
        y = S.y ?? 4
      return x + y === a && x * y === b
        ? 'Soma e produto conferem. Como cada fator determina uma raiz?'
        : 'Ainda falta conferir ' +
            [x + y !== a ? 'a soma ' + a : '', x * y !== b ? 'o produto ' + b : '']
              .filter(Boolean)
              .join(' e ') +
            '. Tente outro par.'
    }
    case 'paridade':
      return V(4) === 5
        ? 'Cada dominó precisa de uma casa de cada cor. Compare a demanda com as casas disponíveis.'
        : 'Você alterou o tamanho do tabuleiro. Volte ao lado 5 e compare as duas cores.'
    case 'divisibilidade':
      return 'Os restos exibidos são de três consecutivos. Transforme o padrão em uma justificativa que valha para qualquer inteiro.'
    case 'inducao':
      return (
        'No exemplo k = ' +
        V(4) +
        ', a nova linha tem ' +
        (V(4) + 1) +
        ' casas. Como essa passagem funciona para todo k positivo?'
      )
    case 'area':
      return v
        ? 'As duas cópias formam um paralelogramo. Relacione a base e a altura dele às do retângulo.'
        : 'Junte outra cópia. Que medida se conserva quando você desloca o vértice?'
    case 'proporcao':
      return (
        'O fator escolhido foi ' +
        V(1) +
        '. Observe quantas repetições ocorrem na largura e na altura ao dobrar os lados.'
      )
    case 'semelhanca':
      return 'A base menor mede metade da maior. Qual relação de semelhança permite comparar as alturas?'
    case 'poligonos':
      return v
        ? 'O painel conserva a soma mesmo com ângulos diferentes. Qual condição extra tornaria todos iguais?'
        : 'O hexágono regular é apenas um caso. Mude a variação para testar a afirmação geral.'
    case 'angulos':
      return (
        'Seu exemplo usa ' +
        V(55) +
        '° à esquerda. Escreva as duas somas de 180° e elimine o ângulo comum.'
      )
    case 'trigonometria':
      return V(50) === 90
        ? 'O lado de 5 coincide com a altura. Por que a altura não pode exceder esse lado?'
        : 'A altura ainda é menor que 5. Que abertura faz o lado inteiro coincidir com a altura?'
    case 'coordenadas':
      return V(25) === 50
        ? 'As três distâncias coincidem. Confira com os deslocamentos horizontal e vertical.'
        : 'O ponto M está em ' +
            V(25) +
            '% do segmento. Teste a metade e compare as três distâncias.'
    case 'pitagoras':
      return V(9) === 10
        ? 'A igualdade vale para os lados do enunciado. Que teorema permite concluir que há um ângulo reto?'
        : 'O teste usa ' + V(9) + ' como maior lado. Confira também o caso de lado 10.'
    case 'analitica3d':
      return (
        'Você escolheu t = ' +
        v +
        '. Qual coordenada independe da escolha de t? Compare essa coordenada com os dois planos.'
      )
    case 'circulo':
      return v
        ? 'O raio dobrou. Localize o raio em cada fórmula e compare os expoentes.'
        : 'O raio ainda é o inicial. Dobre-o e compare os dois fatores.'
    case 'espacial':
      return v && w
        ? 'As duas alterações estão aplicadas. Multiplique o fator da base pelo da altura.'
        : 'Aplique ao mesmo tempo o dobro do raio e a metade da altura para testar o recipiente solicitado.'
    case 'transformacoes':
      return V(90) % 180
        ? 'Os resultados diferem. Identifique o eixo e o ângulo usados no seu contraexemplo.'
        : 'Neste giro as duas ordens coincidem. Teste um quarto de volta antes de concluir.'
    case 'cubos': {
      const m = S.m || [2, 2, 2, 2],
        [p, q, r, s] = m
      return [Math.max(p, q), Math.max(r, s), Math.max(p, r), Math.max(q, s)].every((n) => n === 2)
        ? 'As duas vistas atendem ao alvo com ' +
            sum(m) +
            ' cubos. Tente mudar o total mantendo os quatro máximos.'
        : 'Alguma linha ou coluna perdeu a altura 2. Reponha uma pilha alta nesse alinhamento.'
    }
    case 'oficina-pecas':
      return (
        'Fileiras testadas · ' +
        (S.u || 1) +
        '. Compare com outra profundidade, mantendo a largura e a altura.'
      )
  }
}
function reviewBoxA() {
  const hint = feedbackA()
  return hint
    ? '<div class="observeA"><b>Sobre o seu teste</b><span>' +
        esc(hint) +
        '</span><button type="button" onclick="adjustA()">Ajustar no painel</button></div>'
    : ''
}
function adjustA() {
  review = false
  S.reviewed = []
  if (ans === 'Expliquei em voz alta') ans = ''
  save()
  draw()
  repeatQ()
  stage.scrollTop = 0
  const b = get('board')
  b.tabIndex = -1
  b.focus({ preventScroll: true })
}

function fitAdviceA() {
  const ar = S.ar || Array(18).fill(0),
    sel = S.sel || 1

  if (!ar.some(Boolean))
    return 'Comece pelas peças com mais cubos. Ao selecionar uma peça, o tracejado indica onde ela entraria nas duas camadas.'
  if (!canFinish(ar)) {
    const k = [sel, 1, 5, 6, 2, 3, 4].find((n) => canFinish(ar, n))
    if (k)
      return (
        'O bloco ficou sem uma montagem possível. Reposicione a peça ' +
        k +
        ' para liberar um encaixe. Você pode conservar as outras.'
      )
    return 'Os encaixes atuais impedem completar o bloco. Use Desfazer ou retire os últimos cubos e teste outra orientação.'
  }
  if (ar.every(Boolean)) return 'As duas camadas estão completas. Confira a montagem.'
  const spots = composePiece()
  if (S.preview && spots.length) {
    const viable = spots.map((cells) =>
      canFinish(ar.map((n, i) => (cells.includes(i) ? sel : n === sel ? 0 : n))),
    )
    if (viable[(S.spot || 0) % spots.length])
      return 'A posição tracejada permite completar o bloco. Observe em que camada ficam as saliências.'
    if (viable.some(Boolean))
      return 'Essa posição fecharia um espaço necessário. Use “Posição” para testar outro encaixe com a mesma orientação.'
    if (!ar.includes(sel))
      return (
        'Gire ou tombe a peça ' +
        sel +
        '. Com essa orientação ela não deixa espaço para concluir a montagem.'
      )
  }
  const k = [1, 5, 6, 2, 3, 4].find(
    (n) => ar.filter((x) => x === n).length < pieces[n - 1].celulas.length,
  )
  return (
    'Ainda é possível completar o bloco. Experimente a peça ' +
    k +
    ' e compare os espaços livres das duas camadas.'
  )
}
function pathsA() {
  const c = digitsI()[2],
    list = (S.routes || []).filter((r) => /^[RU]+$/.test(r) && r.length === c + 2)
  if (!list.length) return ''
  const pass = (r) => r.slice(0, c).split('U').length === 2
  return (
    '<details class="pathsA" ' +
    (S.pathOpen ? 'open' : '') +
    ' ontoggle="if(this.isConnected&&D.t===\'caminhos\')S.pathOpen=this.open"><summary>Rever trajetos (' +
    list.length +
    ')</summary>' +
    [true, false]
      .map((hit) => {
        const routes = list.filter((r) => pass(r) === hit)
        return !routes.length
          ? ''
          : '<b>' +
              (hit ? 'Passam pelo ponto' : 'Evitam o ponto') +
              '</b>' +
              flex(
                routes
                  .map((r) =>
                    btn(
                      r.replaceAll('U', '↑').replaceAll('R', '→'),
                      "edit({route:'" + r + "',repeated:false,pathOpen:true})",
                      S.route === r,
                      'aria-label="' +
                        [...r].map((x) => (x === 'U' ? 'cima' : 'direita')).join(', ') +
                        '"',
                    ),
                  )
                  .join(''),
              )
      })
      .join('') +
    '</details>'
  )
}
function panelToolsA() {
  const b = get('board')
  if (D.t === 'caminhos' && !win && !review) b.insertAdjacentHTML('beforeend', pathsA())
  if (D.kind === 'pieces' && !win) {
    const cells = S.ar || [],
      count = cells.filter(Boolean).length
    b.querySelector('.cap').textContent = 'Escolha uma peça · ' + count + ' de 18 cubos'
    b.querySelectorAll('.layer .lattice button').forEach((el) => {
      const hit = el.getAttribute('aria-label')?.endsWith('destino')
      if (hit && el.textContent === '·') {
        el.classList.add('ghostA')
        el.textContent = S.sel || 1
      }
    })
  }
  if (!win && !review && openQ()) {
    const box = get('written')
    box.setAttribute('aria-label', 'Minha explicação. ' + reflectA())
    const sayBtn = get('answer').querySelector('.oral')
    const update = () => {
      sayBtn.textContent = box.value.trim() ? 'Comparar meu texto' : 'Expliquei em voz alta'
      sayBtn.hidden = !!box.value.trim()
    }
    box.addEventListener('input', update)
    update()
  }
  if (review && !win && ans === 'Expliquei em voz alta') {
    const box = get('written')
    box.hidden = true
    box.classList.add('spokenA')
    get('instruction').textContent = 'Autoavaliação oral'
  }
  if (review && !win) {
    const f = get('answer').querySelector('.self')
    if (f && S.touched) {
      f.insertAdjacentHTML('afterbegin', reviewBoxA())
      placeObservationA()
    }
  }
  if (win && openQ()) {
    const missed = D.rubric.filter((s, i) => !S.reviewed?.includes(i))
    const history = ans !== 'Expliquei em voz alta' ? '<div>' + esc(ans) + '</div>' : ''
    const list = missed.length
      ? '<b>Pontos para retomar</b><ul>' +
        missed.map((s) => '<li>' + esc(s) + '</li>').join('') +
        '</ul>'
      : ''
    if (history || list)
      get('answer').insertAdjacentHTML(
        'beforeend',
        '<details class="myRecapA"><summary>Minha revisão · ' +
          (D.rubric.length - missed.length) +
          ' de ' +
          D.rubric.length +
          ' critérios marcados</summary>' +
          history +
          list +
          '</details>',
      )
  }
}
function fallbackA() {
  const allDigits = digitsI()
  if (D.t === 'potencias') {
    const [a, b, c] = allDigits
    return (
      'A soma é ' +
      (a + b) +
      ', mas ' +
      c +
      '² = ' +
      c * c +
      '. A diferença é ' +
      (c * c - a - b) +
      '. '
    )
  }
  if (D.t === 'decimal') {
    const [z, a, b] = allDigits
    return (
      'Os números são ' +
      [a + '' + z + b, a + '' + b + z, b + '' + z + a, b + '' + a + z].join(', ') +
      '. '
    )
  }
  if (D.t === 'caminhos' || D.t === 'combinatoria')
    return 'C(n, k) conta as escolhas de k entre n, sem considerar a ordem. '
  return ''
}
function placeObservationA() {
  if (!review || win || get('play').hidden) return
  const box = stage.querySelector('.observeA'),
    f = get('answer').querySelector('.self')
  if (!box || !f) return
  if (getComputedStyle(get('inside')).flexDirection === 'row') get('board').append(box)
  else f.prepend(box)
}
function focusReviewA() {
  const side = stage.querySelector('.side')
  side.scrollTop = 0
  if (getComputedStyle(get('inside')).flexDirection === 'row') stage.scrollTop = 0
  else stage.scrollTop += side.getBoundingClientRect().top - stage.getBoundingClientRect().top - 6
}
window.addEventListener('resize', placeObservationA)
stage.addEventListener(
  'toggle',
  (e) => {
    if (e.target.classList.contains('pathsA')) mobileCheck()
  },
  true,
)

function hearFinal() {
  const n = book.notes[game]
  const choices = [
    ...library.querySelectorAll(
      '.bridge h3,.bridge p,.bridge #claim button,.bridge #defend button',
    ),
  ]
    .filter((e) => e.getClientRects().length && e.innerText.trim())
    .map((e) => e.innerText)
  say((n.solved ? 'Desafio concluído. ' : '') + choices.join('. '))
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed } = event.data
  stored = event.data.stored === true
  narracao = event.data.narracao === true
  document.body.classList.toggle('noVoice', !narracao)
  get('audio').hidden = get('readagain').hidden = !narracao
  get('zappy').parentElement.remove()
  const calc = get('adultButton')
  calc.onclick = calculator
  calc.title = 'Calculadora'
  calc.setAttribute('aria-label', calc.title)
  calc.innerHTML = ui.calculator + '<span>Calculadora</span>'
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  port.onmessage = ({ data }) =>
    data.type === 'storageUnavailable' ? storageUnavailable() : result(data)
  menu()
})
