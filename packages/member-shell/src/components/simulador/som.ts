import { type NotaDoSom, tocarNotas } from '../../lib/scene-sons'

/** O som de um arquivo, feito na hora. Nos fones ele sai baixinho; na caixa, forte. */
const MUSICAS: Record<string, readonly NotaDoSom[]> = {
  passaro: [0, 0.2, 0.42, 0.9, 1.1].flatMap((em, i) => [
    { f: 2100 + (i % 3) * 320, em, dura: 0.09, tipo: 'sine' as const },
    { f: 2700 + (i % 2) * 260, em: em + 0.08, dura: 0.1, tipo: 'sine' as const },
  ]),
  tambor: [0, 0.3, 0.6, 0.75, 0.9, 1.3].map((em) => ({
    f: 130,
    em,
    dura: 0.18,
    tipo: 'sine' as const,
  })),
  chuva: Array.from({ length: 14 }, (_, i) => ({
    f: 900 + ((i * 337) % 700),
    em: i * 0.09,
    dura: 0.05,
    tipo: 'sine' as const,
  })),
  violao: [196, 247, 294, 392, 294, 247, 196].map((f, i) => ({ f, em: i * 0.2, dura: 0.42 })),
}
const CANTIGA = [523, 587, 659, 523, 659, 784].map((f, i) => ({ f, em: i * 0.24, dura: 0.3 }))

export function tocarSom(qual: string | undefined, saida: string | undefined) {
  const volume = saida === 'Caixas' ? 0.32 : 0.07
  tocarNotas((MUSICAS[qual ?? ''] ?? CANTIGA).map((n) => ({ ...n, vol: volume })))
}
