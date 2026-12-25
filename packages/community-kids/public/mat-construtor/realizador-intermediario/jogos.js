// Matemática · Realizador · Intermediário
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
  const input = get('num')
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
      board.querySelector('.cap').innerText + '. ' + (labels || boardText()),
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
    'Matemática · Realizador · Intermediário',
    games[game][0],
    'Aplicação prática · ' + bridges[game][0],
  ]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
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
    'Número formado',
    'Qual o maior número com 0, 7 e 9?',
    '9 × 100 + 7 × 10 + 0 = 970',
    'Compare primeiro as centenas. Empatando, compare as dezenas.',
    'Toque nos algarismos para montar o código. Qual deles ocupa a posição de maior valor?',
  ],
  igualdade: [
    'Valor de cada peça',
    'Duas peças e mais 4 somam 22.',
    '(22 − 4) ÷ 2 = 9',
    'Substitua cada peça por 9 e confira se a soma volta a 22.',
    'Retire a parcela fixa e divida o restante entre as duas peças iguais.',
  ],
  ciclo: [
    'Posição no ciclo',
    'Na sequência A, B, C, qual é a 14ª letra?',
    '14 = 4 × 3 + 2 → B',
    'Quatro blocos inteiros terminam na posição 12. O resto 2 indica a segunda letra.',
    'Conte os blocos completos de três. Se não sobrar nada, a posição fecha o bloco.',
  ],
  fila: [
    'Pessoas entre A e B',
    'Em uma fila de 10, Ana é a 2ª do início e Bia a 3ª do fim.',
    'Bia fica em 10 − 3 + 1 = 8',
    'Entre as posições 2 e 8 há cinco pessoas. As duas extremidades ficam de fora.',
    'Converta a posição de B para a contagem pela esquerda e marque apenas o intervalo interno.',
  ],
  relogio: [
    'Duração em minutos',
    'Uma consulta vai das 9h50 às 11h05.',
    '10 + 60 + 5 = 75 min',
    'Divida o tempo antes e depois das horas cheias.',
    'Avance até a hora cheia e depois até o término. Cada hora tem 60 minutos.',
  ],
  regua: [
    'Diferença em centímetros',
    'Compare uma fita de 7 m e outra de 723 cm.',
    '723 − 7 × 100 = 23 cm',
    'Cada metro equivale a cem centímetros.',
    'Converta a fita em metros para centímetros antes de comparar.',
  ],
  contagem: [
    'Pares permitidos',
    'Há duas fontes e três cores, com um par proibido.',
    '2 × 3 − 1 = 5',
    'Uma linha representa uma fonte, cada coluna representa uma cor.',
    'Cada símbolo combina com todas as molduras. Retire somente o par proibido.',
  ],
  caminhos: [
    'Caminhos distintos',
    'Quantas rotas usam um passo à direita e dois para cima?',
    '→↑↑, ↑→↑, ↑↑→',
    'Escolha a posição do passo à direita. Os demais lugares já estão definidos.',
    'Na malha, some os caminhos que chegam pela esquerda e por baixo.',
  ],
  transformacoes: [
    'Quartos de volta',
    'Após nove quartos de volta, qual é a orientação?',
    '9 = 2 × 4 + 1',
    'Duas voltas completas deixam a direção original. Resta um quarto.',
    'Retire os grupos completos de quatro passos e observe a direção.',
  ],
  cubos: [
    'Total de cubos',
    'Uma estante tem pilhas de alturas 2, 5 e 4.',
    '2 + 5 + 4 = 11',
    'Cada coluna está completa. Sua altura é o número de cubos nela.',
    'Some as alturas de cada pilha sem contar as faces.',
  ],
  logica: [
    'Regra e conclusão',
    'Todo boleto pago tem recibo. Ter recibo prova que houve pagamento de boleto?',
    'Recibo de compra em dinheiro',
    'O exemplo mostra outra origem possível para o recibo. A regra inicial continua válida.',
    'Imagine um cartão que tenha listras e outro formato. Alguma regra seria violada?',
  ],
  dados: [
    'Mediana',
    'Os tempos foram 14, 3 e 8 minutos.',
    '3 < 8 < 14',
    'Com três registros em ordem, a mediana é o registro do meio.',
    'Organize as medidas e escolha a que tem a mesma quantidade de valores dos dois lados.',
  ],
  operacoes: [
    'Mínimo de caixas',
    'Quantas caixas de seis comportam 20 frascos?',
    '3 × 6 = 18 < 20 ≤ 24',
    'A quarta caixa recebe os dois frascos restantes.',
    'O último grupo precisa de caixa mesmo que esteja incompleto.',
  ],
  'medidas-unidades': [
    'Espaço em gramas',
    'Uma bolsa de 8 kg já contém 7.200 g.',
    '8.000 − 7.200 = 800 g',
    'Converta o limite para gramas antes de descontar o peso atual.',
    'Cada quilograma vale mil gramas. Compare a carga com o limite.',
  ],
  calendario: [
    'Minutos após a hora',
    'Um curso de 50 minutos começa às 13h40. Quanto passa das 14h?',
    '50 − 20 = 30 min',
    'O primeiro trecho termina às 14h. O curso acaba às 14h30.',
    'Desconte da duração o tempo que falta para as 10h.',
  ],
  extremos: [
    'Menor perímetro',
    'Oito placas formam retângulos de lados inteiros.',
    '1 × 8 → 18 • 2 × 4 → 12',
    'O retângulo de lados mais próximos usa menos borda.',
    'Teste os pares de fatores da área e compare o dobro da soma dos lados.',
  ],
  area: [
    'Área restante',
    'De uma placa de 7 por 5, sai um recorte de 2 por 2.',
    '7 × 5 − 2 × 2 = 31',
    'A área de cada retângulo é o produto dos seus lados.',
    'Calcule a área inteira e retire somente a região recortada.',
  ],
  gavetas: [
    'Total que garante o grupo',
    'Quantas cartas em duas caixas garantem três em uma delas?',
    '2 × 2 + 1 = 5',
    'Quatro cartas ainda cabem em dois pares. A quinta força o trio.',
    'Tente colocar três em cada caixa antes de acrescentar a peça decisiva.',
  ],
  fracoes: [
    'Peças restantes',
    'De 48 peças, usa-se metade e depois um terço das restantes.',
    '48 ÷ 2 = 24 • 24 − 8 = 16',
    'O segundo uso considera as 24 peças que sobraram.',
    'Calcule um terço da sobra da primeira etapa e retire essa parte.',
  ],
  porcentagem: [
    'Valor final',
    'Uma taxa de R$ 80 aumenta 10% e depois cai 25%.',
    '80 × 1,10 × 0,75 = 66',
    'O desconto incide sobre 88. Ao retirar 25%, ficam 75%.',
    'Aplique o aumento e use esse novo valor como base da redução.',
  ],
  proporcao: [
    'Distância em metros',
    'Uma planta em escala 1:800 mostra 5 cm.',
    '5 × 800 ÷ 100 = 40 m',
    'Cada centímetro da planta representa 800 cm reais.',
    'Multiplique pela escala e transforme os centímetros reais em metros.',
  ],
  perimetro: [
    'Contorno em centímetros',
    'Dois quadrados de lado 7 cm compartilham um lado.',
    '8 × 7 − 2 × 7 = 42 cm',
    'A parte colada estava nos dois perímetros e ficou interna.',
    'Siga só as bordas visíveis por fora, sem contar a emenda.',
  ],
  conjuntos: [
    'Pessoas distintas',
    'Oito pessoas leem A, sete leem B e duas leem ambos.',
    '8 + 7 − 2 = 13',
    'A interseção foi contada duas vezes na soma inicial.',
    'Desconte uma vez o grupo presente nas duas listas.',
  ],
  'trocas-posicionais': [
    'Diferença',
    'Uma conta de 3.010 teve uma retirada de 1.825.',
    '1.185 + 1.825 = 3.010',
    'Se a diferença estiver certa, somar a retirada recompõe o saldo inicial.',
    'Teste a operação inversa. A diferença somada ao valor retirado deve dar o total inicial.',
  ],
  'multiplicar-decompor': [
    'Soma das áreas',
    'Uma placa de 14 por 12 é dividida nas dezenas.',
    '100 + 20 + 40 + 8 = 168',
    'Multiplique cada parte de 10 + 4 pelas duas partes de 10 + 2.',
    'Separe dezenas e unidades em cada lado. Some os quatro produtos parciais.',
  ],
  'divisao-euclidiana': [
    'Resto',
    'Qual é o resto de 103 dividido por 8?',
    '103 = 8 × 12 + 7',
    'O resto deve ser não negativo e menor que o divisor.',
    'Teste o maior múltiplo do divisor que não ultrapassa o total.',
  ],
  poligonos: [
    'Soma em graus',
    'Quantos graus somam os ângulos internos de um quadrilátero convexo?',
    '2 × 180° = 360°',
    'Uma diagonal divide a figura em dois triângulos.',
    'Ligue um vértice aos não vizinhos e conte os triângulos.',
  ],
  divisibilidade: [
    'Resto da expressão',
    'Se n deixa resto 3 por 4, que resto deixa 2n + 1 por 4?',
    '2 × 3 + 1 = 7 → resto 3',
    'Os múltiplos de 4 continuam múltiplos após dobrar.',
    'Substitua o número pelo resto na expressão e divida o resultado pelo mesmo divisor.',
  ],
  mdc: [
    'Segundos até coincidir',
    'Dois sinais têm períodos de 6 e 10 segundos.',
    '6 × 5 = 10 × 3 = 30',
    'Trinta é o primeiro múltiplo positivo das duas durações.',
    'Compare os múltiplos dos intervalos, começando depois do instante zero.',
  ],
  paridade: [
    'Paridade da soma',
    'Por que a soma de dois ímpares é par?',
    '(2a + 1) + (2b + 1) = 2(a + b + 1)',
    'Cada ímpar deixa uma unidade sem par. As duas formam um novo par.',
    'Separe os pares de cada parcela. O que acontece com as três unidades soltas?',
  ],
  equacao: [
    'Maior valor',
    'Dois valores somam 20 e têm diferença 6.',
    '(20 + 6) ÷ 2 = 13',
    'Somar as duas condições elimina o menor valor e duplica o maior.',
    'Escolha o maior, desconte-o da soma e verifique a diferença.',
  ],
  potencias: [
    'Raiz principal',
    'Qual é a raiz quadrada principal de 81?',
    '9 × 9 = 81',
    'A raiz principal é o número não negativo cujo quadrado é o valor dado.',
    'Teste o quadrado de números não negativos.',
  ],
  angulos: [
    'Soma em graus',
    'Em um triângulo regular, como calcular a soma interna?',
    '(3 − 2) × 180° = 180°',
    'Um polígono de n lados se divide em n − 2 triângulos a partir de um vértice.',
    'Procure a soma, sem dividir o total pelo número de ângulos.',
  ],
  circulo: [
    'Área dividida por π',
    'Qual é a área de um setor de 180° e raio 5, dividida por π?',
    '5² × 180 ÷ 360 = 12,5',
    'Um semicírculo ocupa metade do disco. O fator π foi retirado.',
    'Multiplique o raio ao quadrado pela fração de volta que o setor ocupa.',
  ],
  coordenadas: [
    'Distância AB',
    'De (0,0) até (9,12), qual é a distância?',
    '√(9² + 12²) = 15',
    'Os deslocamentos pelos dois eixos formam os catetos.',
    'Some os quadrados das diferenças horizontal e vertical e extraia a raiz.',
  ],
  probabilidade: [
    'Chance das duas retiradas',
    'Com 4 verdes e 5 azuis, qual a chance de duas verdes sem reposição?',
    '4/9 × 3/8 = 1/6',
    'Depois da primeira verde, ficam três verdes entre oito peças.',
    'Imagine que a primeira foi A. Atualize o número de peças A e o total antes de multiplicar as chances.',
  ],
  invariante: [
    'Propriedade preservada',
    'É possível passar de 8 para 15 usando apenas passos de 2?',
    '8 → 10 → 12 → 14 → 16',
    'Somar ou retirar dois conserva a paridade. Um par não vira ímpar.',
    'Compare a paridade de partida com a do alvo e explique o efeito das duas jogadas.',
  ],
  'quadrados-magicos': [
    'Soma de uma linha',
    'Os números de 2 a 10 ocupam três linhas de mesma soma.',
    '54 ÷ 3 = 18',
    'Cada número aparece uma vez. A soma geral é repartida por igual.',
    'Some os nove números e divida pela quantidade de linhas.',
  ],
  algoritmos: [
    'Entrada da máquina',
    'Uma máquina triplica, soma 4 e entrega 25.',
    '(25 − 4) ÷ 3 = 7',
    'Desfaça a última operação primeiro.',
    'Desconte a parcela adicionada e desfaça a multiplicação.',
  ],
  espacial: [
    'Volume da pirâmide',
    'Uma pirâmide tem base de 20 m² e altura de 6 m.',
    '20 × 6 ÷ 3 = 40 m³',
    'A pirâmide ocupa um terço do prisma de mesma base e altura.',
    'Calcule o volume do prisma correspondente e divida por três.',
  ],
  pitagoras: [
    'Outro lado',
    'Um retângulo tem diagonal 13 e um lado 5.',
    '√(13² − 5²) = 12',
    'A diagonal é a hipotenusa. Subtraia os quadrados antes de extrair a raiz.',
    'Teste se a soma dos quadrados dos lados é o quadrado da diagonal.',
  ],
  semelhanca: [
    'Área ampliada',
    'Um triângulo de 5 cm² tem seus lados triplicados.',
    '5 × 3² = 45 cm²',
    'Base e altura mudam na mesma proporção.',
    'A razão das áreas é o quadrado da razão dos comprimentos.',
  ],
  funcao: [
    'Entrada comum',
    'Para qual x as regras 3x + 2 e x + 10 coincidem?',
    '2x = 8 → x = 4',
    'Substituindo 4, ambas retornam 14.',
    'Use o mesmo x nas duas expressões e compare as saídas.',
  ],
  polinomio: [
    'Resto da divisão',
    'Qual é o resto de x³ + 2x + 1 por x − 3?',
    'P(3) = 27 + 6 + 1 = 34',
    'O resto é o valor do polinômio no ponto que zera o divisor.',
    'Descubra qual número torna x − 2 igual a zero e substitua esse valor no polinômio.',
  ],
  combinatoria: [
    'Distribuições possíveis',
    'Uma peça vai para uma de três caixas identificadas.',
    '(1,0,0), (0,1,0), (0,0,1)',
    'Caixas vazias são permitidas. Mudar de caixa muda a distribuição.',
    'Fixe quantas peças ficam em A e conte as divisões do restante entre B e C.',
  ],
  sistemas: [
    'Preço do ingresso inteiro',
    'Dois cafés e um pão custam 13. Um café e um pão custam 8.',
    '13 − 8 = 5',
    'Ao comparar os pedidos, o pão e um café se cancelam.',
    'Retire dos dois pedidos os itens em comum e compare a diferença de preço.',
  ],
  recorrencia: [
    'Quinto termo',
    'Começando com 2 e 4, cada termo soma os dois anteriores.',
    '2, 4, 6, 10, 16',
    'Para obter 16, use apenas 6 e 10.',
    'Registre os termos em ordem. Para avançar, use os dois últimos.',
  ],
  inducao: [
    'Passo de indução',
    'Se a soma de k parcelas iguais a 3 é 3k, o que muda ao acrescentar uma?',
    '3k + 3 = 3(k + 1)',
    'A hipótese cobre as parcelas antigas. Adicione o novo termo e reorganize a expressão.',
    'Parta de k² e descubra o próximo ímpar. Compare com a expansão de (k + 1)².',
  ],
  condicional: [
    'Chance de ao menos uma cara',
    'Em dois lançamentos de um dado, qual a chance de sair ao menos um 6?',
    '1 − (5/6)² = 11/36',
    'O contrário é não sair 6 em nenhum lançamento.',
    'Liste os pares possíveis e exclua somente o caso sem nenhuma cara.',
  ],
  trigonometria: [
    'Área do triângulo',
    'Dois lados medem 8 e 5 e formam um ângulo de 30°.',
    '8 × 5 × 0,5 ÷ 2 = 10',
    'A altura relativa à base de 8 é 5 vezes o seno de 30°.',
    'Use metade do produto dos lados pelo seno do ângulo entre eles.',
  ],
  analitica3d: [
    'Parâmetro t',
    'Na reta (t, t, 2t), quando a soma das coordenadas é 20?',
    '4t = 20 → t = 5',
    'Substitua as coordenadas na condição do plano.',
    'Some t, 2t e 3t. Ajuste t até que a soma coincida com o valor do plano.',
  ],
  funcional: [
    'Valor da função',
    'Se f é aditiva e f(1) = 8, quanto vale f(4)?',
    '8 + 8 + 8 + 8 = 32',
    'Somar argumentos soma as imagens. Repita a parcela f(1).',
    'Escreva o argumento como uma soma de unidades.',
  ],
  'repeticao-combinatoria': [
    'Distribuições possíveis',
    'Quatro fichas iguais vão para duas caixas identificadas.',
    '0 + 4, 1 + 3, 2 + 2, 3 + 1, 4 + 0',
    'Há cinco escolhas para a quantidade da primeira caixa, incluindo zero.',
    'Organize os casos pela primeira caixa. Para cada sobra s, existem s + 1 divisões entre as outras duas.',
  ],
  radicais: [
    'Menor inteiro',
    'Entre quais inteiros está a raiz de 50?',
    '7² = 49 < 50 < 64 = 8²',
    'A raiz está entre 7 e 8. O menor é 7.',
    'Compare o valor dado com os quadrados de dois inteiros consecutivos.',
  ],
  'oficina-pecas': [
    'Unidades ao todo',
    'Uma base de 2 por 2 tem três camadas completas.',
    '2 × 2 × 3 = 12 unidades',
    'Cada camada tem quatro cubos. A vista superior esconde as camadas inferiores.',
    'Some os cubos de todas as peças e compare com a capacidade das duas camadas.',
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
  'Montar o maior código possível e localizar duas pessoas em uma fila.',
  'Descobrir uma parcela desconhecida e conferir uma subtração pela soma.',
  'Decompor produtos e calcular quantas caixas acomodam um pedido inteiro.',
  'Analisar sobras e prever quando dois serviços voltarão a coincidir.',
  'Calcular a duração de eventos e reconhecer uma posição em um ciclo.',
  'Converter metros e quilos para comparar comprimentos e cargas.',
  'Acompanhar o que resta após dois usos e comparar descontos sucessivos.',
  'Interpretar escalas e prever como a área muda numa ampliação.',
  'Medir o contorno externo, descontar recortes e economizar borda.',
  'Encontrar a mediana e conferir a sobreposição entre dois grupos.',
  'Organizar combinações possíveis e reconhecer o que distingue cada escolha.',
  'Testar distribuições e descobrir quando uma concentração se torna inevitável.',
  'Comparar sorteios sem reposição com lançamentos independentes.',
  'Testar a direção de uma regra e explicar o que permanece após uma mudança.',
  'Contar caminhos, simular rotações e medir a distância direta.',
  'Desfazer operações e descobrir quando dois planos custam o mesmo.',
  'Usar soma e diferença para descobrir valores em duas condições.',
  'Verificar uma raiz exata ou situá-la entre dois números inteiros.',
  'Avaliar polinômios e prever o resultado de uma função aditiva.',
  'Investigar somas constantes, construir sequências e justificar uma regra geral.',
  'Dividir polígonos em triângulos para calcular a soma dos ângulos.',
  'Relacionar o alcance de um equipamento à fração de círculo coberta.',
  'Dimensionar estruturas pela diagonal e calcular áreas com o ângulo entre dois lados.',
  'Contar blocos, medir volumes e localizar um ponto no espaço.',
  'Montar um bloco com quatro peças e comparar projeções de uma estrutura.',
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
        [
          'número posicional ordem estoque',
          'saldo adição subtração',
          'produto embalagens capacidade',
          'resto mmc transporte ônibus',
          'tempo relógio horas minuto padrão',
          'régua medida quilograma massa',
          'percentual desconto fração porcentagem',
          'escala mapa área semelhança',
          'piso perímetro área',
          'conjuntos mediana estatística',
          'combinação pares distribuição',
          'gavetas divisórias distribuição',
          'probabilidade moeda urna',
          'lógica paridade argumento',
          'caminho rotação distância coordenadas',
          'tarifa função plano custo',
          'equação bilhete sistema',
          'raiz radicais potências',
          'polinômio função aditiva',
          'indução sequência soma',
          'ângulo polígono',
          'círculo setor pi',
          'pitágoras seno trigonometria',
          'geometria espacial pirâmide reta plano',
          'peças projeções cubos montagem',
        ][i],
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
 <div class="rHead"><div class="eyebrow"><div class="bookR">${ui['book-open']}</div>Matemática <i>${ui['chevron-right']}</i> Realizador <i>${ui['chevron-right']}</i> <b>Intermediário</b></div>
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
    '<h2>Como usar o mapa</h2><p>Escolha um assunto ou procure uma aplicação, como “desconto”, “ônibus” ou “piso”. Você pode começar por qualquer jogo.</p><p>Ao iniciar um jogo, as estrelas mostram o progresso das três rodadas. Ao concluir uma etapa, use <b>Continuar</b> para chegar à próxima. Você pode interromper e voltar quando quiser.</p><p>Use a calculadora e as dicas quando quiser. Abra um exemplo resolvido para conhecer o método. Em telas pequenas, toque no livro ao lado da lâmpada. Guarde dois testes no diário para comparar estratégias. As explicações podem ser escritas ou orais. Não há gravação de voz.</p><p>No desafio final, escolha uma conclusão e o argumento que a sustenta.</p><button onclick="library.close()">Voltar ao mapa</button>',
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
      v = String((Number(v) * (op === '+' || op === '−' ? left : 1)) / 100)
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
    if (
      /^[0-9+×÷=−%,⌫C]$/.test(key) &&
      !(e.key === 'Enter' && e.target.matches('#insertCalc,.calcTop button'))
    ) {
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
    if (n && !openQ()) {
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
    'Matemática, Realizador, intermediário. ' +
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
function itensFeitos() {
  return itens()
    .slice(0, S.feitas || 0)
    .map((x, k) => letraItem(k) + x.p + '\u00a0' + (S.valores?.[k] ?? ''))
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
    S.erros = (S.erros || 0) + 1
    save()
    return msg(S.erros > 1 ? item.n : item.v?.[valor] || item.g)
  }
  S.valores = [...(S.valores || []), dito]
  S.feitas = item.k + 1
  S.item = ''
  S.erros = 0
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
    : letraItem(itens().length) + 'Explique com as suas palavras, se quiser.'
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
  const [a, b] = digitsI()
  switch (D.t) {
    case 'ciclo': {
      const nomes = ['Estrela', 'Círculo', 'Quadrado'],
        lugares = ['1, 4, 7…', '2, 5, 8…', '3, 6, 9…'],
        certo = (a - 1) % 3
      return [
        {
          p: `Qual símbolo ocupa a posição ${a}?`,
          o: nomes,
          r: nomes[certo],
          v: Object.fromEntries(
            nomes
              .map((s, k) => [
                s,
                `${s} fica nas posições ${lugares[k]} A posição ${a} não está nessa lista.`,
              ])
              .filter(([s]) => s !== nomes[certo]),
          ),
          d: 'Os símbolos voltam sempre na mesma ordem: estrela, círculo, quadrado. De quantas em quantas posições o bloco recomeça?',
          n: `Um bloco tem 3 símbolos. Divida ${a} por 3. Quantas posições sobram depois dos blocos completos?`,
          c:
            certo === 2
              ? `${a} = 3 × ${a / 3}, sem sobra. É o último símbolo do bloco.`
              : `${a} = 3 × ${Math.floor(a / 3)} + ${certo + 1}. É o ${certo + 1}º símbolo do bloco.`,
        },
      ]
    }
    case 'logica':
      return [
        {
          p: 'Um cartão listrado precisa ser triangular?',
          o: ['Sim, precisa', 'Não precisa'],
          r: 'Não precisa',
          v: {
            'Sim, precisa':
              'A regra diz que todo triangular tem listras. Ela não diz que só os triangulares têm listras.',
          },
          d: 'A regra fala dos cartões triangulares. Procure o que ela diz sobre os outros cartões listrados.',
          n: 'Teste no painel um quadrado listrado. Ele quebra a regra?',
          c: 'Um quadrado listrado também respeita a regra.',
        },
      ]
    case 'paridade':
      return [
        {
          p: 'A soma de três números ímpares pode ser par?',
          o: simNao,
          r: 'Não',
          v: { Sim: 'Teste 1 + 3 + 5: dá 9, que é ímpar. Teste também 3 + 5 + 7: dá 15.' },
          d: 'Teste com 1 + 3 + 5. Depois troque os três ímpares e some de novo.',
          n: 'Cada ímpar tem uma unidade fora dos pares. Com três ímpares são três unidades soltas. Elas formam pares sem sobrar nenhuma?',
          c: 'Sempre sobra uma unidade sem par.',
        },
      ]
    case 'invariante':
      return [
        {
          p: `Dá para chegar a ${b} peças?`,
          o: simNao,
          r: 'Não',
          v: { Sim: `Comece em ${a} e some de 2 em 2: 7, 9, 11, 13. O ${b} foi pulado.` },
          d: `Faça algumas jogadas a partir do ${a}. Observe se o número é par ou ímpar.`,
          n: `${a} é ímpar. Somar ou tirar 2 muda isso? E ${b} é par ou ímpar?`,
          c: `Partindo de ${a}, a quantidade é sempre ímpar. E ${b} é par.`,
        },
      ]
    case 'inducao':
      return [
        {
          p: 'Os quatro primeiros ímpares são 1, 3, 5 e 7. Qual é o próximo?',
          r: 9,
          v: { 8: '8 é par. Os ímpares andam de 2 em 2.', 16: '16 é a soma dos quatro primeiros.' },
          g: 'Os ímpares andam de 2 em 2.',
          n: 'Some 2 ao 7.',
          c: 'O 5º ímpar é 9, que é 2 × 4 + 1. E 16 + 9 = 25, que é 5 × 5.',
        },
        {
          p: 'Depois dos k primeiros ímpares, qual é o próximo?',
          o: ['k + 1', '2k − 1', '2k + 1'],
          r: '2k + 1',
          v: {
            'k + 1': 'Com k = 4, k + 1 dá 5. No item a, o próximo foi 9.',
            '2k − 1': 'Com k = 4, 2k − 1 dá 7. Esse é o último que já entrou.',
          },
          d: 'No item a, com 4 ímpares, o próximo foi 9. Use esse caso para testar as opções.',
          n: 'Troque k por 4 em cada opção. Qual delas dá 9?',
          c: 'k² + 2k + 1 é o mesmo que (k + 1)².',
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
  const [a, b, c, d] = digitsI()
  switch (D.t) {
    case 'decimal':
      return `Qual é o maior entre ${a}, ${b} e ${c}? Ele vai na centena. Depois escolha entre os dois que sobraram.`
    case 'fila':
      return `À direita de B há ${c - 1} pessoas. Em que posição B fica, contando as ${a} da esquerda para a direita? Conte só quem está entre a posição ${b} e a de B.`
    case 'igualdade':
      return `Tire as ${a} unidades soltas dos ${b}. O que sobra é das duas peças. Quanto fica para cada uma?`
    case 'trocas-posicionais':
      return `Troque um milhar: ${a} é o mesmo que 3 milhares, 9 centenas, 9 dezenas e ${a - 3990} unidades. Agora tire ${b}, uma ordem de cada vez.`
    case 'multiplicar-decompor': {
      const [p, q, r, s] = [a - (a % 10), a % 10, b - (b % 10), b % 10]
      return `Corte o ${a} em ${p} e ${q}. Corte o ${b} em ${r} e ${s}. São quatro contas: ${p} × ${r}, ${p} × ${s}, ${q} × ${r} e ${q} × ${s}. Some os resultados.`
    }
    case 'operacoes':
      return `Quantas caixas de ${b} ficam cheias com ${a} peças? As peças que sobram também precisam de uma caixa.`
    case 'divisao-euclidiana': {
      const k = a < 1050 ? 140 : 150
      return `${b} × ${k} dá ${b * k}. Tire ${b * k} de ${a}. Divida só o que ficou por ${b} e veja o que sobra.`
    }
    case 'divisibilidade':
      return `Escolha um número que deixa resto ${a} na divisão por ${b}, como o 12. Faça o triplo dele e some 1. Divida por ${b}. O que sobra?`
    case 'mdc':
      return `Escreva os tempos do sinal de ${a} em ${a} segundos e os do sinal de ${b} em ${b}. Qual é o primeiro tempo que aparece nas duas listas?`
    case 'relogio':
      return `Das ${a}h${b} às ${a + 1}h são ${60 - b} minutos. Quantos minutos vão das ${a + 1}h às ${c}h? Some os três pedaços, com os ${d} minutos finais.`
    case 'calendario':
      return `Quantos minutos vão das ${a}h${b} às ${d}h? Tire esses minutos dos ${c} do evento. O que sobra passa das ${d}h.`
    case 'ciclo':
      return `Divida ${a} por 3 e veja o resto. Resto 1 é a estrela, resto 2 é o círculo. Sem resto, é o quadrado.`
    case 'regua':
      return `Cada metro tem 100 centímetros. Quantos centímetros há em ${a} metros? Compare com os ${b} da outra fita.`
    case 'medidas-unidades':
      return `Quantos gramas há em ${a} kg? Tire os ${b} g que já estão na caixa.`
    case 'fracoes':
      return `Metade das ${a} peças já foi usada. Quantas ficaram? Tire um terço dessas, e não das ${a}.`
    case 'porcentagem':
      return `Quanto é ${b}% de ${a}? Some ao ${a} para achar o novo valor. Os ${c}% são tirados desse valor novo.`
    case 'proporcao':
      return `No mapa, 1 cm vale ${b} cm de verdade. Quanto valem ${c} cm? Divida por 100 para passar a metros.`
    case 'semelhanca':
      return `A base dobra e a altura também dobra. Então a área ${b} dobra duas vezes. Quanto dá?`
    case 'perimetro':
      return `Cada quadrado tem 4 lados de ${a} cm. O lado colado some nos dois quadrados. Quantos lados de ${a} cm continuam por fora?`
    case 'area':
      return `Quanto é ${a} × ${b}? E ${c} × ${d}? Tire o pedaço recortado do retângulo inteiro.`
    case 'extremos':
      return `Os lados podem ser 1 e 12, 2 e 6 ou 3 e 4. Em qual par a soma é menor? O perímetro é o dobro dessa soma.`
    case 'dados':
      return `Ponha as medidas da menor para a maior: ${a}, ${b} e ${c}. Qual delas tem uma medida de cada lado?`
    case 'conjuntos':
      return `Some ${a} e ${b}. As ${c} pessoas que usam os dois entraram duas vezes nessa soma. Quantas vezes elas devem contar?`
    case 'contagem':
      return `Cada um dos ${a} símbolos combina com ${b} molduras. Quantos pares são? Tire o único par proibido.`
    case 'combinatoria':
      return `Comece pela caixa A. Com ${a} objetos nela, há 1 jeito. Com ${a - 1}, o outro objeto vai para B ou para C: são 2 jeitos. Siga até A ficar vazia e some.`
    case 'repeticao-combinatoria':
      return `Separe pelo que sobra fora da caixa A. Sobra 0: 1 jeito de dividir entre B e C. Sobra 1: 2 jeitos. Siga até sobrarem as ${a} peças e some tudo.`
    case 'gavetas':
      return `Ponha 3 peças em cada uma das ${a} caixas. Nenhuma chegou a quatro. Quantas peças são? O que acontece com mais uma?`
    case 'probabilidade':
      return `Na primeira retirada, ${a} das ${a + b} peças são A. Depois de sair uma peça A, quantas peças A ficam? E quantas peças ao todo?`
    case 'condicional':
      return 'Os resultados possíveis são: cara e cara, cara e coroa, coroa e cara, coroa e coroa. Em quantos dos quatro aparece alguma cara?'
    case 'logica':
      return 'A regra diz como são os cartões triangulares. Ela diz alguma coisa sobre um cartão quadrado? Um quadrado pode ter listras?'
    case 'paridade':
      return 'Teste 1 + 3 + 5. Cada ímpar é feito de pares e mais uma unidade solta. Junte as três unidades soltas. Dá para formar pares sem sobrar nenhuma?'
    case 'invariante':
      return `Faça algumas jogadas a partir do ${a}: ${a + 2}, ${a + 4}, ${a - 2}… Esses números são pares ou ímpares? E o ${b}?`
    case 'caminhos':
      return `São ${a} + ${b} = ${a + b} passos. Escolha em quais ${b} deles você sobe: no 1º e no 2º, no 1º e no 3º… Quantas escolhas há?`
    case 'transformacoes':
      return `Cada 4 passos dão uma volta inteira. Tire os grupos de 4 dos ${a} passos. Quantos passos sobram?`
    case 'coordenadas':
      return `Faça ${c} × ${c} e ${d} × ${d}. Some os dois. Que número, multiplicado por ele mesmo, dá essa soma?`
    case 'algoritmos':
      return `A máquina terminou em ${b}. Que número ela tinha antes de somar ${a}? Ele é o dobro da entrada.`
    case 'funcao':
      return `As saídas são iguais quando 2x + ${b} = x + ${c}. Tire um x dos dois lados. O que fica?`
    case 'equacao':
      return `Tire a diferença ${b} da soma ${a}. O que sobra é o dobro do menor. Ache o menor e some ${b} para chegar ao maior.`
    case 'sistemas':
      return `O primeiro pedido tem um ingresso inteiro a mais que o segundo. Quanto ${a} tem a mais que ${b}?`
    case 'potencias': {
      const r = Math.sqrt(a) - 2
      return `Procure um número que, multiplicado por ele mesmo, dê ${a}. Comece por ${r} × ${r}. Se o resultado for menor que ${a}, aumente o número.`
    }
    case 'radicais': {
      const r = Math.floor(Math.sqrt(a))
      return `Calcule ${r - 1} × ${r - 1}, ${r} × ${r} e ${r + 1} × ${r + 1}. Entre quais dois resultados está o ${a}? Responda com o menor dos dois números que você multiplicou.`
    }
    case 'polinomio':
      return `Troque x por ${c}. A conta fica ${c} × ${c} × ${c} + ${a} × ${c} + ${b}.`
    case 'funcional':
      return `f(2) = f(1) + f(1) = ${b} + ${b}. Continue somando ${b} até chegar a f(${c}). Quantas vezes o ${b} entra na soma?`
    case 'quadrados-magicos':
      return 'Some 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9. As três linhas juntas usam esse total e são iguais. Quanto fica para cada uma?'
    case 'recorrencia':
      return `O terceiro termo é ${b} + ${d}. O quarto é ${d} mais o terceiro. Siga até o quinto.`
    case 'inducao':
      return 'O ímpar que vem depois de 2k − 1 é 2k + 1. Some 2k + 1 a k². Que número ao quadrado aparece?'
    case 'poligonos':
      return `Ligue um só vértice aos outros. O número de triângulos é 2 a menos que os ${a} lados. Cada triângulo vale 180°.`
    case 'angulos':
      return `Ter lados iguais não muda a soma. Tire 2 dos ${a} lados e multiplique o resultado por 180°.`
    case 'circulo':
      return `${b}° é um quarto da volta de 360°. Faça ${a} × ${a} e pegue um quarto. O π fica de fora, como a pergunta pede.`
    case 'pitagoras':
      return `Faça ${b} × ${b} e ${a} × ${a}. Tire o menor resultado do maior. Que número, multiplicado por ele mesmo, dá essa diferença?`
    case 'trigonometria':
      return `O seno de ${c}° é 0,5. Faça ${a} × ${b}. Pegue a metade por causa do seno e mais uma metade por ser triângulo.`
    case 'cubos':
      return `A coluna de altura ${a} tem ${a} cubinhos. Quantos há na de altura ${b}? E na de altura ${c}? Junte as três.`
    case 'espacial':
      return `Um bloco com a mesma base e a mesma altura tem ${a} × ${b} de volume. A pirâmide ocupa um terço dele.`
    case 'analitica3d':
      return `As três coordenadas são t, 2t e 3t. Juntas, dão 6t. Que valor de t faz 6t chegar a ${digitsI()[6]}?`
    default:
      if (D.j) return 'Mantenha a largura e a altura e mude apenas a quantidade de fileiras.'
      return `Comece por ${a} + ${b}. Some depois a peça de ${c} e, por último, a de ${d}.`
  }
}
function guidance() {
  const item = !review && itemAtual()
  if (item) return [item.d || item.g, item.n]
  if (D.t === 'oficina-pecas' && D.j)
    return [
      tip,
      D.j === 1
        ? 'Experimente encaixar a peça 4 primeiro. Guarde a peça de um cubo para o espaço que sobrar.'
        : 'Mantenha a largura e a altura e mude apenas a quantidade de fileiras.',
    ]
  return [walkR[D.t][4], segundaDica()]
}
function responseTip() {
  const contextual = simpleHelp()
  if (contextual) return contextual
  const n = number(ans),
    [a, b, c] = digitsI()
  if (D.t === 'porcentagem' && n === a * 0.95)
    return 'Você combinou as porcentagens na mesma base. O desconto incide sobre o valor já aumentado.'
  if (D.t === 'operacoes' && n === Math.floor(a / b))
    return 'Ainda há peças sem caixa. Como acomodar a sobra?'
  if (D.t === 'perimetro' && n === a * 8)
    return 'A emenda foi contada nos dois quadrados. Ela faz parte do contorno externo?'
  if (D.t === 'conjuntos' && n === a + b)
    return 'Quem usa os dois serviços foi contado duas vezes. Ajuste a soma.'
  if (D.t === 'probabilidade' && Math.abs(n - (a * (a - 1)) / ((a + b) * (a + b - 1))) < 0.005)
    return 'O valor está próximo. Use uma fração para evitar arredondamento.'
  if (D.t === 'fila' && n === a - b - c + 1)
    return 'A distância entre as posições inclui um dos extremos. Conte só as pessoas entre A e B.'
  if (D.t === 'semelhanca' && n === a * b)
    return 'Você ampliou apenas uma direção. O que muda na altura?'
  if (D.t === 'espacial' && n === a * b)
    return 'Esse seria o volume do prisma. Compare a pirâmide com ele.'
  if (D.t === 'angulos' && n === ((a - 2) * 180) / a)
    return 'Essa é a medida de um único ângulo. A questão pede a soma.'
  if (D.t === 'radicais' && n === Math.ceil(Math.sqrt(a)))
    return 'Você encontrou o limite superior. Qual é o inteiro imediatamente anterior?'
  return 'Tente de novo. ' + firstHint()
}
function boardText() {
  const b = get('board')
  if (D.t === 'ciclo')
    return (
      'Estrela na posição ' +
      (3 * (S.v ?? 17) + 1) +
      ', círculo na ' +
      (3 * (S.v ?? 17) + 2) +
      ' e quadrado na ' +
      (3 * (S.v ?? 17) + 3)
    )
  if (D.kind === 'pieces')
    return 'Base e topo · ' + (S.ar || Array(12).fill(0)).map((x) => x || '–').join(' ')
  if (D.t === 'oficina-pecas')
    return !D.j
      ? 'Peça ' + ((S.v || 0) + 1) + ' · ' + pieces[S.v || 0].celulas.length + ' cubos'
      : ['Perspectiva', 'Frente', 'Topo'][S.face || 0] + ' · Fileiras ' + (S.u || 1)
  return (
    [...b.querySelectorAll('.meterText,.eqI,.statI,.ixValue,.ixState')]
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
                2,
                2,
                range(12).map((k) =>
                  p.celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k) ? i + 1 : 0,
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
        noteV('3 + 3 + 1 + 5 = 12 cubos'),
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
function interactiveI(sol) {
  const ns = digitsI(),
    [a, b, c, d] = ns,
    t = D.t,
    ansI = sol ? number(ans) : null
  const val = (initial = 0, goal = ansI) => (sol ? goal : (S.v ?? initial))
  const make = (title, img, info, controls = '', value = null) => {
    proposed = value
    return panel(
      sol ? 'Uma forma de resolver' : title,
      img + (info ? noteV(info) : ''),
      sol ? '' : controls,
    )
  }
  const tryI = (title, img, info, v, min, max, l = 'Valor', answer = v, inc = 1) =>
    make(title, img, info, knobI(v, min, max, l, inc), answer)

  switch (t) {
    case 'decimal': {
      const used = sol ? [2, 1, 0] : S.used || [],
        x = used.map((k) => ns[k])
      const vis =
        '<div class="slotsI">' +
        ['Centenas', 'Dezenas', 'Unidades']
          .map(
            (l, j) =>
              '<div><strong>' +
              l +
              '</strong><b class="' +
              (j < x.length ? 'fullI' : '') +
              '">' +
              (x[j] ?? '·') +
              '</b>× ' +
              [100, 10, 1][j] +
              '</div>',
          )
          .join('') +
        '</div>'
      return make(
        'Monte o maior número',
        vis,
        x[0] === 0
          ? 'Com zero na centena, o número terá menos de três algarismos.'
          : x.length
            ? x.map((n, i) => n * [100, 10, 1][i]).join(' + ')
            : 'Escolha primeiro a centena.',
        flex(
          ns
            .map((n, j) =>
              btn(
                n,
                'edit({used:[...(S.used||[]),' + j + ']})',
                used.includes(j),
                used.includes(j) ? 'disabled' : '',
              ),
            )
            .join('') +
            btn(
              'Desfazer',
              'edit({used:S.used.slice(0,-1)})',
              false,
              !used.length ? 'disabled' : '',
            ),
        ),
        x.length === 3 && x[0] !== 0 ? +x.join('') : null,
      )
    }
    case 'fila': {
      const end = a - c,
        active = sol ? range(ansI).map((i) => i + b) : S.marks || []
      return make(
        'Marque quem está entre A e B',
        '<div class="queueI">' +
          join(a, (k) =>
            btn(
              k === b - 1 ? 'A' : k === end ? 'B' : k + 1,
              "mark('marks'," + k + ')',
              active.includes(k),
              k === b - 1 || k === end
                ? 'disabled style="background:#21375e;color:white"'
                : 'aria-label="Posição ' + (k + 1) + '"',
            ),
          ) +
          '</div>',
        'A na posição ' + b + ' • B na posição ' + (end + 1) + ' • Marcadas ' + active.length,
        '',
        active.length,
      )
    }
    case 'igualdade':
    case 'equacao':
    case 'sistemas':
    case 'algoritmos': {
      let v = val(t === 'equacao' ? a - 1 : 1),
        rowA,
        rowB,
        label,
        title,
        formula,
        max = 20
      if (t === 'igualdade') {
        rowA = 2 * v + a
        rowB = b
        label = 'Peça'
        title = 'Equilibre os totais'
        formula = v + ' + ' + v + ' + ' + a
      }
      if (t === 'equacao') {
        rowA = 2 * v - a
        rowB = b
        label = 'Maior'
        title = 'Teste o par de números'
        formula = 'Maior ' + v + ' • Menor ' + (a - v) + ' • Soma ' + a
        max = a
      }
      if (t === 'sistemas') {
        rowA = 2 * v + (b - v)
        rowB = a
        label = 'Inteira'
        title = 'Compare as bilheterias'
        formula = 'Inteira ' + v + ' • Reduzido ' + (b - v) + ' • Par ' + b
        max = b
      }
      if (t === 'algoritmos') {
        rowA = v * 2 + a
        rowB = b
        label = 'Entrada'
        title = 'Teste a entrada'
        formula = v + ' → × 2 → ' + 2 * v + ' → + ' + a + ' → ' + rowA
      }

      const pair = t === 'equacao' ? ['Diferença', 'Alvo'] : ['Teste', 'Alvo']
      return tryI(
        title,
        scalesI([
          [pair[0], rowA],
          [pair[1], rowB],
        ]),
        formula,
        v,
        t === 'equacao' ? Math.ceil(a / 2) : 0,
        max,
        label,
      )
    }
    case 'trocas-posicionais': {
      const v = val(2000)
      return tryI(
        'Confira pela soma',
        cardsI(['Diferença', fmt(v)], ['Retirada', fmt(b)], ['Soma', fmt(v + b)]),
        'Saldo inicial ' +
          fmt(a) +
          ' • ' +
          (v + b === a
            ? 'Saldo recomposto'
            : v + b < a
              ? 'Faltam ' + fmt(a - b - v)
              : 'Excesso de ' + fmt(v + b - a)),
        v,
        0,
        a,
        'Diferença',
      )
    }
    case 'multiplicar-decompor': {
      const w = [20, a - 20],
        h = [10, b - 10],
        z = sol ? [0, 1, 2, 3] : S.marks || [],
        arr = h.flatMap((y) => w.map((x) => x * y))
      const chart =
        '<div class="rectI" style="grid-template-columns:minmax(86px,20fr) minmax(77px,' +
        w[1] +
        'fr);grid-template-rows:10fr ' +
        h[1] +
        'fr">' +
        arr
          .map((x, j) =>
            btn(
              z.includes(j) ? x : w[j % 2] + ' × ' + h[Math.floor(j / 2)],
              "mark('marks'," + j + ')',
              z.includes(j),
            ),
          )
          .join('') +
        '</div>'
      return make(
        'Explore as quatro áreas',
        chart,
        z.length ? z.map((j) => arr[j]).join(' + ') : 'Toque em cada parte para ver seu produto.',
        '',
        z.length === 4 ? sum(arr) : null,
      )
    }
    case 'operacoes':
    case 'medidas-unidades': {
      const kg = t === 'medidas-unidades',
        v = val(kg ? 100 : 1),
        x = kg ? b + v : b * v,
        y = kg ? a * 1000 : a
      return tryI(
        kg ? 'Teste uma carga extra' : 'Ajuste a quantidade de caixas',
        scalesI([
          [kg ? 'Carga (g)' : 'Capacidade', x],
          [kg ? 'Limite (g)' : 'Pedido', y],
        ]),
        kg
          ? fmt(b) + ' + ' + v + ' = ' + fmt(x) + ' g'
          : v +
              ' × ' +
              b +
              ' = ' +
              x +
              ' lugares • ' +
              (x < a ? 'Faltam ' + (a - x) : 'Livres ' + (x - a)),
        v,
        0,
        kg ? 1000 : 12,
        kg ? 'Extra (g)' : 'Caixas',
        v,
        kg ? 50 : 1,
      )
    }
    case 'divisao-euclidiana':
    case 'divisibilidade': {
      const is = t === 'divisibilidade',
        v = val(is ? 1 : Math.floor(a / b) - 2, is ? 3 : Math.floor(a / b)),
        n = is ? b * v + a : a,
        total = is ? 3 * n + 1 : n,
        r = is ? total % b : n - v * b
      return tryI(
        is ? 'Experimente números com o mesmo resto' : 'Encontre o último grupo completo',
        cardsI(['Número', n], [is ? 'Triplo + 1' : 'Agrupado', is ? total : b * v], ['Sobra', r]),
        is
          ? n + ' = ' + v + ' × ' + b + ' + ' + a
          : r < 0
            ? 'O produto ultrapassou o total.'
            : r >= b
              ? 'Ainda cabe um grupo.'
              : n + ' = ' + v + ' × ' + b + ' + ' + r,
        v,
        0,
        is ? 8 : Math.ceil(a / b) + 1,
        is ? 'Grupos de 5' : 'Grupos',
        r >= 0 && r < b ? r : null,
      )
    }
    case 'mdc': {
      const v = val(1, 3),
        z = v * a,
        x = (s) => 40 + (s / (a * 8)) * 320
      const chart =
        [a, b]
          .map((u, j) => {
            const y = j ? 118 : 52
            return (
              txt(17, y + 5, j ? 'B' : 'A') +
              line(40, y, 360, y, '#d4e2f4', 4) +
              join(Math.floor((8 * a) / u) + 1, (i) =>
                point(x(i * u), y, 7, i * u > z ? '#b7c9e1' : j ? tealI : blueI),
              ) +
              txt(200, y - 20, 'A cada ' + u + ' s')
            )
          })
          .join('') +
        line(x(z), 37, x(z), 139, goldI, 3) +
        txt(x(z), 164, z + ' s')
      return tryI(
        'Encontre a primeira coincidência',
        svg(chart),
        'A tocou em ' + z + ' s • B tocou em ' + Math.floor(z / b) * b + ' s',
        v,
        1,
        8,
        'Ciclos de A',
        z,
      )
    }
    case 'relogio':
    case 'calendario': {
      const clock = t === 'relogio',
        v = val(0, clock ? (c - a) * 60 + d - b : c),
        time = a * 60 + b + v,
        at = (n) => Math.floor(n / 60) + 'h' + String(n % 60).padStart(2, '0'),
        hour = (a + 1) * 60
      return tryI(
        'Avance na linha do tempo',
        cardsI(
          ['Início', at(a * 60 + b)],
          ['Agora', at(time)],
          ['Meta', at(clock ? 60 * c + d : a * 60 + b + c)],
        ),
        bar(v, clock ? (c - a) * 60 + d - b : c, 'Minutos decorridos') +
          (clock
            ? 'Decorridos ' + v + ' minutos'
            : Math.abs(time - hour) +
              ' minutos ' +
              (time < hour ? 'antes' : 'depois') +
              ' das 10h'),
        v,
        0,
        150,
        'Minutos',
        clock ? v : time >= hour ? time - hour : null,
        5,
      )
    }
    case 'ciclo': {
      const v = val(17),
        symbols = ['★', '●', '■']
      return tryI(
        'Localize um bloco de três',
        cardsI(...symbols.map((s, i) => ['Posição ' + (3 * v + i + 1), s])),
        v + ' blocos completos antes deste grupo',
        v,
        0,
        21,
        'Blocos',
        null,
      )
    }
    case 'regua': {
      const v = val(0),
        base = 100 * a,
        gap = b - base,
        X = (x) => 40 + 3.2 * x
      const chart =
        join(
          21,
          (i) =>
            line(X(i * 5), 87, X(i * 5), i % 2 ? 97 : 107, '#7890ab', 1.6) +
            (i % 4 ? '' : txt(X(i * 5), 128, base + i * 5)),
        ) +
        line(40, 87, 360, 87, '#7890ab', 2) +
        box(10, 46, 30, 25, blueI) +
        box(40, 46, X(v) - 40, 25, tealI) +
        box(10, 145, X(gap) - 10, 25, goldI) +
        line(X(gap), 75, X(gap), 170, '#97540d', 2) +
        txt(200, 27, 'Fita A + ' + v + ' cm') +
        txt(262, 166, 'Fita B · ' + b + ' cm') +
        point(X(v), 58, 6, tealI)
      return tryI(
        'Alinhe as pontas das fitas',
        svg(chart),
        base +
          ' + ' +
          v +
          ' = ' +
          (base + v) +
          ' cm • ' +
          (v === gap ? 'Pontas alinhadas' : v < gap ? 'Ainda falta' : 'Passou da ponta'),
        v,
        0,
        100,
        'Ajuste (cm)',
        v,
        5,
      )
    }
    case 'fracoes': {
      const selected = sol ? [0, 1, 2, 3] : S.uses || [0, 1, 2],
        unit = a / 6,
        left = a - unit * selected.length
      const tray =
        '<div class="ixSix">' +
        join(6, (k) =>
          btn(
            unit,
            'takeSix(' + k + ')',
            selected.includes(k),
            (k < 3 ? 'disabled ' : '') +
              'aria-label="Grupo ' +
              (k + 1) +
              ' com ' +
              unit +
              ' peças' +
              (selected.includes(k) ? ', usado' : ', disponível') +
              '"',
          ),
        ) +
        '</div>'
      return make(
        'Retire um terço da metade restante',
        tray + '<div class="ixSixKey"><span>Metade usada</span><span>Metade restante</span></div>',
        sol
          ? 'Restam ' + left + ' peças.'
          : selected.length === 3
            ? 'Toque nos grupos da direita para simular o segundo uso.'
            : 'Segundo uso • ' +
              (selected.length - 3) +
              ' de 3 grupos. Sobraram ' +
              left +
              ' peças.',
        '',
        selected.length > 3 ? left : null,
      )
    }
    case 'proporcao': {
      const v = val(1, c)
      return tryI(
        'Percorra a escala do mapa',
        cardsI(['No mapa', v + ' cm'], ['Na realidade', fmt(b * v) + ' cm']),
        bar(v, 6, 'Trecho medido') +
          (sol
            ? fmt(b * v) + ' cm ÷ 100 = ' + fmt((b * v) / 100) + ' m'
            : 'Cada 100 cm correspondem a 1 m.'),
        v,
        1,
        6,
        'Mapa (cm)',
        null,
      )
    }
    case 'semelhanca': {
      const v = val(1, 2)
      return tryI(
        'Amplie nas duas direções',
        svg(
          poly('35,160 35,115 95,160', blueI) +
            poly('155,160 155,' + (160 - 45 * v) + ' ' + (155 + 60 * v) + ',160', tealI) +
            txt(63, 102, b) +
            txt(226, 183, 'Fator ' + v),
        ),
        'Área original × ' + v + ' × ' + v,
        v,
        1,
        3,
        'Fator',
        null,
      )
    }
    case 'perimetro': {
      const v = val(0, 6),
        points = [
          [70, 28],
          [200, 28],
          [330, 28],
          [330, 158],
          [200, 158],
          [70, 158],
          [70, 28],
        ]
      return tryI(
        'Percorra o contorno',
        svg(
          box(70, 28, 260, 130, iceI) +
            line(200, 28, 200, 158, '#b1c0da', 2) +
            join(6, (i) => line(...points[i], ...points[i + 1], i < v ? blueI : '#9aadc8', 6)) +
            txt(137, 100, a + ' cm') +
            txt(265, 100, a + ' cm'),
        ),
        v + ' trechos × ' + a + ' cm',
        v,
        0,
        6,
        'Trechos',
        v * a,
      )
    }
    case 'area':
    case 'extremos': {
      const ext = t === 'extremos',
        v = val(0, ext ? 2 : 1),
        w = ext ? [12, 6, 4][v] : a,
        h = ext ? v + 1 : b
      return make(
        ext ? 'Compare os retângulos' : 'Observe o recorte',
        matI(w, h, (k, x, y) => (!ext && x >= a - c && y < d ? (v ? iceI : goldI) : tealI)),
        ext
          ? w + ' × ' + h + ' • Contorno ' + 2 * (w + h)
          : a + ' × ' + b + (v ? ' − ' + c + ' × ' + d : ' • Recorte ' + c + ' × ' + d),
        choiceI(ext ? ['12 × 1', '6 × 2', '4 × 3'] : ['Placa inteira', 'Retirar recorte'], 'v', v),
        ext ? 2 * (w + h) : null,
      )
    }
    case 'dados': {
      const list = [c, a, b],
        v = val(-1, 2)
      return make(
        'Escolha a medida central',
        scalesI(list.map((n, i) => ['Valor ' + (i + 1), n])),
        v >= 0
          ? list.filter((x) => x < list[v]).length +
              ' abaixo • ' +
              list.filter((x) => x > list[v]).length +
              ' acima'
          : 'Compare o tamanho das barras.',
        choiceI(list, 'v', v),
        list[v],
      )
    }
    case 'conjuntos': {
      const v = val(0, c)
      return tryI(
        'Ajuste a parte em comum',
        svg(
          circle(153, 91, 80, blueI) +
            circle(247, 91, 80, tealI) +
            txt(116, 96, a - v) +
            txt(200, 96, v) +
            txt(284, 96, b - v) +
            txt(110, 187, 'Só A') +
            txt(290, 187, 'Só B'),
        ),
        'Pessoas distintas no modelo • ' + (a + b - v),
        v,
        0,
        Math.min(a, b),
        'Ambos',
        a + b - v,
      )
    }
    case 'contagem': {
      const v = sol ? 0 : S.v
      return make(
        'Bloqueie uma combinação',
        '<div class="comboI" style="--cols:' +
          b +
          '">' +
          join(a * b, (i) =>
            btn(
              i === v ? '×' : letters[Math.floor(i / b)] + ((i % b) + 1),
              'edit({v:' + i + '})',
              i === v,
              'aria-label="Par ' + letters[Math.floor(i / b)] + ((i % b) + 1) + '"',
            ),
          ) +
          '</div>',
        a +
          ' símbolos × ' +
          b +
          ' molduras • ' +
          (v == null ? 'Nenhum bloqueio' : '1 par bloqueado'),
      )
    }
    case 'combinatoria': {
      const n = val(0, a),
        m = a - n
      return tryI(
        'Fixe a quantidade na caixa A',
        cardsI(['Caixa A', n], ['Para B e C', m]),
        'Pares (B, C) possíveis<br>' +
          join(m + 1, (i) => ' (' + i + ', ' + (m - i) + ') ') +
          '<br>Distribuições com até ' +
          n +
          ' em A • ' +
          sum(range(n + 1).map((k) => a - k + 1)),
        n,
        0,
        a,
        'Caixa A',
        sum(range(n + 1).map((k) => a - k + 1)),
      )
    }
    case 'gavetas': {
      const v = val(0),
        values = range(a).map((k) => Math.floor(v / a) + (k < v % a ? 1 : 0))
      return tryI(
        'Distribua com equilíbrio',
        svg(
          join(a, (k) => {
            const x = 200 + (k - (a - 1) / 2) * 60
            return (
              box(x - 25, 16, 50, 139, iceI) +
              join(values[k], (i) => box(x - 19, 128 - i * 25, 38, 20, i >= 3 ? goldI : tealI)) +
              txt(x, 179, letters[k] + ' · ' + values[k])
            )
          }),
        ),
        'Maior grupo • ' + Math.max(...values) + ' peças',
        v,
        0,
        4 * a,
        'Peças',
      )
    }
    case 'probabilidade': {
      const v = val(-1, 0),
        aa = a - (v === 0 ? 1 : 0),
        bb = b - (v === 1 ? 1 : 0)
      return make(
        'Simule a primeira retirada',
        '<div class="tokensI">' +
          join(aa, () => '<b>A</b>') +
          join(bb, () => '<b class="B">B</b>') +
          '</div>' +
          cardsI(['Antes • A', a + '/' + (a + b)], ['Agora • A', aa + '/' + (aa + bb)]),
        sol
          ? fractionWork(a, b)
          : v < 0
            ? 'Escolha uma peça para retirar.'
            : v === 1
              ? 'Saiu B. Ainda é possível obter duas A?'
              : 'Saiu A. A segunda retirada usa a composição atual.',
        choiceI(['Retirar A', 'Retirar B', 'Repor tudo'], 'v', v === -1 ? 2 : v).replace(
          'edit({v:2})',
          'edit({v:-1})',
        ),
      )
    }
    case 'condicional': {
      const n = sol ? [0, 1, 2] : S.marks || []
      return make(
        'Marque os pares favoráveis',
        '<div class="comboI" style="--cols:2">' +
          ['Cara • Cara', 'Cara • Coroa', 'Coroa • Cara', 'Coroa • Coroa']
            .map((s, i) => btn(s, "mark('marks'," + i + ')', n.includes(i)))
            .join('') +
          '</div>',
        n.length + ' de 4 pares selecionados',
      )
    }
    case 'logica': {
      const v = val(0),
        tri = v < 2,
        striped = v % 2 === 0
      return make(
        'Teste um cartão',
        svg(
          '<defs><pattern id="bars" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="16" fill="' +
            blueI +
            '"/></pattern></defs><path d="' +
            (tri ? 'M200 15L300 170H100Z' : 'M118 12H282V176H118Z') +
            '" stroke="' +
            blueI +
            '" stroke-width="4" fill="' +
            (striped ? 'url(#bars)' : iceI) +
            '"/>',
        ),
        (tri ? 'Triângulo' : 'Quadrado') +
          (striped ? ' listrado' : ' liso') +
          ' • ' +
          (v === 1 ? 'Viola a regra' : 'Permitido pela regra'),
        choiceI(['△ Listrado', '△ Liso', '□ Listrado', '□ Liso'], 'v', v),
      )
    }
    case 'paridade':
    case 'invariante': {
      const odd = t === 'paridade',
        v = val(odd ? 1 : 5),
        n = odd ? 3 + 5 + v : v
      return tryI(
        odd ? 'Some três ímpares' : 'Avance ou recue duas peças',
        '<div class="tokensI">' +
          join(
            n,
            (i) =>
              '<b class="' +
              (i === n - 1 ? 'aloneI' : '') +
              '">' +
              (i === n - 1 ? '1' : '•') +
              '</b>',
          ) +
          '</div>',
        (odd ? '3 + 5 + ' + v + ' = ' + n + ' • ' : '') + Math.floor(n / 2) + ' pares e 1 unidade',
        v,
        1,
        odd ? 11 : 17,
        odd ? '3ª parcela' : 'Peças',
        null,
        2,
      )
    }
    case 'caminhos': {
      let total = (a + 1) * (b + 1),
        v = val(1, total),
        counts = [],
        tiles = ''
      for (let k = 0; k < total; k++)
        counts[k] =
          k === 0 ? 1 : (k % (a + 1) ? counts[k - 1] : 0) + (k > a ? counts[k - a - 1] : 0)
      const cur = v - 1,
        L = cur % (a + 1) ? cur - 1 : -1,
        B = cur > a ? cur - a - 1 : -1
      for (let y = b; y >= 0; y--)
        for (let x = 0; x <= a; x++) {
          const pos = y * (a + 1) + x
          tiles += btn(
            pos < v ? counts[pos] : '·',
            'edit({v:' + (pos + 1) + '})',
            pos === cur,
            'data-kind="' +
              (pos === cur ? 'now' : pos === L || pos === B ? 'from' : pos < v ? 'past' : 'next') +
              '" aria-label="' +
              x +
              ' à direita, ' +
              y +
              ' acima' +
              (pos < v ? ', caminhos ' + counts[pos] : '') +
              '"',
          )
        }
      const add = [L, B].filter((i) => i >= 0).map((i) => counts[i])
      return tryI(
        'Some os caminhos que chegam ao ponto',
        '<div class="pathsI walkI" style="--cols:' + (a + 1) + '">' + tiles + '</div>',
        cur
          ? 'Chegadas ' +
              add.join(' + ') +
              ' = ' +
              counts[cur] +
              ' • ' +
              (cur === total - 1 ? 'Destino' : 'Pela esquerda ou por baixo')
          : 'Saída no canto inferior esquerdo. Selecione um ponto ou avance com +.',
        v,
        1,
        total,
        'Ponto',
        v === total ? counts.at(-1) : null,
      )
    }
    case 'transformacoes': {
      const v = val(0, a),
        alpha = (v * Math.PI) / 2
      return tryI(
        'Gire no sentido horário',
        svg(
          circle(200, 95, 83, blueI) +
            join(4, (j) =>
              txt(
                200 + 65 * Math.sin((j * Math.PI) / 2),
                101 - 65 * Math.cos((j * Math.PI) / 2),
                j,
              ),
            ) +
            line(200, 95, 200 + 45 * Math.sin(alpha), 95 - 45 * Math.cos(alpha), tealI, 8) +
            point(200 + 45 * Math.sin(alpha), 95 - 45 * Math.cos(alpha), 9, tealI),
        ),
        Math.floor(v / 4) +
          ' ' +
          (Math.floor(v / 4) === 1 ? 'volta completa' : 'voltas completas') +
          ' • ' +
          (v % 4) +
          ' ' +
          (v % 4 === 1 ? 'quarto' : 'quartos'),
        v,
        0,
        a + 2,
        'Passos',
        v % 4,
      )
    }
    case 'coordenadas':
    case 'pitagoras': {
      const coord = t === 'coordenadas',
        v = val(coord ? c : a),
        w = coord ? c : v,
        h = coord ? d : a
      const sz = Math.min(240 / w, 130 / h),
        x = 200 - (w * sz) / 2,
        X = 200 + (w * sz) / 2,
        y = 159 - h * sz,
        diag = Math.hypot(w, h)
      let edges =
        poly(x + ',159 ' + X + ',159 ' + X + ',' + y, blueI) +
        line(X - 10, 159, X - 10, 149) +
        line(X - 10, 149, X, 149) +
        txt(200, 184, w) +
        txt(X + 24, (159 + y) / 2, h)
      if (coord)
        edges +=
          txt(x - 18, 169, 'A') +
          txt(X + 16, y, 'B') +
          point(x, 159, 5, tealI) +
          point(X, y, 5, tealI) +
          txt(159, (y + 130) / 2, sol ? v : '?')
      else
        edges +=
          line(x, y, X, y, tealI, 2) +
          line(x, y, x, 159, tealI, 2) +
          line(x, 159, X, y, blueI, 3) +
          box(151, (y + 159) / 2 - 16, 98, 30, 'white') +
          txt(200, (y + 159) / 2 + 6, (Number.isInteger(diag) ? '' : '≈ ') + fmt(diag))
      return tryI(
        coord ? 'Teste a distância entre A e B' : 'Compare a diagonal com a medida pedida',
        svg(edges),
        coord
          ? v + '² = ' + fmt(v * v) + ' • ' + w + '² + ' + h + '² = ' + fmt(w * w + h * h)
          : v + '² + ' + a + '² = ' + fmt(v * v + a * a) + ' • ' + b + '² = ' + fmt(b * b),
        v,
        1,
        coord ? 90 : b,
        coord ? 'Distância' : 'Lado',
      )
    }
    case 'potencias': {
      const v = val(3)
      return tryI(
        'Construa um quadrado',
        matI(v, v, () => blueI),
        v + '² = ' + v * v + ' • Alvo ' + a,
        v,
        1,
        13,
        'Lado',
      )
    }
    case 'polinomio': {
      const v = val(0, c),
        p = v ** 3 + a * v + b
      return tryI(
        'Teste o valor de x',
        cardsI(['x − ' + c, v - c], ['P(x)', p]),
        v + '³ + ' + a + ' × ' + v + ' + ' + b + ' = ' + p,
        v,
        0,
        7,
        'x',
        p,
      )
    }
    case 'funcional': {
      const v = val(2, c)
      return tryI(
        'Some as imagens de uma unidade',
        cardsI(['f(1)', b], ['f(' + v + ')', v * b]),
        Array(v).fill(b).join(' + '),
        v,
        1,
        9,
        'Unidades',
        v * b,
      )
    }
    case 'quadrados-magicos': {
      const v = val(0, 3),
        gridN = [8, 1, 6, 3, 5, 7, 4, 9, 2]
      return tryI(
        'Compare as somas das linhas',
        '<div class="pathsI" style="--cols:3;max-width:180px">' +
          gridN
            .map((x, i) => '<b class="' + (i < v * 3 ? 'doneI' : '') + '">' + x + '</b>')
            .join('') +
          '</div>',
        'Total das linhas marcadas • ' + sum(gridN.slice(0, 3 * v)),
        v,
        0,
        3,
        'Linhas',
        null,
      )
    }
    case 'recorrencia': {
      const list = [b, d],
        v = val(2, 5)
      while (list.length < v) list.push(list.at(-1) + list.at(-2))
      return tryI(
        'Forme o próximo termo',
        cardsI(...list.slice(-3).map((n, j) => ['Termo ' + (Math.max(0, v - 3) + j + 1), n])),
        list.at(-2) + ' + ' + list.at(-1) + ' → próximo termo',
        v,
        2,
        6,
        'Termos',
        list.at(-1),
      )
    }
    case 'inducao': {
      const v = val(2)
      return tryI(
        'Acrescente a borda seguinte',
        matI(v + 1, v + 1, (k, x, y) => (x === v || y === v ? goldI : blueI)),
        v + '² + ' + (2 * v + 1) + ' = ' + (v + 1) + '² • O que vale para qualquer k?',
        v,
        1,
        8,
        'k',
        null,
      )
    }
    case 'poligonos': {
      const v = val(0, a - 3),
        pts = range(a).map((k) => [
          200 + 84 * Math.sin((k * 2 * Math.PI) / a),
          95 - 84 * Math.cos((k * 2 * Math.PI) / a),
        ])
      return tryI(
        'Trace diagonais de um vértice',
        svg(
          poly(pts.map((p) => p.join(',')).join(' '), blueI) +
            join(v, (k) => line(...pts[0], ...pts[k + 2], tealI, 3)) +
            point(...pts[0], 7, goldI),
        ),
        v === a - 3 ? a - 2 + ' triângulos × 180°' : 'Regiões formadas • ' + (v + 1),
        v,
        0,
        a - 3,
        'Diagonais',
        v === a - 3 ? (a - 2) * 180 : null,
      )
    }
    case 'circulo': {
      const v = val(2, 1)
      return tryI(
        'Marque quartos de volta',
        svg(
          circle(168, 95, 84, blueI) +
            join(
              v,
              (i) =>
                '<path d="M168 95V11A84 84 0 0 1 252 95Z" transform="rotate(' +
                90 * i +
                ' 168 95)" fill="' +
                tealI +
                '" stroke="white" stroke-width="2"/>',
            ) +
            line(168, 95, 252, 95, '#f4a425', 5) +
            point(168, 95, 4, '#263c62') +
            txt(303, 101, 'r = ' + a),
        ),
        90 * v + '° de 360° • ' + v + '/4 × ' + a + '² × π',
        v,
        1,
        4,
        'Setores',
        null,
      )
    }
    case 'trigonometria': {
      const v = val(45, 30),
        rad = (v * Math.PI) / 180,
        h = b * Math.sin(rad),
        x = b * Math.cos(rad),
        u = Math.min(272 / Math.max(x, a), 120 / h),
        X = 57 + x * u,
        Y = 152 - h * u
      let chart =
        poly('57,152 ' + (57 + a * u) + ',152 ' + X + ',' + Y, blueI) +
        line(X, 152, X, Y, tealI, 3) +
        txt(57 + (a * u) / 2, 179, a) +
        txt(37 + (x * u) / 2, 136 - (h * u) / 2, b) +
        txt(345, 26, v + '°') +
        '<path d="M89 152 A32 32 0 0 0 ' +
        (57 + 32 * Math.cos(rad)) +
        ' ' +
        (152 - 32 * Math.sin(rad)) +
        '" stroke="' +
        goldI +
        '" stroke-width="5" fill="none"/>'
      if (x > a)
        chart +=
          '<path d="M' +
          (57 + a * u) +
          ' 152H' +
          X +
          '" stroke="#7591ba" stroke-dasharray="4 4" stroke-width="2"/>'
      return tryI(
        'Observe a altura em verde',
        svg(chart),
        'Altura ' +
          (Math.abs(h - Math.round(h)) < 1e-6 ? '= ' : '≈ ') +
          fmt(h) +
          ' • Área = ' +
          a +
          ' × altura ÷ 2',
        v,
        15,
        90,
        'Ângulo (°)',
        null,
        15,
      )
    }
    case 'cubos': {
      const v = val(1, 3),
        vals = ns.slice(0, v)
      const chart = join(
        3,
        (k) =>
          join(ns[k], (j) => {
            const x = 102 + k * 72,
              y = 143 - j * 16,
              color = k < v ? blueI : '#c8d7ee'
            return (
              '<g transform="translate(' +
              x +
              ' ' +
              y +
              ')" stroke="#fff" stroke-width="1"><path d="M0 0H38V16H0Z" fill="' +
              color +
              '"/><path d="M38 0L52 -8V8L38 16Z" fill="' +
              (k < v ? '#123caa' : '#a7bcdd') +
              '"/><path d="M0 0L14 -8H52L38 0Z" fill="' +
              (k < v ? '#85b9ff' : '#e1ebff') +
              '"/></g>'
            )
          }) + txt(124 + k * 72, 182, ns[k]),
      )
      return tryI(
        'Conte uma coluna por vez',
        svg(chart),
        vals.join(' + '),
        v,
        1,
        3,
        'Colunas',
        sum(vals),
      )
    }
    case 'espacial': {
      const v = val(0, 1)
      return make(
        'Compare sólidos de mesma base',
        svg(
          poly('65,137 142,100 333,100 256,137', blueI) +
            line(65, 137, v ? 200 : 65, 14) +
            line(256, 137, v ? 200 : 256, 14) +
            line(333, 100, v ? 200 : 333, v ? 14 : 3) +
            line(142, 100, v ? 200 : 142, v ? 14 : 3) +
            (v ? '' : poly('65,14 142,3 333,3 256,14', tealI)) +
            line(200, 14, 200, 116, goldI) +
            txt(221, 70, b) +
            txt(200, 173, 'Base ' + a),
        ),
        v ? 'Volume do prisma ÷ 3' : 'Volume do prisma • ' + a + ' × ' + b,
        choiceI(['Prisma', 'Pirâmide'], 'v', v),
      )
    }
    case 'analitica3d': {
      const v = val(1),
        target = ns[6],
        g = target / 6,
        X = (u) => 57 + u * 29,
        Y = (u) => 154 - u * 12,
        P = X(g),
        Q = Y(g)
      const chart =
        join(11, (j) => line(X(j), Y(j) - 4, X(j), Y(j) + 4, '#526b9e', 1.4)) +
        poly(
          P -
            65 +
            ',' +
            (Q - 37) +
            ' ' +
            (P + 32) +
            ',' +
            (Q - 58) +
            ' ' +
            (P + 65) +
            ',' +
            (Q + 37) +
            ' ' +
            (P - 32) +
            ',' +
            (Q + 58),
          tealI,
        ) +
        line(X(0), Y(0), X(10), Y(10), blueI, 4) +
        point(P, Q, 8, '#138471') +
        point(X(v), Y(v), 6, goldI) +
        txt(205, 183, '(' + v + ', ' + v * 2 + ', ' + v * 3 + ')') +
        txt(95, 24, 'Plano • ' + target)
      return tryI(
        'Leve o ponto laranja até o plano',
        svg(chart),
        't + 2t + 3t = ' +
          v * 6 +
          ' • ' +
          (v * 6 === target ? 'Ponto no plano' : 'Soma desejada ' + target),
        v,
        0,
        10,
        't',
      )
    }
    case 'repeticao-combinatoria': {
      const n = a + 2,
        bars = sol ? [1, n - 2] : S.sep || [0, 1],
        pair = bars.slice().sort((p, q) => p - q)
      const A = pair[0],
        B = pair[1] - A - 1,
        C = a - A - B
      const seen = sol
        ? (n * (n - 1)) / 2
        : new Set([...(S.seen || []), '0,1', pair.join(',')]).size
      const tiles =
        '<div class="dividersI">' +
        join(n, (k) => '<i class="' + (pair.includes(k) ? 'rail' : 'unit') + '"></i>') +
        '</div>'
      return make(
        'Separe as peças em três caixas',
        tiles + cardsI(['A', A], ['B', B], ['C', C]),
        sol
          ? n + ' posições para duas divisórias • ' + n + ' × ' + (n - 1) + ' ÷ 2 = ' + seen
          : 'Arranjos diferentes testados • ' + seen,
        flex(
          [0, 1]
            .map((i) => btn('Mover ' + (i + 1) + 'ª barra', 'moveSep(' + i + ',' + n + ')'))
            .join(''),
        ) + noteV('Cada barra avança uma posição livre e volta ao início.'),
      )
    }
    case 'funcao': {
      const v = val(1),
        f = (i) => 2 * i + b,
        g = (i) => i + c,
        X = (i) => 48 + i * 25,
        Y = (p) => 159 - p * 4.5
      const chart =
        join(
          7,
          (k) => line(X(2 * k), Y(0), X(2 * k), Y(30), '#dde6f6', 1) + txt(X(2 * k), 181, k * 2),
        ) +
        join(
          4,
          (k) =>
            line(X(0), Y(k * 10), X(12), Y(k * 10), '#dde6f6', 1) + txt(22, Y(k * 10) + 5, k * 10),
        ) +
        line(X(0), Y(f(0)), X(12), Y(f(12)), blueI, 4) +
        line(X(0), Y(g(0)), X(12), Y(g(12)), tealI, 4) +
        line(X(v), Y(0), X(v), Y(30), goldI, 2) +
        point(X(v), Y(f(v)), 7, blueI) +
        point(X(v), Y(g(v)), 4, tealI) +
        txt(373, 181, 'x')
      return tryI(
        'Compare as duas tarifas',
        svg(chart),
        '<b style="color:#2054ce">f(' +
          v +
          ') = ' +
          f(v) +
          '</b> • <b style="color:#007166">g(' +
          v +
          ') = ' +
          g(v) +
          '</b> • Diferença ' +
          Math.abs(f(v) - g(v)),
        v,
        0,
        12,
        'x',
      )
    }
    case 'radicais': {
      const v = val(1),
        lo = v * v,
        hi = (v + 1) ** 2,
        min = Math.min(lo, a),
        max = Math.max(hi, a),
        X = (p) => 48 + (304 * (p - min)) / (max - min)
      const chart =
        line(36, 103, 364, 103, '#ceddf6', 6) +
        line(X(lo), 103, X(hi), 103, blueI, 7) +
        [lo, hi]
          .map(
            (x, j) =>
              point(X(x), 103, 7, blueI) +
              line(X(x), 103, X(x), j ? 155 : 126, blueI, 1.5) +
              txt(X(x), j ? 176 : 145, v + j + '² = ' + x),
          )
          .join('') +
        point(X(a), 103, 8, goldI) +
        line(X(a), 54, X(a), 98, goldI) +
        txt(X(a), 41, a)
      return tryI(
        'Encontre os quadrados vizinhos',
        svg(chart),
        lo +
          ' e ' +
          hi +
          ' • ' +
          (lo < a && a < hi
            ? 'O valor fica entre os dois.'
            : a < lo
              ? 'Teste um limite menor.'
              : 'Teste um limite maior.'),
        v,
        1,
        8,
        'Limite inferior',
      )
    }
    case 'angulos': {
      const v = val(1, a - 2),
        pts = range(a).map((k) => [
          200 + 82 * Math.sin((k * 2 * Math.PI) / a),
          95 - 82 * Math.cos((k * 2 * Math.PI) / a),
        ])
      const chart =
        poly(pts.map((p) => p.join(',')).join(' '), blueI) +
        join(v, (j) =>
          poly(
            [pts[0], pts[j + 1], pts[j + 2]].map((p) => p.join(',')).join(' '),
            [tealI, blueI, '#cc6817'][j % 3],
          ),
        ) +
        point(...pts[0], 6, goldI)
      return tryI(
        'Cubra o polígono com triângulos',
        svg(chart),
        v +
          ' × 180° = ' +
          v * 180 +
          '° • ' +
          (v === a - 2 ? 'Cobertura completa' : 'Ainda há área livre.'),
        v,
        1,
        a - 2,
        'Triângulos',
        v * 180,
      )
    }
    case 'porcentagem': {
      const v = val(0, 25),
        up = a * 1.2,
        base = !sol && S.oldBase ? a : up,
        discount = (base * v) / 100,
        result = up - discount
      const opts = flex(
        btn('Valor inicial', 'edit({oldBase:true})', !!S.oldBase) +
          btn('Após aumento', 'edit({oldBase:false})', !S.oldBase),
      )
      return make(
        'Escolha a base do desconto',
        scalesI([
          ['Inicial', a],
          ['Após +20%', up],
          ['Resultado', result],
        ]),
        v +
          '% de ' +
          fmt(base) +
          ' = ' +
          fmt(discount) +
          ' • ' +
          fmt(up) +
          ' − ' +
          fmt(discount) +
          ' = ' +
          fmt(result),
        opts + knobI(v, 0, 50, 'Desconto (%)', 5),
        result,
      )
    }
    default:
      throw Error('Tema ausente ' + t)
  }
}
function concisePrompt() {
  return D.q
}

function fractionWork(a, b) {
  const n = a * (a - 1),
    d = (a + b) * (a + b - 1)
  const gcd = (x, y) => (y ? gcd(y, x % y) : x)
  const r = gcd(n, d)
  return a + '/' + (a + b) + ' × ' + (a - 1) + '/' + (a + b - 1) + ' = ' + n / r + '/' + d / r
}
function moveSep(i, n) {
  const pair = [...(S.sep || [0, 1])]
  let k = pair[i]
  do {
    k = (k + 1) % n
  } while (k === pair[1 - i])
  pair[i] = k
  const snap = pair
    .slice()
    .sort((p, q) => p - q)
    .join(',')
  edit({ sep: pair.slice().sort((x, y) => x - y), seen: [...new Set([...(S.seen || []), snap])] })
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
    n.inputMode = 'numeric'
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
  if (D.t === 'fracoes')
    text = 'Grupos usados · ' + (S.uses || [0, 1, 2]).length + ' de 6 • ' + text
  if (D.t === 'decimal')
    text = 'Posições · ' + (S.used || []).map((x) => digitsI()[x]).join(' ') + ' • ' + text
  if (D.t === 'fila') text += ' • Posições marcadas ' + (S.marks || []).map((i) => i + 1).join(', ')
  if (D.t === 'condicional')
    text +=
      ' • ' +
      (S.marks || [])
        .map((i) => ['Cara e cara', 'Cara e coroa', 'Coroa e cara', 'Coroa e coroa'][i])
        .join(', ')
  if (D.t === 'contagem' && S.v != null) {
    const b = digitsI()[1]
    text += ' • Bloqueio ' + letters[Math.floor(S.v / b)] + ((S.v % b) + 1)
  }
  const control = get('board').querySelector('.knobI input')
  if (control) text = control.parentElement.innerText.trim() + ' ' + control.value + ' • ' + text
  const aid = [book.aid?.[id] ? 'dica' : '', book.examples?.[id] ? 'exemplo' : ''].filter(Boolean)
  return text.replace(/\s+/g, ' ') + (aid.length ? ' • Apoio usado · ' + aid.join(' e ') : '')
}
function simpleHelp() {
  const v = number(ans),
    [a, b, c, d] = digitsI()
  if (!Number.isFinite(v)) return ''
  switch (D.t) {
    case 'decimal':
      if (
        String(ans).trim().length === 3 &&
        String(ans).split('').sort().join('') === digitsI().sort().join('')
      )
        return 'Você usou os três algarismos. Experimente trocar as posições para aumentar o valor.'
      break
    case 'igualdade':
      if (v === b - a) return 'Esse é o total das duas peças. Quanto cabe a cada uma?'
      break
    case 'mdc':
      if (v > 0 && v % a === 0 && v % b === 0)
        return 'Os sinais coincidem nesse instante. Procure uma coincidência anterior, depois da partida.'
      break
    case 'divisao-euclidiana':
      if (v >= b || v < 0)
        return 'O resto deve estar entre 0 e ' + (b - 1) + '. Retire apenas grupos completos.'
      break
    case 'fracoes':
      if (v === a / 2)
        return 'Essa é a quantidade após o primeiro uso. Agora retire um terço do que ficou.'
      break
    case 'area':
      if (v === a * b) return 'Você encontrou a área da placa inteira. Falta descontar o recorte.'
      break
    case 'potencias':
      if (v < 0 && v * v === a)
        return 'O quadrado confere. A raiz principal precisa ser não negativa.'
      break
    case 'circulo':
      if (v === a * a)
        return 'Esse valor vale para o disco inteiro. Que parte dele é coberta por 90°?'
      break
    case 'coordenadas':
      if (v === c + d) return 'Você percorreu os dois eixos. O trecho direto é a diagonal.'
      break
    case 'probabilidade':
      if (Math.abs(v - (a / (a + b)) ** 2) < 1e-6)
        return 'Você repetiu a primeira chance. Depois de tirar uma peça A, há uma a menos no total e no grupo A.'
      break
    case 'equacao':
      if (v === (a - b) / 2) return 'Esse é o menor dos dois valores. A pergunta pede o maior.'
      break
    case 'operacoes':
      if ((v - 1) * b >= a && Number.isInteger(v))
        return 'O pedido cabe. Teste se uma caixa a menos também funciona.'
      break
    case 'caminhos':
      if (v === a + b)
        return 'Você contou os passos de uma rota. Quantas ordens diferentes esses passos podem ter?'
      break
    case 'trigonometria':
      if (v === (a * b) / 2)
        return 'O segundo lado só seria a altura se formasse um ângulo reto. Use o seno do ângulo indicado.'
      break
    case 'condicional':
      if (v === 0.5)
        return 'Há dois resultados com exatamente uma cara. Confira se duas caras também atendem à condição.'
      break
    case 'gavetas':
      if (v === 3 * a)
        return 'Esse total ainda cabe com três em cada caixa. O que muda com a peça seguinte?'
      break
  }
  return ''
}

function takeSix(k) {
  const used = S.uses ?? [0, 1, 2]
  edit({ uses: used.includes(k) ? used.filter((i) => i !== k) : [...used, k] })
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
  'Teste duas posições vizinhas. A distância é uma posição, mas quantas pessoas ficam entre elas?',
  'Confira a conta no sentido inverso. Duplique o custo de um reparo e some a taxa uma única vez.',
  'Separe o último livro. Ele cabe em alguma das sete caixas já completas?',
  'Confira a partida sugerida nas duas tabelas. O tempo precisa ser divisível pelos dois intervalos.',
  'Das 14h40 às 15h, só parte da primeira hora pertence à reunião.',
  'A diferença é pequena. Arredondar para quilos inteiros pode esconder uma sobrecarga.',
  'Compare 10% do preço de partida e 10% do preço reajustado. Os valores em reais coincidem?',
  'Imagine uma malha. Cada quadrado passa a ter três colunas e três linhas.',
  'Comprimento de borda se mede em metros. Para descontar a parte do jardim, procure metros quadrados.',
  'Se uma pessoa usa os dois canais, ela aparece em ambas as listas. Quantas vezes deve entrar no resultado?',
  'Escolha um único material. Quantos acabamentos ele admite antes de aplicar as restrições?',
  'Faça um teste com 16 pessoas distribuídas igualmente. Alguém precisa ocupar a quinta vaga?',
  'Após sair uma premiada, conte as premiadas e todas as fichas que restaram na urna.',
  'Imagine que o código é gerado na preparação do pedido. Algum pedido enviado ficaria sem código?',
  'A soma dos trechos mede o percurso com uma curva. A linha reta fecha o triângulo.',
  'Compare o primeiro e o segundo uso. Observe quanto a diferença entre os planos diminui.',
  'Escreva as duas compras lado a lado e elimine os ingressos que se repetem.',
  'Eleve o comprimento escolhido ao quadrado e verifique se a área ultrapassa 70 cm².',
  'Escreva 8 como 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 e aplique a regra da função.',
  'Imagine a nova linha e a nova coluna. As duas faixas de 12 cobrem também a interseção?',
  'Experimente um quadrilátero. Uma diagonal forma dois triângulos. A regra proposta funciona nesse caso?',
  'Quantas regiões de 90° cabem em uma volta de 360°?',
  'Substitua a largura sugerida na relação entre os quadrados dos lados e da diagonal.',
  'Três pirâmides com a mesma área de base e altura têm, juntas, o volume do prisma correspondente.',
  'Imagine acrescentar uma segunda embalagem idêntica atrás da primeira. Que vista permite perceber essa mudança?',
]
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
