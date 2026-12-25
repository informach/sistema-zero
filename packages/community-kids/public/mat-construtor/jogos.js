// O que muda de um caso para o outro da mesma resposta: o número que a criança montou (`valor`), o
// recado do que ela montou errado (`engano`), os enganos dos laboratórios e o desenho do acerto.
let valor = null,
  engano = '',
  enganos = [],
  fim = ''
const muda = (t, acao, pode = true) => btn(t, acao + ';change()', false, pode ? '' : 'disabled')
const marca = (j, t, nome) =>
  btn(t, 'toggle(' + j + ')', s.a.includes(j), nome ? 'aria-label="' + nome + '"' : '')
// Botões que só existem no brinquedo: no cartão de desafio fica o desenho parado.
const controles = (...lista) => (cardMode ? '' : row(lista.join('')))
const etiqueta = (t) => (cardMode ? '' : tag(t))
const contador = (nome, max, { chave = 'n', passo = 1, min = 0, unidade = '' } = {}) => {
  const agora = s[chave]
  return controles(
    btn(
      '−',
      's.' + chave + '-=' + passo + ';change()',
      false,
      'aria-label="Diminuir ' + nome.toLowerCase() + '" ' + (agora - passo < min ? 'disabled' : ''),
    ),
    tag(nome + ': ' + agora + unidade),
    btn(
      '+',
      's.' + chave + '+=' + passo + ';change()',
      false,
      'aria-label="Aumentar ' + nome.toLowerCase() + '" ' + (agora + passo > max ? 'disabled' : ''),
    ),
  )
}
const milhar = (t) => t.toLocaleString('pt-BR', { useGrouping: 'always' })
const soma = (lista) => (lista.length ? lista.map(milhar).join(' + ') + ' = ?' : '')

// 1. A caixa dos pares
const CONTAR = {
  1: [
    4,
    4,
    () => GRUPO.mao(),
    'Mão',
    'Marque as mãos, uma por uma. Quanto a conta aumenta a cada mão?',
  ],
  2: [
    1,
    3,
    () => GRUPO.livros(),
    'Prateleira',
    'Marque as prateleiras, uma por uma. Quanto a conta aumenta a cada uma?',
  ],
  3: [
    1,
    3,
    () => GRUPO.cadeiras(),
    'Fileira',
    'Marque as fileiras, uma por uma. Quantas cadeiras há em cada uma?',
  ],
  5: [
    2,
    4,
    () => GRUPO.cachorro(),
    'Cachorro',
    'Marque os cachorros, um por um. Quanto a conta aumenta a cada um?',
  ],
  7: [1, 2, () => GRUPO.ovos(), 'Caixa', 'Marque as caixas, uma por uma. Cada caixa tem 1 dúzia.'],
  8: [
    4,
    7,
    () => GRUPO.bicicleta(),
    'Bicicleta',
    'Marque as bicicletas, uma por uma. Quanto a conta aumenta a cada uma?',
  ],
  4: [
    4,
    7,
    (j) => (j < 4 ? GRUPO.triciclo() : GRUPO.bicicleta()),
    'Brinquedo',
    'Marque os brinquedos, um por um. Os triciclos vêm primeiro.',
  ],
  11: [
    1,
    5,
    (j) => GRUPO.paes(j === 4 ? 1 : 4),
    'Fileira',
    'Marque as fileiras, uma por uma. Os lugares vazios são dos pães comidos.',
  ],
}
function caixaDosPares() {
  if (i) {
    const [colunas, quantos, desenho, nome, faz] = CONTAR[i]
    return {
      tela: emColunas(
        colunas,
        range(quantos).map((j) =>
          cardMode ? desenho(j) : marca(j, desenho(j), nome + ' ' + (j + 1)),
        ),
      ),
      faz,
    }
  }
  const cores = ['#7656e4', '#f56b46', '#06ac92', '#ffad22', '#368aff', '#ee5591'],
    nomes = ['duas listras', 'bolinhas', 'estrela', 'raios', 'zigue-zague', 'quadrados'],
    enfeites = [
      '<path stroke="white" stroke-width="5" d="M25 38h35M25 49h35"/>',
      rep(
        5,
        (k) =>
          '<circle cx="' +
          (k === 4 ? 42 : 34 + (k % 2) * 16) +
          '" cy="' +
          (k === 4 ? 51 : k < 2 ? 38 : 64) +
          '" r="4" fill="white"/>',
      ),
      '<path fill="white" d="m42 31 5 12 12 1-10 9 3 12-10-7-11 7 3-12-9-9 12-1z"/>',
      '<path d="M43 30 29 51H41L35 70 56 44H44L54 30Z" fill="#fff"/>',
      '<path d="M25 40 34 46 42 40 51 46 60 40M25 54 34 60 42 54 51 60 60 54" fill="none" stroke="white" stroke-width="4"/>',
      rep(
        3,
        (k) =>
          '<rect x="' +
          (31 + 12 * (k % 2)) +
          '" y="' +
          (32 + k * 12) +
          '" width="9" height="9" rx="2" fill="white"/>',
      ),
    ],
    meia = (j) =>
      '<svg viewBox="0 0 75 123" aria-hidden="true"><path d="M24 12H61V84Q61 95 52 101L27 115C4 127 -12 97 8 83L24 71Z" fill="' +
      cores[j] +
      '" stroke="#192852" stroke-width="3"/>' +
      enfeites[j] +
      '<path d="M6 87Q23 86 26 113Q1 123 6 87M59 71Q40 72 46 102Q62 95 59 71" fill="white" opacity=".82"/><rect x="19" y="6" width="47" height="18" rx="6" fill="' +
      cores[j] +
      '" stroke="#192852" stroke-width="3"/><path d="M25 10h35" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/></svg>'
  return {
    tela:
      '<div class="drawer ' +
      (s.k ? 'twoRows' : '') +
      '"><div class=drawerGrid>' +
      rep(6, (j) => {
        const on = s.a.includes(j)
        return (
          '<button class="sock ' +
          (on ? 'hit' : '') +
          '" aria-label="Par com ' +
          nomes[j] +
          '" onclick="toggle(' +
          j +
          ')">' +
          meia(j) +
          meia(j) +
          '<i>' +
          (on ? '✓' : '') +
          '</i></button>'
        )
      }) +
      '</div><div class=handle></div></div>' +
      row(
        btn('Por pares', 's.k=0;change()', !s.k) + btn('Em duas filas', 's.k=1;change()', !!s.k),
      ) +
      '<div class=pairCount>' +
      rep(6, (j) => '<i class="' + (j < s.a.length ? 'lit' : '') + '"></i>') +
      '<span>' +
      s.a.length +
      ' de 6 pares</span></div>',
    faz: s.k
      ? 'Cada fila tem uma meia de cada par. Quantas meias há em cada fila?'
      : 'Marque os pares, um por um. Quanto a conta aumenta a cada par?',
  }
}

// 2. A corrida dos ponteiros: minutos depois das 9h no começo, sentido e hora da outra ponta.
const RELOGIO = { 49: [0, 1], 50: [40, 1], 51: [50, 1, 80], 52: [70, -1] }
function relogio() {
  const [inicio, sentido, outra] = RELOGIO[i],
    hora = (t) => 9 + Math.floor(t / 60) + 'h' + (t % 60 ? String(t % 60).padStart(2, '0') : ''),
    lado = (t, nome) => '<div style="width:215px;max-width:100%">' + clock(t) + '</div>' + tag(nome)
  if (outra && cardMode)
    return {
      tela: emColunas(
        2,
        [lado(inicio, 'Começou'), lado(outra, 'Terminou')].map((h) => '<div>' + h + '</div>'),
      ),
    }
  return {
    tela:
      clock(inicio + sentido * s.n) +
      (s.n ? '' : tag((sentido > 0 ? 'Começou às ' : 'Terminou às ') + hora(inicio))) +
      (s.n ? tag((sentido > 0 ? 'Andou ' : 'Voltou ') + s.n + ' minutos') : '') +
      controles(
        muda(sentido > 0 ? '+ 5 minutos' : 'Voltar 5 minutos', 's.n+=5', s.n < 95),
        muda('Desfazer', 's.n-=5', s.n > 0),
      ),
    faz:
      sentido < 0
        ? 'Volte o relógio 5 minutos de cada vez, até completar a duração.'
        : outra
          ? 'Ande com o relógio até a hora do fim. Quantos minutos passaram?'
          : 'Ande com o relógio 5 minutos de cada vez, até completar a duração.',
  }
}

// 3. A pista dos saltos: começo, tamanho do salto e quantos números aparecem.
const PISTA = { 23: [2, 3, 5], 41: [2, 3, 4], 42: [5, 4, 6], 43: [7, 6, 10], 44: [50, -4, 6] }
function saltos() {
  const [inicio, passo, quantos] = PISTA[i],
    lab = i === 23,
    r = {
      tela:
        pista(
          range(quantos).map((j) => inicio + j * passo),
          range(quantos).map((j) => (lab ? (j ? j + 'º salto' : 'saída') : j + 1 + 'º')),
          s.n + 1,
        ) +
        controles(
          muda(passo > 0 ? 'Saltar + ' + passo : 'Saltar − ' + -passo, 's.n++', s.n < quantos - 1),
          muda('Voltar 1 salto', 's.n--', s.n > 0),
        ),
      faz: lab
        ? 'Dê os saltos, um por um. O 2 é a saída e não conta como salto.'
        : 'O ' + inicio + ' já é o primeiro. Dê os saltos e olhe o lugar de cada número.',
    }
  if (lab)
    Object.assign(r, {
      pergunta: 'Saia do 2 e dê 4 saltos de 3. Em qual número você chega?',
      certo: 14,
      errados: [
        [11, 'No 11 você deu só 3 saltos. A saída não conta como salto.'],
        [12, '12 são só os 4 saltos de 3. Você saiu do 2, não do zero.'],
        [17, 'No 17 você deu 5 saltos. São 4.'],
      ],
      conta: 'Do 2, os saltos chegam em 5, 8, 11 e 14.',
    })
  return r
}

