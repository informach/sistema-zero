import { strict as assert } from 'node:assert'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  comPronome,
  faixaDaIdade,
  lerIdades,
  lerIdeias,
  lerPistas,
  lerPlanoGeral,
} from '../../docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/ideias'
import {
  bandOf,
  kinds,
  type Topic,
  type Use,
  uses,
} from '../../packages/core/src/course-tools/plan'
import { topicIds } from '../../packages/core/src/course-tools/topics'

const source = resolve(
  import.meta.dir,
  '../../docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado',
)
const target = resolve(import.meta.dir, '../../packages/members/src/domain/learning/plan-data')
const read = (file: string) => readFileSync(resolve(source, file), 'utf8').replaceAll('\r\n', '\n')
const check = process.argv.includes('--check')
assert.equal(Bun.version, '1.3.11')
if (!check) mkdirSync(target, { recursive: true })
const expected = new Set<string>()
function save(file: string, data: unknown) {
  const json = JSON.stringify(data) + '\n'
  assert(!json.includes('~'), file)
  assert(
    !json
      .replaceAll('{quando}', '')
      .replaceAll('{assunto}', '')
      .match(/\{\w+\}/),
    file,
  )
  const path = resolve(target, file)
  expected.add(file)
  if (check) {
    if (readFileSync(path, 'utf8') !== json) throw Error('Gere o plano de novo: ' + file)
  } else writeFileSync(path, json)
}

function required<T>(v: T | undefined, label: string): T {
  assert(v !== undefined && v !== '', 'Falta ' + label)
  return v
}
function byUse<T>(get: (use: Use) => T) {
  return Object.fromEntries(uses.map((u) => [u, get(u)])) as Record<Use, T>
}
const ideas = lerIdeias()
const hints = lerPistas()
const ages = lerIdades()
const general = lerPlanoGeral()
const section = (name: string, count: number) => {
  const rows = required(general.get(name), name)
  assert.equal(rows.length, count, name)
  return rows
}
assert.equal(ideas.length, 425)
assert.equal(hints.length, 425)
assert.equal(ages.length, 850)
const names = new Map(ideas.map((i) => [i.assunto, i.nome]))
assert.equal(names.size, 85)
const trains = Object.fromEntries(
  section('treina', 25).map(([key, ids]) => [key, required(ids, 'habilidades').split(' ')]),
)
const daily = required(
  read('mapa-interesses.js').match(/const noDiaADia = \{([\s\S]*?)\n\}/)?.[1],
  'noDiaADia',
)
const help = Object.fromEntries(
  Array.from(daily.matchAll(/^\s*'?([^':\n]+)'?:\s*'([^'\n]+)',?$/gm), (m) => [m[1], m[2]]),
)
assert.deepEqual(Object.keys(help).sort(), Object.keys(trains).sort())

