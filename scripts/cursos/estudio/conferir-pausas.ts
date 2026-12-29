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

// A montagem insere zeros no centro do intervalo entre palavras. O meio da
// pausa pode estar perfeitamente limpo mesmo com uma sílaba partida nas pontas.
export function conferirRecortes(pcm: Buffer, pausas: { start: number; end: number }[]) {
  const falhas: string[] = []
  const avisos: string[] = []
  const n = Math.floor(pcm.length / 2)
  const amostra = (i: number) => pcm.readInt16LE(i * 2)
  const passo = hz / 100
  const forte = (i: number, sentido: number) => {
    let soma = 0
    for (let j = 0; j < passo; j++, i += sentido) {
      if (i < 0 || i >= n) return false
      soma += amostra(i) ** 2
    }
    return soma / passo >= limite
  }
  // Um fim breve de palavra depois do corte, seguido da respiração real.
  // Uma contagem também pode soar assim. Marcar para escuta, sem cortar a voz.
  const isolada = (i: number, sentido: number) => {
    let som = 0,
      silencio = 0
    for (let j = 0; j < 33; j++, i += sentido * passo) {
      if (forte(i, sentido)) {
        som++
        silencio = 0
      } else if (++silencio >= 15 && som >= 2) return true
      if (j >= 10 && !som) return false
    }
    return false
  }
  for (const { start, end } of pausas) {
    const centro = Math.round(((start + end) * hz) / 2)
    let a = centro,
      b = centro
    if (centro < 0 || centro >= n) continue
    // Não confundir zeros de uma respiração com os inseridos na montagem.
    // A inserção é simétrica e nunca ultrapassa a pausa indicada.
    const inicio = Math.max(0, Math.round(start * hz))
    const fim = Math.min(n, Math.round(end * hz))
    while (a > inicio && b < fim && amostra(a - 1) === 0 && amostra(b) === 0) {
      a--
      b++
    }
    if (b - a < 0.04 * hz) continue
    const trecho = `Pausa de ${start.toFixed(2)} a ${end.toFixed(2)} s`
    if (forte(a - 1, -1) && forte(b, 1))
      falhas.push(
        `${trecho} inserida em som contínuo. Confira o fim da palavra e o início da próxima na voz original.`,
      )
    else if (isolada(b, 1) || isolada(a - 1, -1))
      avisos.push(
        `${trecho} com som breve isolado na borda. Ouça a frase completa para descartar sílaba separada.`,
      )
  }
  return { falhas, avisos }
}

// No fim de “palco”, 20 ms bem baixos reapareciam sozinhos depois da pausa.
// Sinalize para escuta sem apagar respirações nem confundir o início da fala.
export function conferirRetomadas(pcm: Buffer, pausas: { start: number; end: number }[]) {
  const avisos: string[] = []
  const passo = hz / 100
  function pico(i: number, janelas: number) {
    let max = 0
    for (let k = 0; k < janelas; k++) {
      let soma = 0
      for (let t = 0; t < passo; t++) soma += pcm.readInt16LE(2 * i++) ** 2
      max = Math.max(max, soma / passo)
    }
    return max
  }
  for (const { start, end } of pausas) {
    const i = Math.round(end * hz)
    if (end - start < 0.25 || i < 0 || (i + 22 * passo) * 2 > pcm.length) continue
    if (
      pico(i, 4) >= (32768 * 10 ** (-49 / 20)) ** 2 &&
      pico(i + 6 * passo, 16) < (32768 * 10 ** (-55 / 20)) ** 2
    )
      avisos.push(
        `Ouça a retomada em ${end.toFixed(2)} s. Há um som curto antes de a fala continuar. Confira a última sílaba antes da pausa.`,
      )
  }
  return avisos
}
