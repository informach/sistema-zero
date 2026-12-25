import type { CenaIcon } from './icons'

/** As cores das gavetas da Cena Viva no Estúdio (`CENA_DRAWERS`; o teste do member-shell confere). */
export const CENA_DRAWER_COLOURS = {
  quando: '#e0960a',
  mover: '#2f6fe0',
  jeito: '#7b4fd6',
  som: '#c93d78',
  repetir: '#e0701a',
  cena: '#15935a',
} as const
export type CenaDrawerId = keyof typeof CENA_DRAWER_COLOURS

const DA_GAVETA: Readonly<Record<CenaDrawerId, readonly CenaIcon[]>> = {
  quando: ['bandeira', 'toque', 'encostar', 'estrela', 'receberSinal'],
  mover: ['direita', 'esquerda', 'cima', 'baixo', 'pular', 'alvo', 'casa', 'pegadas'],
  jeito: [
    'luzAcesa',
    'luzApagada',
    'feliz',
    'triste',
    'bravo',
    'surpreso',
    'aparecer',
    'sumir',
    'crescer',
    'diminuir',
    'desenho1',
    'desenho2',
    'poses',
    'virar',
  ],
  som: ['fala', 'alto', 'palma', 'sino', 'bicho', 'nota'],
  repetir: ['repetir', 'sempre', 'esperar', 'cronometro', 'se', 'repetirAte'],
  cena: [
    'cena',
    'iniciarEstrelas',
    'acrescentarEstrelas',
    'retirarEstrelas',
    'reiniciarEstrelas',
    'enviarSinal',
    'fim',
  ],
}

const COR_DA_FIGURA = new Map(
  Object.entries(DA_GAVETA).flatMap(([gaveta, figuras]) =>
    figuras.map((figura) => [figura, CENA_DRAWER_COLOURS[gaveta as CenaDrawerId]] as const),
  ),
)

/** A cor do bloco que tem esta figura, a mesma da gaveta dele. */
export const cenaIconColour = (figura: CenaIcon): string =>
  COR_DA_FIGURA.get(figura) ?? CENA_DRAWER_COLOURS.cena
