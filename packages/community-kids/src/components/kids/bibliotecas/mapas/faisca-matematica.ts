import { type MapasDaMateria, traco } from './tipos'

export default {
  basico: {
    lugares: [
      {
        nome: 'Ilha dos números',
        marco: 'arvore',
        paradas: [
          { jogo: 1, icone: traco('M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18') },
          { jogo: 2, icone: traco('M3 14h18l-3 5H6zM12 4v10M12 5l6 6h-6') },
          { jogo: 3, icone: traco('M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8') },
          {
            jogo: 4,
            icone: traco(
              'M3 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
            ),
          },
        ],
      },
      {
        nome: 'Ilha das formas',
        marco: 'castelo',
        paradas: [
          { jogo: 5, icone: traco('M20 12a8 8 0 1 1-3-6M20 4v5h-5') },
          { jogo: 6, icone: traco('M4 18h6v-6h6V6M13 9l3-3 3 3') },
          { jogo: 7, icone: traco('M4 4h16v16H4zM12 4v16') },
          { jogo: 8, icone: traco('M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3') },
        ],
      },
      {
        nome: 'Ilha das pistas',
        marco: 'relogio',
        paradas: [
          {
            jogo: 9,
            icone: traco('M12 20v-8M12 12c0-4-4-6-7-6 0 4 3 6 7 6zM12 14c0-3 3-5 6-5 0 3-3 5-6 5'),
          },
          { jogo: 10, icone: traco('M10 10m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5') },
          { jogo: 11, icone: traco('M7 8h10l2 12H5zM9 8c0-3 6-3 6 0') },
          { jogo: 12, icone: traco('M4 20l4-1 11-11-3-3L5 16zM14 6l3 3') },
        ],
      },
      {
        nome: 'Desafio 3D',
        marco: 'cubos',
        paradas: [
          { jogo: 13, icone: traco('M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7') },
        ],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Ilha dos números',
        marco: 'arvore',
        paradas: [
          { jogo: 1, icone: traco('M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18') },
          {
            jogo: 2,
            icone: traco('M4 6h16v10H4zM4 11h16M7 19a1.5 1.5 0 1 0 0-.1M17 19a1.5 1.5 0 1 0 0-.1'),
          },
          { jogo: 3, icone: traco('M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8') },
          { jogo: 4, icone: traco('M4 7h7v8H4zM13 7h7v8h-7zM4 18h16M6 18v1M18 18v1') },
        ],
      },
      {
        nome: 'Ilha das formas',
        marco: 'castelo',
        paradas: [
          { jogo: 5, icone: traco('M12 3v18M10 6L4 9v6l6 3M14 6l6 3v6l-6 3') },
          { jogo: 6, icone: traco('M4 18h6v-6h6V6M13 9l3-3 3 3') },
          { jogo: 7, icone: traco('M4 4h10v6h6v10H4zM14 4h6v6') },
          { jogo: 8, icone: traco('M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3') },
        ],
      },
      {
        nome: 'Ilha das pistas',
        marco: 'relogio',
        paradas: [
          { jogo: 9, icone: traco('M12 3a9 9 0 1 0 .1 0M12 7v5l3 2') },
          { jogo: 10, icone: traco('M3 11l5-5 5 5v8H3zM13 11l4-4 4 4v8h-8') },
          {
            jogo: 11,
            icone: traco('M3 9h7l1 10H2zM5 9c0-3 3-3 3 0M14 9h7l1 10h-9zM16 9c0-3 3-3 3 0'),
          },
          { jogo: 12, icone: traco('M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z') },
        ],
      },
      {
        nome: 'Desafio 3D',
        marco: 'cubos',
        paradas: [
          { jogo: 13, icone: traco('M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7') },
        ],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Ilha dos números',
        marco: 'arvore',
        paradas: [
          {
            jogo: 1,
            icone: traco(
              'M3 15h18M5 15l2-6h10l2 6M7 18a1.5 1.5 0 1 0 0-.1M17 18a1.5 1.5 0 1 0 0-.1',
            ),
          },
          { jogo: 2, icone: traco('M6 3h12v18H6zM12 3v18M9 8l1.5-2 1.5 2M12 16l1.5 2 1.5-2') },
          { jogo: 3, icone: traco('M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8') },
          {
            jogo: 4,
            icone: traco('M4 20h4v-4H4zM4 16h4v-4H4zM8 20h4v-4H8zM4 12h4V8H4zM12 20h4v-4h-4z'),
          },
        ],
      },
      {
        nome: 'Ilha das formas',
        marco: 'castelo',
        paradas: [
          { jogo: 5, icone: traco('M4 4h16v16H4zM12 4v16M4 12h16') },
          { jogo: 6, icone: traco('M4 18h6v-6h6V6M13 9l3-3 3 3M6 6l4 4M10 6l-4 4') },
          { jogo: 7, icone: traco('M4 6h8v12H4zM12 6h8v12h-8zM8 9v0M16 15v0') },
          { jogo: 8, icone: traco('M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3') },
        ],
      },
      {
        nome: 'Ilha das pistas',
        marco: 'relogio',
        paradas: [
          { jogo: 9, icone: traco('M15 4a8 8 0 1 0 5 13 7 7 0 0 1-5-13z') },
          { jogo: 10, icone: traco('M11 4a7 7 0 1 0 .1 0M16 16l5 5M11 8v4M11 15v.1') },
          { jogo: 11, icone: traco('M8 3h6v9l4 4a3 3 0 0 1-4 4l-6-6z') },
          { jogo: 12, icone: traco('M5 21V4M5 4h13v5H5M5 9h13v5H5') },
        ],
      },
      {
        nome: 'Desafio 3D',
        marco: 'cubos',
        paradas: [
          { jogo: 13, icone: traco('M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7') },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
