import { type MapasDaMateria, traco } from './tipos'

export default {
  basico: {
    cena: 'computacao-faisca-basico',
    lugares: [
      {
        nome: 'Ilha dos passos',
        marco: 'farol',
        paradas: [
          {
            jogo: 1,
            icone: traco(
              '<path d="M4 22h16M8 22 10 10h4l2 12M7 10h10M9 10V5l3-3 3 3v5M2 4l3 2m14 0 3-2M9 16l6 2"/>',
            ),
          },
          {
            jogo: 2,
            icone: traco(
              '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
            ),
          },
        ],
      },
      {
        nome: 'Ilha das descobertas',
        marco: 'cabana',
        paradas: [
          {
            jogo: 3,
            icone: traco(
              '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
            ),
          },
          { jogo: 4, icone: traco('<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>') },
        ],
      },
      {
        nome: 'Ilha do cuidado',
        marco: 'tenda',
        paradas: [
          {
            jogo: 5,
            icone: traco(
              '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
            ),
          },
          {
            jogo: 6,
            icone: traco(
              '<path d="M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978"/><path d="M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978"/><path d="M18 9h1.5a1 1 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6 9H4.5a1 1 0 0 1 0-5H6"/>',
            ),
            desafio: true,
          },
        ],
      },
    ],
  },
  intermediario: {
    cena: 'computacao-faisca-intermediario',
    lugares: [
      {
        nome: 'Ilha do ritmo',
        marco: 'farol',
        paradas: [
          {
            jogo: 1,
            icone: traco(
              '<path d="m2 2 8 8"/><path d="m22 2-8 8"/><ellipse cx="12" cy="9" rx="10" ry="5"/><path d="M7 13.4v7.9"/><path d="M12 14v8"/><path d="M17 13.4v7.9"/><path d="M2 9v8a10 5 0 0 0 20 0V9"/>',
            ),
          },
          {
            jogo: 2,
            icone: traco(
              '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
            ),
          },
        ],
      },
      {
        nome: 'Ilha dos sons',
        marco: 'cabana',
        paradas: [
          {
            jogo: 3,
            icone: traco(
              '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
            ),
          },
          {
            jogo: 4,
            icone: traco(
              '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
            ),
          },
        ],
      },
      {
        nome: 'Ilha do encontro',
        marco: 'tenda',
        paradas: [
          {
            jogo: 5,
            icone: traco(
              '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>',
            ),
          },
          {
            jogo: 6,
            icone: traco(
              '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
            ),
            desafio: true,
          },
        ],
      },
    ],
  },
  avancado: {
    cena: 'computacao-faisca-avancado',
    lugares: [
      {
        nome: 'Ilha dos caminhos',
        marco: 'farol',
        paradas: [
          {
            jogo: 1,
            icone: traco(
              '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
            ),
          },
          {
            jogo: 2,
            icone: traco(
              '<path d="M12 13v7a2 2 0 0 0 4 0"/><path d="M12 2v2"/><path d="M20.992 13a1 1 0 0 0 .97-1.274 10.284 10.284 0 0 0-19.923 0A1 1 0 0 0 3 13z"/>',
            ),
          },
        ],
      },
      {
        nome: 'Ilha dos sinais',
        marco: 'cabana',
        paradas: [
          {
            jogo: 3,
            icone: traco(
              '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
            ),
          },
          {
            jogo: 4,
            icone: traco(
              '<path d="M12 13v8"/><path d="M12 3v3"/><path d="M18 6a2 2 0 0 1 1.387.56l2.307 2.22a1 1 0 0 1 0 1.44l-2.307 2.22A2 2 0 0 1 18 13H6a2 2 0 0 1-1.387-.56l-2.306-2.22a1 1 0 0 1 0-1.44l2.306-2.22A2 2 0 0 1 6 6z"/>',
            ),
          },
        ],
      },
      {
        nome: 'Ilha do cuidado',
        marco: 'tenda',
        paradas: [
          {
            jogo: 5,
            icone: traco(
              '<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',
            ),
          },
          {
            jogo: 6,
            icone: traco(
              '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
            ),
            desafio: true,
          },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