// 4. A fita em seis partes: partes, medida conhecida, quantas partes ela cobre e quantas pintar.
const FITA = { 57: [6, 12, 6, 0], 59: [8, 48, 8, 3], 60: [6, 15, 3, 6] }
function fita() {
  if (i === 58) {
    const tira = (y, p, q, nome) =>
      rep(
        p,
        (k) =>
          rect(10 + (k * 440) / p, y, 440 / p, 46, k < q ? gold : 'white', 3) +
          tx(10 + ((k + 0.5) * 440) / p, y + 31, nome, 20),
      )
    return {
      tela:
        svg(460, 134, tira(8, 2, 1, '1/2') + tira(78, 6, s.n, '1/6')) +
        contador('Partes pintadas', 6),
      faz: 'Pinte a fita de baixo até o pedaço amarelo ficar do tamanho do de cima.',
    }
  }
  const [partes, medida, cobre, pinta] = FITA[i],
    certo = medida / cobre,
    max = certo + 2,
    escala = 440 / (max * partes),
    L = medida * escala,
    cada = (s.n || certo) * escala
  return {
    tela:
      svg(
        460,
        150,
        rect(8, 26, L, 34, red, 3) +
          tx(8 + L / 2, 18, medida + ' cm', 18) +
          (cardMode
            ? rep(partes, (j) =>
                rect(8 + (j * L) / cobre, 82, L / cobre, 34, j < pinta ? gold : mint, 3),
              ) + tx(8 + (partes * L) / cobre / 2, 140, partes + ' partes iguais', 17)
            : s.n
              ? rep(
                  partes,
                  (j) =>
                    rect(8 + j * cada, 82, cada, 34, j < pinta ? gold : mint, 3) +
                    (cada > 17 ? tx(8 + (j + 0.5) * cada, 105, s.n, 16) : ''),
                )
              : tx(230, 104, partes + ' partes iguais: ? cm em cada', 17)),
      ) + contador('Em cada parte', max, { unidade: ' cm' }),
    faz:
      i === 60
        ? 'Mude o tamanho das partes até 3 delas ficarem do tamanho dos 15 cm.'
        : 'Mude o tamanho das partes até elas terminarem junto com a fita.',
    ...(i === 57 && {
      valor: s.n,
      falta: s.n ? '' : 'Escolha o tamanho de cada parte.',
      engano: s.n > 4 ? '6 partes de ' + s.n + ' cm fazem ' + 6 * s.n + ' cm. A fita tem 12.' : '',
    }),
  }
}

// 5. Os pratos do mercado: peças e peso solto de cada lado, o que é a peça, a unidade e o passo.
const PRATOS = {
  38: [1, 'peso:35 g', 0, 'peso:80 g', 'pacote', ' g', 5, 35, 80],
  39: [3, 5, 0, 26, 'caixa', '', 1, 5, 26],
  40: [3, 0, 1, 10, 'caixa', '', 1, 0, 10],
}
function pratos() {
  const { n, m } = s
  if (i === 30) {
    const caixas = (t) => Array(t).fill('caixa:4 kg')
    return {
      tela:
        balanca(caixas(n), caixas(m)) +
        contador('Caixas à esquerda', 6) +
        contador('Caixas à direita', 6, { chave: 'm' }),
      faz: 'A balança está presa. Mude as caixas e diga qual lado vai descer quando ela soltar.',
      pergunta: 'Cada caixa pesa 4 kg. Qual prato pesa mais?',
      opcoes: ['Esquerdo', 'Os dois pesam igual', 'Direito'],
      certo: ['Esquerdo', 'Os dois pesam igual', 'Direito'][1 + Math.sign(m - n)],
      errados: [
        [
          'Esquerdo',
          'O esquerdo tem ' +
            n +
            (n === 1 ? ' caixa' : ' caixas') +
            '. Conte também as caixas do outro lado.',
        ],
        [
          'Direito',
          'O direito tem ' +
            m +
            (m === 1 ? ' caixa' : ' caixas') +
            '. Conte também as caixas do outro lado.',
        ],
        [
          'Os dois pesam igual',
          'Para pesar igual, os dois lados precisam do mesmo número de caixas.',
        ],
      ],
      conta: 'À esquerda há ' + 4 * n + ' kg e à direita há ' + 4 * m + ' kg.',
      fim: balanca(caixas(n), caixas(m), m - n),
    }
  }
  if (i === 31) {
    const c = 11 - n,
      certo = c === 6 ? 'Empate' : c > 6 ? 'C' : 'B',
      pesos = { A: 4, B: 6, C: c }
    return {
      tela:
        emColunas(
          3,
          ['A', 'B', 'C'].map((t) =>
            figura(
              130,
              130,
              150,
              tx(65, 22, t, 24) +
                '<g transform="translate(65 86) scale(2.4)">' +
                coisa('caixa:' + pesos[t] + ' kg', 0, 0) +
                '</g>',
            ),
          ),
        ) +
        controles(muda('Tirar 1 kg da C', 's.n++', c > 1), muda('Pôr 1 kg na C', 's.n--', c < 11)),
      faz: 'Mude o peso da caixa C, se quiser. Depois compare as três.',
      pergunta: 'Qual caixa pesa mais? Se as duas mais pesadas forem iguais, escolha empate.',
      opcoes: ['A', 'B', 'C', 'Empate'],
      certo,
      errados: [
        ['A', 'A caixa A tem 4 kg. Há caixa mais pesada.'],
        [
          'B',
          certo === 'Empate'
            ? 'A caixa B tem 6 kg, mas outra caixa pesa o mesmo.'
            : 'A caixa B tem 6 kg. Há caixa mais pesada.',
        ],
        [
          'C',
          certo === 'Empate'
            ? 'A caixa C tem 6 kg, mas outra caixa pesa o mesmo.'
            : 'A caixa C tem ' + c + ' kg. Há caixa mais pesada.',
        ],
        ['Empate', 'No empate, as duas caixas mais pesadas são iguais. Compare os números.'],
      ],
      conta:
        'Os pesos são 4 kg, 6 kg e ' +
        c +
        ' kg.' +
        (certo === 'Empate' ? ' As caixas B e C empatam.' : ' O maior é o da caixa ' + certo + '.'),
    }
  }
  if (i === 37)
    return {
      tela:
        balanca(
          [...Array(2).fill('bolinha'), ...Array(n).fill('nova')],
          Array(8).fill('bolinha'),
          8 - 2 - n,
        ) +
        controles(muda('Pôr 1 bolinha', 's.n++', n < 10), muda('Tirar 1 bolinha', 's.n--', n > 0)),
      faz: 'Ponha bolinhas no lado mais leve até a balança ficar reta.',
    }
  const [pe, soltoE, pd, soltoD, tipo, unidade, passo, e, d] = PRATOS[i],
    // Tirar o mesmo dos dois lados não muda o equilíbrio.
    tirou = m > 0,
    solto = (t, menos) =>
      typeof t === 'number' ? Array(Math.max(0, t - menos)).fill('bolinha') : [t],
    menosB = tirou && i === 39 ? 5 : 0,
    menosC = tirou && i === 40 ? 1 : 0,
    peca = tipo + ':' + (n ? n + unidade : '?')
  return {
    tela:
      balanca(
        [...solto(soltoE, menosB), ...Array(pe - menosC).fill(peca)],
        [...solto(soltoD, menosB), ...Array(pd - menosC).fill(peca)],
        n ? pd * n + d - pe * n - e : 0,
      ) +
      (i === 38
        ? ''
        : controles(
            muda(
              i === 39 ? 'Tirar 5 bolinhas de cada lado' : 'Tirar 1 caixa de cada lado',
              's.m=1',
              !tirou,
            ),
            muda('Pôr de volta', 's.m=0', tirou),
          )) +
      contador(i === 38 ? 'No pacote' : 'Em cada caixa', i === 38 ? 100 : 12, { passo, unidade }),
    faz:
      i === 38
        ? 'Teste um peso para o pacote. A balança fica reta quando os dois lados pesam igual.'
        : 'Tire o que é igual dos dois lados. Depois teste um peso para a caixa.',
  }
}

// 6. O bloco escondido
const BLOCO = { 77: [2, 2, 2], 78: [3, 2, 2], 79: [4, 2, 3], 80: [5, 2, 2] }
// As três peças do bloco de 3 por 2 por 2, com as casas numeradas de 0 a 11.
const PECAS = [[0, 1, 3, 4, 10], [9], [2, 5, 6, 7, 8, 11]]
const casa3d = (k, cor) => [k % 3, Math.floor(k / 3) % 2, Math.floor(k / 6), cor]
function blocoEscondido() {
  const cores = ['amarelo', 'verde', 'azul']
  if (BLOCO[i]) {
    const [w, d, h] = BLOCO[i],
      lista = bloco(w, d, h).map((c, j) => (i === 80 && j >= 12 ? [...c.slice(0, 3), 'vazio'] : c))
    return {
      tela:
        cubos(i === 80 && cardMode ? lista.slice(0, 12) : lista, s.n && !cardMode ? 34 : 0) +
        controles(btn(s.n ? 'Juntar as camadas' : 'Separar as camadas', 's.n=1-s.n;change()')),
      faz:
        i === 80
          ? 'Separe as camadas. As linhas tracejadas são os lugares vazios.'
          : 'Separe as camadas para ver os cubinhos escondidos.',
    }
  }
  if (i === 134)
    return {
      tela:
        molde(s.n) +
        controles(
          muda('Dobrar um pouco', 's.n++', s.n < 3),
          muda('Abrir um pouco', 's.n--', s.n > 0),
        ),
      faz: 'O 1 fica no chão. Dobre o molde aos poucos, até fechar o cubo.',
    }
  // A primeira peça já está no lugar. As outras entram onde a criança toca, se couberem.
  if (s.pieces[0]?.length !== 5) s.pieces = [[...PECAS[0]]]
  const postas = s.pieces,
    usadas = postas.flatMap((p, j) => (p ? p.map((k) => [k, j]) : [])),
    dono = (k) => usadas.find(([t]) => t === k)?.[1],
    andar = (z) =>
      box(
        z ? 'Andar de cima' : 'Andar de baixo',
        '<div class=grid style="grid-template-columns:repeat(3,auto);justify-content:center">' +
          rep(6, (t) => {
            const k = z * 6 + t,
              j = dono(k)
            return j === undefined
              ? btn('', 'porPeca(' + k + ')', false, 'aria-label="Lugar vazio ' + (k + 1) + '"')
              : '<div class=cell style="background:' +
                  LADOS[cores[j]][1] +
                  '">' +
                  (j + 1) +
                  '</div>'
          }) +
          '</div>',
      )
  window.porPeca = (k) => {
    const j = s.pick
    // A Peça 3 só cabe num canto. A Peça 2 é um cubinho e cabe em qualquer lugar vazio.
    const casas = j === 1 ? [k] : PECAS[2]
    if (casas.some((t) => dono(t) !== undefined && dono(t) !== j)) {
      pose(1)
      return msg('A Peça ' + (j + 1) + ' não cabe: outra peça está no caminho.')
    }
    if (!casas.includes(k)) {
      pose(1)
      return msg('A Peça ' + (j + 1) + ' não alcança esse lugar.')
    }
    s.pieces[j] = casas
    change()
  }
  const faltam = 12 - usadas.length
  return {
    tela:
      cubos(usadas.map(([k, j]) => casa3d(k, cores[j]))) +
      row(andar(0) + andar(1)) +
      row(
        [1, 2]
          .map((j) =>
            btn(
              cubos(PECAS[j].map((k) => casa3d(k, cores[j]))).replace(
                'class=art',
                'style="width:' + [0, 34, 66][j] + 'px;display:block;margin:auto"',
              ) +
                'Peça ' +
                (j + 1),
              's.pick=' + j + ';change()',
              s.pick === j,
            ),
          )
          .join('') +
          muda('Tirar a Peça ' + (s.pick + 1), 'delete s.pieces[s.pick]', !!postas[s.pick]),
      ),
    faz: 'A Peça 1 já está no lugar. Escolha outra peça e toque em um lugar vazio.',
    falta: faltam
      ? faltam === 1
        ? 'Ainda há 1 lugar vazio.'
        : 'Ainda há ' + faltam + ' lugares vazios.'
      : '',
    conta: 'As três peças enchem os dois andares, sem buraco: 5 + 1 + 6 = 12 cubinhos.',
  }
}