// Os fechamentos seguem o uso da aula e a ordem dos três vídeos, mesmo quando há um quarto.
const lessons = ['aulas-4-5', 'aulas-6-7', 'aulas-8'].flatMap((file) =>
  read(file + '.txt').split(/\n(?=# )/),
)
assert.equal(lessons.length, 5)
const guides = byUse((use) => {
  const i = uses.indexOf(use)
  const videos = required(lessons[i], use)
    .split(/\n(?=## )/)
    .slice(1)
  return Object.fromEntries(
    kinds.map((kind, k) => {
      const video = required(videos[k], use + kind)
      const nome = required(video.match(/^## ([^|]+)\|/)?.[1], use)
      const end = required(video.split('>Fechamento|')[1], nome)
      const parts = required(end.match(/A sua parte é (.+?)\. A parte dele é (.+?)[.|]/), nome)
      const sinal = required(
        end.match(/percebe que (?:deu certo|a pista foi boa|escolheu bem)\? (.+?)\|/)?.[1],
        nome,
      )
      return [kind, { aula: i + 4, video: k + 1, nome, sua: parts[1], child: parts[2], sinal }]
    }),
  )
})

function versions(data: unknown) {
  const raw = JSON.stringify(data)
  return Object.fromEntries(
    (['ele', 'ela'] as const).map((p) => [p, JSON.parse(comPronome(raw, p))]),
  )
}

const games: Record<string, { skill: string; title: string }> = JSON.parse(
  readFileSync(
    resolve(
      import.meta.dir,
      '../../packages/familia/src/components/familia/course-tools/games.json',
    ),
    'utf8',
  ),
)
const savedGames = Object.fromEntries(
  Object.entries(games).map(([code, { skill, title }]) => [code, { skill, title }]),
)
const generalByAge: Record<string, unknown> = {}
const bands = [7, 8, 12].map((age) => {
  assert.equal(faixaDaIdade(age), bandOf(age))
  return faixaDaIdade(age)
})
for (const band of bands) {
  const alternatives = byUse((use) =>
    Object.fromEntries(
      kinds.slice(0, 2).map((kind) => {
        const list = section('frases', 45)
          .filter(([age, day, u]) => age === band && day === kind && u === use)
          .map(([, , , frase, sinal]) => ({ frase, sinal }))
        assert.equal(list.length, kind === 'tempo' ? 1 : 2)
        return [kind, list]
      }),
    ),
  )
  const ready = byUse((use) => {
    const [, , frase, sinal, pergunta] = required(
      section('prontas', 15).find(([age, u]) => age === band && u === use),
      use,
    )
    const [, , permite, habilidade] =
      section('permite', 15).find(([age, u]) => age === band && u === use) ?? []
    assert(habilidade && trains[habilidade] && help[habilidade] && permite, use + band)
    return { frase, sinal, pergunta, permite, habilidade }
  })
  const tips = Object.fromEntries(
    section('idade', 9)
      .filter(([age]) => age === band)
      .map(([, kind, tip]) => [kind, tip]),
  )
  const practice = Object.fromEntries(
    section('treinar', 9).map(([id, name, tempo, depois]) => [id, { name, tempo, depois }]),
  )
  generalByAge[band] = versions({
    alternatives,
    ready,
    tips,
    practice,
    guides,
    help,
    trains,
    savedGames,
  })
}
save('geral.json', generalByAge)

for (const [id, subject] of topicIds.entries()) {
  if (!subject) continue
  const name = required(names.get(subject), subject)
  const data: Record<string, unknown> = {}
  for (const band of bands) {
    const rows: Topic['ideas'] = byUse((use) => {
      const same = (item: { assunto: string; uso: string }) =>
        item.assunto === subject && item.uso === use
      const standard = required(ideas.find(same), subject + use)
      const hint = required(hints.find(same), subject + use)
      const other =
        band === '8'
          ? null
          : required(
              ages.find((item) => same(item) && item.faixa === band),
              subject + use + band,
            )
      const tempo = other
        ? {
            frase: other.convite,
            fazer: other.fazer,
            sinal: other.sinalJunto,
            permite: other.permite,
            habilidade: other.habilidade,
          }
        : {
            frase: standard.fala,
            fazer: standard.fazer,
            sinal: standard.sinal,
            permite: standard.permite,
            habilidade: standard.habilidade,
          }
      // Preserve ~ até aplicar o pronome e {quando} até a pessoa escolher a hora.
      const corrido = other
        ? {
            frase: other.frase,
            sinal: other.sinal,
            permite: other.permite,
            habilidade: other.habilidade,
          }
        : {
            frase: hint.olhar + ' ' + hint.depois + '.',
            sinal: hint.sinal,
            permite: hint.permite,
            habilidade: hint.habilidade,
          }
      for (const item of [tempo, corrido]) {
        assert(
          item.frase &&
            item.sinal &&
            item.permite &&
            trains[item.habilidade] &&
            help[item.habilidade],
          subject + ' ' + use + ' ' + item.habilidade,
        )
      }
      return { tempo, corrido }
    })
    data[band] = versions({ name, ideas: rows })
  }
  save(id + '.json', data)
}
for (const file of readdirSync(target)) assert(expected.has(file), 'Arquivo fora do mapa: ' + file)
console.log(expected.size + ' arquivos conferidos, ' + ideas.length + ' ideias.')
