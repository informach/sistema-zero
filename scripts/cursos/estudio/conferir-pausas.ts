// PCM mono de 48 kHz, 16 bits. Conferir a voz isolada antes de misturar os efeitos.
// Tolere o fim de consoantes e o ataque da frase seguinte nas bordas da pausa.
const hz = 48000
const margem = 0.12
const janela = 0.02 * hz
const limite = (32768 * 10 ** (-36 / 20)) ** 2

export function conferirPausas(pcm: Buffer, pausas: { start: number; end: number }[]) {
  const avisos: string[] = []
  for (const { start, end } of pausas) {
    const fim = Math.min(pcm.length / 2, Math.floor((end - margem) * hz))
    let seguidas = 0
    for (let i = Math.round((start + margem) * hz); i + janela <= fim; i += janela) {
      let energia = 0
      for (let j = i; j < i + janela; j++) energia += pcm.readInt16LE(j * 2) ** 2
      seguidas = energia / janela >= limite ? seguidas + 1 : 0
      if (seguidas === 3) {
        const trecho = ((i - 2 * janela) / hz).toFixed(2)
        avisos.push(
          `Som na faixa de voz em ${trecho} s, dentro da pausa de ${start.toFixed(2)} a ${end.toFixed(2)} s. Ouça as duas bordas e confira se o corte dividiu uma palavra.`,
        )
        break
      }
    }
  }
  return avisos
}