// 7. Gira e confere
function gira() {
  const { n } = s,
    inicio = i === 28 ? 0 : 90,
    r = {
      tela:
        giro(i === 136 ? 'peca' : 'seta', inicio, n) +
        (n && i !== 28 ? tag('Quartos de volta: ' + n) : '') +
        controles(
          muda('Girar 1 quarto', 's.n++', n < (i === 28 ? 4 : 8)),
          muda('Voltar 1 quarto', 's.n--', n > 0),
        ),
      faz:
        i === 28
          ? 'Gire até a seta apontar para baixo. Conte cada quarto de volta.'
          : 'Gire no sentido do relógio, um quarto de cada vez.',
    }
  if (i === 28)
    Object.assign(r, {
      pergunta:
        'A seta começou para cima. Gire até ela apontar para baixo. Quantos quartos de volta ela deu?',
      falta: n === 2 ? '' : 'Gire a seta até ela apontar para baixo.',
      certo: 2,
      errados: [
        [1, 'Com 1 quarto de volta a seta aponta para a direita.'],
        [4, 'Com 4 quartos a seta dá a volta inteira e aponta para cima.'],
        [3, 'Com 3 quartos a seta aponta para a esquerda.'],
      ],
      conta: 'De cima para a direita, e da direita para baixo: 2 quartos, ou meia volta.',
    })
  return r
}

// 8. O chão e a cerca: fileiras, quadradinhos por fileira, casas sem piso e casas do tapete.
const CHAO = {
  73: [2, 6, [], []],
  74: [3, 5, [], []],
  75: [4, 6, [], [13, 14, 15, 16, 17]],
  76: [5, 5, [3, 4, 8, 9], []],
}
const BORDA = { 69: [5, 2], 70: [3, 3], 71: [5, 3] }
function chaoECerca() {
  const { a, n, m } = s
  if (i === 27) {
    const L = a.length
    return {
      tela:
        '<div class=grid style="grid-template-columns:repeat(6,auto)">' +
        rep(36, (j) =>
          marca(
            j,
            '',
            (a.includes(j) ? 'Tirar' : 'Pôr') +
              ' o quadradinho ' +
              ((j % 6) + 1) +
              ' da linha ' +
              (Math.floor(j / 6) + 1),
          ),
        ) +
        '</div>',
      faz: 'Toque para pôr ou tirar quadradinhos. Depois conte a sua figura.',
      pergunta: 'Mude o desenho. Quantos quadradinhos tem a sua figura?',
      falta: !L
        ? 'Ponha pelo menos um quadradinho.'
        : a.toString() === '0,1,2,6,7,8,12,13,14'
          ? 'Mude o desenho: ponha ou tire quadradinhos.'
          : '',
      certo: L,
      errados: [
        [L + 2, 'Com ' + (L + 2) + ', algum quadradinho foi contado mais de uma vez.'],
        [L - 1, 'Com ' + (L - 1) + ', um quadradinho ficou sem contar.'],
        [L + 1, 'Com ' + (L + 1) + ', um quadradinho foi contado duas vezes.'],
      ].filter(([t]) => t > 0),
      conta: 'Sua figura cobre ' + L + (L === 1 ? ' quadradinho.' : ' quadradinhos.'),
    }
  }
  if (CHAO[i]) {
    const [r, c, fora, tapete] = CHAO[i],
      livres = (y) =>
        range(c)
          .map((x) => y * c + x)
          .filter((k) => !fora.includes(k) && !tapete.includes(k))
    window.pintar = (k) => {
      const lista = m ? livres(Math.floor(k / c)) : [k],
        tudo = lista.every((t) => s.a.includes(t))
      s.a = tudo ? s.a.filter((t) => !lista.includes(t)) : [...new Set([...s.a, ...lista])]
      change()
    }
    return {
      tela:
        '<div class=grid style="grid-template-columns:repeat(' +
        c +
        ',auto)">' +
        rep(r * c, (k) =>
          fora.includes(k)
            ? '<span></span>'
            : tapete.includes(k)
              ? '<div class=cell style="background:' + gold + '"></div>'
              : btn(
                  '',
                  'pintar(' + k + ')',
                  a.includes(k),
                  'aria-label="Fileira ' +
                    (Math.floor(k / c) + 1) +
                    ', quadradinho ' +
                    ((k % c) + 1) +
                    '"',
                ),
        ) +
        '</div>' +
        row(
          btn('Pintar um', 's.m=0;change()', !m) + btn('Pintar a fileira', 's.m=1;change()', !!m),
        ),
      faz:
        i === 75
          ? 'O tapete está em amarelo. Pinte os quadradinhos que ficam à vista.'
          : i === 76
            ? 'O canto que falta está vazio. Pinte o chão, uma fileira de cada vez.'
            : 'Pinte o chão, um quadradinho ou uma fileira de cada vez.',
    }
  }
  if (i === 72) {
    const lado = n || 5
    return {
      tela:
        svg(
          240,
          200,
          rect(120 - lado * 10, 96 - lado * 10, lado * 20, lado * 20, '#def6ed', 0) +
            tx(120, 102, n ? n + ' cm' : '? cm', 20) +
            tx(120, 192 - 0, '', 1),
        ) +
        etiqueta(n ? n + ' + ' + n + ' + ' + n + ' + ' + n + ' = ?' : 'O contorno tem 20 cm') +
        contador('Lado', 9, { unidade: ' cm' }),
      faz: 'Mude o lado do quadrado até o contorno medir 20 cm.',
    }
  }
  const [w, h] = BORDA[i],
    X = w * 40,
    Y = h * 40,
    ordem = [w, h, w, h]
  return {
    tela:
      svg(
        X + 120,
        Y + 70,
        rect(60, 34, X, Y, '#def6ed', 0) +
          a
            .map(
              (j) =>
                '<g stroke="#db4e24" stroke-width="7">' +
                path(
                  [
                    'M60 34h' + X,
                    'M' + (60 + X) + ' 34v' + Y,
                    'M60 ' + (34 + Y) + 'h' + X,
                    'M60 34v' + Y,
                  ][j],
                ) +
                '</g>',
            )
            .join('') +
          tx(60 + X / 2, 24, w + ' cm') +
          tx(60 + X / 2, 58 + Y, w + ' cm') +
          tx(28, 40 + Y / 2, h + ' cm') +
          tx(92 + X, 40 + Y / 2, h + ' cm'),
      ) +
      controles(['Em cima', 'Direita', 'Embaixo', 'Esquerda'].map((t, j) => marca(j, t)).join('')) +
      (a.length && !cardMode ? tag(soma(a.map((j) => ordem[j]))) : ''),
    faz: 'Toque nos lados, um por um, até dar a volta no cartão.',
  }
}

// 9. A fábrica de combinações: o que vai nas linhas, nas colunas e o par que não vale.
const PARES = {
  10: [
    ['Pão francês', 'Pão de forma', 'Pão de queijo'],
    ['Ovo', 'Tomate', 'Alface'],
  ],
  13: [
    ['Azul', 'Verde', 'Rosa', 'Branco'],
    ['Sol', 'Balão'],
  ],
  86: [2, 6],
  89: [5, 4, 1],
}
// Uma tabela com o que vai nas linhas, o que vai nas colunas e um botão em cada encontro.
const tabelaDePares = (linhas, colunas, casa) =>
  '<div class=pairGrid><div class=grid style="grid-template-columns:repeat(' +
  (colunas.length + 1) +
  ',auto);align-items:center;justify-items:center"><span></span>' +
  colunas.join('') +
  linhas.map((l, r) => l + rep(colunas.length, (c) => casa(r, c))).join('') +
  '</div></div>'
const moldura = (c) => '<b class="frameShape f' + c + '" style="margin:auto"></b>'
const MOLDURAS = ['quadrada', 'redonda', 'de canto redondo', 'tracejada', 'dupla', 'pontilhada']
const SIMBOLOS = ['★', '◆', '●', '▲', '■']
function tresEscolhas() {
  return {
    tela: emColunas(
      2,
      [
        ['Azul', '#1b5cf3'],
        ['Laranja', '#d2550b'],
      ].map(([nome, cor], k) =>
        box(
          nome,
          tabelaDePares(
            SIMBOLOS.slice(0, 3).map((t) =>
              big(t).replace('class=big', 'class=big style="color:' + cor + '"'),
            ),
            range(3).map(moldura),
            (r, c) => {
              const j = k * 9 + r * 3 + c
              return marca(
                j,
                s.a.includes(j) ? '✓' : '·',
                nome + ', símbolo ' + (r + 1) + ' com moldura ' + MOLDURAS[c],
              )
            },
          ),
        ),
      ),
    ),
    faz: 'Cada lugar das tabelas é um adesivo diferente. Marque uma linha de cada vez.',
  }
}
function somaDasRoletas() {
  if (cardMode) return { tela: row(roleta([1, 2, 3]) + roleta([1, 2, 3])) }
  return {
    tela: tabelaDePares([1, 2, 3].map(big), [1, 2, 3].map(big), (r, c) => {
      const j = r * 3 + c
      return marca(
        j,
        s.a.includes(j) ? r + c + 2 : '+',
        'Uma roleta no ' + (r + 1) + ' e a outra no ' + (c + 1),
      )
    }),
    faz: 'Cada lugar é um jeito de as roletas pararem. Toque em todos e olhe a soma que mais aparece.',
  }
}
function combinacoes() {
  if (i === 87) return tresEscolhas()
  if (i === 88) return somaDasRoletas()
  const [L, C, proibido] = PARES[i],
    adesivo = typeof L === 'number',
    linhas = adesivo ? L : L.length,
    colunas = adesivo ? C : C.length
  if (cardMode)
    return {
      tela:
        box('Símbolos', big(SIMBOLOS.slice(0, linhas).join(' '))) +
        box(
          'Molduras',
          '<div class=pairGrid style="display:flex;gap:14px;justify-content:center">' +
            rep(colunas, moldura) +
            '</div>',
        ),
    }
  // O par proibido é recusado na hora, com o motivo.
  window.marcarPar = (j, nao) => {
    if (nao) {
      pose(1)
      return msg('A estrela não pode usar a moldura redonda.')
    }
    toggle(j)
  }
  return {
    tela:
      '<div class=pairGrid><div class=grid style="grid-template-columns:repeat(' +
      (colunas + 1) +
      ',auto);align-items:center;justify-items:center">' +
      rep((linhas + 1) * (colunas + 1), (j) => {
        const r = Math.floor(j / (colunas + 1)) - 1,
          c = (j % (colunas + 1)) - 1
        if (r < 0 && c < 0) return '<span></span>'
        if (r < 0) return adesivo ? moldura(c) : '<b>' + C[c] + '</b>'
        if (c < 0) return adesivo ? big(SIMBOLOS[r]) : '<b>' + L[r] + '</b>'
        return btn(
          s.a.includes(j) ? '✓' : '·',
          'marcarPar(' + j + ',' + Number(!!proibido && r === 0 && c === 1) + ')',
          s.a.includes(j),
          'aria-label="' +
            (adesivo
              ? 'Símbolo ' + (r + 1) + ' com moldura ' + MOLDURAS[c]
              : L[r] + ' com ' + C[c].toLowerCase()) +
            '"',
        )
      }) +
      '</div></div>',
    faz: proibido
      ? 'Cada lugar da tabela é um par. Marque só os que valem.'
      : 'Cada lugar da tabela é um par diferente. Marque uma linha de cada vez.',
  }
}

