// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`.
// `como` é o caso que empresta o desenho. Os desenhos daqui usam as peças do `desenhos.js`.
const exemplos = (() => {
  const cinza = '#c5cfdf',
    claro = '#e8f0ff',
    azul = '#1b63ee',
    laranja = '#f08a00',
    risco = (d, cor, largura = 7) => `<path d="${d}" stroke="${cor}" stroke-width="${largura}"/>`
  // Jogo 1: cada linha é uma dupla de malas na mesma balança.
  const mala = (x, y, nome, cor) =>
    path(`M${x + 34} ${y}v-9h32v9`) + rect(x, y, 100, 42, cor, 8) + tx(x + 50, y + 28, nome, 18)
  const duplas = (linhas) =>
    svg(
      440,
      46 + linhas.length * 74,
      linhas
        .map(
          ([a, b, total, corA, corB], j) =>
            mala(30, 30 + j * 74, a, corA) +
            tx(150, 58 + j * 74, '+', 24) +
            mala(170, 30 + j * 74, b, corB) +
            tx(292, 58 + j * 74, '=', 24) +
            tx(368, 59 + j * 74, total + ' quilos', 21),
        )
        .join(''),
    )
  // Jogo 2: quem saiu fica cinza, com o número da pesagem embaixo.
  const torneio = (saidas) => {
    const tam = [48, 60, 42, 66, 36, 54]
    return svg(
      440,
      150,
      tam
        .map((t, j) => {
          const vez = saidas.indexOf(j),
            x = 40 + j * 72,
            fica = saidas.length === 5 && vez < 0
          return (
            rect(x - t / 2, 90 - t, t, t, vez >= 0 ? cinza : fica ? mint : gold, 6) +
            tx(x, 98 - t / 2, 'ABCDEF'[j], 20) +
            (vez >= 0 ? tx(x, 116, vez + 1 + 'ª', 18) + tx(x, 136, 'sai', 15) : '') +
            (fica ? tx(x, 116, 'fica', 18) : '')
          )
        })
        .join(''),
    )
  }
  // Jogos 3 e 24: barras com partes iguais.
  const partes = (y, nome, lista, tam = 74) =>
    tx(46, y + 32, nome, 18) +
    lista
      .map(
        ([texto, cor], j) =>
          rect(98 + j * tam, y, tam, 50, cor, 4) + tx(98 + (j + 0.5) * tam, y + 33, texto, 20),
      )
      .join('')
  // Jogo 4: os três números possíveis e o que sobra de cada um.
  const candidatos = (sobras) =>
    svg(
      440,
      170,
      [30, 35, 40]
        .map((n, j) => {
          const x = 72 + j * 148,
            certo = sobras[j] === 3
          return (
            rect(x - 46, 12, 92, 60, certo ? mint : 'white', 8) +
            tx(x, 53, n, 32) +
            tx(x, 106, 'de 4 em 4', 16) +
            tx(
              x,
              136,
              sobras[j] === undefined ? 'sobra ?' : sobras[j] ? 'sobram ' + sobras[j] : 'não sobra',
              20,
            )
          )
        })
        .join(''),
    )
  // Jogo 5: as caixas com as peças que já entraram.
  const caixas = (quantas, extra) =>
    svg(
      440,
      150,
      rep(4, (j) => {
        const x = 14 + j * 106,
          n = quantas + (extra && j === 0 ? 1 : 0)
        return (
          path(`M${x} 30V126H${x + 94}V30`, claro) +
          rep(n, (k) => pt(x + 47, 108 - k * 34, 15, k === 2 ? gold : mint))
        )
      }),
    )
  // Jogo 6: os dominós no tabuleiro de 3 por 5.
  const dominos = (quantos, sobra) => {
    const T = 56,
      X = (c) => 80 + c * T,
      Y = (l) => 8 + l * T
    // Deitados de dois em dois; na última coluna, um em pé.
    const lista = [
      [0, 0, 1],
      [2, 0, 1],
      [0, 1, 1],
      [2, 1, 1],
      [0, 2, 1],
      [2, 2, 1],
      [4, 0, 0],
    ]
    return svg(
      440,
      184,
      rep(3, (l) =>
        rep(5, (c) => rect(X(c), Y(l), T, T, sobra && c + l === 6 ? '#ffd3ca' : claro, 0)),
      ) +
        lista
          .slice(0, quantos)
          .map(
            ([c, l, deitado], j) =>
              rect(
                X(c) + 5,
                Y(l) + 5,
                deitado ? 2 * T - 10 : T - 10,
                deitado ? T - 10 : 2 * T - 10,
                gold,
                9,
              ) + tx(X(c) + (deitado ? T : T / 2), Y(l) + (deitado ? T / 2 : T) + 7, j + 1, 20),
          )
          .join(''),
    )
  }
  // Jogo 7: a parede e os azulejos.
  const parede = (colunas, linhas) => {
    const T = 56
    return svg(
      440,
      226,
      rect(108, 42, 4 * T, 3 * T, claro, 0) +
        rep(linhas, (l) => rep(colunas, (c) => rect(108 + c * T, 42 + l * T, T, T, mint, 2))) +
        tx(108 + 2 * T, 28, '80 centímetros', 18) +
        tx(54, 122, '60', 18) +
        tx(54, 142, 'centímetros', 15),
    )
  }
  // Jogo 8: a peça L num quadro de 3 por 3; a marca é a casa amarela.
  const quadros = (quantos) => {
    const fases = [
        [
          [0, 2],
          [0, 0],
          [0, 1],
          [1, 2],
        ],
        [
          [0, 0],
          [2, 0],
          [1, 0],
          [0, 1],
        ],
        [
          [2, 0],
          [0, 0],
          [1, 0],
          [2, 1],
        ],
      ],
      T = 34
    return svg(
      440,
      156,
      fases
        .slice(0, quantos)
        .map((casas, f) => {
          const x0 = 14 + f * 155
          return (
            rep(3, (l) => rep(3, (c) => rect(x0 + c * T, 34 + l * T, T, T, 'white', 0))) +
            casas
              .map(([c, l], k) => rect(x0 + c * T, 34 + l * T, T, T, k ? blue : gold, 0))
              .join('') +
            tx(x0 + 51, 22, ['começo', 'girou', 'espelho'][f], 17) +
            (f ? tx(x0 - 27, 92, '→', 26) : '')
          )
        })
        .join(''),
    )
  }
  // Jogo 9: letras de traço reto, em pé e depois da meia volta.
  const letras = (viradas) => {
    const traco = {
      H: 'M-16 -22V22M16 -22V22M-16 0H16',
      T: 'M-18 -22H18M0 -22V22',
      S: 'M16 -22H-16V0H16V22H-16',
      A: 'M-18 22L0 -22L18 22M-11 6H11',
      N: 'M-16 22V-22L16 22V-22',
    }
    return svg(
      440,
      176,
      tx(34, 54, 'antes', 16) +
        tx(34, 134, 'depois', 16) +
        [...'HTSAN']
          .map((l, j) => {
            const x = 104 + j * 74,
              igual = 'HSN'.includes(l),
              cor = viradas.includes(l) ? (igual ? '#c9f3e6' : '#ffd3ca') : 'white'
            return (
              rect(x - 30, 14, 60, 66, 'white', 6) +
              `<g transform="translate(${x} 47)">${risco(traco[l], '#172541', 6)}</g>` +
              rect(x - 30, 94, 60, 66, cor, 6) +
              (viradas.includes(l)
                ? `<g transform="translate(${x} 127) rotate(180)">${risco(traco[l], '#172541', 6)}</g>`
                : tx(x, 137, '?', 26))
            )
          })
          .join(''),
    )
  }
  // Jogo 10: a pirâmide. `base` e `lados` são os números já escritos nas arestas de cada parte.
  const piramide = (base, lados) => {
    const P = [
        [110, 190],
        [250, 206],
        [330, 150],
        [190, 138],
      ],
      topo = [220, 24]
    const aresta = ([x1, y1], [x2, y2], numero, cor, onde) => [
      risco(`M${x1} ${y1}L${x2} ${y2}`, numero ? cor : cinza, 5),
      numero
        ? pt(x1 + (x2 - x1) * onde, y1 + (y2 - y1) * onde, 13, 'white') +
          tx(x1 + (x2 - x1) * onde, y1 + (y2 - y1) * onde + 6, numero, 17)
        : '',
    ]
    const todas = [
      ...range(4).map((j) => aresta(P[j], P[(j + 1) % 4], base[j], azul, j === 2 ? 0.26 : 0.5)),
      ...range(4).map((j) => aresta(P[j], topo, lados[j], laranja, 0.45)),
    ]
    return svg(440, 226, todas.map((l) => l[0]).join('') + todas.map((l) => l[1]).join(''))
  }
  // Jogo 11: o passeio nas ruas, com o norte para cima.
  const passeio = (pontos, medida) => {
    const T = 40,
      X = (c) => 150 + c * T,
      Y = (l) => 218 - l * T
    const [c, l] = pontos.at(-1)
    return svg(
      440,
      254,
      rep(5, (k) => risco(`M${X(k)} ${Y(0)}V${Y(5)}`, cinza, 2)) +
        rep(6, (k) => risco(`M${X(0)} ${Y(k)}H${X(4)}`, cinza, 2)) +
        tx(376, 40, 'Norte ↑', 17) +
        tx(384, 66, 'Leste →', 17) +
        `<polyline points="${pontos.map(([a, b]) => X(a) + ',' + Y(b)).join(' ')}" stroke="${azul}" stroke-width="7"/>` +
        (medida
          ? risco(`M${X(0) - 26} ${Y(0)}V${Y(3)}`, laranja, 7) + tx(X(0) - 52, Y(1.5) + 7, 3, 26)
          : '') +
        pt(X(0), Y(0), 9, mint) +
        tx(X(0), Y(0) + 28, 'começo', 15) +
        pt(X(c), Y(l), 12, gold),
    )
  }
  // Jogos 12 e 14: ruas para a direita e para cima.
  const ruas = (w, h, T, dentro) => {
    const X = (c) => 40 + c * T,
      Y = (l) => 34 + (h - l) * T
    return svg(
      80 + w * T,
      74 + h * T,
      rep(w + 1, (c) => risco(`M${X(c)} ${Y(0)}V${Y(h)}`, cinza, 3)) +
        rep(h + 1, (l) => risco(`M${X(0)} ${Y(l)}H${X(w)}`, cinza, 3)) +
        dentro(X, Y),
    )
  }
  const subidas = (acesas, numeros) =>
    ruas(
      4,
      1,
      88,
      (X, Y) =>
        rep(acesas, (c) => risco(`M${X(c)} ${Y(0)}V${Y(1)}`, laranja, 8)) +
        (acesas === 1
          ? `<polyline points="${X(0)},${Y(0)} ${X(0)},${Y(1)} ${X(4)},${Y(1)}" stroke="${azul}" stroke-width="7"/>`
          : '') +
        (numeros
          ? rep(
              5,
              (c) =>
                pt(X(c), (Y(0) + Y(1)) / 2, 15, gold) + tx(X(c), (Y(0) + Y(1)) / 2 + 7, c + 1, 19),
            )
          : '') +
        pt(X(0), Y(0), 10, mint) +
        tx(X(0) + 2, Y(0) + 30, 'Casa', 17) +
        pt(X(4), Y(1), 10, red) +
        tx(X(4) - 6, Y(1) - 16, 'Escola', 17),
    )
  const pelaRosa = (fase) =>
    ruas(4, 2, 78, (X, Y) => {
      const bloco = (c0, l0, cor) =>
        rep(3, (c) => risco(`M${X(c0 + c)} ${Y(l0)}V${Y(l0 + 1)}`, cor)) +
        rep(2, (l) => risco(`M${X(c0)} ${Y(l0 + l)}H${X(c0 + 2)}`, cor))
      return (
        bloco(0, 0, fase === 3 ? cinza : azul) +
        (fase > 1 ? bloco(2, 1, fase === 3 ? cinza : laranja) : '') +
        (fase < 3 ? pt(X(1), Y(0.5), 17, 'white') + tx(X(1), Y(0.5) + 8, '3', 24, azul) : '') +
        (fase === 2
          ? pt(X(3), Y(1.5), 17, 'white') + tx(X(3), Y(1.5) + 8, '3', 24, '#a85a00')
          : '') +
        // Um dos que vão por fora: ele passa por baixo do ponto rosa.
        (fase === 3
          ? `<polyline points="${X(0)},${Y(0)} ${X(3)},${Y(0)} ${X(3)},${Y(2)} ${X(4)},${Y(2)}" stroke="${azul}" stroke-width="7"/>`
          : '') +
        pt(X(0), Y(0), 11, mint) +
        pt(X(2), Y(1), 11, '#eb447f') +
        tx(X(4), Y(2) + 11, '★', 34, '#bb7100')
      )
    })
  // Jogo 15: um tracinho por toque e um arco por intervalo.
  const toques = (arcos, tempos) => {
    const X = (j) => 24 + j * 56
    return svg(
      440,
      124,
      path(`M${X(0)} 74H${X(7)}`) +
        rep(8, (j) => path(`M${X(j)} 62V86`) + tx(X(j), 110, j + 1 + 'º', 17)) +
        rep(arcos, (j) => risco(`M${X(j)} 58Q${X(j) + 28} 22 ${X(j + 1)} 58`, laranja, 4)) +
        rep(tempos ? 8 : arcos ? 7 : 1, (j) =>
          tempos || !arcos
            ? tx(X(j), tempos ? 18 : 48, j * 3, 17, '#8f4600')
            : tx(X(j) + 28, 24, j + 1, 17, '#8f4600'),
        ),
    )
  }
  // Jogo 16: a fila de triângulos de palitos.
  const triangulos = (quantos, numeros) => {
    const X = (j) => 26 + j * 43,
      ponta = (j) => [X(j), j % 2 ? 24 : 96]
    return svg(
      440,
      132,
      // Os 3 palitos do primeiro e, depois, 2 de cada novo.
      risco(`M${ponta(0)}L${ponta(1)}L${ponta(2)}Z`, azul, 6) +
        rep(quantos - 1, (j) =>
          risco(`M${ponta(j + 1)}L${ponta(j + 3)}L${ponta(j + 2)}`, laranja, 6),
        ) +
        rep(quantos, (j) => pt(...ponta(j), 3, '#172541')) +
        pt(...ponta(quantos), 3, '#172541') +
        pt(...ponta(quantos + 1), 3, '#172541') +
        (numeros ? rep(quantos, (j) => tx(X(j + 1), j % 2 ? 58 : 82, j + 1, 17)) : ''),
    )
  }
  // Jogo 17: os minutos em que cada ônibus passa.
  const onibus = (segundo, junto) => {
    const X = (t) => 112 + t * 11.3,
      linha = (y, nome, passo, cor, mostra) =>
        tx(48, y + 6, nome, 17) +
        path(`M${X(0)} ${y}H${X(28)}`) +
        (mostra
          ? rep(Math.floor(28 / passo) + 1, (j) => {
              const t = j * passo,
                aceso = junto && t === 18
              return pt(X(t), y, 17, aceso ? mint : cor) + tx(X(t), y + 6, t, 16)
            })
          : '')
    return svg(
      440,
      150,
      (junto ? risco(`M${X(18)} 30V120`, '#19a681', 5) : '') +
        linha(40, 'Azul', 6, '#cfe0ff', true) +
        linha(110, 'Amarelo', 9, '#ffe7a8', segundo),
    )
  }
  // Jogo 18: uma linha para cada algarismo da frente.
  const numeros = (linhas) =>
    svg(
      440,
      180,
      [3, 5, 8]
        .map((f, l) => {
          const outros = [0, 3, 5, 8].filter((n) => n !== f)
          return (
            rect(40, 8 + l * 57, 50, 48, gold, 8) +
            tx(65, 42 + l * 57, f, 26) +
            tx(118, 40 + l * 57, '→', 24) +
            outros
              .map(
                (n, j) =>
                  rect(150 + j * 92, 8 + l * 57, 78, 48, l < linhas ? claro : 'white', 8) +
                  tx(189 + j * 92, 42 + l * 57, l < linhas ? '' + f + n : '?', 26),
              )
              .join('')
          )
        })
        .join(''),
    )
  // Jogo 19: uma linha para cada dupla.
  const amigos = (ate) => {
    const P = range(6).map((j) => [
        220 + 150 * Math.sin((j * Math.PI) / 3),
        122 - 96 * Math.cos((j * Math.PI) / 3),
      ]),
      cores = [azul, laranja, '#19a681', '#d43f7a', '#7a4fd0']
    return svg(
      440,
      244,
      rep(ate, (a) => rep(5 - a, (k) => risco(`M${P[a]}L${P[a + k + 1]}`, cores[a], 4))) +
        P.map(([x, y], j) => pt(x, y, 19, 'white') + tx(x, y + 7, 'ABCDEF'[j], 20)).join(''),
    )
  }
  // Jogo 20: os gols de cada jogo e a linha da média.
  const gols = (alturas, cor) => {
    const T = 19,
      Y = (n) => 172 - n * T
    return svg(
      440,
      222,
      alturas
        .map(
          (n, j) =>
            rep(n, (k) => rect(104 + j * 96, Y(k + 1), 60, T, cor[j], 2)) +
            tx(134 + j * 96, 194, j + 1 + 'º jogo', 16) +
            tx(134 + j * 96, 214, n ? n + ' gols' : '?', 18),
        )
        .join('') +
        `<path d="M92 ${Y(5)}H368" stroke="${azul}" stroke-width="3" stroke-dasharray="7 6"/>` +
        tx(50, Y(5) - 4, 'média', 16) +
        tx(50, Y(5) + 15, '5', 18),
    )
  }
  // Jogo 21: os dois grupos da turma.
  const grupos = (so1, dois, so2, fora) =>
    svg(
      440,
      208,
      rect(12, 8, 416, 192, 'white', 10) +
        '<circle cx="172" cy="112" r="74" fill="#5e9bff" fill-opacity=".35"/>' +
        '<circle cx="268" cy="112" r="74" fill="#ffc02e" fill-opacity=".45"/>' +
        tx(94, 34, 'Flauta: 14', 17) +
        tx(342, 34, 'Tambor: 12', 17) +
        tx(140, 122, so1, 26) +
        tx(220, 122, dois, 26) +
        tx(300, 122, so2, 26) +
        tx(384, 172, fora, 24) +
        tx(384, 192, 'nada', 15),
    )
  // Jogo 22: as duas fotos na mesma escala.
  const fotos = (cresce, maior) =>
    svg(
      440,
      176,
      rect(20, 104, 81, 45, '#ffe7a8', 2) +
        tx(60, 168, '9', 18) +
        tx(10, 133, '5', 18) +
        rect(180, 14, 243, 135, '#d5e5ff', 2) +
        tx(301, 169, maior, 20) +
        tx(163, 88, '15', 18) +
        (cresce ? tx(136, 112, '× 3', 19, '#8f4600') + tx(136, 134, '→', 24, '#8f4600') : ''),
    )
  // Jogo 23: as moedas de cada tipo e quanto elas dão.
  const moedas = (contadas) =>
    svg(
      440,
      146,
      [
        [50, 3, '150'],
        [25, 5, '125'],
        [10, 2, '20'],
      ]
        .map(
          ([valor, quantas, total], l) =>
            rep(quantas, (j) => moeda(40 + j * 44, 26 + l * 46, valor)) +
            tx(346, 32 + l * 46, l < contadas ? total + ' centavos' : '?', 19),
        )
        .join(''),
    )
  // Jogo 24: a metade que saiu e a outra metade em quartos.
  const sobrou = (textos, usada, total) =>
    svg(
      440,
      112,
      rect(20, 34, 200, 52, '#ffc9bd', 4) +
        tx(120, 67, usada, 20) +
        textos
          .map(
            (t, j) =>
              rect(220 + j * 50, 34, 50, 52, j ? mint : '#ffc9bd', 4) + tx(245 + j * 50, 67, t, 18),
          )
          .join('') +
        tx(120, 22, 'metade', 16) +
        tx(320, 22, 'o que sobrou', 16) +
        (total ? tx(220, 108, total, 18) : ''),
    )
  // Jogo 25: os quatro números e o que cada um mostra.
  const provas = (vistos) =>
    svg(
      440,
      152,
      [
        [3, 'está na', 'tabuada'],
        [13, 'não está na', 'tabuada'],
        [33, 'está na', 'tabuada'],
        [24, 'não termina', 'em 3'],
      ]
        .map(([n, a, b], j) => {
          const x = 62 + j * 106,
            visto = vistos.includes(n)
          return (
            rect(x - 40, 12, 80, 62, visto ? (n === 13 ? mint : cinza) : 'white', 8) +
            tx(x, 54, n, 30) +
            (visto ? tx(x, 104, a, 16) + tx(x, 124, b, 16) : '')
          )
        })
        .join(''),
    )
  return [
    {
      como: 4,
      q: 'As malas de Dedé e Helena pesam juntas 50 quilos. As de Dedé e Júlio pesam 58. As de Helena e Júlio pesam 62. Qual é a mala mais pesada?',
      r: 'Júlio',
      passos: [
        {
          fala: 'Compare as duas duplas em que Dedé aparece. Com Helena dá 50. Com Júlio dá 58.',
          desenho: () =>
            duplas([
              ['Dedé', 'Helena', 50, cinza, gold],
              ['Dedé', 'Júlio', 58, cinza, gold],
            ]),
        },
        {
          fala: 'A mala de Dedé é a mesma nas duas. Então a de Júlio pesa mais que a de Helena: 58 − 50 = 8 quilos a mais.',
          desenho: () =>
            duplas([
              ['Dedé', 'Helena', 50, cinza, gold],
              ['Dedé', 'Júlio', 58, cinza, mint],
            ]),
        },
        {
          fala: 'Com Júlio nas duas, Helena dá 62 e Dedé dá 58. Dedé tem a mais leve. A mais pesada é a de Júlio.',
          desenho: () =>
            duplas([
              ['Helena', 'Júlio', 62, gold, mint],
              ['Dedé', 'Júlio', 58, gold, mint],
            ]),
        },
      ],
    },
    {
      como: 2,
      q: 'São 6 pacotes com pesos diferentes. Você pesa dois. O mais pesado fica e enfrenta o próximo. Quantas pesagens bastam para achar o mais pesado?',
      r: '5',
      passos: [
        { fala: 'Pese A e B. O mais leve sai. Já foi 1 pesagem.', desenho: () => torneio([0]) },
        {
          fala: 'B enfrenta C, e C sai. Cada pesagem tira só 1 pacote.',
          desenho: () => torneio([0, 2]),
        },
        {
          fala: 'Para sobrar 1, os outros precisam sair: 6 − 1 = 5 pesagens.',
          desenho: () => torneio([0, 2, 1, 4, 5]),
        },
      ],
    },
    {
      como: 82,
      q: 'Dedé tem o triplo de conchas de Helena. Ele dá 6 conchas para ela, e os dois ficam com a mesma quantidade. Quantas Dedé tinha no começo?',
      r: '18',
      passos: [
        {
          fala: 'Helena tem 1 montinho. Dedé tem 3 montinhos iguais a esse.',
          desenho: () =>
            svg(
              440,
              140,
              partes(10, 'Helena', [['?', gold]]) +
                partes(78, 'Dedé', [
                  ['?', mint],
                  ['?', mint],
                  ['?', mint],
                ]),
            ),
        },
        {
          fala: 'Para ficarem iguais, Dedé dá 1 montinho. Cada um fica com 2.',
          desenho: () =>
            svg(
              440,
              140,
              partes(10, 'Helena', [
                ['?', gold],
                ['?', mint],
              ]) +
                partes(78, 'Dedé', [
                  ['?', mint],
                  ['?', mint],
                ]),
            ),
        },
        {
          fala: 'O montinho que ele deu tem 6 conchas. No começo ele tinha 3 × 6 = 18 conchas.',
          desenho: () =>
            svg(
              440,
              140,
              partes(10, 'Helena', [['6', gold]]) +
                partes(78, 'Dedé', [
                  ['6', mint],
                  ['6', mint],
                  ['6', mint],
                ]),
            ),
        },
      ],
    },
    {
      como: 126,
      q: 'Helena tem entre 30 e 40 balas. De 5 em 5, não sobra nenhuma. De 4 em 4, sobram 3. Quantas balas ela tem?',
      r: '35',
      passos: [
        {
          fala: 'De 5 em 5 não sobra nenhuma. Então só pode ser 30, 35 ou 40.',
          desenho: () => candidatos([]),
        },
        {
          fala: 'Agora junte de 4 em 4. No 30 sobram 2. No 40 não sobra nada. Esses não servem.',
          desenho: () => candidatos([2, undefined, 0]),
        },
        {
          fala: 'No 35 cabem 8 grupos: 8 × 4 = 32. Sobram 35 − 32 = 3. Helena tem 35 balas.',
          desenho: () => candidatos([2, 3, 0]),
        },
      ],
    },
    {
      como: 137,
      q: 'São 4 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 3 ou mais?',
      r: '9',
      passos: [
        {
          fala: 'Pense no maior azar: as peças entram e nenhuma caixa chega a 3.',
          desenho: () => caixas(1, false),
        },
        {
          fala: 'Isso dá certo até cada caixa ter 2 peças: 4 × 2 = 8.',
          desenho: () => caixas(2, false),
        },
        {
          fala: 'A próxima peça faz uma caixa chegar a 3: 8 + 1 = 9 peças.',
          desenho: () => caixas(2, true),
        },
      ],
    },
    {
      como: 10,
      q: 'Um tabuleiro tem 3 por 5 quadradinhos. Cada dominó cobre 2 quadradinhos. Quantos dominós cabem, no máximo?',
      r: '7',
      passos: [
        {
          fala: 'O tabuleiro tem 3 × 5 = 15 quadradinhos. Cada dominó cobre 2.',
          desenho: () => dominos(1, false),
        },
        {
          fala: 'Vá pondo os dominós. Com 7, ficam cobertos 7 × 2 = 14 quadradinhos.',
          desenho: () => dominos(7, false),
        },
        {
          fala: 'Falta 15 − 14 = 1 quadradinho. Outro dominó não cabe nele. São 7 dominós.',
          desenho: () => dominos(7, true),
        },
      ],
    },
    {
      como: 14,
      q: 'Uma parede de 80 por 60 centímetros vai ser coberta com azulejos quadrados de 20 centímetros de lado. Quantos azulejos são necessários?',
      r: '12',
      passos: [
        {
          fala: 'Comece por uma fileira. No lado de 80 cabem 80 ÷ 20 = 4 azulejos.',
          desenho: () => parede(4, 1),
        },
        {
          fala: 'Agora veja quantas fileiras cabem no lado de 60: 60 ÷ 20 = 3 fileiras.',
          desenho: () => parede(1, 3),
        },
        {
          fala: 'São 3 fileiras de 4: 3 × 4 = 12 azulejos.',
          desenho: () => parede(4, 3),
        },
      ],
    },
    {
      como: 108,
      q: 'A marca amarela está embaixo, à esquerda. A peça gira um quarto de volta para a direita. Depois vira num espelho em pé. Onde a marca para?',
      r: 'em cima, à direita',
      passos: [
        {
          fala: 'Faça uma coisa de cada vez. Guarde onde a marca está no começo.',
          desenho: () => quadros(1),
        },
        {
          fala: 'Gire como o ponteiro do relógio. O canto de baixo sobe. A marca vai para cima, à esquerda.',
          desenho: () => quadros(2),
        },
        {
          fala: 'No espelho, o lado esquerdo vira o direito. A marca para em cima, à direita.',
          desenho: () => quadros(3),
        },
      ],
    },
    {
      como: 43,
      q: 'Estas são as letras H, T, S, A e N. Dê meia volta em cada uma. Quantas ficam com o mesmo desenho de antes?',
      r: '3',
      passos: [
        {
          fala: 'Meia volta deixa a letra de cabeça para baixo. O H continua igual.',
          desenho: () => letras('H'),
        },
        {
          fala: 'O T e o A mudam: a parte de cima vai para baixo. Esses não contam.',
          desenho: () => letras('HTA'),
        },
        {
          fala: 'O S e o N também ficam iguais. Com o H, são 3 letras.',
          desenho: () => letras('HTASN'),
        },
      ],
    },
    {
      como: 142,
      q: 'Aresta é a linha onde duas faces se encontram. Quantas arestas tem esta pirâmide de base quadrada?',
      r: '8',
      passos: [
        {
          fala: 'Comece pela base. O quadrado tem 4 arestas.',
          desenho: () => piramide([1, 2, 3, 4], []),
        },
        {
          fala: 'De cada canto da base sai uma aresta até a ponta. Conte também a que fica atrás. São mais 4.',
          desenho: () => piramide([], [1, 2, 3, 4]),
        },
        {
          fala: 'Junte as duas partes: 4 + 4 = 8 arestas.',
          desenho: () => piramide([1, 2, 3, 4], [5, 6, 7, 8]),
        },
      ],
    },
    {
      como: 58,
      q: 'Helena anda 5 quarteirões ao norte, 3 a leste, 2 ao sul e 3 a oeste. No fim, ela está quantos quarteirões ao norte do começo?',
      r: '3',
      passos: [
        {
          fala: 'O norte é para cima. Suba 5. O leste é para a direita. Ande 3.',
          desenho: () =>
            passeio([
              [0, 0],
              [0, 5],
              [3, 5],
            ]),
        },
        {
          fala: 'Agora desça 2 e volte 3 para o oeste. Ela está na mesma rua do começo.',
          desenho: () =>
            passeio([
              [0, 0],
              [0, 5],
              [3, 5],
              [3, 3],
              [0, 3],
            ]),
        },
        {
          fala: 'Ela subiu 5 e desceu 2: 5 − 2 = 3 quarteirões ao norte.',
          desenho: () =>
            passeio(
              [
                [0, 0],
                [0, 5],
                [3, 5],
                [3, 3],
                [0, 3],
              ],
              true,
            ),
        },
      ],
    },
    {
      como: 40,
      q: 'Da casa até a escola, só para a direita ou para cima, são 4 quadras para a direita e 1 para cima. Quantos caminhos diferentes existem?',
      r: '5',
      passos: [
        {
          fala: 'Só há 1 subida. O que muda é a rua em que você sobe. Aqui, subiu logo na primeira.',
          desenho: () => subidas(1, false),
        },
        {
          fala: 'Dá para subir na primeira rua ou depois de andar 1, 2, 3 ou 4 quadras.',
          desenho: () => subidas(5, false),
        },
        {
          fala: 'Cada rua de subir é um caminho: 1 + 4 = 5 caminhos.',
          desenho: () => subidas(5, true),
        },
      ],
    },
    {
      como: 48,
      q: 'O robô sai da casa, em B2, olhando para o norte. Ele anda 3 quadras, vira à direita e anda 2. Em que quadrado ele para?',
      r: 'D5',
      passos: [
        {
          fala: 'O robô olha para o norte. Andando 3 quadras, ele passa por B3, B4 e B5.',
          desenho: () => mapaDaCidade(viagem([3])),
        },
        {
          fala: 'Virar não muda de lugar. À direita de quem olha para o norte fica o leste.',
          desenho: () => mapaDaCidade(viagem([3, 'direita'])),
        },
        {
          fala: 'Agora ele anda 2 para o leste: C5 e D5. Ele para em D5.',
          desenho: () => mapaDaCidade(viagem([3, 'direita', 2])),
        },
      ],
    },
    {
      como: 118,
      q: 'Só para a direita ou para cima, há 15 caminhos da bolinha verde até a estrela. Até o ponto rosa há 3. Dele até a estrela, 3. Quantos não passam pelo ponto rosa?',
      r: '6',
      passos: [
        {
          fala: 'Conte primeiro os que passam. Até o ponto rosa há 3 caminhos.',
          desenho: () => pelaRosa(1),
        },
        {
          fala: 'Cada um deles continua de 3 jeitos: 3 × 3 = 9 passam pelo ponto rosa.',
          desenho: () => pelaRosa(2),
        },
        {
          fala: 'Os outros vão por fora: 15 − 9 = 6 caminhos.',
          desenho: () => pelaRosa(3),
        },
      ],
    },
    {
      como: 93,
      q: 'Um sino toca de 3 em 3 segundos. O primeiro toque foi agora, no zero. Em que segundo vem o 8º toque?',
      r: '21',
      passos: [
        {
          fala: 'O 1º toque é no segundo 0. O tempo só começa a contar depois dele.',
          desenho: () => toques(0, false),
        },
        {
          fala: 'Conte os intervalos entre os toques. Do 1º ao 8º são 8 − 1 = 7.',
          desenho: () => toques(7, false),
        },
        {
          fala: 'Cada intervalo tem 3 segundos: 7 × 3 = 21. O 8º toque vem no segundo 21.',
          desenho: () => toques(7, true),
        },
      ],
    },
    {
      como: 67,
      q: 'Uma fila de triângulos é feita com palitos. Com 1 triângulo são 3. Com 2 são 5. Com 3 são 7. Quantos palitos são com 8 triângulos?',
      r: '17',
      passos: [
        {
          fala: 'O 1º triângulo usa 3 palitos. O próximo aproveita um lado e usa só mais 2.',
          desenho: () => triangulos(2, false),
        },
        {
          fala: 'Depois do 1º, faltam 8 − 1 = 7 triângulos. Eles usam 7 × 2 = 14 palitos.',
          desenho: () => triangulos(8, false),
        },
        {
          fala: 'Junte os 3 do primeiro: 3 + 14 = 17 palitos.',
          desenho: () => triangulos(8, true),
        },
      ],
    },
    {
      como: 88,
      q: 'O ônibus azul passa de 6 em 6 minutos. O amarelo passa de 9 em 9. Eles acabaram de passar juntos. Daqui a quantos minutos passam juntos de novo?',
      r: '18',
      passos: [
        {
          fala: 'Veja os minutos do azul: 6, 12, 18 e 24. É de 6 em 6.',
          desenho: () => onibus(false, false),
        },
        {
          fala: 'Agora os do amarelo: 9, 18 e 27. É de 9 em 9.',
          desenho: () => onibus(true, false),
        },
        {
          fala: 'O primeiro número que aparece nos dois é 18. Eles passam juntos em 18 minutos.',
          desenho: () => onibus(true, true),
        },
      ],
    },
    {
      como: 78,
      q: 'Use os algarismos 0, 3, 5 e 8, sem repetir nenhum. Quantos números de 2 algarismos dá para formar?',
      r: '9',
      passos: [
        {
          fala: 'Um número de 2 algarismos não começa com 0. Na frente vai 3, 5 ou 8.',
          desenho: () => numeros(0),
        },
        {
          fala: 'Com o 3 na frente, sobram 0, 5 e 8. Dá 30, 35 e 38.',
          desenho: () => numeros(1),
        },
        {
          fala: 'Com o 5 e com o 8 na frente também são 3 cada: 3 × 3 = 9 números.',
          desenho: () => numeros(3),
        },
      ],
    },
    {
      como: 114,
      q: 'São 6 amigos: A, B, C, D, E e F. Quantas duplas diferentes eles podem formar? A dupla AB é a mesma que BA.',
      r: '15',
      passos: [
        {
          fala: 'Comece por A. Ele faz dupla com cada um dos outros: são 5 duplas.',
          desenho: () => amigos(1),
        },
        {
          fala: 'B já fez dupla com A. Para ele, faltam C, D, E e F: mais 4 duplas.',
          desenho: () => amigos(2),
        },
        {
          fala: 'C faz mais 3, D faz mais 2 e E faz mais 1: 5 + 4 + 3 + 2 + 1 = 15 duplas.',
          desenho: () => amigos(5),
        },
      ],
    },
    {
      como: 124,
      q: 'Helena quer uma média de 5 gols por jogo em três jogos. No primeiro fez 3 e no segundo fez 4. Quantos precisa fazer no terceiro?',
      r: '8',
      passos: [
        {
          fala: 'Média 5 é como fazer 5 em cada jogo. Nos três, são 3 × 5 = 15 gols.',
          desenho: () => gols([5, 5, 5], [claro, claro, claro]),
        },
        {
          fala: 'Ela já fez 3 + 4 = 7 gols.',
          desenho: () => gols([3, 4, 0], [mint, mint, mint]),
        },
        {
          fala: 'Faltam 15 − 7 = 8 gols no terceiro jogo.',
          desenho: () => gols([3, 4, 8], [mint, mint, gold]),
        },
      ],
    },
    {
      como: 112,
      q: 'Numa turma de 25 alunos, 14 tocam flauta e 12 tocam tambor. 4 não tocam nada. Quantos tocam os dois instrumentos?',
      r: '5',
      passos: [
        {
          fala: 'Tire quem não toca nada: 25 − 4 = 21 alunos tocam alguma coisa.',
          desenho: () => grupos('?', '?', '?', 4),
        },
        {
          fala: 'Some os dois grupos: 14 + 12 = 26. Passou de 21, porque alguém foi contado duas vezes.',
          desenho: () =>
            cards(num('14 + 12 = 26') + num('só 21 tocam', true)) + grupos('?', '?', '?', 4),
        },
        {
          fala: 'Quem toca os dois foi contado duas vezes: 26 − 21 = 5 alunos.',
          desenho: () => grupos(9, 5, 7, 4),
        },
      ],
    },
    {
      como: 103,
      q: 'Uma foto mede 5 por 9 centímetros. Na foto ampliada, o lado menor passou a medir 15, e ela não ficou esticada. Quanto mede o lado maior?',
      r: '27',
      passos: [
        {
          fala: 'Compare os lados menores, 5 e 15. Quantas vezes cresceu? 15 ÷ 5 = 3 vezes.',
          desenho: () => fotos(false, '?'),
        },
        {
          fala: 'Para não ficar esticada, a foto cresce 3 vezes nos dois lados.',
          desenho: () => fotos(true, '?'),
        },
        {
          fala: 'O lado maior também cresce 3 vezes: 3 × 9 = 27 centímetros.',
          desenho: () => fotos(true, '27'),
        },
      ],
    },
    {
      como: 130,
      q: 'Júlio juntou 3 moedas de 50 centavos, 5 de 25 e 2 de 10. Quanto dinheiro ele tem?',
      r: 'R$ 2,95',
      passos: [
        {
          fala: 'Conte um tipo de moeda de cada vez. As de 50: 3 × 50 = 150 centavos.',
          desenho: () => moedas(1),
        },
        {
          fala: 'As de 25: 5 × 25 = 125 centavos. As de 10: 2 × 10 = 20 centavos.',
          desenho: () => moedas(3),
        },
        {
          fala: 'Junte tudo: 150 + 125 + 20 = 295 centavos. Cada 100 centavos são 1 real. São R$ 2,95.',
          desenho: () => moedas(3) + cards(num('295 centavos') + num('R$ 2,95', true)),
        },
      ],
    },
    {
      como: 99,
      q: 'Helena usou a metade das peças dela. Depois usou um quarto do que sobrou. Ficou com 15 peças. Quantas ela tinha no começo?',
      r: '40',
      passos: [
        {
          fala: 'Comece pelo fim. Do que sobrou, saiu 1 quarto. Os outros 3 quartos são as 15 peças.',
          desenho: () => sobrou(['usou', '?', '?', '?'], 'usou', ''),
        },
        {
          fala: 'Cada quarto tem 15 ÷ 3 = 5 peças. Os quatro juntos têm 4 × 5 = 20.',
          desenho: () => sobrou(['5', '5', '5', '5'], 'usou', ''),
        },
        {
          fala: 'Isso é só a metade. No começo eram 2 × 20 = 40 peças.',
          desenho: () => sobrou(['5', '5', '5', '5'], '20', '20 + 20 = 40'),
        },
      ],
    },
    {
      como: 106,
      q: 'Dedé diz: “Todo número que termina em 3 está na tabuada do 3.” Qual número mostra que a frase é falsa: 3, 13, 33 ou 24?',
      r: '13',
      passos: [
        {
          fala: 'A frase fala dos números que terminam em 3. O 24 termina em 4. Ele não serve.',
          desenho: () => provas([24]),
        },
        {
          fala: 'O 3 e o 33 estão na tabuada: 1 × 3 = 3 e 11 × 3 = 33. Eles combinam com a frase.',
          desenho: () => provas([24, 3, 33]),
        },
        {
          fala: 'O 13 termina em 3 e fica entre 12 e 15. Não está na tabuada. Um exemplo basta: o 13.',
          desenho: () => provas([24, 3, 33, 13]),
        },
      ],
    },
  ]
  // Jogo 13: onde o robô está depois de cada cartão, saindo da casa em B2.
  function viagem(cartoes) {
    const { trilha, olha } = andar(cartoes, [1, 2])
    return { marcas: [['casa', 'Casa', [1, 2]]], trilha, robo: [trilha.at(-1), olha] }
  }
})()
