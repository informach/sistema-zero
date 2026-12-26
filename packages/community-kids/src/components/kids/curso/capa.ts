import { cenaComposta } from '../faisca/cena-art'

/** A capa do curso, ou a cena de quem ainda não tem uma. */
export const capaDoCurso = (capa: string | null): string =>
  capa ??
  cenaComposta({
    fundo: 'praia',
    pecas: [
      { id: 'estrela', x: 860, y: 300, escala: 1.6 },
      { id: 'gato', x: 480, y: 440, escala: 2 },
    ],
  })