// 10. A trilha das setas: colunas, linhas, saída, estrela, pedras e se as colunas têm letras.
const TRILHA = {
  90: [
    6,
    4,
    [0, 0],
    [5, 2],
    [
      [2, 0],
      [3, 1],
    ],
    false,
  ],
  91: [6, 5, [1, 1], null, [], true],
  92: [6, 5, [2, 0], [5, 3], [], true],
}
const SETAS = [
  ['→', 1, 0, 'direita'],
  ['↑', 0, 1, 'cima'],
  ['←', -1, 0, 'esquerda'],
  ['↓', 0, -1, 'baixo'],
]
function trilha() {
  if (i === 29) {
    const x = s.n % 5
    return {
      tela:
        '<div class=grid style="grid-template-columns:repeat(5,auto);justify-items:center;margin:auto">' +
        rep(5, (c) => '<b>' + (c + 1) + '</b>') +
        rep(20, (k) =>
          btn(
            s.m && k === s.n ? '●' : '',
            's.m=1;s.n=' + k + ';change()',
            !!s.m && k === s.n,
            'aria-label="Linha ' + (Math.floor(k / 5) + 1) + ', coluna ' + ((k % 5) + 1) + '"',
          ),
        ) +
        '</div>',
      faz: 'Toque em uma casa do mapa e o ponto vai para lá. Os números do alto são as colunas.',
      pergunta: 'Ponha o ponto em uma casa do mapa. Em que coluna ele ficou?',
      falta: s.m ? '' : 'Toque em uma casa para pôr o ponto.',
      certo: x + 1,
      errados: [1, 2, 3, 4, 5]
        .filter((t) => t !== x + 1)
        .sort((p, q) => Math.abs(p - x - 1) - Math.abs(q - x - 1) || p - q)
        .slice(0, 3)
        .map((t) => [t, 'O ponto não está embaixo do ' + t + '.']),
      conta: 'Subindo em linha reta a partir do ponto, você chega ao ' + (x + 1) + ' do alto.',
    }
  }
  const [colunas, linhas, saida, estrela, pedras, letras] = TRILHA[i],
    andou = [saida]
  for (const j of s.a) andou.push([andou.at(-1)[0] + SETAS[j][1], andou.at(-1)[1] + SETAS[j][2]])
  window.andar = (j) => {
    const [x, y] = andou.at(-1),
      u = x + SETAS[j][1],
      v = y + SETAS[j][2]
    pose(1)
    if (u < 0 || v < 0 || u >= colunas || v >= linhas)
      return msg('O mapa acaba aí. Escolha outra seta.')
    if (pedras.some(([p, q]) => p === u && q === v))
      return msg('Há uma pedra nessa casa. Escolha outra seta.')
    if (s.a.length > 13) return msg('O caminho já está comprido. Desfaça alguns passos.')
    s.a.push(j)
    change()
  }
  return {
    tela:
      mapaDeCasas({ colunas, linhas, letras, trilha: andou, estrela, pedras, numeros: letras }) +
      controles(
        SETAS.map(([t, , , nome], j) =>
          btn(
            t,
            'andar(' + j + ')',
            false,
            'aria-label="Andar para ' + (j % 2 ? '' : 'a ') + nome + '"',
          ),
        ).join(''),
        muda('Desfazer', 's.a.pop()', s.a.length > 0),
      ) +
      (s.a.length && !cardMode ? tag('Passos: ' + s.a.map((j) => SETAS[j][0]).join(' ')) : ''),
    faz: estrela
      ? 'Use as setas para levar o robô até a estrela. Depois conte os passos.'
      : 'Use as setas para andar com o robô, uma casa de cada vez.',
  }
}

// 11. A mesa de pesquisa: título, nomes, números e quais casos são gráfico.
const TABELA = {
  14: ['Empréstimos', ['Segunda', 'Terça', 'Quarta'], [13, 21, 16]],
  15: ['Votos no bicho preferido', ['Gato', 'Cão', 'Peixe'], [12, 17, 5]],
  16: ['Frutas da cesta', ['Maçãs', 'Peras', 'Ao todo'], [15, null, 37]],
  17: ['Copos servidos na festa', ['Suco', 'Água', 'Leite'], [8, 14, 6]],
  18: ['Folhas usadas na oficina', ['Manhã', 'Tarde'], [23, 18]],
  19: ['Ingressos vendidos', ['Sábado', 'Domingo', 'Os dois dias'], [26, null, 60]],
}
const GRAFICO = {
  94: ['Votos no brinquedo preferido', ['Bola', 'Boneca', 'Pipa'], [4, 10, 7]],
  95: ['Votos no brinquedo preferido', ['Bola', 'Boneca', 'Pipa'], [4, 10, 7]],
  96: ['Livros lidos por mês', ['Março', 'Abril', 'Maio'], [6, 9, 14]],
  97: ['30 crianças escolheram uma cor', ['Verde', 'Azul', 'Rosa', 'Laranja'], [7, 12, 5, null]],
}
function pesquisa() {
  const { a, n, m } = s
  if (i === 32) {
    const livros = [
        [8, 12, 6],
        [9, 14, 10],
      ],
      certo = n && m ? livros[n - 1][m - 1] : null,
      onde = (t) => {
        const r = livros.findIndex((linha) => linha.includes(t))
        return 'linha ' + 'AB'[r] + ', coluna ' + (livros[r].indexOf(t) + 1)
      }
    return {
      tela:
        '<div class=dataTable><strong>Livros na estante</strong></div><div class=grid style="grid-template-columns:repeat(4,auto);align-items:center;justify-items:center">' +
        '<span></span>' +
        rep(3, (c) =>
          btn(
            c + 1,
            's.m=' + (c + 1) + ';change()',
            m === c + 1,
            'aria-label="Coluna ' + (c + 1) + '"',
          ),
        ) +
        rep(
          2,
          (r) =>
            btn(
              'AB'[r],
              's.n=' + (r + 1) + ';change()',
              n === r + 1,
              'aria-label="Linha ' + 'AB'[r] + '"',
            ) + rep(3, (c) => '<div class=cell>' + livros[r][c] + '</div>'),
        ) +
        '</div>' +
        tag('Linha ' + (n ? 'AB'[n - 1] : '?') + ', coluna ' + (m || '?')),
      faz: 'Toque em uma letra para escolher a linha. Toque em um número do alto para escolher a coluna.',
      pergunta: 'Escolha uma linha e uma coluna. Quantos livros há no encontro das duas?',
      falta: !n ? 'Escolha uma linha: A ou B.' : !m ? 'Escolha uma coluna: 1, 2 ou 3.' : '',
      certo,
      errados: certo
        ? livros
            .flat()
            .filter((t) => t !== certo)
            .sort((p, q) => Number(livros[n - 1].includes(q)) - Number(livros[n - 1].includes(p)))
            .slice(0, 3)
            .map((t) => [t, 'O ' + t + ' está na ' + onde(t) + '.'])
        : [],
      conta: certo ? 'Na ' + onde(certo) + ' há ' + certo + ' livros.' : '',
    }
  }
  if (GRAFICO[i]) {
    const [titulo, nomes, numeros] = GRAFICO[i]
    return {
      tela:
        '<div class=dataTable style="display:block"><strong>' +
        titulo +
        '</strong></div>' +
        grafico(nomes, numeros, cardMode ? [] : a) +
        controles(nomes.map((t, j) => (numeros[j] === null ? '' : marca(j, t))).join('')),
      faz: 'Toque no nome de uma coluna. A linha mostra a altura dela nos números da esquerda.',
    }
  }
  const [titulo, nomes, numeros] = TABELA[i],
    maior = Math.max(...numeros)
  return {
    tela:
      '<div class=dataTable><strong>' +
      titulo +
      '</strong>' +
      nomes
        .map((nome, j) =>
          numeros[j] === null
            ? '<div class=missing><b>' + nome + '</b><i></i><b>?</b></div>'
            : marca(
                j,
                '<b>' +
                  nome +
                  '</b><i><span style="width:' +
                  (100 * numeros[j]) / maior +
                  '%"></span></i><b>' +
                  numeros[j] +
                  '</b>',
              ),
        )
        .join('') +
      '</div>',
    faz:
      i === 14 || i === 17
        ? 'Procure na tabela a linha que a pergunta pede e toque nela.'
        : 'Toque nas linhas que você vai usar na conta. Depois faça a conta.',
  }
}

// 12. As pistas da fila: quantas crianças há e o que marcar.
const FILA = {
  45: [12, 'A frente da fila está à esquerda. Marque quem está na frente de Debinha.'],
  46: [14, 'A frente da fila está à esquerda. Marque quem está atrás de Dedé.'],
  48: [15, 'A frente da fila está à esquerda. Marque quem está entre Dedé e Debinha.'],
}
// Meninas e meninos se alternam, e Dedé e Debinha caem no lugar certo.
const crianca = (j = 1) =>
  figura(30, 40, 44, coisa((j + (i === 46 ? 1 : 0)) % 2 ? 'crianca' : 'menina', 20, 20)).replace(
    'display:block',
    'display:block;margin:auto',
  )
