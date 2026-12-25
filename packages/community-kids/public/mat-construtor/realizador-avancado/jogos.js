// Matemática · Realizador · Avançado
function initialBoard() {
  return structuredClone({})
}
function firstHint() {
  return guidance()[0]
}
const exemploPronto = 'Toque em “Ver exemplo”. Ele resolve um caso parecido, com outros números.'
// As frases já ditas nesta etapa: nem a dica nem o recado de erro repetem o que está na tela.
function dito(x) {
  return (S.ditos || []).some((y) => y.includes(x))
}
function anotar(x) {
  S.ditos = [...(S.ditos || []), x].slice(-9)
  save()
  return x
}
// Primeiro erro: só o engano, com os números da tela. Depois, o próximo passo e o exemplo resolvido.
function recado(engano) {
  const [a, b] = guidance(),
    frase =
      [engano || a, b, exemploPronto].find((x) => !dito(x)) ??
      (S.ditos.at(-1).includes(b) ? exemploPronto : b)
  return anotar(engano || frase === exemploPronto ? frase : 'Ainda não deu certo. ' + frase)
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
    'Todos os números, sem faltar nenhum',
    'Que números de dois algarismos diferentes se formam com 0, 1 e 8?',
    '10 · 18 · 80 · 81',
    'Separe pelo primeiro algarismo. Com 1 na frente são dois números, e com 8 também. O 0 não pode vir na frente.',
    'Tente começar por zero. Quantos algarismos tem o número que aparece?',
  ],
  igualdade: [
    'Passar de uma para outra',
    'Uma caixa tem o dobro da outra. Ao passar 3 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma?',
    '2x − 3 = x + 3 → x = 6',
    'Havia 6 e 12. Depois da troca, ficam 9 em cada uma. O total continua 18.',
    'A maior perde e a menor ganha a mesma quantidade. Que diferença havia entre as duas?',
  ],
  invariante: [
    'O que não muda',
    'De (2, 5) dá para chegar a (4, 3), somando 1 ao primeiro número e tirando 1 do segundo?',
    '(2, 5) → (3, 4) → (4, 3)',
    'Dá, em dois passos. A soma dos dois números é sempre 7, do começo ao fim.',
    'Faça um passo a partir do começo. O que acontece com a soma dos dois números?',
  ],
  'trocas-posicionais': [
    'Trocar uma dezena',
    'Ao trocar uma dezena por dez unidades, o 43 muda de valor?',
    '40 + 3 = 43 → 30 + 13 = 43',
    'Não muda. Uma dezena vale dez unidades: só mudou o jeito de escrever.',
    'Escreva a centena e as dezenas em unidades.',
  ],
  'multiplicar-decompor': [
    'Separar em duas partes',
    'Por que 15 × 12 pode ser calculado como 15 × 10 + 15 × 2?',
    '15 × 10 = 150 e 15 × 2 = 30 → 150 + 30 = 180',
    'São 12 grupos de 15. Primeiro contam-se 10 grupos, depois os 2 que faltam. Nenhum fica de fora.',
    'Veja as duas partes na figura. Elas cobrem o retângulo inteiro?',
  ],
  'divisao-euclidiana': [
    'Quem sobra também conta',
    'Cada caixa leva 6 garrafas. Quantas caixas levam 20?',
    '20 = 3 × 6 + 2 → 4 caixas',
    'Três caixas ficam cheias. As 2 garrafas que sobram precisam de mais uma.',
    'Encha todos os veículos que der. Alguém ficou de fora?',
  ],
  operacoes: [
    'A divisão terminou?',
    'Uma divisão por 5 deu quociente 4 e resto 7. Ela terminou?',
    '4 × 5 + 7 = 27 → 5 × 5 + 2 = 27',
    'Não. No resto 7 ainda cabia um grupo de 5. A divisão termina quando o resto é menor que 5.',
    'Tente formar mais um grupo com o que sobrou.',
  ],
  fila: [
    'Contar dos dois lados',
    'Uma pessoa é a terceira da esquerda e a segunda da direita. Quantas pessoas há na fila?',
    '3 + 2 = 5 → 5 − 1 = 4',
    'Ela foi contada dos dois lados. Tire uma dessas contagens: são 4 pessoas.',
    'Marque a pessoa e conte quem fica de cada lado.',
  ],
  relogio: [
    'Toques e intervalos',
    'Um aviso toca 3 vezes, com 4 minutos entre um toque e outro. Quanto tempo passa do primeiro ao último?',
    '0 → 4 → 8 minutos',
    'Entre 3 toques há 2 intervalos: 2 × 4 = 8.',
    'Desenhe os toques em uma linha. Conte os espaços entre eles.',
  ],
  calendario: [
    'Datas e dias que passam',
    'De segunda a quinta da mesma semana, quantas noites passam?',
    'Seg → Ter → Qua → Qui',
    'São 4 datas e 3 noites. Cada seta é a passagem de um dia para o outro.',
    'Veja o que muda quando a data de partida também é contada.',
  ],
  regua: [
    'Duas medidas da mesma mesa',
    'Uma peça de 5 cm coube 6 vezes. Uma de 10 cm coube 3 vezes. As duas medidas combinam?',
    '6 × 5 = 30 → 3 × 10 = 30',
    'Combinam. As duas dão 30 cm. A peça maior cabe menos vezes.',
    'Multiplique o tamanho de cada peça pelo número de vezes que ela coube.',
  ],
  'medidas-unidades': [
    'Blocos pequenos e grandes',
    'Uma parede mede 15 blocos curtos ou 5 blocos longos. Quantos curtos cabem em um longo?',
    '15 ÷ 5 = 3',
    'Cada bloco longo ocupa o lugar de 3 curtos. A parede é a mesma.',
    'Junte blocos pequenos até ficarem do tamanho de um grande.',
  ],
  mdc: [
    'Maior corte sem sobra',
    'Tiras de 16 cm e 24 cm serão cortadas em pedaços iguais, sem sobra. Qual é o maior pedaço?',
    'Dividem 16 e 24: 1, 2, 4 e 8',
    'O maior é 8 cm. A lista está completa, então nenhum pedaço maior serve.',
    'Um pedaço que serve precisa caber certinho nas duas tiras.',
  ],
  algoritmos: [
    'Os mesmos divisores',
    'Por que 26 e 10 têm os mesmos divisores comuns que 10 e 6?',
    '26 − 2 × 10 = 6 → 2 × 10 + 6 = 26',
    'Quem divide 26 e 10 divide também a diferença, que é 6. Quem divide 10 e 6 divide também a soma, que é 26.',
    'Faça a divisão de a por b e veja o resto. Quem divide os dois divide também o que sobra?',
  ],
  fracoes: [
    'Partes do que restou',
    'De 80 itens sai um quarto. Depois sai metade do que ficou. Quantos sobram?',
    '80 − 20 = 60 → 60 ÷ 2 = 30',
    'A metade é tirada dos 60 que ficaram, e não dos 80.',
    'Faça uma retirada de cada vez. A segunda sai do que restou.',
  ],
  porcentagem: [
    'Subir e descer',
    'Um valor de R$ 200 sobe 10% e depois cai 10%. Volta a R$ 200?',
    '200 + 20 = 220 → 220 − 22 = 198',
    'Não volta. O aumento foi de R$ 20 e a queda foi de R$ 22, porque foi tirada de um valor maior.',
    'Escolha um valor para começar e faça primeiro só o aumento.',
  ],
  perimetro: [
    'Borda de fora',
    'Com 8 quadradinhos, qual tem a borda maior: uma fila ou duas linhas de 4?',
    'Fila: 8 + 1 + 8 + 1 = 18 · Duas linhas: 4 + 2 + 4 + 2 = 12',
    'Em duas linhas, mais lados ficam encostados uns nos outros. Sobra menos borda.',
    'Conte só os lados que ficam por fora em cada montagem.',
  ],
  extremos: [
    'O menor de todos',
    'Qual é o menor perímetro de um retângulo com 18 quadradinhos?',
    '1 × 18: 38 · 2 × 9: 22 · 3 × 6: 18',
    'O menor é 18. Dá para ter certeza porque não existe outro retângulo para testar.',
    'Um exemplo mostra que dá para chegar ali. Existem outros retângulos para comparar?',
  ],
  dados: [
    'Média e mediana',
    'Os tempos eram 2, 3 e 4. Entrou mais um, de 31. O que mudou mais, a média ou a mediana?',
    'Média: 3 → 10 · Mediana: 3 → 3,5',
    'A média mudou mais, porque soma todos os valores. A mediana só olha os do meio.',
    'Ache a média e a mediana antes da nova medida. Depois refaça com ela.',
  ],
  conjuntos: [
    'Quatro partes do grupo',
    'De 18 pessoas, 8 usam A, 7 usam B e 2 usam os dois. Quantas não usam nenhum?',
    'Só A 6 · Os dois 2 · Só B 5 → 18 − 13 = 5',
    'São 13 pessoas que usam pelo menos um. Sobram 5. Confira: 6 + 2 + 5 + 5 = 18.',
    'Separe quem usa os dois antes de somar.',
  ],
  contagem: [
    'Com ordem e sem ordem',
    'Quantos códigos de duas letras diferentes se formam com A, B e C?',
    'AB, AC, BA, BC, CA, CB',
    'São 6 códigos. Se a ordem não importar, AB e BA valem como um só: ficam 3.',
    'Escolha a primeira letra. Quantas sobram para a segunda?',
  ],
  'repeticao-combinatoria': [
    'Peças iguais',
    'De quantos jeitos 2 peças iguais ficam em 2 caixas, A e B?',
    '2 e 0 · 1 e 1 · 0 e 2',
    'São 3 jeitos. Pôr em A e depois em B dá o mesmo que pôr em B e depois em A.',
    'Compare duas ordens de guardar as peças que terminam com as mesmas caixas.',
  ],
  gavetas: [
    'Quantidade que dá certeza',
    'Quantas cartas em 3 caixas dão a certeza de que alguma tem pelo menos três?',
    '3 × 2 = 6 → 6 + 1 = 7',
    'Seis cartas ainda podem ficar duas a duas. A sétima faz alguma caixa chegar a três.',
    'Tente guardar o máximo sem que nenhuma caixa chegue à quantidade pedida.',
  ],
  combinatoria: [
    'Tirar os que não podem',
    'Entre 5 pessoas, duas não podem trabalhar juntas. Quantas duplas dá para formar?',
    '5 × 4 ÷ 2 = 10 → 10 − 1 = 9',
    'Conte todas as duplas. Depois tire a única que é proibida.',
    'Conte primeiro como se todos pudessem ficar juntos.',
  ],
  logica: [
    'Dizer o contrário',
    'Qual frase nega “todos os pedidos foram entregues”?',
    'Existe pelo menos um pedido que não foi entregue.',
    'Basta um pedido pendente para a primeira frase falhar. Os outros podem ter sido entregues.',
    'Procure o menor número de cartões que faz a frase com “todo” falhar.',
  ],
  probabilidade: [
    'Resultados com a mesma chance',
    'Duas moedas são lançadas. Sair uma cara é tão provável quanto sair duas?',
    'Uma cara: 2 de 4 · Duas caras: 1 de 4',
    'Não. Uma cara sai de dois jeitos: cara e coroa ou coroa e cara. Duas caras saem de um jeito só.',
    'Escreva os pares de faces que dão cada soma.',
  ],
  condicional: [
    'Juntos ou separados',
    'No lançamento de um dado, A é sair 1 e B é sair 2. São disjuntos? São independentes?',
    'Os dois juntos: 0 de 6 · 1/6 × 1/6 = 1/36',
    'São disjuntos, porque nunca saem juntos. Não são independentes, porque 0 é diferente de 1/36.',
    'Liste as faces de A e as faces de B. Alguma aparece nas duas listas?',
  ],
  caminhos: [
    'Passar por um ponto',
    'De (0,0) a (2,1), só para a direita ou para cima, quantos caminhos passam por (1,0)?',
    '→→↑ · →↑→',
    'São 2. O terceiro caminho começa para cima e não passa por ali.',
    'Corte o caminho no ponto indicado e conte cada pedaço.',
  ],
  ciclo: [
    'Bloco que se repete',
    'As letras A, B, C, D se repetem. As posições 14 e 22 têm a mesma letra?',
    '22 − 14 = 8 = 2 × 4',
    'Têm. Entre elas cabem 2 blocos inteiros de 4 letras.',
    'Conte quantos símbolos o bloco tem antes de recomeçar.',
  ],
  recorrencia: [
    'Quando a sequência volta',
    'Uma sequência começa em 0 e 1. Cada novo termo é o resto da soma dos dois anteriores por 2. Ela se repete?',
    '0, 1, 1, 0, 1, 1…',
    'O par 0 e 1 volta depois de 3 termos. Como a regra só usa os dois últimos, tudo se repete.',
    'Some 1 e 2 e divida por 3. O resto é o próximo termo.',
  ],
  'quadrados-magicos': [
    'Número contado mais de uma vez',
    'Duas listas somam 17 e 20. Juntas, sem repetir, somam 30. Que número está nas duas?',
    '17 + 20 = 37 → 37 − 30 = 7',
    'O 7 foi contado duas vezes. Por isso o total passou em 7.',
    'Ache primeiro a soma de cada linha: some os números de 1 a 9 e divida por 3.',
  ],
  equacao: [
    'Duas soluções',
    'Quais números, ao quadrado, dão 49? E se for uma distância?',
    '7 × 7 = 49 e (−7) × (−7) = 49',
    'Os dois servem na equação. Uma distância não pode ser negativa, então fica só o 7.',
    'Teste também um número negativo.',
  ],
  sistemas: [
    'A mesma equação ou outra',
    'x + y = 2 e 3x + 3y = 6 dizem a mesma coisa?',
    '3 × (x + y) = 3 × 2 = 6',
    'Dizem. Todo par que soma 2 serve nas duas. Com 3x + 3y = 7, nenhum par serviria.',
    'Escolha um par que some 4 e ponha na segunda equação.',
  ],
  potencias: [
    'Testar a raiz',
    'A raiz quadrada de 16 + 1 é 4 + 1?',
    '5 × 5 = 25 → 16 + 1 = 17',
    'Não é. O quadrado de 5 dá 25, que passa de 17.',
    'Multiplique a resposta do colega por ela mesma.',
  ],
  radicais: [
    'Raiz de um quadrado',
    'Quanto vale a raiz quadrada de (−8)²?',
    '(−8) × (−8) = 64 → √64 = 8',
    'A raiz quadrada nunca dá número negativo. O −8 voltou como 8.',
    'Teste um número positivo e um negativo.',
  ],
  funcao: [
    'Menor valor',
    'Qual é o menor valor de (x − 1)² + 9?',
    'x = 1 → 0 + 9 = 9',
    'Um quadrado nunca é negativo. O menor que ele pode dar é 0, e isso acontece em x = 1.',
    'Teste três valores de x e veja quando o quadrado fica menor.',
  ],
  funcional: [
    'Somar partes iguais',
    'A regra é g(x + y) = g(x) + g(y), e g(1) = 8. Quanto vale g(3/4)?',
    '4 × g(3/4) = g(3) = 24 → 24 ÷ 4 = 6',
    'Quatro partes de 3/4 formam 3. E g(3) é 8 + 8 + 8.',
    'Escreva o 1 como 1/2 + 1/2 e use a regra.',
  ],
  polinomio: [
    'Escrever como multiplicação',
    'Quais são as raízes de x² − 7x + 12?',
    '3 + 4 = 7 e 3 × 4 = 12 → (x − 3) × (x − 4)',
    'As raízes são 3 e 4: cada uma deixa um dos fatores igual a zero.',
    'Teste números pequenos no lugar do x. Quais deixam P(x) igual a zero?',
  ],
  paridade: [
    'Contar as cores',
    'Um tabuleiro 3 × 3 alterna duas cores. Dá para cobrir tudo com dominós?',
    '5 casas de uma cor e 4 da outra',
    'Não dá. Cada dominó cobre uma casa de cada cor, e as quantidades são diferentes.',
    'Conte quantas casas de cada cor precisam ser cobertas.',
  ],
  divisibilidade: [
    'Números seguidos',
    'Por que o produto de dois números inteiros seguidos é sempre par?',
    '4 × 5 = 20 · 7 × 8 = 56',
    'De dois números seguidos, um é sempre par. Qualquer número vezes um par dá par.',
    'Escreva três números seguidos e olhe para o do meio.',
  ],
  inducao: [
    'Provar para todos',
    'Como provar que a soma dos n primeiros ímpares é n × n?',
    '1 = 1 × 1 → k × k + (2k + 1) = (k + 1) × (k + 1)',
    'Confira o primeiro caso. Depois suponha que vale até k e some o próximo ímpar: continua valendo.',
    'Comece pelo caso mais simples: n = 1.',
  ],
  area: [
    'Metade do retângulo',
    'Um retângulo 6 por 4 é cortado por uma diagonal. Qual é a área de cada parte?',
    '6 × 4 = 24 → 24 ÷ 2 = 12',
    'Gire uma parte meia volta e ela cobre a outra. As duas têm a mesma área.',
    'Junte outra cópia do triângulo e veja que figura aparece.',
  ],
  proporcao: [
    'Ampliar os lados',
    'Uma foto de 4 por 6 tem os lados multiplicados por 3. O que acontece com a área?',
    '4 × 6 = 24 → 12 × 18 = 216 → 216 ÷ 24 = 9',
    'O 3 entra uma vez na largura e outra na altura. A área fica 9 vezes maior.',
    'Veja quantas cópias da figura menor cabem na maior.',
  ],
  semelhanca: [
    'Área do menor',
    'Um triângulo tem lados 3 vezes menores que os de outro, com a mesma forma. Que parte da área ele tem?',
    '1/3 × 1/3 = 1/9',
    'A base é um terço da outra, e a altura também. A área fica um nono.',
    'Compare a base e a altura do triângulo menor com as do maior.',
  ],
  poligonos: [
    'Mesma soma, ângulos diferentes',
    'Os ângulos de uma figura de 4 lados somam 360°. Ela precisa ser um retângulo?',
    '70° + 110° + 70° + 110° = 360°',
    'Não precisa. A soma é a mesma, e nenhum ângulo mede 90°.',
    'Procure seis ângulos diferentes que somem 720°.',
  ],
  angulos: [
    'Ângulos lado a lado',
    'Um ângulo de 65° está ao lado de outro, sobre uma reta. Quanto mede o outro?',
    '180° − 65° = 115°',
    'Juntos, os dois formam meia volta, que tem 180°.',
    'Escreva uma soma que dá 180° com o ângulo de fora. Depois escreva outra com os três de dentro.',
  ],
  trigonometria: [
    'Maior altura',
    'Dois lados de um triângulo medem 6 e 4. Qual é a maior área possível?',
    '6 × 4 ÷ 2 = 12',
    'Com o 6 na base, a altura não passa de 4. Ela chega a 4 quando os lados formam 90°.',
    'Abra e feche os dois lados no painel. O que acontece com a altura?',
  ],
  coordenadas: [
    'Ponto do meio',
    'Qual é o ponto do meio entre (2, 2) e (6, 8)?',
    '(2 + 6) ÷ 2 = 4 e (2 + 8) ÷ 2 = 5 → (4, 5)',
    'Ache o meio na horizontal e depois o meio na vertical.',
    'O ponto do meio fica na metade do caminho nas duas direções.',
  ],
  pitagoras: [
    'Conferir o ângulo reto',
    'Um triângulo de lados 5, 12 e 13 tem ângulo reto?',
    '5 × 5 + 12 × 12 = 169 → 13 × 13 = 169',
    'Tem. Quando os dois resultados são iguais, o ângulo na frente do maior lado é reto.',
    'Separe o maior lado. Os outros dois entram na soma.',
  ],
  analitica3d: [
    'Reta e plano',
    'Uma reta tem z = 1 + t. Para qual t ela encontra o plano z = 4?',
    '1 + t = 4 → t = 3',
    'Só o z importa para esse plano. Quando t é 3, o z chega a 4.',
    'Olhe só para o terceiro número dos pontos da reta.',
  ],
  circulo: [
    'Aumentar o raio',
    'O raio de um círculo triplica. O que acontece com a volta e com a área?',
    'Volta: × 3 · Área: 3 × 3 = × 9',
    'O raio entra uma vez na conta da volta e duas vezes na conta da área.',
    'Teste com raio 1 e depois com raio 2.',
  ],
  espacial: [
    'Volume do cilindro',
    'Só a altura de um cilindro triplica. O que acontece com o volume?',
    'área da base × altura → × 3',
    'A base continua igual. Com 3 vezes a altura, o volume fica 3 vezes maior.',
    'Faça uma mudança de cada vez: primeiro o raio, depois a altura.',
  ],
  transformacoes: [
    'A ordem importa',
    'Andar 2 passos para a frente e depois girar 90° dá no mesmo que girar e depois andar?',
    'Andar e girar: 2 passos ao norte · Girar e andar: 2 passos ao leste',
    'Não dá no mesmo. Os dois caminhos terminam em lugares diferentes.',
    'Acompanhe a ponta da seta em cada movimento.',
  ],
  cubos: [
    'O que fica escondido',
    'Duas pilhas estão uma atrás da outra, com alturas 3 e 1. O que aparece de frente?',
    'De frente aparece só a altura 3',
    'A pilha maior esconde a menor. A mesma vista serve para mais de uma montagem.',
    'Tire um cubo de uma pilha e olhe de frente e de lado. A vista mudou?',
  ],
  'oficina-pecas': [
    'Total de cubinhos',
    'Uma peça tem 3 cubinhos embaixo e 2 em cima. Quantos cubinhos são?',
    '3 + 2 = 5',
    'Conte uma camada de cada vez. Gire a peça para ver os cubinhos escondidos.',
    'Some os cubinhos das peças, uma de cada vez.',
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
  openBox(`<div class="workedR"><div class="labelR">${ui['book-open']} Exemplo resolvido</div><h2>${name}</h2><p><strong>1. Leia.</strong> ${q}</p><p><strong>2. Resolva.</strong></p><div class="calcExample">${math}</div><p><strong>3. Entenda.</strong> ${ex}</p>
 <div class="taskR"><strong>Agora, na sua atividade</strong><p>${esc(D.q)}</p>${firstHint() || D.hint}</div><div class="flex"><button class="voiceR" onclick="say(this.closest('.workedR').innerText.split('Ouvir exemplo')[0])">${ui['volume-2']} Ouvir exemplo</button><button class="primary" onclick="library.close()">Voltar à atividade</button></div></div>`)
}
function addSupports() {
  const side = get('question').parentElement
  if (!win && !review) {
    const label = D.n?.r ?? walkR[D.t][0]
    const n = get('num')
    if (n && !openQ()) {
      get('instruction').textContent = label
      n.setAttribute('aria-label', label)
      const fraction = D.n ? !!D.n.fr : ['condicional', 'probabilidade'].includes(D.t)
      n.inputMode = fraction ? 'text' : 'decimal'
      n.placeholder =
        !D.n && D.t === 'probabilidade'
          ? 'Ex. 1/2 ou 0,5'
          : fraction
            ? 'Fração ou decimal'
            : 'Sua resposta'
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
  }
  // “Ver exemplo” fica no pé, ao lado da Dica, até a etapa terminar.
  const exemplo = get('exampleButton')
  exemplo.hidden = win || review
  exemplo.onclick = worked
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
      'Virar uma peça',
      'Uma peça em L tem dois cubinhos embaixo e um em cima. Como deixar dois em cima e um embaixo?',
      'Tombe duas vezes para o mesmo lado',
      'Duas tombadas dão meia volta: o que estava embaixo vai para cima. Confira o tracejado antes de encaixar.',
    ]
  if (D.t === 'oficina-pecas' && D.j === 2)
    return [
      'O que cada vista mostra',
      'Um bloco tem 4 cubinhos de largura, 3 de altura e 2 de profundidade. O que se vê de frente e de cima?',
      'De frente: 4 × 3 • De cima: 4 × 2',
      'A largura aparece nas duas vistas. A altura só aparece de frente, e a profundidade só aparece de cima.',
    ]
  return D.n?.x ? [D.n.r, ...D.n.x] : walkR[D.t]
}
// Nas perguntas abertas, a tela confere respostas curtas (itens a, b…) antes de pedir a explicação.
// p: pergunta · r: resposta · o: alternativas · v: recado de cada engano previsto
// g: recado de qualquer outro engano · d: primeira dica (nas de escolha; nas de número é o g)
// n: próximo passo, na segunda dica e a partir do segundo erro · c: frase do acerto
const simNao = ['Sim', 'Não'],
  letraItem = (k) => 'abcd'[k] + ') '
