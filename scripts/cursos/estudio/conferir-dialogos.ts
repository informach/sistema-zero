/** Confere os EdSVG de uma aula antes de juntar os filmes. Não exige exportar o vídeo. */
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { read } from './kit'
import { paths, report } from './producao'
import { catalog } from './receita'

const [curso, aula, pacote] = process.argv.slice(2)
if (!curso || !aula) throw Error('Indique o curso e o número da aula.')
const rows = catalog().filter((e) => e.curso === curso && e.c.aula === Number(aula))
if (!rows.length) throw Error('Aula ausente no catálogo.')
const { evaluateAnimation } = await import(
  pathToFileURL(join(EDISVG_APP, '../../packages/edi-motion/src/index.ts')).href
)
for (const row of rows) {
  // O pacote reaberto é uma versão congelada que pode vir de outro computador.
  const folder = pacote ? join(pacote, 'media') : paths(row, false).folder
  if (!pacote) {
    const estado = report(row)
    if (!estado.voz || estado.erro)
      throw Error(`${row.id} · ${estado.erro || 'Monte a aula com voz antes de conferir.'}`)
  }
  if (!folder) throw Error(`Projeto ausente em ${row.id}`)
  const project = JSON.parse(read(join(folder, `${row.c.clipe}.edisvg`)))
  const board = project.artboards[0].production
  const clip = project.motion.animations.find((a: { id: string }) => a.id === board.animationId)
  const elenco = board.guests ?? []
  const receita = JSON.parse(read(row.file))
  const previstos = receita.dialogos ?? []
  const falantes = elenco
    .flatMap((g: { actor: string; lines: unknown[] }) => g.lines.map(() => g.actor))
    .sort()
  if (
    JSON.stringify(falantes) !==
    JSON.stringify(previstos.map((d: { ator: string }) => d.ator).sort())
  )
    throw Error(`Falta uma participação em ${row.id}`)
  const ocupados = new Set<number>()
  for (const guest of elenco)
    for (const { from, to } of guest.lines) {
      if (!(0 <= from && from < to && to <= clip.frames))
        throw Error(`Intervalo inválido em ${row.id}`)
      let acao = 0
      for (let t = from; t < to; t++) {
        const frame = evaluateAnimation(clip, t)
        if (ocupados.has(t)) throw Error(`${row.id} · falas simultâneas no quadro ${t}`)
        ocupados.add(t)
        for (const outro of [board, ...elenco]) {
          const opacity = frame.get(outro.targets.rest)?.opacity
          if (outro !== guest && opacity !== 100)
            throw Error(`${row.id} · outra boca ativa no quadro ${t}`)
          if (outro === guest && opacity === 0) acao++
        }
      }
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