function filaDeCriancas() {
  const { a, n, m } = s
  if (i === 6)
    return {
      tela:
        '<div class=queue>' +
        rep(8, (j) => '<div>' + crianca(j) + '</div>') +
        '</div><div class=between>' +
        rep(7, (j) => marca(j, a.includes(j) ? '✓' : '·', 'Espaço ' + (j + 1))) +
        '</div>',
      faz: 'Cada ponto fica entre duas crianças vizinhas. Marque os espaços, um por um.',
    }
  if (i === 47)
    return {
      tela:
        emColunas(3, [
          box('Na frente', '<div class=shares>' + (rep(n, crianca) || '–') + '</div>'),
          box('Debinha', crianca(0)),
          box('Atrás', '<div class=shares>' + (rep(m, crianca) || '–') + '</div>'),
        ]) +
        contador('Na frente', 9) +
        contador('Atrás', 9, { chave: 'm' }),
      faz: 'Monte a fila com as pistas. Depois conte todas as crianças.',
    }
  if (i === 93) {
    const nomes = ['Debinha', 'Júlio', 'Dedé', 'Helena']
    return {
      tela:
        emColunas(
          4,
          range(4).map((j) => box(j + 1 + 'º', a[j] === undefined ? '?' : nomes[a[j]])),
        ) +
        etiqueta('A frente da fila é o 1º') +
        controles(nomes.map((t, j) => marca(j, t)).join('')),
      faz: 'Toque nos nomes na ordem da fila. Toque de novo para tirar.',
    }
  }
  const [quantas, faz] = FILA[i]
  return {
    tela:
      '<div class=row style="justify-content:space-between;width:95%">' +
      tag('Frente') +
      tag('Fim') +
      '</div><div class=strip>' +
      rep(quantas, (j) => marca(j, crianca(j) + (a.includes(j) ? '✓' : '·'), j + 1 + 'ª criança')) +
      '</div>',
    faz,
  }
}

// 13. Quatro partes do todo: o total, em quantas partes e quantas a pergunta pede.
const PARTES = { 61: [40, 4, 1], 62: [60, 4, 2], 63: [80, 4, 3], 64: [70, 10, 1] }
function partes() {
  const [total, p, pede] = PARTES[i],
    { n } = s,
    w = 440 / p
  return {
    tela:
      svg(
        460,
        112,
        tx(230, 20, 'Total: ' + total) +
          rep(
            p,
            (j) =>
              rect(10 + j * w, 34, w, 62, j < pede ? gold : 'white', 3) +
              tx(10 + (j + 0.5) * w, 73, n || '?', p > 4 ? 19 : 26),
          ),
      ) +
      (n ? tag('Já repartidos: ' + p * n + ' de ' + total) : '') +
      controles(
        muda('− 1', 's.n--', n > 0),
        muda('+ 1 em cada parte', 's.n++', p * (n + 1) <= total),
        muda('+ 5 em cada parte', 's.n+=5', p * (n + 5) <= total),
      ),
    faz:
      pede > 1
        ? 'Reparta o total nas ' + p + ' partes. A pergunta pede as ' + pede + ' amarelas.'
        : 'Reparta o total nas ' + p + ' partes. A pergunta pede a amarela.',
  }
}

// 14. O mosaico: claras e escuras de um modelo.
const MODELO = { 65: [2, 6], 66: [3, 5], 68: [4, 3] }
// O mosaico do espelho tem 4 linhas de 6. Cada linha diz o que está pintado de cada lado.
const ESPELHO = ['.x.|...', 'xxx|x..', '.xx|...', '..x|x..']
function espelho() {
  const pintado = (y, x) => ESPELHO[y].replace('|', '')[x] === 'x'
  window.espelhar = (k) => {
    if (!pintado(Math.floor(k / 6), 5 - (k % 6))) {
      pose(1)
      return msg('Do outro lado do espelho, esse lugar está vazio.')
    }
    toggle(k)
  }
  return {
    tela:
      '<div class=grid style="grid-template-columns:repeat(3,auto) 7px repeat(3,auto)">' +
      rep(4, (y) =>
        rep(
          6,
          (x) =>
            (x === 3 ? '<span style="background:#172541;border-radius:4px"></span>' : '') +
            (x < 3 || pintado(y, x) || cardMode
              ? '<div class=cell style="background:' +
                (pintado(y, x) ? gold : 'white') +
                ';box-shadow:inset 0 0 0 2px var(--edge)"></div>'
              : btn(
                  '',
                  'espelhar(' + (y * 6 + x) + ')',
                  s.a.includes(y * 6 + x),
                  'aria-label="Linha ' + (y + 1) + ', quadradinho ' + (x + 1) + '"',
                )),
        ),
      ) +
      '</div>',
    faz: 'A linha escura é o espelho. Pinte o lado direito até ele ficar igual ao esquerdo.',
  }
}
function mosaico() {
  if (i === 67) return espelho()
  const [c, e] = MODELO[i],
    { n } = s,
    largo = Math.max(c, e),
    modelo = (w) =>
      figura(
        w,
        largo * 24 + 8,
        64,
        rep(c, (j) => pt(16 + j * 24, 18, 10, 'white')) +
          rep(e, (j) => pt(16 + j * 24, 46, 10, '#374668')),
      )
  return {
    tela:
      emColunas(
        n > 1 ? 3 : 2,
        cardMode
          ? [box('Modelo', modelo(200))]
          : range(n + 1).map((j) => box('Modelo ' + (j + 1), modelo(n > 1 ? 128 : 170))),
      ) +
      etiqueta(i === 68 ? 'Escuras: ' + e * (n + 1) : 'Claras: ' + c * (n + 1)) +
      controles(muda('Pôr mais 1 modelo', 's.n++', n < 5), muda('Tirar 1 modelo', 's.n--', n > 0)),
    faz:
      i === 68
        ? 'Ponha modelos iguais até ter 15 peças escuras. Depois conte as claras.'
        : 'Ponha modelos iguais até ter as peças claras da pergunta. Depois conte as escuras.',
  }
}

// 15. A regra da garantia: bolinhas e caixas.
const CAIXAS = { 130: [3, 2], 131: [7, 3], 132: [13, 4], 133: [15, 7] }
function caixas() {
  const [bolas, quantas] = CAIXAS[i],
    L = s.a.length,
    dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    nome = (j) => (i === 133 ? dias[j] : 'Caixa ' + (j + 1)),
    direto = i < 132
  window.guardar = (j) => {
    if (s.a.length >= bolas) {
      pose(1)
      return msg(
        (i === 133 ? 'Todas as crianças já têm um dia.' : 'Todas as bolinhas já estão guardadas.') +
          ' Para mudar, desfaça.',
      )
    }
    s.a.push(j)
    change()
  }
  const altura = Math.max(
    3,
    Math.ceil(Math.max(0, ...range(quantas).map((j) => s.a.filter((k) => k === j).length)) / 3),
  )
  const caixa = (j) => {
    const dentro = s.a.filter((k) => k === j).length
    return (
      figura(
        quantas > 4 ? 56 : 92,
        96,
        altura * 27 + 24,
        rect(4, 4, 88, altura * 27 + 16, '#fff0c9') +
          rep(dentro, (k) =>
            pt(21 + (k % 3) * 27, altura * 27 + 6 - Math.floor(k / 3) * 26, 11, blue),
          ),
      ) + nome(j)
    )
  }
  return {
    tela:
      (cardMode
        ? ''
        : box(
            i === 133 ? 'Crianças' : 'Bolinhas',
            L < bolas ? dots(bolas - L) : 'Todas guardadas',
          )) +
      emColunas(
        quantas,
        range(quantas).map((j) =>
          cardMode ? '<div>' + caixa(j) + '</div>' : btn(caixa(j), 'guardar(' + j + ')'),
        ),
      ) +
      controles(muda('Desfazer', 's.a.pop()', L > 0)),
    faz:
      i === 133
        ? 'Toque nos dias para espalhar as crianças, o mais igual que der.'
        : 'Toque nas caixas para guardar as bolinhas, uma por uma.',
    ...(direto && {
      valor: Math.max(0, ...range(quantas).map((j) => s.a.filter((k) => k === j).length)),
      falta: L < bolas ? 'Ainda há bolinhas para guardar.' : '',
    }),
  }
}

// 16. Quem usa os dois clubes: quantos jogam bola, quantos nadam, quantos fazem os dois e o total.
const CLUBES = { 82: [5, 4, 1], 83: [6, 5, 2], 84: [7, 6, 3, 12], 85: [7, 5, 2, 10] }
// São 12 crianças: cada uma tem um crachá com uma letra.
const NOMES = [...'ABCDEFGHIJKL']
function clubes() {
  const [bola, nada, dois, total] = CLUBES[i],
    listaBola = range(bola),
    // Quem faz os dois aparece no meio da outra lista, para a criança procurar.
    listaNada = range(nada)
      .map((j) => bola - dois + j)
      .sort((p, q) => ((p * 5) % 12) - ((q * 5) % 12)),
    lista = (nome, quem) =>
      box(
        nome,
        '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">' +
          quem.map((j) => marca(j, NOMES[j], 'Crachá ' + NOMES[j])).join('') +
          '</div>',
      )
  if (cardMode)
    return {
      tela:
        tag('Clube: ' + total + ' crianças') +
        svg(
          360,
          190,
          pt(130, 95, 88, '#def6ed') +
            '<g fill-opacity=".6">' +
            pt(230, 95, 88, '#d9e6ff') +
            '</g>' +
            pt(130, 95, 88, 'none') +
            tx(92, 82, 'Bola', 20) +
            tx(92, 112, bola, 28) +
            tx(268, 82, 'Natação', 20) +
            tx(268, 112, nada, 28) +
            tx(180, 82, 'Os dois', 15) +
            tx(180, 112, i === 84 ? dois : '?', 28),
        ),
    }
  return {
    tela:
      (total ? tag('Clube: ' + total + ' crianças') : '') +
      lista('Bola', listaBola) +
      lista('Natação', listaNada),
    faz: 'Cada letra é o crachá de uma criança. Quem está nas duas listas acende nas duas.',
  }
}

