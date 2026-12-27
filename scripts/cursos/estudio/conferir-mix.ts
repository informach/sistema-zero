import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const hz = 12000
const janela = hz / 50 // 20 ms

// A conferência de pausas usa a voz isolada. Aqui comparamos essa voz
// com o áudio decodificado do vídeo, depois dos efeitos e da compressão.
function pcm(arquivo: string) {
  return execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-i',
      arquivo,
      '-map',
      '0:a:0',
      '-ac',
      '1',
      '-ar',
      String(hz),
      '-f',
      's16le',
      '-',
    ],
    { maxBuffer: 32 * 1024 * 1024, windowsHide: true },
  )
}

function energia(pcm: Buffer, inicio: number) {
  let soma = 0
  for (let i = inicio; i < inicio + janela; i++) soma += pcm.readInt16LE(i * 2) ** 2
  return soma / janela
}

export function quedaDeVoz(voz: Buffer, mix: Buffer) {
  if (mix.length + 2 * janela < voz.length) throw Error('Áudio do vídeo mais curto que a narração')
  let seguidas = 0
  for (let i = 0; i + janela <= Math.min(voz.length, mix.length) / 2; i += janela) {
    // Procure 80 ms de fala clara (acima de -36 dB) substituída por silêncio.
    const apagada = energia(voz, i) > 520 ** 2 && energia(mix, i) < 33 ** 2
    seguidas = apagada ? seguidas + 1 : 0
    if (seguidas === 4) return (i - 3 * janela) / hz
  }
  return null
}

export function conferirMix(pasta: string, parte: string) {
  const queda = quedaDeVoz(pcm(join(pasta, 'voz.mp3')), pcm(join(pasta, 'aula.mp4')))
  if (queda !== null)
    throw Error(`${parte} · fala apagada na mixagem aos ${queda.toFixed(2)} s. Confira os efeitos.`)
}