function itemAtual() {
  if (!openQ() || win) return null
  const k = S.feitas || 0,
    item = itens()[k]
  return item ? { ...item, k } : null
}
// O painel não mostra a resposta de um item antes de a pessoa responder.
function mostraItem(k, x) {
  return openQ() && !win && !review && (S.feitas || 0) <= k ? '?' : x
}
function itensFeitos() {
  return itens()
    .slice(0, S.feitas || 0)
    .map((x, k) => letraItem(k) + x.p + '\u00a0' + qMilhar(S.valores?.[k]))
}
function listaFeitos() {
  return itensFeitos()
    .map((t) => '<strong class="ok">✓ ' + esc(t) + '</strong>')
    .join('')
}
function feitosAcima() {
  return itensFeitos()
    .map((t) => '<span class="good">✓ ' + esc(t) + '</span><br>')
    .join('')
}
function campoItem(item) {
  if (item.o)
    return item.o
      .map(
        (x, j) =>
          '<button type="button" class="' +
          (S.item === x ? 'on' : '') +
          '" aria-pressed="' +
          (S.item === x) +
          '" onclick="marcarItem(' +
          j +
          ')">' +
          esc(x) +
          '</button>',
      )
      .join('')
  return (
    '<input id="num" autocomplete="off" inputmode="text" maxlength="40" placeholder="Sua resposta" aria-label="' +
    esc(item.p) +
    '" value="' +
    esc(S.item) +
    '" oninput="S.item=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  )
}
function marcarItem(j) {
  S.item = itemAtual().o[j]
  repeatQ()
  save()
  draw()
  get('answer').querySelectorAll('button')[j]?.focus({ preventScroll: true })
}
// A unidade escrita junto do número (90°, 36 segundos) não atrapalha a resposta.
function lerItem(x) {
  return number(
    String(x)
      .trim()
      .replace(/^[-−–]\s*/, '-')
      .replace(/\s*(?:°|graus?|cm[²2]?|segundos?|s|peças?|pessoas?|vezes)\.?$/i, ''),
  )
}
function conferirItem(item) {
  const dito = String(S.item ?? '').trim()
  if (!dito) {
    get('answer').scrollIntoView({ block: 'nearest' })
    get('num')?.focus()
    return msg(item.o ? 'Toque em uma das respostas.' : 'Escreva sua resposta no campo.')
  }
  const valor = item.o ? dito : lerItem(dito)
  if (!item.o && !Number.isFinite(valor))
    return msg('Escreva só o número. Pode usar vírgula ou fração, como 3/2.')
  if (item.o ? valor !== item.r : Math.abs(valor - item.r) > 1e-9) {
    return msg(recado(item.v?.[valor]))
  }
  S.valores = [...(S.valores || []), dito]
  S.feitas = item.k + 1
  S.ditos = []
  S.item = ''
  save()
  draw()
  msg('Certo! ' + item.c, 2)
  get('answer').scrollIntoView({ block: 'nearest' })
  mobileCheck()
}
function perguntaAtual() {
  const item = itemAtual()
  return item
    ? letraItem(item.k) + item.p
    : letraItem(itens().length) + 'Como você chegou à sua conclusão?'
}
// O registro leva as respostas curtas junto da explicação.
function textoEnviado() {
  return [...itensFeitos(), String(ans).trim()]
    .filter(Boolean)
    .join('\n')
    .replaceAll('\u00a0', ' ')
    .slice(0, D.limit ?? 4000)
}
function itens() {
  if (D.n?.itens) return D.n.itens
  const [a, b, c, d, e, f] = digitsI()
  switch (D.t) {
    case 'decimal':
      return [
        {
          p: 'Qual algarismo não pode ficar na centena?',
          o: [a, b, c].map(String),
          r: '0',
          v: {
            [b]: `Com ${b} na centena você forma ${b}0${c}. Esse número tem três algarismos.`,
            [c]: `Com ${c} na centena você forma ${c}0${b}. Esse número tem três algarismos.`,
          },
          d: 'O número precisa ter três algarismos. Veja o que cada um faz quando fica na frente.',
          n: 'Ponha cada algarismo na centena. Com qual deles sobra um número de só dois algarismos?',
          c: `0${b}${c} é o mesmo que ${b}${c}, que só tem dois algarismos.`,
        },
        {
          p: 'Quantos números existem?',
          r: 4,
          v: {
            6: 'Você contou também os dois que começam com 0.',
            2: `Você contou só um dos começos. O número pode começar com ${b} ou com ${c}.`,
            3: 'Falta um. Em cada começo, os outros dois algarismos podem trocar de lugar.',
          },
          g: `São os números de três algarismos feitos com 0, ${b} e ${c}, sem repetir e sem começar com 0.`,
          n: `Quantos números começam com ${b}? E quantos começam com ${c}? Some.`,
          c: `São ${b}0${c}, ${b}${c}0, ${c}0${b} e ${c}${b}0.`,
        },
      ]
    case 'igualdade': {
      return [
        {
          p: 'Quantas peças havia na coleção menor?',
          r: a,
          v: {
            [2 * a]:
              `Com ${2 * a}, você já somou as ${a} peças que ela recebeu. Quantas havia antes?`,
            [3 * a]: `${3 * a} é a quantidade da coleção maior.`,
          },
          g: `Com esse começo, tirar ${a} da maior e dar à menor não deixa as duas iguais.`,
          n: `Teste a menor com 4 e a maior com 12. Passe ${a} peças de uma para a outra. Ficaram iguais? Mude o começo e teste de novo.`,
          c: `Depois da troca ela fica com ${2 * a}.`,
        },
        {
          p: 'Quantas havia na coleção maior?',
          r: 3 * a,
          v: {
            [2 * a]: `${2 * a} é a quantidade depois da troca. A pergunta é sobre o começo.`,
            [a]: `${a} é a quantidade da menor. A maior tem o triplo.`,
          },
          g: `A maior começa com o triplo de ${a}.`,
          n: `Faça 3 × ${a}.`,
          c: `${3 * a} − ${a} = ${2 * a}. As duas ficaram com ${2 * a}.`,
        },
      ]
    }
    case 'invariante':
      return [
        {
          p: 'Dá para chegar a (5, 8)?',
          o: simNao,
          r: 'Não',
          v: {
            Sim: 'Comece em (3, 9) e faça as trocas: (4, 8), (5, 7), (6, 6). O par (5, 8) não apareceu.',
          },
          d: 'Faça algumas trocas a partir de (3, 9). Observe o que acontece com a soma dos dois números.',
          n: 'Some os dois números em (3, 9). Some também em (5, 8). A troca muda essa soma?',
          c: 'A soma começa em 12 e nunca muda. Em (5, 8) a soma é 13.',
        },
        {
          p: 'Qual destes pares dá para alcançar?',
          o: ['(6, 7)', '(5, 7)', '(4, 9)'],
          r: '(5, 7)',
          v: {
            '(6, 7)': '6 + 7 dá 13. No começo a soma é 12.',
            '(4, 9)': '4 + 9 dá 13. No começo a soma é 12.',
          },
          d: 'Na troca, um número sobe 1 e o outro desce 1. Use o que não muda.',
          n: 'Some os dois números de cada par. Em qual deles a soma continua 12?',
          c: 'São duas trocas: (3, 9), (4, 8) e (5, 7).',
        },
      ]
    case 'trocas-posicionais':
      return [
        {
          p: 'Dez dezenas são quantas unidades?',
          r: 100,
          v: {
            10: '10 unidades formam uma dezena só. Aqui são dez dezenas.',
            1000: '1000 são dez centenas. Aqui são dez dezenas.',
          },
          g: 'Cada dezena vale 10 unidades, e aqui são dez dezenas.',
          n: 'Faça 10 × 10.',
          c: 'Uma centena também tem 100 unidades.',
        },
        {
          p: 'Na troca, o número muda de valor?',
          o: simNao,
          r: 'Não',
          v: {
            Sim: 'Você tirou uma centena e pôs dez dezenas no lugar. As duas valem 100 unidades.',
          },
          d: 'Pense no que saiu do número e no que entrou no lugar.',
          n: 'Compare o que saiu, uma centena, com o que entrou, dez dezenas. Quantas unidades tem cada uma?',
          c: 'Saíram 100 unidades e entraram 100 unidades.',
        },
      ]
    case 'multiplicar-decompor':
      return [
        {
          p: 'Quanto dá 26 × 4?',
          r: 104,
          v: {
            30: '30 é 26 + 4. Aqui são 4 grupos de 26.',
            84: 'Você multiplicou o 20 e esqueceu de levar 2 dezenas do 6 × 4.',
          },
          g: 'São 4 grupos de 26: o 26 somado quatro vezes.',
          n: 'Faça 20 × 4 e 6 × 4. Some os dois resultados.',
          c: '80 + 24 = 104.',
        },
        {
          p: 'Quanto dá 26 × 14?',
          r: 364,
          v: {
            260: '260 é 26 × 10. Faltam os outros 4 grupos.',
            104: '104 é 26 × 4. Faltam os outros 10 grupos.',
            40: '40 é 26 + 14. Aqui são 14 grupos de 26.',
          },
          g: 'Os 14 grupos são os 10 primeiros mais os 4 do item a.',
          n: 'Faça 26 × 10. Some o resultado do item a.',
          c: '260 + 104 = 364.',
        },
      ]
    case 'divisao-euclidiana':
      return [
        {
          p: 'Enchendo todos os veículos que der, quantas pessoas sobram?',
          r: 2,
          v: { 176: '176 é o número de veículos cheios. Quantas pessoas ficam de fora deles?' },
          g: 'A sobra é o resto de 1234 dividido por 7. Ela é menor que 7.',
          n: 'São 176 veículos cheios. Faça 176 × 7 e compare com 1234.',
          c: '176 × 7 = 1232, e 1234 − 1232 = 2.',
        },
        {
          p: 'Quantos veículos levam todo mundo?',
          r: 177,
          v: {
            176: 'Com 176 veículos, 2 pessoas ficam sem lugar.',
            178: 'As 2 pessoas que sobram cabem no mesmo veículo.',
          },
          g: 'São os veículos cheios e mais um lugar para quem sobrou.',
          n: 'São 176 veículos cheios. Junte o veículo das 2 pessoas que sobraram.',
          c: 'O último veículo leva só 2 pessoas, mas ele é necessário.',
        },
      ]
    case 'operacoes':
      return [
        {
          p: 'A divisão terminou?',
          o: simNao,
          r: 'Não',
          v: { Sim: `Sobraram ${b}, e cada grupo tem ${a}. Ainda dá para formar um grupo.` },
          d: `Sobraram ${b}, e cada grupo tem ${a}. Dá para formar mais um grupo?`,
          n: `Uma divisão por ${a} só termina quando o resto é menor que ${a}. Compare com ${b}.`,
          c: `Com ${b} soltos dá para formar mais um grupo de ${a}.`,
        },
        {
          p: 'Depois de formar mais um grupo, qual é o resto?',
          r: 0,
          v: {
            [b]: `${b} era o resto antes. Tire dele um grupo de ${a}.`,
            1: '1 é quanto o quociente aumenta. A pergunta é sobre o que sobra.',
          },
          g: `Havia ${b} soltos e um grupo leva ${a}.`,
          n: `Faça ${b} − ${a}.`,
          c: 'O quociente aumenta 1 e não sobra nada.',
        },
      ]
    case 'fila':
      return [
        {
          p: 'Quantas pessoas há na fila?',
          r: 11,
          v: {
            12: '5 + 7 dá 12, mas a mesma pessoa entrou nas duas contas.',
            10: 'Você tirou a pessoa duas vezes. Ela também está na fila.',
          },
          g: 'Conte quem está à esquerda dela, ela mesma e quem está à direita.',
          n: 'Ela foi contada nas duas posições. Quantas vezes deve contar no total?',
          c: '5 + 7 − 1 = 11.',
        },
        {
          p: 'Quantas pessoas ficam à direita dela?',
          r: 6,
          v: {
            7: 'O 7 inclui a própria pessoa.',
            4: '4 é quantas ficam à esquerda dela.',
          },
          g: 'Ela é a sétima contando da direita.',
          n: 'Contando da direita, quantas pessoas vêm antes da sétima?',
          c: 'São 4 à esquerda, ela e 6 à direita.',
        },
      ]
    case 'relogio':
      return [
        {
          p: `Quantos intervalos há entre ${a} toques?`,
          r: a - 1,
          v: {
            [a]: `${a} é o número de toques. Conte só os espaços entre um toque e o próximo.`,
            [a + 1]: 'Não há espaço antes do primeiro toque nem depois do último.',
          },
          g: 'Um intervalo é o espaço entre um toque e o próximo.',
          n: `Com 2 toques há 1 intervalo. Com 3 toques há 2. E com ${a}?`,
          c: `${a} toques têm ${a - 1} espaços entre eles.`,
        },
        {
          p: 'Quantos segundos passam ao todo?',
          r: (a - 1) * b,
          v: {
            [a * b]: `${a * b} segundos seriam ${a} intervalos. No item a você contou ${a - 1}.`,
          },
          g: `São ${a - 1} intervalos de ${b} segundos.`,
          n: `Faça ${a - 1} × ${b}.`,
          c: `${a - 1} × ${b} = ${(a - 1) * b} segundos.`,
        },
      ]
    case 'calendario':
      return [
        {
          p: 'O que são os cinco dias que passaram?',
          o: ['As datas do calendário', 'As passagens de uma data para a outra'],
          r: 'As passagens de uma data para a outra',
          v: {
            'As datas do calendário': 'As datas são seis: 28, 29 e 30 de abril, 1º, 2 e 3 de maio.',
          },
          d: 'Escreva as datas, de 28 de abril a 3 de maio, e conte quantas são.',
          n: 'De 28 para 29 de abril há uma passagem. Conte as passagens até 3 de maio.',
          c: 'São seis datas e cinco passagens entre elas.',
        },
        {
          p: 'De 28 de abril a 5 de maio, quantos dias passam?',
          r: 7,
          v: {
            8: '8 é o número de datas, contando o dia 28. Conte as passagens.',
            6: 'Falta uma passagem. Abril tem 30 dias.',
          },
          g: 'Conte uma passagem para cada mudança de data. Abril tem 30 dias.',
          n: 'De 28 a 30 de abril são 2 passagens. De 30 de abril a 5 de maio, quantas são?',
          c: '2 + 5 = 7 dias.',
        },
      ]
    case 'regua':
      return [
        {
          p: 'Pela peça de 10 cm, quantos centímetros mede a mesa?',
          r: 120,
          v: { 22: '22 é 12 + 10. Aqui são 12 peças de 10 cm.' },
          g: 'A peça de 10 cm coube 12 vezes na mesa.',
          n: 'Faça 12 × 10.',
          c: '12 × 10 = 120 cm.',
        },
        {
          p: 'As duas medidas podem estar corretas?',
          o: simNao,
          r: 'Sim',
          v: { Não: 'A contagem mudou de 12 para 8, mas a peça também mudou de tamanho.' },
          d: 'Passe também a segunda medida para centímetros.',
          n: 'Faça 8 × 15 e compare com o resultado do item a.',
          c: '8 × 15 também dá 120 cm.',
        },
      ]
    case 'medidas-unidades':
      return [
        {
          p: 'Quantos blocos pequenos cabem em 1 grande?',
          r: 2,
          v: {
            6: '6 é o número de blocos grandes na fita toda. Olhe só para 1 bloco grande.',
            0.5: '1 bloco pequeno é metade de um grande. A pergunta é ao contrário.',
          },
          g: '12 blocos pequenos cobrem a mesma fita que 6 grandes.',
          n: 'Reparta os 12 blocos pequenos entre os 6 grandes.',
          c: '12 ÷ 6 = 2.',
        },
        {
          p: 'A fita ficou de outro tamanho na segunda medida?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'É a mesma fita. Só o bloco usado para medir mudou.' },
          d: 'As duas pessoas mediram a mesma fita. Veja o que foi trocado entre uma medida e outra.',
          n: 'O que mudou entre as duas medidas: a fita ou o bloco?',
          c: 'O bloco ficou maior, por isso o número ficou menor.',
        },
      ]
    case 'mdc': {
      const g = b - a
      return [
        {
          p: 'Qual é o maior comprimento que serve, em centímetros?',
          r: g,
          v: Object.fromEntries(
            range(b)
              .map((k) => k + 1)
              .filter((k) => k !== g)
              .map((k) => [
                k,
                k > a
                  ? `${k} cm não cabe na tira de ${a} cm.`
                  : a % k
                    ? `Com ${k} cm sobra ${a % k} cm na tira de ${a}.`
                    : b % k
                      ? `Com ${k} cm sobra ${b % k} cm na tira de ${b}.`
                      : `${k} cm serve para as duas tiras, mas existe um corte maior.`,
              ]),
          ),
          g: `O corte precisa caber sem sobra em ${a} cm e em ${b} cm.`,
          n: `Veja quais cortes não deixam sobra na tira de ${a} cm. Teste cada um na de ${b} cm, do maior para o menor.`,
          c: `${a} ÷ ${g} = ${a / g} e ${b} ÷ ${g} = ${b / g}, sem sobra.`,
        },
        {
          p: 'Quantos centímetros uma tira tem a mais que a outra?',
          r: g,
          v: { [a + b]: `${a + b} é a soma das duas tiras.` },
          g: `Compare a tira de ${b} cm com a de ${a} cm.`,
          n: `Faça ${b} − ${a}.`,
          c: `Um corte que serve para as duas tiras também cabe sem sobra nessa diferença. Por isso ele não passa de ${g} cm.`,
        },
      ]
    }
    case 'algoritmos':
      return [
        {
          p: 'Com a = 45 e b = 18, qual é o resto r?',
          r: 9,
          v: { 2: '2 é o quociente. O resto é o que sobra depois dos 2 grupos de 18.' },
          g: 'O resto de 45 dividido por 18 é menor que 18.',
          n: '2 × 18 dá 36. Quanto falta para 45?',
          c: '45 = 2 × 18 + 9.',
        },
        {
          p: 'Qual é o maior divisor comum de 45 e 18?',
          r: 9,
          v: {
            2: '2 divide 18, mas não divide 45: sobra 1.',
            3: '3 divide os dois, mas existe um divisor comum maior.',
            6: '6 divide 18, mas não divide 45: sobram 3.',
            18: '18 não divide 45: sobram 9.',
          },
          g: 'Procure o maior número que divide 45 e 18 sem deixar sobra.',
          n: 'Os divisores de 18 são 1, 2, 3, 6, 9 e 18. Teste do maior para o menor: qual também divide 45?',
          c: 'O maior divisor comum de 18 e 9 também é 9. O par mudou e ele continuou igual.',
        },
      ]
    case 'fracoes':
      return [
        {
          p: 'Quantas peças sobram para A?',
          r: a / 3,
          v: {
            [a / 2]: `${a / 2} é o que sobra depois da primeira retirada. Ainda falta a segunda.`,
            [a / 6]: `${a / 6} é o que A usou na segunda vez. Quanto ficou?`,
          },
          g: `A usa metade das ${a} peças. Depois usa um terço do que ficou.`,
          n: `Metade de ${a} é ${a / 2}. Tire um terço dessas ${a / 2}.`,
          c: `${a / 2} − ${a / 6} = ${a / 3}.`,
        },
        {
          p: 'Quantas sobram para B?',
          r: a / 3,
          v: {
            [(2 * a) / 3]:
              `${(2 * a) / 3} é o que sobra depois da primeira retirada. Ainda falta a segunda.`,
          },
          g: `B usa um terço das ${a} peças. Depois usa metade do que ficou.`,
          n: `Um terço de ${a} é ${a / 3}. Ficam ${(2 * a) / 3}. Tire metade dessas.`,
          c: `Metade de ${(2 * a) / 3} é ${a / 3}. Os dois terminam iguais.`,
        },
      ]
    case 'porcentagem':
      return [
        {
          p: 'Comece com 200. Quanto fica depois do aumento de 20%?',
          r: 240,
          v: {
            220: '20% de 200 não são 20 unidades. 10% de 200 já são 20.',
            40: '40 é só o aumento. Some ao 200.',
          },
          g: 'O aumento é 20% de 200, somado ao 200.',
          n: '10% de 200 são 20. Quanto são 20%? Some ao 200.',
          c: '200 + 40 = 240.',
        },
        {
          p: 'E quanto fica depois da queda de 20%?',
          r: 192,
          v: {
            200: 'A queda é 20% de 240, e não de 200. Ela é maior que o aumento.',
            220: '20% de 240 não são 20 unidades. 10% de 240 já são 24.',
            48: '48 é só a queda. Tire do 240.',
          },
          g: 'A queda é 20% de 240, tirada do 240.',
          n: '10% de 240 são 24. Quanto são 20%? Tire do 240.',
          c: '240 − 48 = 192. São 8 a menos que 200, ou 4%.',
        },
      ]
    case 'perimetro':
      return [
        {
          p: 'Qual é o perímetro do retângulo de duas linhas?',
          r: a + 4,
          v: {
            [a / 2 + 2]: `${a / 2 + 2} é 2 + ${a / 2}. Você somou só dois lados.`,
            [a]: `${a} é o número de quadradinhos. O perímetro é a volta por fora.`,
          },
          g: `O retângulo mede 2 por ${a / 2}. O perímetro é a soma dos quatro lados.`,
          n: `Faça 2 + ${a / 2} + 2 + ${a / 2}.`,
          c: `2 + ${a / 2} + 2 + ${a / 2} = ${a + 4}.`,
        },
        {
          p: 'Qual é o perímetro da fila?',
          r: 2 * a + 2,
          v: {
            [a + 1]: `${a + 1} é 1 + ${a}. Você somou só dois lados.`,
            [a]: `${a} é o número de quadradinhos. O perímetro é a volta por fora.`,
            [2 * a]: 'Faltaram as duas pontas da fila.',
          },
          g: `A fila mede 1 por ${a}. O perímetro é a soma dos quatro lados.`,
          n: `Faça 1 + ${a} + 1 + ${a}.`,
          c: `${2 * a + 2} é maior que ${a + 4}. Na fila, mais bordas ficam para fora.`,
        },
      ]
    case 'extremos':
      return [
        {
          p: 'Achar um retângulo de perímetro 14 já prova que 14 é o menor?',
          o: simNao,
          r: 'Não',
          v: {
            Sim: 'Isso mostra que 14 é possível. Outro retângulo ainda poderia ter perímetro menor.',
          },
          d: 'Um exemplo mostra que uma medida é possível. Veja se ele também mostra que não existe outra menor.',
          n: 'Para dizer “o menor”, é preciso ter visto os outros. Você já viu todos os retângulos?',
          c: 'Falta conferir os outros retângulos.',
        },
        {
          p: 'Quantos retângulos usam 12 quadradinhos? Conte 3 por 4 e 4 por 3 como um só.',
          r: 3,
          v: {
            6: 'Você contou cada retângulo duas vezes, em pé e deitado.',
            2: 'Falta um. Procure mais um par de números que multiplicados dão 12.',
            1: 'Existem outros. Procure mais pares de números que multiplicados dão 12.',
          },
          g: 'Cada retângulo é um par de números inteiros que multiplicados dão 12.',
          n: 'Comece com 1 × 12. Depois tente um lado 2, um lado 3 e um lado 4.',
          c: '1 por 12, 2 por 6 e 3 por 4 têm perímetros 26, 16 e 14.',
        },
      ]
    case 'dados': {
      const antes = (a + b + c) / 3,
        depois = (a + b + c + d) / 4
      return [
        {
          p: 'Qual é a nova média?',
          r: depois,
          v: {
            [antes]: `${antes} é a média de antes, sem o ${d}.`,
            [(a + b + c + d) / 3]: 'Agora são quatro medidas. Divida por 4.',
            [a + b + c + d]: `${a + b + c + d} é a soma. Falta dividir por 4.`,
          },
          g: `A média usa as quatro medidas: ${a}, ${b}, ${c} e ${d}.`,
          n: `Faça ${a} + ${b} + ${c} + ${d} e divida por 4.`,
          c: `${a + b + c + d} ÷ 4 = ${fmt(depois)}. Antes a média era ${antes}.`,
        },
        {
          p: 'Qual é a nova mediana?',
          r: (b + c) / 2,
          v: {
            [b]: `${b} é a mediana de antes. Com quatro medidas, duas ficam no meio.`,
            [c]: `${c} é só uma das duas medidas do meio.`,
            [b + c]: `${b + c} é a soma das duas do meio. Falta dividir por 2.`,
          },
          g: `Em ordem: ${a}, ${b}, ${c} e ${d}. Duas medidas ficam no meio.`,
          n: `As duas do meio são ${b} e ${c}. Some as duas e divida por 2.`,
          c: `Antes a mediana era ${b}. Agora é ${fmt((b + c) / 2)}.`,
        },
        {
          p: 'Qual das duas mudou mais?',
          o: ['A média', 'A mediana'],
          r: 'A média',
          v: {
            'A mediana': `A mediana foi de ${b} para ${fmt((b + c) / 2)}. A média foi de ${antes} para ${fmt(depois)}.`,
          },
          d: `A média foi de ${antes} para ${fmt(depois)}. A mediana foi de ${b} para ${fmt((b + c) / 2)}.`,
          n: `Faça ${fmt(depois)} − ${antes} e ${fmt((b + c) / 2)} − ${b}. Qual diferença é maior?`,
          c: `A média subiu ${fmt(depois - antes)} e a mediana subiu ${fmt((b + c) / 2 - b)}.`,
        },
      ]
    }
    case 'conjuntos': {
      const u = b + c - d
      return [
        {
          p: 'Quantas pessoas usam pelo menos um dos dois?',
          r: u,
          v: {
            [b + c]: `Em ${b} + ${c}, as ${d} pessoas que usam os dois entraram duas vezes.`,
            [b + c - 2 * d]: `Você tirou as ${d} pessoas das duas contas. Elas contam uma vez.`,
            [b + c + d]: `As ${d} pessoas já estão nos dois grupos. Não some de novo.`,
          },
          g: `Conte cada pessoa uma vez só: ${b} usam A, ${c} usam B e ${d} estão nos dois.`,
          n: `Faça ${b} + ${c} e tire uma vez as ${d} pessoas repetidas.`,
          c: `${b} + ${c} − ${d} = ${u}.`,
        },
        {
          p: 'Quantas não usam nenhum?',
          r: a - u,
          v: { [u]: `${u} é quem usa pelo menos um.` },
          g: `O grupo tem ${a} pessoas, e ${u} usam pelo menos um.`,
          n: `Faça ${a} − ${u}.`,
          c: `Só A: ${b - d}. Só B: ${c - d}. Os dois: ${d}. Nenhum: ${a - u}. Total: ${a}.`,
        },
      ]
    }
    case 'contagem':
      return [
        {
          p: 'Quantos códigos existem?',
          r: a * (a - 1),
          v: {
            [a * a]:
              `${a * a} inclui códigos com letra repetida, como AA. As duas letras precisam ser diferentes.`,
            [(a * (a - 1)) / 2]:
              'Você contou AB e BA como um só. Aqui eles são códigos diferentes.',
            [2 * a]: `${2 * a} é ${a} + ${a}. Cada primeira letra combina com todas as que sobram.`,
            [2 * a - 1]:
              `${2 * a - 1} é ${a} + ${a - 1}. Cada primeira letra combina com todas as que sobram.`,
          },
          g: `São ${a} letras para a primeira posição. A segunda não pode repetir a primeira.`,
          n: `A primeira letra tem ${a} opções. Quantas sobram para a segunda? Multiplique.`,
          c: `${a} × ${a - 1} = ${a * (a - 1)}.`,
        },
        {
          p: 'E se a ordem não importar, quantos são?',
          r: (a * (a - 1)) / 2,
          v: { [a * (a - 1)]: 'Agora AB e BA valem como um só.' },
          g: `Sem ordem, cada par de letras aparece duas vezes nos ${a * (a - 1)} códigos.`,
          n: `Faça ${a * (a - 1)} ÷ 2.`,
          c: `${a * (a - 1)} ÷ 2 = ${(a * (a - 1)) / 2}.`,
        },
      ]
    case 'repeticao-combinatoria':
      return [
        {
          p: 'Quanto dá 3⁴?',
          r: 81,
          v: {
            12: '3⁴ não é 3 × 4. O 3 aparece quatro vezes na multiplicação.',
            64: '64 é 4 × 4 × 4. Aqui o número que se repete é o 3.',
            27: '27 é 3 × 3 × 3. Falta multiplicar por 3 mais uma vez.',
          },
          g: '3⁴ é o 3 multiplicado quatro vezes.',
          n: 'Faça 3 × 3 × 3 × 3.',
          c: 'São 81 sequências de escolhas.',
        },
        {
          p: 'De quantos jeitos as 4 peças iguais ficam nas 3 caixas?',
          r: 15,
          v: {
            81: '81 conta a ordem das escolhas. Com peças iguais, só importa quantas ficam em cada caixa.',
            12: '12 é 3 × 4. Conte os arranjos: quantas peças ficam em cada caixa.',
          },
          g: 'Só importa quantas peças ficam em cada caixa. Uma caixa pode ficar vazia.',
          n: 'Com 4 na caixa A, há 1 jeito. Com 3, há 2 jeitos. Com 2, há 3. Siga até a caixa A ficar vazia e some.',
          c: '1 + 2 + 3 + 4 + 5 = 15. É bem menos que 81.',
        },
      ]
    case 'gavetas': {
      const m = (a - 1) * b
      return [
        {
          p: `Quantas peças cabem sem que nenhuma caixa chegue a ${a}?`,
          r: m,
          v: {
            [a * b]: `Com ${a * b} peças dá para pôr ${a} em cada caixa. O limite aqui é ${a - 1}.`,
            [a - 1]: `${a - 1} é o máximo de uma caixa só. São ${b} caixas.`,
          },
          g: `Cada caixa pode ter no máximo ${a - 1} peças. São ${b} caixas.`,
          n: `Faça ${a - 1} × ${b}.`,
          c: `${a - 1} × ${b} = ${m}. Com ${m} peças, ainda dá para nenhuma caixa ter ${a}.`,
        },
        {
          p: 'Qual é a menor quantidade que garante?',
          r: m + 1,
          v: {
            [m]: `Com ${m} ainda dá para pôr ${a - 1} em cada caixa.`,
            [a * b]: `${a * b} garante, mas uma quantidade menor já basta.`,
          },
          g: `${m} peças ainda não garantem. Procure a primeira quantidade que não cabe mais.`,
          n: `Com ${m}, todas as caixas estão no limite. O que acontece com mais uma peça?`,
          c: `A peça ${m + 1} faz alguma caixa chegar a ${a}.`,
        },
      ]
    }
    case 'combinatoria': {
      const total = (a * (a - 1) * (a - 2)) / 6
      return [
        {
          p: `Sem a restrição, quantos grupos de três há entre ${a} pessoas?`,
          r: total,
          v: {
            [total * 6]: `${total * 6} conta a ordem. O mesmo grupo de três apareceu 6 vezes.`,
            [total * 2]: 'Cada grupo de três pessoas aparece em 6 ordens, e não em 3.',
            [total * 3]: 'Cada grupo de três pessoas aparece em 6 ordens, e não em 2.',
          },
          g: 'Em um grupo de três, a ordem das pessoas não importa.',
          n: `Faça ${a} × ${a - 1} × ${a - 2} e divida por 6, que é o número de ordens de três pessoas.`,
          c: `${a * (a - 1) * (a - 2)} ÷ 6 = ${total}.`,
        },
        {
          p: 'Em quantos desses grupos as duas pessoas estão juntas?',
          r: a - 2,
          v: {
            [a]: `As duas já estão no grupo. A terceira vaga não pode ser delas.`,
            [a - 1]: 'A terceira vaga não pode ser de nenhuma das duas.',
          },
          g: 'As duas ocupam duas vagas. Falta escolher só a terceira pessoa.',
          n: `Tire as duas das ${a} pessoas. Quantas podem ocupar a terceira vaga?`,
          c: `A terceira vaga tem ${a} − 2 = ${a - 2} opções.`,
        },
        {
          p: 'Quantos grupos são permitidos?',
          r: total - a + 2,
          v: { [total]: `${total} inclui os grupos em que as duas estão juntas.` },
          g: `De ${total} grupos, ${a - 2} não podem.`,
          n: `Faça ${total} − ${a - 2}.`,
          c: `${total} − ${a - 2} = ${total - a + 2}.`,
        },
      ]
    }
    case 'logica':
      return [
        {
          p: 'Qual frase nega “todo cartão triangular é listrado”?',
          o: [
            'Existe um triangular que não é listrado',
            'Nenhum triangular é listrado',
            'Todo listrado é triangular',
          ],
          r: 'Existe um triangular que não é listrado',
          v: {
            'Nenhum triangular é listrado':
              'Essa vai longe demais. Basta um triangular sem listras para a primeira frase falhar.',
            'Todo listrado é triangular':
              'Essa só troca a ordem das palavras. Ela não diz que a primeira frase falhou.',
          },
          d: 'A frase diz “todo”. Pense no que basta encontrar para ela falhar.',
          n: 'O que você precisa mostrar para provar que a palavra “todo” está errada?',
          c: 'Um triangular sem listras já derruba o “todo”.',
        },
        {
          p: 'Há 3 triangulares com listras e 1 sem. É verdade que nenhum triangular é listrado?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Três dos triangulares têm listras.' },
          d: 'Conte os triangulares que têm listras.',
          n: 'A palavra “nenhum” pede zero triangulares com listras. Quantos há aqui?',
          c: 'Aqui a negação vale e a frase com “nenhum” não vale. Ela exige mais.',
        },
      ]
    case 'probabilidade':
      return [
        {
          p: 'Em quantos dos 36 pares a soma é 2?',
          r: 1,
          v: { 2: 'O par 1 e 1 é um só. Trocar os dados não cria outro par.' },
          g: 'Procure os pares de faces que somam 2.',
          n: 'A menor face é 1. Que par de faces soma 2?',
          c: 'Só o par 1 e 1. A chance é 1/36.',
        },
        {
          p: 'Em quantos dos 36 pares a soma é 7?',
          r: 6,
          v: {
            3: 'Você contou 1 e 6 junto com 6 e 1. São dois dados, então esses pares são diferentes.',
            7: '7 é a soma. A pergunta é quantos pares dão essa soma.',
          },
          g: 'Conte a ordem: 1 e 6 é um par, e 6 e 1 é outro.',
          n: 'Se o primeiro dado dá 1, o segundo precisa dar 6. Faça o mesmo com 2, 3, 4, 5 e 6 no primeiro.',
          c: 'A chance é 6/36, ou 1/6. É seis vezes a da soma 2.',
        },
      ]
    case 'condicional':
      return [
        {
          p: 'Qual face é par e também múltipla de três?',
          r: 6,
          v: {
            2: '2 é par, mas não é múltiplo de três.',
            3: '3 é múltiplo de três, mas não é par.',
            4: '4 é par, mas não é múltiplo de três.',
          },
          g: 'A face precisa estar nas duas listas: a dos pares e a dos múltiplos de três.',
          n: 'Os pares são 2, 4 e 6. Qual deles é múltiplo de três?',
          c: 'Só o 6 está nas duas listas.',
        },
        {
          p: 'Os eventos são disjuntos, ou seja, nunca acontecem juntos?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Quando sai 6, os dois acontecem ao mesmo tempo.' },
          d: 'Olhe o item a. Veja o que acontece quando sai essa face.',
          n: 'Se existe uma face nas duas listas, os dois podem acontecer juntos. Existe?',
          c: 'Com o 6, os dois acontecem juntos.',
        },
        {
          p: 'São independentes, ou seja, a chance dos dois juntos é igual a 1/2 × 1/3?',
          o: simNao,
          r: 'Sim',
          v: { Não: '1/2 × 1/3 dá 1/6. Só uma das seis faces está nas duas listas.' },
          d: 'A chance dos dois juntos é a chance de sair a face do item a: uma em seis.',
          n: 'Faça 1/2 × 1/3. Compare com a chance de sair 6.',
          c: 'As duas contas dão 1/6.',
        },
      ]
    case 'caminhos': {
      const total = ((c + 2) * (c + 1)) / 2,
        passam = 2 * c
      return [
        {
          p: `Quantos caminhos há de (0, 0) até (${c}, ${d}), ao todo?`,
          r: total,
          v: {
            [c + d]: `${c + d} é o número de passos de um caminho.`,
            [c * d]: `${c * d} é ${c} × ${d}. Conte as ordens dos passos.`,
          },
          g: `Cada caminho tem ${c} passos para a direita e ${d} para cima. Só a ordem muda.`,
          n: `São ${c + d} passos. Escolha em quais 2 deles você sobe: ${c + d} × ${c + d - 1} ÷ 2.`,
          c: `${c + d} × ${c + d - 1} ÷ 2 = ${total}.`,
        },
        {
          p: `Quantos passam por (${e}, ${f})?`,
          r: passam,
          v: {
            ...(c === 2
              ? {}
              : {
                  [c + 2]:
                    `${c + 2} é ${c} + 2. Cada começo combina com cada final, então as contas se multiplicam.`,
                }),
            [c]: `${c} é só até o ponto. Falta chegar ao fim.`,
          },
          g: `Separe em dois trechos: até (${e}, ${f}) e dali até (${c}, ${d}).`,
          n: `Até (${e}, ${f}) há ${c} caminhos. Dali até o fim há 2. Multiplique.`,
          c: `${c} × 2 = ${passam}.`,
        },
        {
          p: 'Quantos evitam esse ponto?',
          r: total - passam,
          v: { [passam]: `${passam} é quantos passam pelo ponto.` },
          g: `Ao todo são ${total} caminhos, e ${passam} passam pelo ponto.`,
          n: `Faça ${total} − ${passam}.`,
          c: `${total} − ${passam} = ${total - passam}.`,
        },
      ]
    }
    case 'ciclo':
      return [
        {
          p: 'De quantas em quantas posições o mesmo símbolo volta?',
          r: 3,
          v: {
            2: 'Entre duas vezes o mesmo símbolo há 2 outros. A distância conta também o passo que chega nele.',
          },
          g: 'O bloco que se repete é estrela, círculo, quadrado.',
          n: 'Conte quantos símbolos tem um bloco.',
          c: 'O bloco tem 3 símbolos.',
        },
        {
          p: `Na lista, qual outra posição tem o mesmo símbolo da ${a}?`,
          r: a + 3,
          v: {
            [a]: `A ${a} é a posição dada. Procure outra.`,
            ...Object.fromEntries(
              [1, 2, 4, 5].map((k) => [
                a + k,
                `A ${a + k} fica a ${k} ${k === 1 ? 'posição' : 'posições'} da ${a}. O símbolo volta de 3 em 3.`,
              ]),
            ),
          },
          g: `A lista vai de ${a} a ${a + 5}.`,
          n: `Some 3 a ${a}.`,
          c: `${a} + 3 = ${a + 3}.`,
        },
      ]
    case 'recorrencia':
      return [
        {
          p: 'Qual é o terceiro termo?',
          r: 0,
          v: { 3: '3 é a soma de 1 e 2. O termo é o resto dessa soma na divisão por 3.' },
          g: 'O terceiro termo é o resto da soma dos dois primeiros na divisão por 3.',
          n: '1 + 2 dá 3. Quanto sobra quando você divide 3 por 3?',
          c: '3 ÷ 3 dá 1 e sobra 0.',
        },
        {
          p: 'De quantos em quantos termos a sequência se repete?',
          r: 8,
          v: {
            9: 'O 1 seguido de 2 volta nas posições 9 e 10. Ele estava nas posições 1 e 2.',
            10: 'O 1 seguido de 2 volta nas posições 9 e 10. Ele estava nas posições 1 e 2.',
          },
          g: 'Um termo igual não basta. É preciso voltar o par 1 e 2, nessa ordem.',
          n: 'Os termos são 1, 2, 0, 2, 2, 1, 0, 1 e depois 1, 2 de novo. Quantos vieram antes de o par voltar?',
          c: 'Depois de 8 termos, o par 1 e 2 volta. Como cada termo só depende dos dois anteriores, tudo se repete.',
        },
      ]
    case 'quadrados-magicos':
      return [
        {
          p: 'Quanto soma cada linha?',
          r: 15,
          v: { 45: '45 é a soma dos nove números. São três linhas.' },
          g: 'As três linhas têm a mesma soma e usam os números de 1 a 9.',
          n: 'De 1 a 9 a soma é 45. Reparta entre as 3 linhas.',
          c: '45 ÷ 3 = 15.',
        },
        {
          p: 'Quanto somam, juntas, as quatro linhas que passam pelo centro?',
          r: 60,
          v: {
            45: '45 conta cada número uma vez. Aqui o centro entra em todas as quatro linhas.',
            15: '15 é a soma de uma linha só.',
          },
          g: 'São a linha do meio, a coluna do meio e as duas diagonais. Cada uma soma 15.',
          n: 'Faça 4 × 15.',
          c: '60 − 45 = 15. Esses 15 são o centro contado 3 vezes a mais.',
        },
      ]
    case 'equacao':
      return [
        {
          p: `Que outro número, ao quadrado, também dá ${a}?`,
          r: -b,
          v: { [b]: `O ${b} é o que a pessoa já achou. Falta outro.` },
          g: `Procure outro número que, multiplicado por ele mesmo, dá ${a}.`,
          n: 'Multiplique dois números negativos iguais. Que sinal tem o resultado?',
          c: `(−${b}) × (−${b}) = ${a}.`,
        },
        {
          p: 'Se x for um comprimento, quantas dessas respostas servem?',
          r: 1,
          v: {
            2: `−${b} não serve como comprimento.`,
            0: `Um comprimento de ${b} existe.`,
          },
          g: `As respostas são ${b} e −${b}. Um comprimento é sempre positivo.`,
          n: `Qual das duas pode ser a medida de um lado: ${b} ou −${b}?`,
          c: `Só o ${b} serve.`,
        },
      ]
    case 'sistemas':
      return [
        {
          p: 'Se x + y = 4, quanto dá 2x + 2y?',
          r: 8,
          v: { 4: '4 é x + y. Aqui tudo dobrou.', 6: 'Dobrar não é somar 2.' },
          g: '2x + 2y é o dobro de x + y.',
          n: 'Dobre o 4.',
          c: '2 × 4 = 8.',
        },
        {
          p: 'Quantas soluções tem o sistema com 2x + 2y = 8?',
          o: ['Nenhuma', 'Uma', 'Infinitas'],
          r: 'Infinitas',
          v: {
            Uma: 'x = 1 e y = 3 serve. x = 2 e y = 2 também serve.',
            Nenhuma: 'x = 1 e y = 3 serve nas duas equações.',
          },
          d: 'Procure pares que somam 4 e teste cada um em 2x + 2y = 8.',
          n: 'A segunda equação é o dobro da primeira. Ela traz alguma condição nova?',
          c: 'Todo par que soma 4 serve nas duas.',
        },
        {
          p: 'E o sistema com 2x + 2y = 9?',
          o: ['Nenhuma', 'Uma', 'Infinitas'],
          r: 'Nenhuma',
          v: {
            Uma: 'Se x + y é 4, então 2x + 2y é 8. Aqui a conta teria que dar 9.',
            Infinitas: 'Se x + y é 4, então 2x + 2y é 8. Aqui a conta teria que dar 9.',
          },
          d: 'No item a, você viu quanto dá 2x + 2y quando x + y = 4. Compare com 9.',
          n: '2x + 2y pode ser 8 e 9 ao mesmo tempo?',
          c: 'O dobro de 4 nunca é 9.',
        },
      ]
    case 'potencias': {
      const r = Math.floor(Math.sqrt(a + b))
      return [
        {
          p: `${c} × ${c} dá o mesmo que ${a} + ${b}?`,
          o: simNao,
          r: 'Não',
          v: { Sim: `${c} × ${c} dá ${c * c}. E ${a} + ${b} dá ${a + b}.` },
          d: `Se ${c} for a raiz de ${a} + ${b}, então ${c} × ${c} tem que dar essa soma.`,
          n: `Faça as duas contas: ${c} × ${c} e ${a} + ${b}.`,
          c: `${c} × ${c} = ${c * c}, e ${a} + ${b} = ${a + b}.`,
        },
        {
          p: `A raiz de ${a + b} fica entre dois números inteiros seguidos. Qual é o menor deles?`,
          r,
          v: {
            [r + 1]:
              `${r + 1} × ${r + 1} dá ${(r + 1) ** 2}, que já passa de ${a + b}. Esse é o maior dos dois.`,
            [c]: `${c} × ${c} dá ${c * c}, que passa de ${a + b}.`,
          },
          g: `Procure um número que, ao quadrado, chega perto de ${a + b} sem passar.`,
          n: `Calcule ${r - 1} × ${r - 1}, ${r} × ${r} e ${r + 1} × ${r + 1}. Qual é o último que não passa de ${a + b}?`,
          c: `${r} × ${r} = ${r * r} e ${r + 1} × ${r + 1} = ${(r + 1) ** 2}. A raiz de ${a + b} é menor que ${c}.`,
        },
      ]
    }
    case 'radicais':
      return [
        {
          p: 'Com x = −3, quanto dá a raiz quadrada de x²?',
          r: 3,
          v: {
            '-3': 'A raiz quadrada é sempre zero ou positiva.',
            9: '9 é o quadrado de −3. Falta tirar a raiz.',
          },
          g: 'Primeiro calcule (−3) × (−3). Depois tire a raiz.',
          n: '(−3) × (−3) = 9. Qual é a raiz quadrada de 9?',
          c: 'A raiz de 9 é 3, e x era −3.',
        },
        {
          p: 'A igualdade vale para todo número real?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Com x = −3, a raiz deu 3. Os dois números são diferentes.' },
          d: 'Para valer sempre, a igualdade precisa valer também com números negativos.',
          n: 'Olhe o item a. O resultado da raiz foi igual ao x?',
          c: 'O certo é: a raiz de x² é o valor de x sem o sinal, que se escreve |x|.',
        },
      ]
    case 'funcao':
      return [
        {
          p: 'Qual é o menor valor da expressão?',
          r: b,
          v: {
            0: `Zero é o menor valor do quadrado. Ainda falta somar ${b}.`,
            [a]: `${a} é o valor de x. A pergunta é sobre o resultado da expressão.`,
          },
          g: `O quadrado nunca fica abaixo de zero. Depois dele ainda entra o ${b}.`,
          n: `Qual é o menor valor que (x − ${a})² pode ter? Some ${b}.`,
          c: `0 + ${b} = ${b}.`,
        },
        {
          p: 'Para qual x isso acontece?',
          r: a,
          v: {
            [-a]: `Com x = −${a}, a conta x − ${a} dá −${2 * a}, e não zero.`,
            0: `Com x = 0, a conta x − ${a} dá −${a}, e o quadrado vale ${a * a}.`,
            [b]: `${b} é o menor valor. A pergunta agora é sobre x.`,
          },
          g: `O quadrado precisa valer zero.`,
          n: `Que número deixa x − ${a} igual a zero?`,
          c: `${a} − ${a} = 0.`,
        },
      ]
    case 'funcional':
      return [
        {
          p: 'Quanto vale f(1/2)?',
          r: 1.5,
          v: {
            3: '3 é f(1). Duas parcelas de f(1/2) juntas é que dão 3.',
            6: '6 é f(2). Meio é menor que 1.',
          },
          g: '1/2 + 1/2 = 1. Então f(1/2) + f(1/2) = f(1).',
          n: 'Duas parcelas iguais somam 3. Quanto vale cada uma?',
          c: '3 ÷ 2 = 1,5, o mesmo que 3/2.',
        },
        {
          p: 'Quanto vale f(−2)?',
          r: -6,
          v: {
            6: '6 é f(2). E f(−2) + f(2) precisa dar f(0), que é zero.',
            '-2': '−2 é a entrada. A pergunta é sobre a saída.',
          },
          g: 'f(−2) + f(2) = f(0) = 0.',
          n: 'f(2) = 3 + 3. Que número somado a ele dá zero?',
          c: 'O mesmo raciocínio dá f(p/q) = 3 × p/q.',
        },
      ]
    case 'polinomio': {
      const x1 = range(a).find((k) => k > 0 && k * (a - k) === b),
        x2 = a - x1,
        teste = (x) => x * x - a * x + b,
        erros = (certo, outro, texto) => ({
          ...Object.fromEntries(
            range(2 * a + 1)
              .map((k) => k - a)
              .filter((k) => k !== certo && k !== outro)
              .map((k) => [
                k,
                `Com x = ${k < 0 ? '−' + -k : k}, P(x) dá ${teste(k) < 0 ? '−' + -teste(k) : teste(k)}. Numa raiz, o resultado é zero.`,
              ]),
          ),
          [outro]: texto,
        })
      return [
        {
          p: 'Qual é a menor raiz?',
          r: x1,
          v: erros(x1, x2, `${x2} é uma raiz, mas é a maior das duas.`),
          g: 'A raiz é o x que deixa P(x) igual a zero.',
          n: `Teste pares de números que somam ${a}, começando por 1 e ${a - 1}. Em qual deles a multiplicação dá ${b}?`,
          c: `${x1} × ${x1} − ${a} × ${x1} + ${b} = 0.`,
        },
        {
          p: 'Qual é a maior raiz?',
          r: x2,
          v: erros(x2, x1, `${x1} é a menor das duas.`),
          g: `As duas raízes somam ${a}.`,
          n: `Uma raiz é ${x1}. Quanto falta para ${a}?`,
          c: `${x1} + ${x2} = ${a} e ${x1} × ${x2} = ${b}. Então P(x) = (x − ${x1})(x − ${x2}).`,
        },
      ]
    }
    case 'paridade':
      return [
        {
          p: 'Quantas casas tem o tabuleiro?',
          r: 25,
          v: {
            10: '10 é 5 + 5. São 5 linhas com 5 casas cada.',
            20: '20 é a soma dos quatro lados.',
          },
          g: 'São 5 linhas com 5 casas cada.',
          n: 'Faça 5 × 5.',
          c: '5 × 5 = 25.',
        },
        {
          p: 'Dá para cobrir tudo com dominós?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Cada dominó cobre 2 casas. Com 12 dominós são 24 casas, e com 13 são 26.' },
          d: 'Pense em quantas casas ficam cobertas com 1, 2 e 3 dominós.',
          n: 'Cada dominó cobre 2 casas. Dá para dividir 25 em grupos de 2 sem sobrar?',
          c: '25 é ímpar. Sempre sobra uma casa.',
        },
      ]
    case 'divisibilidade':
      return [
        {
          p: '4 + 5 + 6 é quantas vezes o número do meio?',
          r: 3,
          v: { 15: '15 é a soma. Quantos 5 cabem em 15?', 5: '5 é o número do meio.' },
          g: 'A soma é 15 e o número do meio é 5.',
          n: 'Faça 15 ÷ 5.',
          c: '15 = 3 × 5. O 4 e o 6 juntos valem dois 5.',
        },
        {
          p: 'O produto de três inteiros consecutivos também é sempre divisível por três?',
          o: simNao,
          r: 'Sim',
          v: { Não: 'Em 4 × 5 × 6, o 6 é múltiplo de três. O produto também é.' },
          d: 'Uma multiplicação é divisível por três quando um dos números multiplicados é múltiplo de três.',
          n: 'Entre três números seguidos, quantos são múltiplos de três? Teste 4, 5, 6 e depois 7, 8, 9.',
          c: 'Um dos três é sempre múltiplo de três, e ele está na multiplicação.',
        },
      ]
    case 'inducao':
      return [
        {
          p: 'Pela fórmula, quanto dá 1 + 2 + 3 + 4 + 5 + 6?',
          r: 21,
          v: {
            42: '42 é 6 × 7. Falta dividir por 2.',
            15: '15 é a soma até 5. Falta o 6.',
            18: '18 é 6 × 6 ÷ 2. Na fórmula entram o 6 e o 7.',
          },
          g: 'Na fórmula, n é o último número da soma. Aqui n vale 6.',
          n: 'Faça 6 × 7 ÷ 2.',
          c: '6 × 7 ÷ 2 = 21.',
        },
        {
          p: 'Some o próximo número. Quanto dá a soma até 7?',
          r: 28,
          v: {
            27: 'O próximo número é 7, e não 6.',
            56: '56 é 7 × 8. Falta dividir por 2.',
          },
          g: 'A soma até 6 é 21. O próximo número é 7.',
          n: 'Faça 21 + 7.',
          c: 'A fórmula com 7 também dá 28: 7 × 8 ÷ 2.',
        },
      ]
    case 'area':
      return [
        {
          p: 'Quantas cópias do triângulo formam um paralelogramo com a mesma base e a mesma altura?',
          r: 2,
          v: {
            1: 'Uma cópia só ainda é o triângulo.',
            4: 'Com 4 cópias a figura fica maior. Use só o necessário.',
          },
          g: 'Junte cópias iguais do triângulo até formar uma figura de quatro lados.',
          n: 'Gire uma cópia meia volta e encoste no triângulo. Quantas peças há agora?',
          c: 'O paralelogramo tem a mesma área do retângulo.',
        },
        {
          p: 'A área do triângulo é que parte da área do retângulo?',
          o: ['A metade', 'Um terço', 'Um quarto'],
          r: 'A metade',
          v: {
            'Um terço': 'São 2 triângulos iguais para completar a mesma área, e não 3.',
            'Um quarto': 'São 2 triângulos iguais para completar a mesma área, e não 4.',
          },
          d: 'Use o item a: quantos triângulos iguais formam a figura de quatro lados?',
          n: 'Dois triângulos iguais têm a área do retângulo. E um só?',
          c: 'Por isso a conta é base × altura ÷ 2.',
        },
      ]
    case 'proporcao':
      return [
        {
          p: 'Um retângulo de 3 por 2 tem os lados dobrados. Qual é a nova área?',
          r: 24,
          v: {
            12: '12 é o dobro de 6. Os dois lados dobraram: agora são 6 e 4.',
            6: '6 é a área de antes.',
            20: '20 é a soma dos quatro lados. A área é largura × altura.',
          },
          g: 'Os novos lados são o dobro de 3 e o dobro de 2.',
          n: 'Os novos lados são 6 e 4. Faça 6 × 4.',
          c: '6 × 4 = 24.',
        },
        {
          p: 'A área foi multiplicada por quanto?',
          r: 4,
          v: {
            2: 'Com × 2 a área seria 12. Ela é 24.',
            18: '18 é a diferença entre 24 e 6. A pergunta é por quanto o 6 foi multiplicado.',
          },
          g: 'A área era 6 e passou a 24.',
          n: 'Faça 24 ÷ 6.',
          c: 'A largura dobra e a altura também: 2 × 2 = 4.',
        },
      ]
    case 'semelhanca':
      return [
        {
          p: 'Os lados do triângulo menor são que parte dos lados do maior?',
          o: ['A metade', 'Um terço', 'Um quarto'],
          r: 'A metade',
          v: {
            'Um terço': 'O segmento une pontos do meio. Ele corta cada lado em 2 partes iguais.',
            'Um quarto': 'Um quarto é a comparação das áreas. A pergunta é sobre os lados.',
          },
          d: 'O segmento liga os pontos do meio de dois lados. Compare um lado do menor com o lado inteiro.',
          n: 'O ponto do meio divide um lado em quantas partes iguais?',
          c: 'Cada lado do menor é metade do lado do maior.',
        },
        {
          p: 'Quantos triângulos iguais ao menor formam o maior?',
          r: 4,
          v: {
            2: 'A metade vale para os lados. Na área, a base e a altura caem pela metade.',
            3: 'Falta o do centro, que fica de cabeça para baixo.',
          },
          g: 'Ligue os três pontos do meio dos lados e conte todos os triângulos pequenos.',
          n: 'Toque em “Dividir em partes” e conte. Olhe também o do centro.',
          c: 'O menor ocupa 1 das 4 partes: um quarto da área.',
        },
      ]
    case 'poligonos':
      return [
        {
          p: 'Cinco ângulos somam 610°. Quanto mede o sexto, em graus?',
          r: 110,
          v: { 120: 'Com 120°, a soma seria 730°. Ela precisa ser 720°.' },
          g: 'Os seis ângulos juntos somam 720°.',
          n: 'Faça 720 − 610.',
          c: '720 − 610 = 110. Esse ângulo não mede 120°.',
        },
        {
          p: 'A soma de 720° garante que cada ângulo mede 120°?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'No item a, um ângulo mediu 110° e a soma continuou 720°.' },
          d: 'Veja se os seis ângulos podem ser diferentes e ainda somar 720°.',
          n: 'Olhe o item a. O sexto ângulo mediu 120°?',
          c: 'Só dá para garantir quando os seis ângulos são iguais.',
        },
      ]
    case 'angulos':
      return [
        {
          p: 'Um ângulo de dentro mede 60°. Quanto mede o de fora, ao lado dele?',
          r: 120,
          v: {
            60: '60° é o de dentro. Os dois juntos formam uma linha reta.',
            300: '300° completa uma volta. Os dois formam meia volta, 180°.',
          },
          g: 'O de dentro e o de fora, juntos, formam uma linha reta: 180°.',
          n: 'Faça 180 − 60.',
          c: '180 − 60 = 120.',
        },
        {
          p: 'Quanto somam os outros dois ângulos de dentro?',
          r: 120,
          v: {
            180: '180° é a soma dos três de dentro. Tire o de 60°.',
            60: '60° seria só um deles.',
          },
          g: 'Os três ângulos de dentro somam 180°, e um deles mede 60°.',
          n: 'Tire 60 dos 180 graus.',
          c: 'É a mesma medida do ângulo de fora. Nas duas contas você tirou 60 de 180.',
        },
      ]
    case 'trigonometria':
      return [
        {
          p: 'Qual é a maior área possível?',
          r: 17.5,
          v: {
            35: '35 é 5 × 7, a área do retângulo. O triângulo tem a metade.',
            12: '12 é 5 + 7. A área pede multiplicação.',
          },
          g: 'A área é base × altura ÷ 2. Com base 7, a altura não passa de 5.',
          n: 'Faça 7 × 5 ÷ 2.',
          c: '7 × 5 ÷ 2 = 17,5.',
        },
        {
          p: 'Qual é o ângulo entre os dois lados nesse caso, em graus?',
          r: 90,
          v: {
            45: 'Com 45°, o lado de 5 fica inclinado e a altura é menor que 5.',
            60: 'Com 60°, o lado de 5 fica inclinado e a altura é menor que 5.',
            180: 'Com 180°, os lados ficam na mesma linha e não há triângulo.',
          },
          g: 'A altura é maior quando o lado de 5 fica em pé, reto sobre a base.',
          n: 'Que ângulo um lado em pé forma com a base deitada?',
          c: 'Com 90°, a altura é o lado de 5 inteiro.',
        },
      ]
    case 'coordenadas':
      return [
        {
          p: 'Qual é o x do ponto médio de AC?',
          r: 2,
          v: { 4: '4 é o x de C. Procure o meio entre 0 e 4.' },
          g: 'O x de A é 0 e o x de C é 4.',
          n: 'Some 0 e 4 e divida por 2.',
          c: 'O meio entre 0 e 4 é 2.',
        },
        {
          p: 'E qual é o y dele?',
          r: 1.5,
          v: {
            3: '3 é o y de C. Procure o meio entre 0 e 3.',
            2: '2 é o x do ponto. Agora use o 0 e o 3.',
          },
          g: 'O y de A é 0 e o y de C é 3.',
          n: 'Some 0 e 3 e divida por 2.',
          c: 'O ponto médio é (2; 1,5).',
        },
        {
          p: 'Qual é a distância dele até A?',
          r: 2.5,
          v: {
            3.5: '3,5 é 2 + 1,5. A linha reta é mais curta que os dois pedaços.',
            5: '5 é a distância inteira, de A até C.',
            6.25: '6,25 é a soma dos quadrados. Falta tirar a raiz.',
          },
          g: 'De A até ele são 2 para o lado e 1,5 para cima.',
          n: 'Faça 2 × 2 + 1,5 × 1,5 e tire a raiz quadrada.',
          c: '4 + 2,25 = 6,25, e a raiz é 2,5. Até B e até C também dá 2,5.',
        },
      ]
    case 'pitagoras':
      return [
        {
          p: 'Quanto dá 6² + 8²?',
          r: 100,
          v: {
            196: '196 é 14 × 14. Faça os quadrados antes de somar.',
            28: '28 é 12 + 16. O quadrado de 6 é 6 × 6.',
            14: '14 é 6 + 8. Faltam os quadrados.',
          },
          g: 'Calcule 6 × 6 e 8 × 8. Depois some.',
          n: '6 × 6 = 36 e 8 × 8 = 64. Some os dois.',
          c: '36 + 64 = 100.',
        },
        {
          p: 'Quanto dá 10²?',
          r: 100,
          v: { 20: '20 é 10 × 2. O quadrado de 10 é 10 × 10.' },
          g: 'O quadrado de 10 é 10 vezes ele mesmo.',
          n: 'Faça 10 × 10.',
          c: 'As duas contas dão 100. Só um triângulo com ângulo reto tem essa igualdade.',
        },
      ]
    case 'analitica3d':
      return [
        {
          p: 'Qual é o z de todos os pontos dessa reta?',
          r: 0,
          v: {
            1: '1 é quanto x e y crescem. O z cresce 0.',
            2: '2 é o z do plano. A pergunta é sobre a reta.',
          },
          g: 'O z começa em 0 e soma t × 0.',
          n: 'Quanto é 0 + t × 0, para qualquer t?',
          c: '0 + t × 0 = 0, para qualquer t.',
        },
        {
          p: 'A reta encontra o plano z = 2?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'No plano, z vale 2. Na reta, z vale 0 em todos os pontos.' },
          d: 'Para estar no plano z = 2, o ponto precisa ter z igual a 2.',
          n: 'Algum ponto da reta tem z igual a 2?',
          c: 'O z da reta nunca chega a 2.',
        },
        {
          p: 'E o plano z = 0? Onde a reta encontra esse plano?',
          o: ['Em nenhum ponto', 'Em um ponto só', 'Em todos os pontos da reta'],
          r: 'Em todos os pontos da reta',
          v: {
            'Em nenhum ponto': 'Todo ponto da reta tem z = 0, igual ao plano.',
            'Em um ponto só': 'Mude o t: x e y mudam, mas z continua 0.',
          },
          d: 'Para estar no plano z = 0, o ponto precisa ter z igual a 0. Olhe o item a.',
          n: 'Quais pontos da reta têm z igual a 0?',
          c: 'A reta inteira está dentro desse plano.',
        },
      ]
    case 'circulo':
      return [
        {
          p: 'O raio dobra. O comprimento da volta é multiplicado por quanto?',
          r: 2,
          v: { 4: '4 é o que acontece com a área. O comprimento usa o raio uma vez só.' },
          g: 'O comprimento é 2 × π × raio. O raio aparece uma vez.',
          n: 'Troque o raio por 2 vezes o raio. Quantas vezes o 2 novo entra na conta?',
          c: 'O raio aparece uma vez na conta do comprimento.',
        },
        {
          p: 'E a área é multiplicada por quanto?',
          r: 4,
          v: {
            2: 'Na área o raio entra duas vezes: raio × raio.',
            8: 'O raio entra duas vezes na área, e não três.',
          },
          g: 'A área é π × raio × raio. O raio aparece duas vezes.',
          n: 'Faça 2 × 2.',
          c: 'O raio aparece duas vezes: 2 × 2 = 4.',
        },
      ]
    case 'espacial':
      return [
        {
          p: 'Com o raio dobrado, a área da base é multiplicada por quanto?',
          r: 4,
          v: { 2: 'Na área do círculo, o raio entra duas vezes: raio × raio.' },
          g: 'A base é um círculo: π × raio × raio.',
          n: 'Faça 2 × 2.',
          c: '2 × 2 = 4.',
        },
        {
          p: 'E o volume, com metade da altura, é multiplicado por quanto?',
          r: 2,
          v: {
            4: '4 é só a mudança da base. A altura caiu pela metade.',
            1: 'A base ficou 4 vezes maior. A metade da altura não anula isso.',
            8: 'A altura caiu pela metade. Ela não dobrou.',
          },
          g: 'A base ficou 4 vezes maior e a altura ficou a metade.',
          n: 'Pegue a metade de 4.',
          c: '4 ÷ 2 = 2. O volume dobra.',
        },
      ]
    case 'transformacoes': {
      const o = ['Para cima', 'Para baixo', 'Para a esquerda', 'Para a direita']
      return [
        {
          p: 'A seta aponta para a direita. Gire 90° no sentido do relógio e depois espelhe, trocando esquerda e direita. Para onde ela aponta?',
          o,
          r: 'Para baixo',
          v: {
            'Para cima':
              'No sentido do relógio, da direita a ponta vai para baixo. O espelho não troca cima e baixo.',
            'Para a esquerda': 'Isso é só espelhar, sem girar.',
            'Para a direita': 'Essa é a seta antes do giro.',
          },
          d: 'Faça uma mudança de cada vez. Primeiro o giro: para onde a ponta vai?',
          n: 'Depois do giro a seta aponta para baixo. Esse espelho troca só esquerda e direita. Ele muda a ponta?',
          c: 'O giro leva a ponta para baixo, e o espelho não muda isso.',
        },
        {
          p: 'A mesma seta, na outra ordem: espelhe primeiro e depois gire. Para onde ela aponta?',
          o,
          r: 'Para cima',
          v: {
            'Para baixo': 'Essa é a resposta do item a. Agora o espelho vem primeiro.',
            'Para a esquerda': 'Isso é só espelhar. Falta girar.',
            'Para a direita': 'O espelho já mudou a ponta para a esquerda. Falta girar.',
          },
          d: 'Volte a seta para a direita. Agora o espelho vem primeiro: para onde a ponta vai?',
          n: 'Depois do espelho a seta aponta para a esquerda. No sentido do relógio, da esquerda a ponta vai para onde?',
          c: 'Da esquerda, o giro leva a ponta para cima. A ordem mudou o resultado.',
        },
      ]
    }
    case 'cubos':
      return [
        {
          p: 'As duas vistas obrigam a ter oito cubos?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Tire os dois cubos de uma pilha só. As duas vistas continuam 2 e 2.' },
          d: 'Comece com quatro pilhas de altura 2. Esvazie uma e olhe as duas vistas de novo.',
          n: 'Cada vista mostra só a pilha mais alta de cada lado. Uma pilha menor pode ficar escondida atrás?',
          c: 'A vista só mostra a pilha mais alta de cada lado.',
        },
        {
          p: 'Qual é o menor número de cubos que dá as mesmas vistas?',
          r: 4,
          v: {
            2: 'Com 2 cubos não dá para ter duas pilhas de altura 2.',
            3: 'Com 3 cubos não dá para ter duas pilhas de altura 2.',
            5: '5 funciona, mas dá para usar menos.',
            6: '6 funciona, mas dá para usar menos.',
            7: '7 funciona, mas dá para usar menos.',
            8: '8 funciona, mas dá para usar menos.',
          },
          g: 'Nas duas vistas, os dois lados precisam mostrar altura 2.',
          n: 'Deixe duas pilhas de altura 2 em cantos opostos e esvazie as outras. Quantos cubos são?',
          c: 'Duas pilhas de altura 2, em cantos opostos: 2 + 2 = 4.',
        },
      ]
    default:
      return [
        {
          p: 'Duas construções diferentes podem ter a mesma vista de frente?',
          o: simNao,
          r: 'Sim',
          v: { Não: 'Acrescente uma fileira atrás. Olhando de frente, ela fica escondida.' },
          d: 'De frente, você vê a largura e a altura. Você vê quantas fileiras existem atrás?',
          n: 'Mude o número de fileiras no painel e olhe de frente. A vista mudou?',
          c: 'As fileiras de trás ficam escondidas na vista de frente.',
        },
        {
          p: 'Qual informação mostraria a diferença entre elas?',
          o: ['Outra foto de frente', 'A vista de cima ou de lado', 'A cor dos cubos'],
          r: 'A vista de cima ou de lado',
          v: {
            'Outra foto de frente': 'De frente as duas continuam iguais.',
            'A cor dos cubos': 'A cor não diz quantas fileiras existem.',
          },
          d: 'As construções mudam no número de fileiras. Procure uma informação que mostre isso.',
          n: 'De onde dá para ver quantas fileiras há, uma atrás da outra?',
          c: 'De cima ou de lado dá para contar as fileiras.',
        },
      ]
  }
}
// A segunda dica é o próximo passo da conta que está na tela, com os números dela.
// O texto do exemplo resolvido (walkR) fala de outro problema e não serve de dica.
function segundaDica() {
  const [a, b, c, d, e, f] = digitsI()
  switch (D.t) {
    case 'decimal':
      return `Escreva os números que começam com ${b}. Depois escreva os que começam com ${c}. Em cada começo, os outros dois algarismos podem trocar de lugar.`
    case 'igualdade':
      return `Chame a menor de x. A maior tem 3x. Depois da troca, uma fica com 3x − ${a} e a outra com x + ${a}. Quando as duas são iguais?`
    case 'invariante':
      return 'Some os dois números no começo e no alvo. A troca muda essa soma?'
    case 'trocas-posicionais':
      return 'Uma centena tem 100 unidades. Dez dezenas têm quantas unidades? Compare as duas.'
    case 'multiplicar-decompor':
      return 'São 14 grupos de 26. Separe 10 grupos e depois os outros 4. Ficou algum grupo de fora?'
    case 'divisao-euclidiana':
      return '176 veículos levam 176 × 7 pessoas. Compare com 1234. Quem ficou de fora também precisa viajar.'
    case 'operacoes':
      return `O resto é ${b} e cada grupo tem ${a}. Dá para formar mais um grupo? O que muda no quociente?`
    case 'fila':
      return 'Essa pessoa foi contada nas duas posições. Quantas vezes ela deve contar no total?'
    case 'relogio':
      return `O primeiro toque acontece no segundo 0. O próximo acontece no segundo ${b}. Avance ${b} segundos por vez até o último dos ${a} toques.`
    case 'calendario':
      return 'As datas são 28, 29 e 30 de abril e 1º, 2 e 3 de maio. Conte as datas. Depois conte as passagens de uma para a outra.'
    case 'regua':
      return '12 peças de 10 cm medem quantos centímetros? E 8 peças de 15 cm?'
    case 'medidas-unidades':
      return '12 blocos pequenos medem o mesmo que 6 grandes. Quantos pequenos cabem em 1 grande?'
    case 'mdc':
      return `Liste os divisores de ${a} e os de ${b}. Qual é o maior que aparece nas duas listas?`
    case 'algoritmos':
      return 'Teste com a = 45 e b = 18. Liste os divisores comuns dos dois. Depois faça o mesmo com 18 e o resto da divisão.'
    case 'fracoes':
      return `Para A, divida ${a} por 2 e tire um terço do que ficou. Para B, tire um terço de ${a} e depois metade do que ficou.`
    case 'porcentagem':
      return 'Escolha um número para começar e aumente 20%. A queda de 20% é tirada desse valor novo, que é maior.'
    case 'perimetro':
      return `O retângulo de duas linhas mede 2 por ${a / 2}. A fila mede 1 por ${a}. Some os quatro lados de cada um.`
    case 'extremos':
      return 'Procure todos os pares de números inteiros que, multiplicados, dão 12. Calcule o perímetro de cada par antes de decidir.'
    case 'dados':
      return `Some ${a} + ${b} + ${c} + ${d} e divida por 4. Para a mediana, use as duas medidas do meio: ${b} e ${c}.`
    case 'conjuntos':
      return `Some ${b} e ${c}. Tire as ${d} pessoas que entraram duas vezes. Depois compare com as ${a} do grupo.`
    case 'contagem':
      return `A primeira letra tem ${a} opções. A segunda tem uma a menos. Depois junte cada código com o seu inverso, como AB e BA.`
    case 'repeticao-combinatoria':
      return 'Pôr as peças na ordem A, A, B, C ou na ordem C, B, A, A deixa as caixas iguais. Na contagem, as duas ordens valem como uma só.'
    case 'gavetas':
      return `Ponha ${a - 1} peças em cada uma das ${b} caixas. Nenhuma chegou a ${a}. O que acontece com mais uma peça?`
    case 'combinatoria':
      return `Conte todos os grupos de três: ${a} × ${a - 1} × ${a - 2} ÷ 6. Depois tire os grupos em que as duas pessoas estão juntas.`
    case 'logica':
      return 'Pense em quatro cartões triangulares: três com listras e um liso. A frase com “todo” falhou. A frase com “nenhum” vale?'
    case 'probabilidade':
      return 'Liste os pares que somam 2. Depois liste os que somam 7: comece com 1 e 6, passe para 2 e 5 e siga até o primeiro dado dar 6.'
    case 'condicional':
      return 'Quais faces são pares e também múltiplas de três? Se existe alguma, os dois eventos podem acontecer juntos.'
    case 'caminhos':
      return `Conte os caminhos de (0, 0) até (${e}, ${f}). Depois conte os que vão de (${e}, ${f}) até (${c}, ${d}). Cada começo combina com cada final.`
    case 'ciclo':
      return `O mesmo símbolo volta depois de um bloco inteiro, que tem 3 posições. Quais números da lista ficam a 3, 6 ou 9 posições da ${a}?`
    case 'recorrencia':
      return 'Some os dois últimos termos e fique com o resto da divisão por 3. Siga até aparecer de novo o 1 seguido do 2.'
    case 'quadrados-magicos':
      return 'Some a linha do meio, a coluna do meio e as duas diagonais. Quantas vezes o número do centro entra nessa soma?'
    case 'equacao':
      return `Um número negativo vezes ele mesmo dá um resultado positivo. Existe outro número que ao quadrado dá ${a}? Ele serve como comprimento?`
    case 'sistemas':
      return 'Dobre x + y = 4 dos dois lados. Compare o que aparece com 2x + 2y = 8 e depois com 2x + 2y = 9.'
    case 'potencias':
      return `Some ${a} + ${b}. Depois faça ${c} × ${c}. Os dois resultados são iguais?`
    case 'radicais':
      return 'Teste x = 3 e depois x = −3. A raiz de x² devolve o próprio x nos dois casos?'
    case 'funcao':
      return `Um quadrado nunca fica abaixo de zero. Qual x deixa (x − ${a})² igual a zero? Some ${b} a esse zero.`
    case 'funcional':
      return 'Some f(1/2) com f(1/2): dá f(1), que vale 3. Faça o mesmo com q parcelas iguais a f(1/q).'
    case 'polinomio':
      return `Procure dois números que multiplicados dão ${b} e somados dão ${a}.`
    case 'paridade':
      return 'Cada dominó cobre uma casa de cada cor. Conte as casas de cada cor no tabuleiro 5 × 5. As quantidades são iguais?'
    case 'divisibilidade':
      return 'Teste com 4, 5 e 6. Compare a soma com 3 × 5. Depois procure o múltiplo de três entre os três números.'
    case 'inducao':
      return 'Confira o começo: com n = 1, a conta 1 × 2 ÷ 2 dá 1. Depois some k + 1 ao total até k e junte as duas parcelas.'
    case 'area':
      return 'Gire uma cópia do triângulo meia volta e encoste as duas. Que figura aparece? Quantos triângulos ela tem?'
    case 'proporcao':
      return 'Dobre os lados de um retângulo de 3 por 2. Quantos retângulos de 3 por 2 cabem no novo?'
    case 'semelhanca':
      return 'Marque também o ponto do meio do terceiro lado e ligue os três pontos. Em quantos triângulos iguais o maior ficou dividido?'
    case 'poligonos':
      return 'Diminua um ângulo em 10° e aumente outro em 10°. A soma muda? Os ângulos continuam iguais?'
    case 'angulos':
      return 'O ângulo de fora e o vizinho de dentro somam 180°. Os três de dentro também somam 180°. O que as duas somas têm em comum?'
    case 'trigonometria':
      return 'Use o lado de 7 como base. A altura muda com a abertura. Qual é a maior altura que o lado de 5 alcança?'
    case 'coordenadas':
      return 'Ache o meio entre 0 e 4 e o meio entre 0 e 3. Depois meça a distância desse ponto até A, até B e até C.'
    case 'pitagoras':
      return 'Faça 6 × 6 + 8 × 8. Depois faça 10 × 10. Os dois resultados são iguais?'
    case 'analitica3d':
      return 'Veja o terceiro número dos pontos com t = 0, t = 1 e t = 2. Ele muda? Compare com 2 e com 0.'
    case 'circulo':
      return 'Troque r por 2r nas duas contas: 2 × π × r e π × r × r. Quantas vezes o 2 novo aparece em cada uma?'
    case 'espacial':
      return 'O raio entra duas vezes na área da base. A altura entra uma vez só no volume. Faça as duas mudanças juntas.'
    case 'transformacoes':
      return 'Comece com uma seta para a direita. Gire e depois espelhe. Volte ao começo, espelhe e depois gire. Compare as pontas.'
    case 'cubos':
      return 'Comece com quatro pilhas de altura 2. Tire os cubos de uma pilha por vez. Quando a vista de frente ou a de lado muda?'
    default:
      return D.j
        ? 'Mantenha a largura e a altura e mude apenas a quantidade de fileiras.'
        : 'Junte primeiro 6 + 4. Some depois 3, 2, 2 e 1.'
  }
}
function guidance() {
  const item = !review && itemAtual()
  if (item) return [item.d || item.g, item.n]
  if (D.n) return D.n.d
  if (D.kind === 'pieces') return [fitAdviceA(), tip]
  return [D.t === 'oficina-pecas' && D.j ? tip : walkR[D.t][4], segundaDica()]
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
const digitsI = () => D.n?.v || D.q.match(/\d+/g)?.map(Number) || []
function modelValue() {
  if (D.n?.p) return valorDoQuadro()
  return S.touched ? proposed : null
}
function demonstration() {
  return D.kind === 'numeric'
}
function desk() {
  if (D.n?.p) return quadro()
  return D.t === 'oficina-pecas' ? workshop(D.j) : interactiveI(false)
}
function solutionPanel() {
  proposed = null
  const solution = win && !showDraft && demonstration()
  get('board').classList.toggle('solvedR', solution)
  if (!solution) return desk()
  if (D.n?.p) {
    const meu = S
    S = quadroResolvido()
    const h = quadro()
    S = meu
    return h.replace(D.n.p[1], 'Uma forma de resolver')
  }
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
      ([l, n, texto], j) =>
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
        (texto ?? fmt(n)) +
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
        '26 × ' + x + ' + 26 × ' + (14 - x) + ' = ' + mostraItem(1, 26 * x + ' + ' + (14 - x) * 26),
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
        lineA(a, v, (k) => (k < a - 1 ? k * b : mostraItem(1, k * b)) + ' s'),
        'Toque ' +
          (v + 1) +
          ' de ' +
          a +
          ' · ' +
          (v < a - 1 ? v : mostraItem(0, v)) +
          ' intervalos de ' +
          b +
          ' s',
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
        is
          ? mostraItem(0, total * m) + ' e ' + mostraItem(1, n * r) + ' centímetros'
          : total * m + ' e ' + n * r + ' unidades pequenas',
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
          ['Pessoa A', l[v], v === 2 ? mostraItem(0, fmt(l[v])) : undefined],
          ['Pessoa B', r[v], v === 2 ? mostraItem(1, fmt(r[v])) : undefined],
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
        l +
          ' × ' +
          h +
          ' · Contorno de ' +
          (t === 'perimetro' ? mostraItem(v ? 0 : 1, 2 * (l + h)) : 2 * (l + h)) +
          ' unidades',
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
          pair(
            'Média',
            fmt(r) + ' → ' + (x === d ? mostraItem(0, fmt(m)) : fmt(m)),
            'Mediana',
            b + ' → ' + mostraItem(1, fmt((b + c) / 2)),
          ),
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
          : 'Nos grupos · ' +
              mostraItem(0, a - out) +
              ' de ' +
              a +
              ' · Fora · ' +
              mostraItem(1, out),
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
          mostraItem(0, m),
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
          btn(
            k + a + ' ' + (k ? mostraItem(1, symbols[(k + a - 1) % 3]) : symbols[(a - 1) % 3]),
            'edit({v:' + (k + a) + '})',
            k + a === n,
          ),
        ),
        (n > a ? mostraItem(1, name[(n - 1) % 3]) : name[(n - 1) % 3]) +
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
        'Soma das linhas · ' +
          (v % 3 ? 15 * (v + 1) : mostraItem(v ? 1 : 0, 15 * (v + 1))) +
          ' · Centro contado ' +
          (v + 1) +
          '×',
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
      const x = V(1)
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
              (v ? mostraItem(0, 4) : 1) +
              ' · Altura × ' +
              fmt(h / 2) +
              ' · Volume × ' +
              (v ? mostraItem(1, fmt((r * r * h) / 2)) : fmt(h / 2))
          : 'Comprimento × ' +
              (v ? mostraItem(0, 2) : 1) +
              ' · Área × ' +
              (v ? mostraItem(1, 4) : 1),
        choose('Raio inicial', 'Dobrar raio') +
          (cyl ? alt('Altura inicial', 'Metade da altura') : ''),
      )
    }
    case 'transformacoes': {
      const x = V(0),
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
function describeA() {
  if (D.n?.p) return ''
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
        m = (S.v ?? 0) / 90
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
  if (!field || openQ()) return
  field.setAttribute('aria-describedby', 'normal')
  if (D.n ? D.n.fr : D.t === 'probabilidade' || D.t === 'condicional') {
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
    (D.n || ['trocas-posicionais', 'poligonos', 'angulos'].includes(D.t))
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
  if (D.n) return ''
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
      return V(0) % 180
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
  if (D.t === 'caminhos' && !D.n && !win && !review) b.insertAdjacentHTML('beforeend', pathsA())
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
  if (!win && !review && openQ() && !itemAtual()) {
    const box = get('written')
    box.setAttribute('aria-label', 'Minha explicação')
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
  if (D.n) return ''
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