// 17. O cofre dos números: quantos há de cada ordem.
const COFRE = {
  33: [0, 0, 2, 6, 2],
  34: [0, 4, 0, 3, 2],
  35: [3, 4, 0, 5, 2],
  36: [0, 2, 13, 0, 5],
}
const ORDENS = [
  ['Dezena de milhar', 'dezenas de milhar', 10000],
  ['Milhar', 'milhares', 1000],
  ['Centena', 'centenas', 100],
  ['Dezena', 'dezenas', 10],
  ['Unidade', 'unidades', 1],
]
function cofre() {
  const pede = COFRE[i],
    primeira = pede.findIndex(Boolean)
  if (cardMode)
    return {
      tela: row(
        pede
          .map((q, j) =>
            q ? box(ORDENS[j][1][0].toUpperCase() + ORDENS[j][1].slice(1), big(q)) : '',
          )
          .join(''),
      ),
    }
  if (s.v.length !== 5) s.v = [0, 0, 0, 0, 0]
  window.placa = (j, t) => {
    s.v[j] += t
    change()
  }
  window.trocarDez = (j) => {
    s.v[j] -= 10
    s.v[j - 1]++
    change()
  }
  const colunas = range(5).slice(primeira)
  return {
    tela:
      '<div class=orders style="grid-template-columns:repeat(' +
      colunas.length +
      ',1fr)">' +
      colunas
        .map(
          (j) =>
            '<div><b>' +
            ORDENS[j][0] +
            '</b><small>vale ' +
            milhar(ORDENS[j][2]) +
            '</small><strong>' +
            s.v[j] +
            '</strong>' +
            row(
              btn(
                '−',
                'placa(' + j + ',-1)',
                false,
                'aria-label="Tirar 1 de ' +
                  ORDENS[j][0].toLowerCase() +
                  '" style="min-width:43px" ' +
                  (s.v[j] ? '' : 'disabled'),
              ) +
                btn(
                  '+',
                  'placa(' + j + ',1)',
                  false,
                  'aria-label="Pôr 1 em ' +
                    ORDENS[j][0].toLowerCase() +
                    '" style="min-width:43px" ' +
                    (s.v[j] > 13 ? 'disabled' : ''),
                ),
            ) +
            (s.v[j] > 9 && j > primeira ? btn('Trocar 10', 'trocarDez(' + j + ')') : '') +
            '</div>',
        )
        .join('') +
      '</div>',
    faz:
      i === 36
        ? 'Ponha as placas da pergunta. Com 10 placas iguais você pode trocar por 1 da esquerda.'
        : 'Ponha em cada lugar o número de placas que a pergunta diz.',
  }
}

// 18. A oficina das operações
const OFICINA = { 98: [2, 6], 99: [4, 5], 101: [6, 25, 14] }
const PARTILHA = { 9: [27, 3, 'Criança', 'figurinhas'], 12: [40, 8, 'Saquinho', 'botões'] }
function oficina() {
  const { a, n } = s
  if (i === 100)
    return {
      tela:
        tag(cardMode ? 'São 36 lápis' : 'Ainda para guardar: ' + (36 - 3 * n) + ' lápis') +
        emColunas(
          2,
          ['Caixa pequena', 'Caixa grande'].map((nome, j) =>
            box(
              nome,
              cardMode
                ? big(j ? 'o dobro' : '?')
                : '<div class=shares>' + (dots(n * (j + 1)) || '–') + '</div>',
            ),
          ),
        ) +
        controles(
          muda('Pôr 1 na pequena e 2 na grande', 's.n++', n < 12),
          muda('Tirar 1 da pequena e 2 da grande', 's.n--', n > 0),
        ),
      faz: 'A grande recebe sempre o dobro. Guarde até não sobrar nada. Depois conte a pequena.',
    }
  if (PARTILHA[i]) {
    const [total, quantos, nome, coisas] = PARTILHA[i]
    return {
      tela:
        tag('Ainda para repartir: ' + (total - quantos * n) + ' ' + coisas) +
        emColunas(
          quantos > 4 ? 4 : 3,
          range(quantos).map((j) =>
            box(nome + ' ' + (j + 1), '<div class=shares>' + (n ? dots(n) : '–') + '</div>'),
          ),
        ) +
        controles(
          muda('Dar 1 para cada', 's.n++', quantos * (n + 1) <= total),
          muda('Tirar 1 de cada', 's.n--', n > 0),
        ),
      faz: 'Reparta até não sobrar nada. Todos recebem a mesma quantidade.',
    }
  }
  const [caixas, dentro, soltos] = OFICINA[i],
    grande = dentro > 9,
    dezenas = Math.floor(dentro / 10) * 10
  return {
    tela:
      emColunas(
        grande ? 4 : 2,
        range(caixas).map((j) => {
          const cheio = grande
            ? big(!cardMode && a.includes(j) ? dezenas + ' + ' + (dentro - dezenas) : dentro)
            : '<div class=shares>' + dots(dentro) + '</div>'
          return cardMode ? box('Caixa ' + (j + 1), cheio) : marca(j, 'Caixa ' + (j + 1) + cheio)
        }),
      ) + (soltos ? tag('Soltos: ' + soltos) : ''),
    faz: grande
      ? 'Toque em uma caixa para separar as dezenas das unidades.'
      : 'Marque as caixas, uma por uma. Quanto a conta aumenta a cada caixa?',
  }
}

// 19. Troca de dez
const CONTAS = { 102: [1227, 2368], 103: [250, 175], 104: [500, -365], 105: [3600, -1257] }
function trocaDeDez() {
  const [x, y] = CONTAS[i],
    menos = y < 0,
    cima = String(x).split('').map(Number),
    baixo = String(Math.abs(y)).split('').map(Number),
    // Nos casos de dinheiro, a conta é em centavos: 1 real são 10 moedas de 10 centavos.
    dinheiro = cima.length === 3,
    nomes = dinheiro
      ? ['1 real', '10 centavos', '1 centavo']
      : ['Milhar', 'Centena', 'Dezena', 'Unidade'],
    quanto = (t) => (dinheiro ? 'R$ ' + (t / 100).toFixed(2).replace('.', ',') : milhar(t)),
    colunas = nomes.length,
    ordens = '<div class=orders style="grid-template-columns:repeat(' + colunas + ',1fr)">'
  if (cardMode)
    return {
      tela:
        ordens +
        rep(
          colunas,
          (j) =>
            '<div><b>' +
            nomes[j] +
            '</b><strong>' +
            cima[j] +
            '</strong><strong>' +
            baixo[j] +
            '</strong></div>',
        ) +
        '</div>' +
        tag(quanto(x) + (menos ? ' − ' : ' + ') + quanto(Math.abs(y)) + ' = ?'),
    }
  // `s.v` guarda as trocas: na soma, quantas dezenas saíram da coluna; na conta de menos, o número de cima.
  if (s.v.length !== colunas) s.v = menos ? [...cima] : cima.map(() => 0)
  const veio = (j) => (menos ? 0 : s.v[j + 1] || 0)
  window.trocaOrdem = (j) => {
    if (menos) {
      s.v[j]--
      s.v[j + 1] += 10
    } else {
      if (cima[j] + baixo[j] + veio(j) < 10 || s.v[j]) {
        pose(1)
        return msg(
          s.v[j]
            ? 'Nesta coluna você já trocou 10.'
            : 'Aqui são ' +
                cima[j] +
                ' + ' +
                baixo[j] +
                (veio(j) ? ' + 1' : '') +
                '. Ainda não chega a 10 para trocar.',
        )
      }
      s.v[j] = 1
    }
    change()
  }
  const mudou = s.v.toString() !== (menos ? cima : cima.map(() => 0)).toString()
  return {
    tela:
      ordens +
      rep(
        colunas,
        (j) =>
          '<div><b>' +
          nomes[j] +
          '</b>' +
          (menos
            ? '<strong>' +
              s.v[j] +
              '</strong><small>tirar ' +
              baixo[j] +
              '</small>' +
              (j < colunas - 1
                ? btn(
                    '1 vira 10',
                    'trocaOrdem(' + j + ')',
                    false,
                    'aria-label="Trocar 1 de ' +
                      nomes[j].toLowerCase() +
                      ' por 10 da coluna à direita" ' +
                      (s.v[j] ? '' : 'disabled'),
                  )
                : '')
            : '<strong>' +
              cima[j] +
              '</strong><strong>' +
              baixo[j] +
              '</strong><small>' +
              ((veio(j) ? '+ 1 que veio' : '') +
                (veio(j) && s.v[j] ? '<br>' : '') +
                (s.v[j] ? '− 10 trocados' : '') || '&nbsp;') +
              '</small>' +
              (j ? btn('Trocar 10', 'trocaOrdem(' + j + ')') : '')) +
          '</div>',
      ) +
      '</div>' +
      row(btn('Desfazer as trocas', 's.v=[];change()', false, mudou ? '' : 'disabled')),
    faz: dinheiro
      ? menos
        ? 'Quando não der para tirar, troque 1 da coluna à esquerda por 10. Comece pelo centavo.'
        : 'Some cada coluna, a partir do centavo. Quando passar de 9, troque 10 por 1 da esquerda.'
      : menos
        ? 'Quando não der para tirar, troque 1 da ordem à esquerda por 10. Comece pela unidade.'
        : 'Some cada coluna, a partir da unidade. Quando passar de 9, troque 10 por 1 da coluna à esquerda.',
  }
}

// 20. Um produto, dois pedaços
const PRODUTO = { 106: [22, 10, 6], 107: [23, 10, 3], 108: [34, 20, 7], 109: [45, 10, 6] }
function doisPedacos() {
  const [x, p, q] = PRODUTO[i],
    { a } = s,
    w = Math.max(168, (320 * p) / (p + q))
  return {
    tela:
      svg(
        350,
        172,
        rect(15, 32, w, 130, a.includes(0) ? mint : '#dae6ff', 0) +
          rect(15 + w, 32, 320 - w, 130, a.includes(1) ? gold : '#fff3c3', 0) +
          tx(15 + w / 2, 24, p, 20) +
          tx(15 + w + (320 - w) / 2, 24, q, 20) +
          tx(15 + w / 2, 104, a.includes(0) && !cardMode ? x * p : x + ' × ' + p, 24) +
          tx(15 + w + (320 - w) / 2, 104, a.includes(1) && !cardMode ? x * q : x + ' × ' + q, 20),
      ) + controles(marca(0, 'Abrir ' + x + ' × ' + p), marca(1, 'Abrir ' + x + ' × ' + q)),
    faz: 'Abra as duas partes. Depois some os dois números que apareceram.',
  }
}

