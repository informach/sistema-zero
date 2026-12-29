import { type MapasDaMateria, traco } from './tipos'

// Os três níveis seguem os mesmos lugares, com os jogos mais difíceis a cada um: as construções
// dizem em qual mapa a criança está.
export default {
  basico: {
    lugares: [
      {
        nome: 'Ilha das compras',
        marco: 'feira',
        paradas: [
          { jogo: 1, icone: traco('M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3') },
          { jogo: 2, icone: traco('M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2') },
        ],
      },
      {
        nome: 'Ilha das escolhas',
        marco: 'placas',
        paradas: [
          {
            jogo: 3,
            icone: traco(
              'M7 8h10a2 2 0 0 1 2 2v10H5V10a2 2 0 0 1 2-2zM9 8V6a3 3 0 0 1 6 0v2M8 14h8',
            ),
          },
          { jogo: 4, icone: traco('M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8') },
        ],
      },
      {
        nome: 'Ilha do cofrinho',
        marco: 'cofrinho',
        paradas: [
          {
            jogo: 5,
            icone: traco('M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2'),
          },
          {
            jogo: 6,
            icone: traco('M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9'),
          },
        ],
      },
      {
        nome: 'Ilha dos planos',
        marco: 'agenda',
        paradas: [
          {
            jogo: 7,
            icone: traco(
              'M3 9h5v10H3zM9.5 9h5v10h-5zM16 9h5v10h-5zM4 9V7h3v2M10.5 9V7h3v2M17 9V7h3v2',
            ),
          },
          { jogo: 8, icone: traco('M6 3h12v18H6zM9 8h6M9 12h6M9 16h4') },
        ],
      },
      {
        nome: 'Baú da Faísca',
        marco: 'bau',
        paradas: [{ jogo: 9, icone: traco('M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4') }],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Ilha das compras',
        marco: 'cesta',
        paradas: [
          { jogo: 1, icone: traco('M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2') },
          { jogo: 2, icone: traco('M3 5h18v14H3zM3 10h18M7 15h3') },
        ],
      },
      {
        nome: 'Ilha das escolhas',
        marco: 'balanca',
        paradas: [
          { jogo: 3, icone: traco('M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8') },
          {
            jogo: 4,
            icone: traco('M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2'),
          },
        ],
      },
      {
        nome: 'Ilha do cofrinho',
        marco: 'cofrinho',
        paradas: [
          { jogo: 5, icone: traco('M3 9h7v10H3zM14 9h7v10h-7M4 6h5M15 6h5') },
          { jogo: 6, icone: traco('M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4') },
        ],
      },
      {
        nome: 'Ilha dos planos',
        marco: 'mural',
        paradas: [
          { jogo: 7, icone: traco('M3 9l9-6 9 6zM6 11v7M12 11v7M18 11v7M3 21h18') },
          { jogo: 8, icone: traco('M3 19V4M3 19h18M6 14l4-6 4 4 7-8') },
        ],
      },
      {
        nome: 'Baú da Faísca',
        marco: 'bau',
        paradas: [{ jogo: 9, icone: traco('M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4') }],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Ilha das compras',
        marco: 'mercado',
        paradas: [
          { jogo: 1, icone: traco('M3 10h18l-2 9H5zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2') },
          { jogo: 2, icone: traco('M3 5h18v14H3zM3 10h18M7 15h3') },
        ],
      },
      {
        nome: 'Ilha das escolhas',
        marco: 'ponte',
        paradas: [
          { jogo: 3, icone: traco('M3 8h7l-1-3H4zM14 8h7l-1-3h-5zM4 8v11h5V8M15 8v11h5V8') },
          {
            jogo: 4,
            icone: traco('M5 12a7 6 0 1 0 14 0a7 6 0 1 0-14 0M12 6V3M8 18v3M16 18v3M19 11h2'),
          },
        ],
      },
      {
        nome: 'Ilha do cofrinho',
        marco: 'banco',
        paradas: [
          { jogo: 5, icone: traco('M3 9h7v10H3zM14 9h7v10h-7M4 6h5M15 6h5') },
          { jogo: 6, icone: traco('M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4') },
        ],
      },
      {
        nome: 'Ilha dos planos',
        marco: 'bolsa',
        paradas: [
          { jogo: 7, icone: traco('M3 9l9-6 9 6zM6 11v7M12 11v7M18 11v7M3 21h18') },
          { jogo: 8, icone: traco('M3 19V4M3 19h18M6 14l4-6 4 4 7-8') },
        ],
      },
      {
        nome: 'Baú da Faísca',
        marco: 'bau',
        paradas: [{ jogo: 9, icone: traco('M4 10h16v10H4zM4 10a8 6 0 0 1 16 0M4 14h16M12 12v4') }],
      },
    ],
  },
} satisfies MapasDaMateria
