/**
 * Expressões do rosto. Todas as cabeças do elenco usam as mesmas medidas, então a boca, a sobrancelha
 * e a pálpebra de cada expressão servem para todo mundo. A pele e o lábio saem do próprio personagem.
 * Enquanto o personagem fala, a boca é a da fala; a sobrancelha e os olhos continuam na expressão.
 */
type Rosto = {
  /** [sobe ou desce, graus da ponta de dentro para baixo] na esquerda e na direita da tela. */
  sobrancelhas: [[number, number], [number, number]]
  olho?: number
  /** A pálpebra de cima: altura na ponta de fora, no meio e na ponta de dentro. */
  palpebra?: [number, number, number]
  boca: (labio: string) => string
}
const traco = (d: string, cor: string, w = 3.4) =>
  `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ESCURO = '#703239'
const LINGUA = '#e78283'
export const rostos: Record<string, Rosto> = {
  'cara-feliz': {
    sobrancelhas: [
      [-7, 0],
      [-7, 0],
    ],
    boca: () =>
      `<path d="M-30-5Q0 4 30-5Q27 27 0 28Q-27 27-30-5Z" fill="${ESCURO}"/><path d="M-27-3Q0 5 27-3L22 7Q0 13-22 7Z" fill="#fff9ec"/><path d="M-15 21Q0 11 15 21Q0 31-15 21Z" fill="${LINGUA}"/>`,
  },
  'cara-triste': {
    sobrancelhas: [
      [-4, -21],
      [-4, -21],
    ],
    palpebra: [-4, -10, -15],
    boca: (labio) => traco('M-19 15Q0-5 19 15', labio, 3.8) + traco('M-7 22Q0 19 7 22', labio, 2),
  },
  'cara-brava': {
    sobrancelhas: [
      [5, 25],
      [5, 25],
    ],
    palpebra: [-13, -9, -3],
    boca: (labio) => traco('M-20 14Q-9 4 0 5Q9 4 20 14', labio, 4.2),
  },
  'cara-surpresa': {
    sobrancelhas: [
      [-13, 0],
      [-13, 0],
    ],
    olho: 1.16,
    boca: () =>
      `<ellipse cx="0" cy="10" rx="14" ry="19" fill="${ESCURO}"/><ellipse cx="0" cy="22" rx="8" ry="5" fill="${LINGUA}"/>`,
  },
  'cara-preocupada': {
    sobrancelhas: [
      [-5, -13],
      [-5, -13],
    ],
    boca: (labio) => traco('M-19 9Q-13 1-6 8T7 8T19 7', labio, 3.6),
  },
  'cara-cansada': {
    sobrancelhas: [
      [3, -9],
      [3, -9],
    ],
    palpebra: [2, 0, -2],
    boca: () =>
      `<path d="M-13 5Q0-2 14 6Q11 22-1 21Q-12 19-13 5Z" fill="${ESCURO}"/><path d="M-6 17Q1 11 7 17Q1 22-6 17Z" fill="${LINGUA}"/>`,
  },
  'cara-curiosa': {
    sobrancelhas: [
      [-2, 3],
      [-12, -5],
    ],
    boca: (labio) => traco('M-14 9Q4 15 18 2', labio, 3.6),
  },
}
export const ehRosto = (pose: string) => pose in rostos

/** Põe no desenho do personagem as bocas e as pálpebras das expressões usadas no vídeo. */
export function comRostos(source: string, who: string, poses: string[]) {
  const usadas = [...new Set(poses.filter(ehRosto))]
  if (!usadas.length) return source
  const cabeca = source.slice(source.indexOf('data-part="cabeca"'))
  const pele = cabeca.match(/<ellipse[^>]*fill="(#[0-9a-fA-F]{6})"/)?.[1]
  const labio = cabeca.match(/data-viseme="MBP"[^>]*><path[^>]*fill="(#[0-9a-fA-F]{6})"/)?.[1]
  if (!pele || !labio || !source.includes('<g data-part="boca" transform="translate(0 53)">'))
    throw Error('Expressão ainda não desenhada para ' + who)
  const bocas = usadas
    .map(
      (p) =>
        `<g data-part="${p}" transform="translate(0 53)" style="display:none">${rostos[p]!.boca(labio)}</g>`,
    )
    .join('')
  const palpebras = usadas
    .filter((p) => rostos[p]!.palpebra)
    .map((p) => {
      const [fora, meio, dentro] = rostos[p]!.palpebra!
      const borda = `M-26 ${fora}Q0 ${2 * meio - (fora + dentro) / 2} 26 ${dentro}`
      const lado = `<path d="${borda}L27-6C19-27-20-28-28-6Z" fill="${pele}"/>${traco(borda, '#4b342d', 2.4)}`
      return `<g data-part="${p}-palpebra" style="display:none"><g transform="translate(-36 0)">${lado}</g><g transform="translate(36 0) scale(-1 1)">${lado}</g></g>`
    })
    .join('')
  return source
    .replace('<g data-part="boca" ', () => bocas + '<g data-part="boca" ')
    .replace('<g data-part="sobrancelha-e"', () => palpebras + '<g data-part="sobrancelha-e"')
}

export type Trecho = { at: number; end: number; pose: string; emenda: boolean; boca?: number }
/** As expressões de um personagem em ordem. Duas seguidas emendam, sem voltar ao sorriso no meio. */
export function emOrdem(
  gestos: { at: number; pose: string; seconds?: number; mouthAfter?: number }[],
): Trecho[] {
  const lista = gestos
    .filter((g) => ehRosto(g.pose))
    .sort((a, b) => a.at - b.at)
    .map((g) => ({
      at: g.at,
      end: g.at + g.seconds!,
      pose: g.pose,
      emenda: false,
      boca: g.mouthAfter,
    }))
  lista.forEach((v, i) => {
    const proxima = lista[i + 1]
    if (!proxima || v.end + 0.35 < proxima.at) return
    if (proxima.at - v.at < 0.35) throw Error('Duas expressões no mesmo instante')
    v.end = proxima.at
    v.emenda = true
  })
  return lista
}
/** O tempo do trecho em que o personagem não está falando: é quando aparece a boca da expressão. */
export function silencios(
  t: { at: number; end: number; boca?: number },
  falas: { from: number; to: number }[],
) {
  if (t.boca !== undefined) return [[t.at + t.boca, t.end]] as [number, number][]
  let livre: [number, number][] = [[t.at, t.end]]
  for (const f of falas)
    livre = livre.flatMap(([a, b]) =>
      f.to <= a || f.from >= b
        ? [[a, b] as [number, number]]
        : ([
            [a, f.from],
            [f.to, b],
          ] as [number, number][]),
    )
  return livre.filter(([a, b]) => b - a > 0.12)
}
