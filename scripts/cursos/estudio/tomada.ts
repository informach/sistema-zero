// PCM mono de 48 kHz e 16 bits, em bytes por segundo.
export const hz = 96000
export type Interval = { start: number; end: number; text: string }
export type Tratamento = {
  sha256: string
  tempos?: [number, number][]
  intervalosDeAcao?: [number, number][]
  silenciar?: [number, number][]
}

// Tempos em segundos da tomada original, antes das substituições e das pausas.
// Os pontos corrigem o alinhamento de boca e texto, sem esticar a gravação.
export function tratarTomada(
  take: { raw: Buffer; phones: Interval[]; words: Interval[] },
  digest: string,
  ajuste: Tratamento,
) {
  if (digest !== ajuste.sha256) throw Error('Reconfira os cortes para a nova gravação')
  const { raw, phones, words } = take
  const pontos = ajuste.tempos ?? []
  for (const [i, [a, b]] of pontos.entries()) {
    const anterior = pontos[i - 1]
    if (
      Math.min(a, b) < 0 ||
      Math.max(a, b) > raw.length / hz ||
      (anterior && (a <= anterior[0] || b <= anterior[1])) ||
      ((!i || i === pontos.length - 1) && a !== b)
    )
      throw Error('Marcas de tempo inválidas')
  }
  function tempo(t: number) {
    const i = pontos.findIndex(([x]) => x >= t)
    if (i < 1) return t
    const [a, b] = pontos[i - 1]!,
      [c, d] = pontos[i]!
    return b + ((t - a) / (c - a)) * (d - b)
  }
  for (const w of [...phones, ...words]) {
    w.start = tempo(w.start)
    w.end = tempo(w.end)
  }
  for (const [a, b] of ajuste.silenciar ?? []) {
    const lo = Math.round(a * 48000),
      hi = Math.round(b * 48000)
    if (
      lo < 0 ||
      hi * 2 > raw.length ||
      hi - lo < 480 ||
      words.some((w) => w.start < b && w.end > a)
    )
      throw Error('Silêncio fora da pausa entre palavras')
    for (let i = lo; i < hi; i++) {
      const gain = Math.max(0, 1 - Math.min(i - lo, hi - i - 1) / 240)
      raw.writeInt16LE(Math.round(raw.readInt16LE(i * 2) * gain), i * 2)
    }
  }
  // Espaço para a ação no palco, sem congelar a tela como na pausa de resposta.
  // Cortes em segundos da tomada original, só entre palavras, do último para o primeiro.
  let audio: Buffer = raw
  let limite = raw.length / hz
  for (const [em, segundos] of [...(ajuste.intervalosDeAcao ?? [])].reverse()) {
    const i = 2 * Math.round(em * 48000)
    const n = Math.round(segundos * 48000)
    if (
      !(em > 0 && em < limite && n > 0 && n <= 240000) ||
      words.some((w) => w.start < em && w.end > em)
    )
      throw Error('Intervalo de ação fora da pausa entre palavras')
    for (let j = Math.max(0, i - 192); j < Math.min(i + 192, raw.length); j += 2)
      if (Math.abs(raw.readInt16LE(j)) > 328) throw Error('Há voz no corte de ação')
    audio = Buffer.concat([audio.subarray(0, i), Buffer.alloc(n * 2), audio.subarray(i)])
    for (const v of [...phones, ...words]) {
      if (v.start >= em) v.start += n / 48000
      if (v.end > em) v.end += n / 48000
    }
    limite = em
  }
  return audio
}
