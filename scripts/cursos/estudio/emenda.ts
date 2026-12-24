/** Confere se a troca de voz caiu numa pausa. No meio de uma palavra, ela sai cortada no vídeo. */
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import type { Entry } from './catalogo'
import { read, sha, work } from './kit'
import { recipe } from './receita'

const HZ = 48000
/** Volume em volta do corte, de 0 a 1, comparado com o ponto mais alto da tomada. */
export function volumeNoCorte(pcm: Buffer, segundo: number) {
  let pico = 1
  for (let i = 0; i + 1 < pcm.length; i += 2) pico = Math.max(pico, Math.abs(pcm.readInt16LE(i)))
  const de = Math.max(0, Math.round((segundo - 0.01) * HZ))
  const ate = Math.min(pcm.length / 2, Math.round((segundo + 0.01) * HZ))
  let soma = 0
  for (let i = de; i < ate; i++) soma += pcm.readInt16LE(i * 2) ** 2
  return ate > de ? Math.sqrt(soma / (ate - de)) / pico : 0
}
/** Acima disto há voz no corte. Pausas e finais de palavra ficam abaixo de 0,03. */
export const VOZ_NO_CORTE = 0.04

export async function emendasCortadas(e: Entry) {
  const r = recipe.parse(JSON.parse(read(e.file)))
  if (!r.dialogos.length) return []
  const { limparEmenda, tratarTomada } = await import('./voz')
  const { alignment, anchor } = await import(
    pathToFileURL(join(EDISVG_APP, '../../packages/edi-speech/src/phones.ts')).href
  )
  const base = join(work, e.take)
  const { phones, words } = alignment(JSON.parse(read(base + '.json')))
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', base + '.mp3', '-ar', `${HZ}`, '-ac', '1', '-f', 's16le', '-'],
    { maxBuffer: 64e6, windowsHide: true },
  )
  if (r.tratamentoVoz)
    tratarTomada(
      { raw, phones, words },
      sha(await Bun.file(base + '.mp3').bytes()),
      r.tratamentoVoz,
    )
  const erros: string[] = []
  for (const d of r.dialogos) {
    const { start, end } = anchor(words, d.fala, d.vez) as { start: number; end: number }
    const antes = words.filter((w: { end: number }) => w.end <= start).at(-1)
    const depois = words.find((w: { start: number }) => w.start >= end)
    // As mesmas contas de `voz.ts`, que faz a troca.
    const de = Math.max(start - 0.09, ((antes?.end ?? 0) + start) / 2)
    const ate = Math.min(end + 0.09, (end + (depois?.start ?? raw.length / 2 / HZ)) / 2)
    const corte = (s: number) => Math.round(s * HZ) * 2
    const copia = (a: number, b?: number) => Buffer.from(raw.subarray(a, b))
    if (
      antes &&
      volumeNoCorte(raw, de) > VOZ_NO_CORTE &&
      !limparEmenda(copia(0, corte(de)), 'antes', de - antes.end)
    )
      erros.push(
        `“${antes.text}”, antes de “${d.fala}”, sai cortada (${de.toFixed(2)} s da tomada)`,
      )
    if (
      depois &&
      volumeNoCorte(raw, ate) > VOZ_NO_CORTE &&
      !limparEmenda(copia(corte(ate)), 'depois', depois.start - ate)
    )
      erros.push(
        `“${depois.text}”, depois de “${d.fala}”, sai cortada (${ate.toFixed(2)} s da tomada)`,
      )
  }
  return erros
}
