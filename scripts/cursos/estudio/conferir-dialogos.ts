/** Confere os EdSVG de uma aula antes de juntar os filmes. Não exige exportar o vídeo. */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { partesDaRevisao } from './entregar-cena-viva'
import { read } from './kit'
import { paths, report } from './producao'
import { catalog } from './receita'

const [curso, aula, pacote] = process.argv.slice(2)
if (!curso || !aula) throw Error('Indique o curso e o número da aula.')
const rows = partesDaRevisao(catalog(), curso, Number(aula))
if (!rows.length) throw Error('Aula ausente no catálogo.')
const { evaluateAnimation } = await import(
  pathToFileURL(join(EDISVG_APP, '../../packages/edi-motion/src/index.ts')).href
)
for (const row of rows) {
  // O pacote reaberto é uma versão congelada que pode vir de outro computador.
  const montagem = pacote ? undefined : paths(row, false)
  const folder = pacote ? join(pacote, 'media') : montagem?.folder
  if (!pacote) {
    const estado = report(row)
    if (!estado.voz || estado.erro)
      throw Error(`${row.id} · ${estado.erro || 'Monte a aula com voz antes de conferir.'}`)
    // A exportação recusa esses avisos. Mostre-os antes de renderizar o vídeo.
    const avisos = montagem?.state?.avisos
    if (avisos?.length) throw Error(`${row.id} · ${avisos.join(' · ')}`)
  }
  if (!folder) throw Error(`Projeto ausente em ${row.id}`)
  const project = JSON.parse(read(join(folder, `${row.c.clipe}.edisvg`)))
  const board = project.artboards[0].production
  const clip = project.motion.animations.find((a: { id: string }) => a.id === board.animationId)
  const elenco = board.guests ?? []
  const receita = JSON.parse(read(row.file))
  // No gesto em dois toques, a mesma mão sai da peça antes de indicar a caixa.
  // Verifique os quadros montados, já com as pausas de participação.
  const ponteiros = new Set<string>(
    (receita.pecas ?? [])
      .filter((p: { arte: string }) => p.arte === 'clube-detetive-dedo')
      .map((p: { id: string }) => 'node-' + p.id),
  )
  if (ponteiros.size > 1) {
    // Quando as duas telas estão lado a lado, cada uma demonstra o mesmo toque.
    const ids = new Set(receita.pecas.map((p: { id: string }) => p.id))
    const comparacao = ids.has('tela-mesa') && ids.has('tela-celular')
    const tracks = clip.tracks.filter(
      (t: { targetId: string; property: string }) =>
        ponteiros.has(t.targetId) && t.property === 'opacity',
    )
    if (tracks.length > 1) {
      const recorte = { ...clip, tracks }
      for (let i = 0; i < clip.frames; i++) {
        const pose = evaluateAnimation(recorte, i)
        const ativos = [...ponteiros].filter((id) => (pose.get(id)?.opacity ?? 0) > 50)
        if (
          comparacao &&
          ativos.length === 2 &&
          ativos.some(
            (id) => id.endsWith('-mesa') && ativos.includes(id.replace(/-mesa$/, '-celular')),
          )
        )
          continue
        if (ativos.length > 1)
          throw Error(
            `${row.id} · dois ponteiros em ${(i / clip.fps).toFixed(2)} s · ${ativos.join(', ')}`,
          )
      }
    }
  }
  const previstos = (receita.dialogos ?? []).filter((d: { regravacao?: boolean }) => !d.regravacao)
  const falantes = elenco
    .flatMap((g: { actor: string; lines: unknown[] }) => g.lines.map(() => g.actor))
    .sort()
  if (
    JSON.stringify(falantes) !==
    JSON.stringify(previstos.map((d: { ator: string }) => d.ator).sort())
  )
    throw Error(`Falta uma participação em ${row.id}`)
  // O alinhador às vezes marca uma palavra inteira como silêncio. Cruze a pose com
  // a energia do áudio real. Uma pausa respirada ou efeito de cena pede escuta.
  const file = pacote
    ? readdirSync(folder).find((name) => name.endsWith('-' + row.c.clipe + '.wav'))
    : 'voz.mp3'
  let voice: Buffer | undefined
  if (falantes.length && file && existsSync(join(folder, file))) {
    voice = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', join(folder, file), '-ac', '1', '-ar', '12000', '-f', 's16le', '-'],
      { maxBuffer: 32 * 1024 * 1024 },
    )
  }
  const ocupados = new Set<number>()
  for (const guest of elenco)
    for (const { from, to } of guest.lines) {
      if (!(0 <= from && from < to && to <= clip.frames))
        throw Error(`Intervalo inválido em ${row.id}`)
      let acao = 0
      let quieta = 0
      let audiveis = 0
      const conferirFim = (t: number) => {
        if (quieta >= clip.fps * 0.24 && audiveis >= Math.min(7, quieta * 0.55))
          console.warn(
            row.c.clipe,
            guest.actor,
            'Ouvir trecho com som e boca em repouso',
            ((t - quieta) / clip.fps).toFixed(2),
            (t / clip.fps).toFixed(2),
          )
        quieta = audiveis = 0
      }
      for (let t = from; t < to; t++) {
        const frame = evaluateAnimation(clip, t)
        if (ocupados.has(t)) throw Error(`${row.id} · falas simultâneas no quadro ${t}`)
        ocupados.add(t)
        for (const outro of [board, ...elenco]) {
          const opacity = frame.get(outro.targets.rest)?.opacity
          if (outro !== guest && opacity !== 100)
            throw Error(`${row.id} · outra boca ativa no quadro ${t}`)
          if (outro !== guest) continue
          if (opacity === 0) {
            acao++
            conferirFim(t)
          } else if (voice) {
            quieta++
            const a = Math.floor((t * 12000) / clip.fps)
            const b = Math.min(Math.floor(((t + 1) * 12000) / clip.fps), voice.length / 2)
            let rms = 0
            for (let i = a; i < b; i++) rms += voice.readInt16LE(i * 2) ** 2
            if (b > a && rms / (b - a) > (32768 * 10 ** (-34 / 20)) ** 2) audiveis++
          }
        }
      }
      conferirFim(to)
      if (!acao) throw Error(`${row.id} · boca parada de ${guest.actor}`)
      console.log(
        row.c.clipe,
        guest.actor,
        from / clip.fps,
        to / clip.fps,
        `${acao} quadros com articulação`,
      )
    }
  console.log(row.c.clipe, `${ocupados.size} quadros de diálogo conferidos`)
}