// 21. Repartir com sobra: total, tamanho do grupo, nome do grupo, nome das coisas e os lotes.
const SOBRA = {
  110: [96, 6, 'caixa', 'caixas', 'ovos', [10, 1]],
  111: [75, 8, 'van', 'vans', 'crianças', [1]],
  112: [1046, 7, 'grupo', 'grupos', 'unidades', [100, 10, 1]],
  113: [1105, 7, 'pacote', 'pacotes', 'figurinhas', [100, 10, 1]],
}
const FICHAS = {
  20: {
    pergunta: 'Com 17 fichas, quantos grupos completos de 4 você forma?',
    certo: 4,
    errados: [
      [5, '5 grupos pedem 20 fichas. Só há 17.'],
      [3, 'Com 3 grupos ainda sobram 5 fichas.'],
      [1, '1 é a ficha que sobra. A pergunta quer os grupos.'],
    ],
    conta: '4 grupos de 4 usam 16 fichas. Sobra 1, que não faz outro grupo.',
  },
  21: {
    pergunta: 'Reparta 17 fichas entre 4 pessoas, por igual. Quantas fichas cada pessoa recebe?',
    certo: 4,
    errados: [
      [3, 'Com 3 para cada pessoa ainda sobram 5 fichas.'],
      [5, 'Com 5 para cada pessoa seriam 20 fichas. Só há 17.'],
      [13, '13 é 17 menos 4. Aqui as fichas são repartidas.'],
    ],
    conta: '4 pessoas com 4 fichas usam 16. Sobra 1, que não dá para repartir.',
  },
  22: {
    pergunta: 'Cada caixa leva 4 fichas. Com 17 fichas, quantas caixas ficam cheias?',
    certo: 4,
    errados: [
      [5, 'A quinta caixa teria só 1 ficha. Ela não fica cheia.'],
      [17, '17 é o número de fichas. A pergunta quer as caixas.'],
      [3, 'Com 3 caixas ainda sobram 5 fichas.'],
    ],
    conta: '4 caixas cheias usam 16 fichas. A ficha que sobra não enche outra.',
  },
  24: {
    pergunta: 'Separe 17 fichas em grupos de 4. Quantas ficam de fora?',
    certo: 1,
    errados: [
      [4, '4 é o número de grupos. A pergunta quer as que ficam de fora.'],
      [0, '4 grupos de 4 usam só 16 fichas. São 17.'],
      [5, 'Com 5 de fora ainda dá para fazer outro grupo.'],
    ],
    conta: '4 grupos de 4 usam 16 fichas: 17 − 16 = 1.',
  },
}
function comSobra() {
  const { n } = s
  if (FICHAS[i]) {
    const pessoas = i === 21,
      nome = pessoas ? 'Pessoa' : i === 22 ? 'Caixa' : 'Grupo'
    return {
      ...FICHAS[i],
      tela:
        box('Fichas soltas', dots(17 - 4 * n)) +
        emColunas(
          4,
          range(pessoas ? 4 : n).map((j) =>
            box(
              nome + ' ' + (j + 1),
              pessoas ? '<div class=shares>' + (dots(n) || '–') + '</div>' : dots(4),
            ),
          ),
        ) +
        controles(
          muda(
            pessoas ? 'Dar 1 para cada' : i === 22 ? 'Encher 1 caixa' : 'Fazer 1 grupo de 4',
            's.n++',
            n < 4,
          ),
          muda('Desfazer', 's.n--', n > 0),
        ),
      faz: pessoas
        ? 'Dê 1 ficha para cada pessoa até não dar mais. Todas recebem o mesmo tanto.'
        : i === 22
          ? 'Encha as caixas até não dar mais. Só vale caixa com 4 fichas.'
          : i === 24
            ? 'Faça grupos de 4 até não dar mais. Depois olhe as fichas soltas.'
            : 'Faça grupos de 4 até não dar mais. Depois conte os grupos.',
    }
  }
  const [total, cabe, um, varios, coisas, lotes] = SOBRA[i]
  if (cardMode) return { tela: big(milhar(total) + ' ' + coisas) + tag(cabe + ' em cada ' + um) }
  return {
    tela:
      tag('Sobram ' + milhar(total - cabe * n) + ' ' + coisas) +
      '<div class=lots style="grid-template-columns:repeat(' +
      lotes.length +
      ',1fr)">' +
      lotes
        .map(
          (t, j) =>
            '<div><strong>' +
            (j ? Math.floor(n / t) % 10 : Math.floor(n / t)) +
            '</strong><span>' +
            (t > 1 ? 'vezes ' + t + ' ' + varios : varios) +
            '</span>' +
            btn(
              '+ ' + t,
              's.n+=' + t + ';change()',
              false,
              'aria-label="Pôr ' +
                t +
                ' ' +
                (t > 1 ? varios : um) +
                '" ' +
                (cabe * (n + t) > total ? 'disabled' : ''),
            ) +
            btn(
              '− ' + t,
              's.n-=' + t + ';change()',
              false,
              'aria-label="Tirar ' +
                t +
                ' ' +
                (t > 1 ? varios : um) +
                '" ' +
                (n < t ? 'disabled' : ''),
            ) +
            '</div>',
        )
        .join('') +
      '</div>',
    faz:
      'Cada ' +
      um +
      ' leva ' +
      cabe +
      '. Ponha ' +
      varios +
      ' até não dar mais e olhe quantas ficaram e quanto sobrou.',
  }
}

// 22. A régua que não começa no zero: começo, fim (ou o tamanho) e quantos espaços a régua mostra.
const REGUA = { 53: [3, 9, 12], 54: [2, 7, 12], 55: [7, 15.5, 17], 56: [5, null, 15] }
function regua() {
  const { a, n } = s
  if (i === 25) {
    const desenhos = [
      svg(
        280,
        180,
        path('M95 16H184L170 160H110Z', '#b3ecff') +
          path('M185 40Q255 41 178 126') +
          rep(4, (j) => path('M112 ' + (46 + j * 24) + 'h22')),
      ),
      svg(
        310,
        182,
        rect(9, 77, 289, 53, gold) +
          rep(19, (j) => path('M' + (20 + 14 * j) + ' 78v' + (j % 5 ? 18 : 30))) +
          rect(4, 47, 104, 108, blue, 25) +
          pt(56, 101, 28, 'white'),
      ),
      svg(
        310,
        182,
        rect(65, 50, 180, 120, mint, 14) +
          rect(78, 30, 154, 22, gold) +
          pt(155, 109, 46, 'white') +
          path('M155 109l18-29'),
      ),
    ]
    return {
      tela:
        desenhos[n] +
        row(
          ['Jarra', 'Trena', 'Balança']
            .map((t, j) => btn(t, 's.n=' + j + ';change()', n === j))
            .join(''),
        ),
      faz: 'Toque nos instrumentos. O que cada um mede?',
      pergunta: 'Qual unidade é melhor para medir o comprimento de uma sala?',
      opcoes: ['Litro', 'Metro', 'Quilograma'],
      certo: 'Metro',
      errados: [
        ['Litro', 'O litro mede quanto líquido cabe em uma jarra.'],
        ['Quilograma', 'O quilograma mede quanto uma coisa pesa.'],
      ],
      conta: 'Comprimento é distância. A trena mede a sala em metros.',
    }
  }
  if (i === 26) {
    const q = n + 1
    return {
      tela:
        svg(
          430,
          150,
          rep(
            q,
            (j) =>
              rect(15 + j * 100, 20, 92, 70, '#e6cfa2', 10) + tx(61 + j * 100, 62, '250 g', 20),
          ) +
            rect(15, 108, 392, 14, 'white', 3) +
            rect(15, 108, q * 98, 14, mint, 3) +
            tx(394, 144, '1 kg', 17),
        ) +
        tag((q === 1 ? '1 pacote: ' : q + ' pacotes: ') + milhar(250 * q) + ' g') +
        controles(
          muda('Pôr mais 1 pacote', 's.n++', n < 3),
          muda('Tirar 1 pacote', 's.n--', n > 0),
        ),
      faz: 'Junte pacotes iguais até chegar a 1 kg. Que parte de 1 kg é um pacote só?',
      pergunta: 'Um pacote pesa 250 gramas. Quanto é isso em quilogramas?',
      certo: 0.25,
      errados: [
        [2.5, '2,5 kg são 2.500 gramas.'],
        [25, '25 kg são 25.000 gramas.'],
        [0.5, '0,5 kg são 500 gramas.'],
      ],
      conta: '1 kg são 1.000 g. Um pacote é 1 kg dividido por 4: 0,25 kg.',
      unidade: ' kg',
    }
  }
  if (REGUA[i]) {
    const [de, ate, tem] = REGUA[i],
      W = 36,
      T = tem * W
    return {
      tela:
        '<div style="width:95%;max-width:620px"><svg viewBox="0 0 ' +
        T +
        ' 54" style="width:100%;display:block;overflow:visible" fill="none" stroke="#172541" stroke-width="2">' +
        (ate
          ? rect(de * W, 6, (ate - de) * W, 38, red)
          : path('M' + de * W + ' 4v44') + tx(de * W + 52, 32, 'começo', 19)) +
        '</svg><div class=strip style="width:100%">' +
        rep(tem, (j) => marca(j, a.includes(j) ? '✓' : '·', 'Espaço do ' + j + ' ao ' + (j + 1))) +
        '</div><svg viewBox="0 0 ' +
        T +
        ' 34" style="width:100%;display:block;overflow:visible" fill="none" stroke="#172541" stroke-width="2">' +
        rep(tem + 1, (j) => path('M' + j * W + ' 0v10') + tx(j * W, 30, j, 18)) +
        '</svg></div>',
      faz:
        i === 55
          ? 'Cada espaço mede 1 cm. No último, a fita cobre só a metade: 0,5 cm.'
          : ate
            ? 'Cada espaço da régua mede 1 cm. Marque os que ficam embaixo da fita.'
            : 'Cada espaço da régua mede 1 cm. Marque 8 espaços a partir do 5.',
    }
  }
  if (i === 117) {
    const chegou = 365 + a.reduce((t, x) => t + x, 0)
    window.somar = (t) => {
      s.a.push(t)
      change()
    }
    return {
      tela:
        svg(
          450,
          104,
          rect(15, 26, 420, 30, 'white', 3) +
            rect(15, 26, (420 * 365) / 500, 30, red, 3) +
            rect(15 + (420 * 365) / 500, 26, (420 * (chegou - 365)) / 500, 30, mint, 3) +
            tx(168, 48, '365 cm usados', 20) +
            tx(420, 19, '5 m', 20) +
            path('M' + (15 + (420 * chegou) / 500) + ' 58v12') +
            (cardMode ? '' : tx(Math.min(405, 15 + (420 * chegou) / 500), 94, chegou + ' cm', 20)),
        ) +
        controles(
          [5, 10, 100]
            .map((t) =>
              btn('+ ' + t, 'somar(' + t + ')', false, chegou + t > 500 ? 'disabled' : ''),
            )
            .join(''),
          muda('Desfazer', 's.a.pop()', a.length > 0),
        ) +
        (a.length ? tag(soma(a)) : ''),
      faz: 'Ande do 365 até o fim da fita. Depois junte os saltos.',
    }
  }
  if (i === 115)
    return {
      tela: emColunas(
        1,
        [
          [360, '1 metro', '100 centímetros'],
          [180, '0,5 metro', '50 centímetros'],
        ].map(([w, antes, depois], j) =>
          marca(
            j,
            figura(
              w,
              w,
              56,
              rect(4, 6, w - 8, 42, j ? gold : mint, 4) +
                tx(w / 2, 34, a.includes(j) ? depois : antes, 20),
            ),
            antes,
          ),
        ),
      ),
      faz: '1,5 metro é 1 metro e mais meio metro. Toque em cada pedaço para trocar por centímetros.',
    }
  const metros = { 114: 2, 116: 4 }[i],
    corta = i === 116
  return {
    tela: emColunas(
      corta ? 2 : 1,
      range(metros).map((j) => {
        const on = a.includes(j) && !cardMode,
          barra = figura(
            corta ? 220 : 360,
            corta ? 240 : 360,
            56,
            rect(4, 6, corta ? 232 : 352, 42, mint, 4) +
              (on && corta
                ? path('M120 6V48') + tx(62, 34, '50 cm', 19) + tx(178, 34, '50 cm', 19)
                : tx(corta ? 120 : 180, 34, on ? '100 centímetros' : '1 metro', 20)),
          )
        return cardMode ? barra : marca(j, barra, j + 1 + 'º metro')
      }),
    ),
    faz: corta
      ? 'Toque em cada metro para cortar em pedaços de 50 cm. Depois conte os pedaços.'
      : 'Toque em cada metro para trocar por centímetros. Depois faça a conta.',
  }
}

// 23. Semanas escondidas: quantos dias vão passar a partir de segunda-feira.
const DIAS = { 118: 16, 119: 18, 120: 24, 121: 34 }
function semanas() {
  const total = DIAS[i],
    { n, m } = s,
    sobra = total - 7 * n,
    nomes = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    semana = emColunas(
      7,
      nomes.map(
        (t, j) =>
          '<div class=cell style="width:min(62px,5.4vw)' +
          (j === m ? ';background:' + gold : '') +
          '">' +
          t +
          '</div>',
      ),
    )
  if (cardMode) return { tela: tag('Hoje') + semana + tag('Daqui a ' + total + ' dias') }
  window.separar = () => {
    if (total - 7 * s.n < 7) {
      pose(1)
      return msg('Sobraram menos de 7 dias. Agora ande esses dias, a partir de segunda-feira.')
    }
    s.n++
    s.m = 0
    change()
  }
  window.andarDia = () => {
    pose(1)
    if (total - 7 * s.n > 6) return msg('Separe primeiro as semanas inteiras.')
    if (s.m >= total - 7 * s.n) return msg('Os dias que sobraram já acabaram.')
    s.m++
    change()
  }
  return {
    tela:
      svg(
        350,
        Math.ceil(sobra / 10) * 30 + (n ? 58 : 14),
        rep(n, (j) => rect(8 + j * 84, 8, 80, 34, mint, 8) + tx(48 + j * 84, 31, '1 semana', 15)) +
          rep(sobra, (j) =>
            pt(
              27 + (j % 10) * 33,
              (n ? 66 : 22) + Math.floor(j / 10) * 30,
              11,
              j < m ? '#aeb9ca' : gold,
            ),
          ),
      ) +
      semana +
      controles(
        btn('Separar 7 dias', 'separar()'),
        btn('Andar 1 dia', 'andarDia()'),
        muda('Recomeçar a conta', 's.n=0;s.m=0', n + m > 0),
      ),
    faz: 'Cada bolinha é 1 dia. Separe as semanas inteiras. Depois ande os dias que sobraram.',
  }
}

// 24. O maior cadeado
const CARTAS = { 122: [0, 2, 3], 123: [0, 4, 5, 7], 124: [2, 4, 5, 8], 125: [0, 3, 5, 8] }
function cadeado() {
  const cartas = CARTAS[i],
    { a } = s
  if (a.some((t) => !cartas.includes(t))) s.a = []
  const lugares = emColunas(
      cartas.length,
      cartas.map((_, j) => box(j + 1 + 'ª carta', big(s.a[j] ?? '?'))),
    ),
    numero = Number(s.a.join('')),
    direto = i < 124
  if (cardMode) return { tela: row(cartas.map((t) => box('Carta', big(t))).join('')) }
  return {
    tela:
      lugares +
      row(
        cartas
          .map((t) =>
            btn(big(t), 'toggle(' + t + ')', s.a.includes(t), 'aria-label="Carta ' + t + '"'),
          )
          .join(''),
      ) +
      (i === 124 && s.a.length === 4
        ? tag('De ' + milhar(numero) + ' até 5.000: ' + milhar(Math.abs(5000 - numero)))
        : ''),
    faz: 'Toque nas cartas na ordem do seu número. Toque de novo para tirar.',
    ...(direto && {
      valor: numero,
      falta: s.a.length < cartas.length ? 'Use todas as cartas, uma vez cada.' : '',
      engano: !s.a[0]
        ? i === 123 && numero !== 457
          ? 'Com zero na frente, ' + s.a.join('') + ' é só ' + numero + '. Ele tem três algarismos.'
          : ''
        : i === 123 && numero > 4057 && ![4075, 4507, 5047, 7540].includes(numero)
          ? s.a[0] === 4
            ? 'Em ' +
              milhar(numero) +
              ', a segunda carta é ' +
              s.a[1] +
              '. Há uma carta menor para esse lugar.'
            : milhar(numero) +
              ' começa com ' +
              s.a[0] +
              '. Há uma carta menor que pode ir na frente.'
          : '',
    }),
  }
}

// 25. Triângulos escondidos: quantos cantos.
const CANTOS = { 126: 5, 127: 6 }
function triangulos() {
  const { a, n } = s
  if (i === 128)
    return {
      tela:
        poly(5, cardMode ? [] : a.flatMap((j) => [2, 3].map((k) => [j, (j + k) % 5])), true) +
        controles(
          range(5)
            .map((j) => marca(j, j + 1, 'Diagonais do canto ' + (j + 1)))
            .join(''),
        ),
      faz: 'Toque em um canto para ver as diagonais dele. Conte cada linha uma vez só.',
    }
  if (i === 129) {
    if (cardMode) return { tela: row(box('Triângulos', big(7)) + box('Cantos', big('?'))) }
    const q = n + 4
    return {
      tela:
        poly(q, range(q).slice(2, q - 1)) +
        tag(q + ' cantos') +
        controles(muda('− 1 canto', 's.n--', n > 0), muda('+ 1 canto', 's.n++', n < 7)),
      faz: 'Mude o número de cantos até aparecerem 7 triângulos.',
    }
  }
  const q = CANTOS[i]
  window.ligar = (j) => {
    if (j === 1 || j === q - 1) {
      pose(1)
      return msg('O canto ' + j + ' é vizinho do dourado. O lado da figura já liga os dois.')
    }
    toggle(j)
  }
  return {
    tela:
      poly(q, cardMode ? [] : a) +
      controles(
        range(q - 1)
          .map((j) =>
            btn(
              j + 1,
              'ligar(' + (j + 1) + ')',
              a.includes(j + 1),
              'aria-label="Ligar ao canto ' + (j + 1) + '"',
            ),
          )
          .join(''),
      ),
    faz: 'Toque nos números para ligar o canto dourado aos cantos que não são vizinhos dele.',
  }
}

const BRINQUEDOS = [
  caixaDosPares,
  relogio,
  saltos,
  fita,
  pratos,
  blocoEscondido,
  gira,
  chaoECerca,
  combinacoes,
  trilha,
  pesquisa,
  filaDeCriancas,
  partes,
  mosaico,
  caixas,
  clubes,
  cofre,
  oficina,
  trocaDeDez,
  doisPedacos,
  comSobra,
  regua,
  semanas,
  cadeado,
  triangulos,
]
function render() {
  const [texto, numeros, , duas, rotulos] = data[i]
  cardMode = round === 2 && !trial
  const jogo = BRINQUEDOS[game]()
  dicas = duas
  // Quando o caso tem tabela ou gráfico, os dados moram no desenho e a pergunta fica com o fim.
  normal.innerText = jogo.pergunta || texto.split('\n\n').at(-1)
  need = jogo.falta || ''
  why = jogo.conta || ''
  valor = jogo.valor ?? null
  engano = jogo.engano || ''
  fim = jogo.fim || ''
  correct = jogo.certo ?? null
  enganos = []
  target = null
  options = numeros.length ? numeros : rotulos
  if (jogo.errados) {
    const certo = [jogo.certo, '']
    let lista = jogo.errados.filter(([t]) => t !== jogo.certo)
    if (jogo.opcoes)
      lista = jogo.opcoes.map((t) => (t === jogo.certo ? certo : lista.find(([u]) => u === t)))
    else if (jogo.certo != null) lista.splice((i * 3 + 1) % (lista.length + 1), 0, certo)
    options = lista.map(([t]) => t)
    enganos = lista.map(([, t]) => t)
    target = options.indexOf(jogo.certo)
  }
  if (trial || i === 135 || (valor !== null && !cardMode)) options = []
  stats()
  pose(0)
  board.inert = false
  answer.inert = false
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : 'Conferir'
  bulb.disabled = false
  question.innerText = cardMode ? 'Cartão de desafio' : trial ? 'Teste sua ideia' : ''
  instruction.innerText = cardMode
    ? 'Escolha uma resposta. Você pode testar sua ideia antes de conferir.'
    : jogo.faz
  board.className = 'board' + (cardMode ? ' cardFace' : '')
  board.innerHTML = jogo.tela
  board.querySelectorAll('button').forEach((el) => {
    if (/^(toggle|pintar|ligar)\(/.test(el.getAttribute('onclick')))
      el.setAttribute('aria-pressed', el.classList.contains('on') || el.classList.contains('hit'))
  })
  const escolhida = cardMode ? choice : picked
  answer.className =
    'row' +
    (cardMode ? ' letters' : '') +
    (options.some((t) => String(t).length > 10) ? ' long' : '')
  answer.innerHTML = options
    .map((t, j) =>
      btn(
        (cardMode ? '<b>' + 'ABCDE'[j] + '</b> ' : '') +
          (typeof t === 'number' ? milhar(t) : t) +
          (jogo.unidade || ''),
        'selectAnswer(' + j + ')',
        escolhida === j,
        'id="op' + j + '" aria-pressed="' + (escolhida === j) + '"',
      ),
    )
    .join('')
  get('tray').innerHTML = cardMode ? btn('Testar no brinquedo', 'openTest()') : ''
  get('speech').scrollTop = 0
  fit()
}
// A pergunta fica na primeira linha do balão, e o que o Zappy responde entra embaixo dela. É a mesma
// regra do `tela.css` do intermediário e do avançado; o básico não tem folha própria.
document.head.append(
  Object.assign(document.createElement('style'), {
    textContent: `#speech {
  display: grid;
  grid-template-columns: 1fr auto;
  column-gap: 8px;
  row-gap: 3px;
}
#normal,
#reply {
  grid-column: 1;
}
#hint,
#feedback {
  grid-column: 1;
  color: #8f4600;
  font: 800 clamp(15px, 1.2vw, 19px) / 1.26 Nunito, sans-serif;
}
#feedback.good {
  color: #067046;
}
#readagain {
  grid-column: 2;
  grid-row: 1 / 3;
}`,
  }),
)
window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed, stored } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = !narracao
  canSave = stored
  for (const id of event.data.labs ?? []) activeLabs.add(id)
  if (progress?.cases && progress.last) Object.assign(book, progress)
  for (const id of completed) book.cases[id] = { ...book.cases[id], complete: true }
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
