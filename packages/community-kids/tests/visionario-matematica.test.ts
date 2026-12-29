import { describe, expect, test } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { proofScene } from '@sistemazero/core/activity-labs/client/reasoning/logic'
import { getActivityLabEngine } from '@sistemazero/core/activity-labs/engine/registry'
import advanced from '../src/components/kids/construtor/matematica/visionario-avancado.json'

const base = resolve(import.meta.dirname, '../public/mat-construtor')
// O Avançado usa os desenhos do Intermediário.
const levels = [
  ['visionario-basico', 'visionario-basico'],
  ['visionario-intermediario', 'visionario-intermediario'],
  ['visionario-avancado', 'visionario-intermediario'],
] as const

async function scripts(level: string, drawings: string) {
  return Promise.all(
    [`${level}/mapa.js`, `${drawings}/desenhos.js`, `${level}/jogos.js`].map((name) =>
      readFile(resolve(base, name), 'utf8'),
    ),
  )
}
function run<T>(sources: string[], code: string): T {
  return JSON.parse(
    runInNewContext(`${sources.join('\n;\n')}\n;JSON.stringify((() => {${code}})())`, {
      innerWidth: 1366,
      structuredClone,
      document: {
        getElementById: () => ({ insertAdjacentHTML() {} }),
        querySelector: () => ({ addEventListener() {} }),
      },
      window: { addEventListener() {} },
    }),
  ) as T
}

describe.each(levels)('Matemática do Visionário: %s', (level, drawings) => {
  test('nenhuma função é declarada duas vezes nos arquivos do nível', async () => {
    // Os três arquivos dividem a mesma página: a segunda declaração apaga a primeira em silêncio.
    const names = (await scripts(level, drawings))
      .join('\n')
      .match(/^(?:async )?function \w+/gm)
      ?.map((line) => line.split(' ').at(-1))
    expect(names?.length).toBeGreaterThan(50)
    expect(names?.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
  })

  test('a pergunta de escrever só passa com todas as partes marcadas, e a que falta volta à ideia', async () => {
    const [semMarca, falta, completa] = run<string[]>(
      await scripts(level, drawings),
      `D = data.find((d) => d.kind === 'justification' && d.rubric?.length > 1)
       ans = 'Minha ideia'
       const parts = stepCriteria().map((_, i) => i)
       S = {}
       const semMarca = reviewGap()
       S = { reviewed: parts.slice(1), lacking: [0] }
       const falta = reviewGap()
       S = { reviewed: parts, lacking: [] }
       return [semMarca, falta, reviewGap()]`,
    )
    expect(semMarca).toContain('Falta responder')
    expect(falta).toContain('Editar minha ideia')
    expect(completa).toBe('')
  })

  test('toda pergunta de escrever começa por uma parte que a tela confere', async () => {
    const cases = run<
      { id: number; q: string; parts: string[]; wrong: [string, string][]; right: string[] }[]
    >(
      await scripts(level, drawings),
      `win = review = false
       return data.flatMap((d, k) => {
         D = d
         if (!openQ()) return []
         S = initialBoard(k, true)
         const waits = before(), ask = firstPart()
         const answers = d.antes
           ? d.antes.o.map((o, i) => [o, d.antes.e[i]])
           : (d.scene.givenSteps
               ? d.scene.givenSteps.map((_, i) => [i])
               : [d.scene.cards.map((_, i) => i), d.scene.cards.map((_, i) => i).reverse()]
             ).map((steps) => {
               S = { ...S, steps }
               return [String(steps), proofMiss()]
             })
         return [{
           id: k,
           q: waits ? ask : '',
           parts: d.rubric,
           wrong: answers.filter(([, miss]) => miss),
           right: answers.filter(([, miss]) => !miss).map(([o]) => o),
         }]
       })`,
    )
    expect(cases.length).toBeGreaterThan(2)
    for (const { id, q, parts, wrong, right } of cases) {
      expect({ id, asks: q.length > 9, right: right.length }).toEqual({ id, asks: true, right: 1 })
      expect({ id, wrong: wrong.length > 0 }).toEqual({ id, wrong: true })
      for (const [answer, miss] of wrong)
        expect({ id, answer, tells: miss.length > 15 }).toEqual({ id, answer, tells: true })
      // Os critérios são perguntas que a pessoa responde com sim ou ainda não.
      for (const part of parts)
        expect({ id, part, asks: part.endsWith('?') }).toEqual({ id, part, asks: true })
    }
  })

  test('o 1º erro mostra só o engano, e os seguintes trazem um passo novo', async () => {
    const cases = run<{ id: number; kind: string; said: string[]; hints: string[] }[]>(
      await scripts(level, drawings),
      `save = () => {}
       return data.flatMap((d, k) => {
         if (d.open || !['numeric', 'choice', 'lab'].includes(d.kind)) return []
         id = k
         D = d
         options = d.o
         S = initialBoard(k, true)
         ans = options.at(-1) ?? '987654'
         const feedback = { choice: 'Este é o engano.\\n\\nEsta é a conta.', numeric: 'Este é o engano.' }[d.kind]
         return [{
           id: k,
           kind: d.kind,
           said: [1, 2, 3].map(() => mistake(feedback)),
           hints: guidance(),
         }]
       })`,
    )
    expect(cases.length).toBeGreaterThan(100)
    for (const { id, kind, said, hints } of cases) {
      const [first = '', second = '', third = ''] = said
      if (kind !== 'lab') expect({ id, first }).toEqual({ id, first: 'Este é o engano.' })
      if (kind === 'choice') expect({ id, second }).toEqual({ id, second: 'Esta é a conta.' })
      if (kind === 'numeric')
        expect({ id, next: hints.some((hint) => second.endsWith(hint)) }).toEqual({
          id,
          next: true,
        })
      expect({ id, repeats: first === second || second === third }).toEqual({ id, repeats: false })
      expect(said.join(' ')).not.toMatch(/undefined|NaN|Infinity/)
    }
  })
})

test.each([
  ['visionario-basico', 'visionario-basico'],
  ['visionario-intermediario', 'visionario-intermediario'],
  ['visionario-avancado', 'visionario-intermediario'],
])('a pergunta do laboratório de %s fala dos números que estão no quadro', async (level, drawings) => {
  const labs = run<{ id: number; q: string; now: string }[]>(
    await scripts(level, drawings),
    `return data.flatMap((d, k) => {
       if (!d.lab || d.open) return []
       D = d
       options = d.o
       S = initialBoard(k, true)
       return [{ id: k, q: d.q, now: labQuestion(S) }]
     })`,
  )
  expect(labs.length).toBeGreaterThan(10)
  // O texto guardado é o que se lê antes de mexer. Vazio quer dizer que a pergunta não muda com o quadro.
  for (const { id, q, now } of labs) expect({ id, now: now || q }).toEqual({ id, now: q })
})

test('Visionário Avançado: o quadro muda a pergunta, e o engano fala dos números da tela', async () => {
  const say = async (id: number, state: string, answer: string) =>
    run<[string, string]>(
      await scripts('visionario-avancado', 'visionario-intermediario'),
      `D = data[${id}]
       options = D.o
       S = { ...initialBoard(${id}, true), ...${state} }
       ans = ${JSON.stringify(answer)}
       return [labQuestion(S), labMiss(S)]`,
    )
  expect(await say(73, '{ a: 2, b: 5 }', '3')).toEqual([
    'Para que x a conta √(x + 2) = 5 dá certo?',
    'Com x = 3, a raiz dá 2,236, e não 5.',
  ])
  expect(await say(75, '{}', '-2; 3')).toEqual([
    'Para que x a conta √(x + 6) = x dá certo?',
    'Com x = −2, a raiz dá 2, e o outro lado dá −2.',
  ])
  expect(await say(81, "{ a: 1, b: -3, radius: 2, target: 'strict' }", '[1; 5]')).toEqual([
    'Para que valores de x vale |x − 3| < 2?',
    'Sua resposta inclui x = 1. Nele a conta dá 2, e 2 < 2 é falso.',
  ])
  expect((await say(30, '{}', 'sim'))[1]).toBe(
    'Você disse sim. Na divisão por 2, o 23 deixa resto 1 e o 18 deixa resto 0. Somar 2 muda esse resto?',
  )
})

test('Visionário Avançado: o valor que o laboratório calcula é o que o servidor aceita', async () => {
  type Assess = Parameters<ReturnType<typeof getActivityLabEngine>['assess']>
  type Launch = Assess[0]
  type Lab = { config: { launch: Launch; transfer: { launch: Launch } } }
  const folder = resolve(
    import.meta.dirname,
    '../../../docs/aulas-interativas/visionario/bibliotecas/matematica-olimpica/importacao',
  )
  const steps = new Map<string, { workspace: { interaction: Lab } }[]>()
  for (const name of await readdir(folder)) {
    if (!name.startsWith('matematica-visionario-avancado')) continue
    const { activities } = JSON.parse(await readFile(resolve(folder, name), 'utf8')) as {
      activities: {
        content: { title: string; variants: { steps: { workspace: { interaction: Lab } }[] }[] }
      }[]
    }
    for (const { content } of activities) steps.set(content.title, content.variants[0]?.steps ?? [])
  }
  const values = run<Record<string, { state: Assess[1]; value: string }>>(
    await scripts('visionario-avancado', 'visionario-intermediario'),
    `return Object.fromEntries(data.flatMap((d, k) => {
       // 1.8 e 11.3 pedem também a montagem pronta no quadro.
       if (!d.lab || d.open || d.i === 18 || d.i === 30) return []
       D = d
       options = d.o
       S = initialBoard(k, true)
       if (d.i === 37) S.positions = S.positions.map((_, j) => j % S.boxes)
       // 22.1 e 22.2, no novo caso, pedem primeiro a linha certa no quadro.
       if (d.transfer && d.i === 53) S.p = S.q = true
       if (d.transfer && d.i === 54) S.p = S.q = false
       const v = labValue(S)
       return v === null ? [] : [[k, {
         state: Object.fromEntries(Object.keys(d.lab).map((key) => [key, S[key]])),
         value: Array.isArray(v) ? v.join('; ') : String(v),
       }]]
     }))`,
  )
  let checked = 0
  for (const [caso, link] of advanced.entries()) {
    const lab = values[caso]
    if (!lab) continue
    const { config } = steps.get(link.atividade)?.[link.etapa]?.workspace.interaction as Lab
    const launch = link.transferencia ? config.transfer.launch : config.launch
    const { correct } = getActivityLabEngine(launch.family).assess(launch, lab.state, lab.value)
    expect({ caso, correct }).toEqual({ caso, correct: true })
    checked++
  }
  expect(checked).toBeGreaterThan(40)
})

test('Visionário Avançado: a prova que a tela mostra é a que o servidor guarda', async () => {
  type Launch = Parameters<typeof proofScene>[0]
  type Scene = {
    claim: string
    cards: string[]
    givenSteps?: string[]
    examples: string[]
    rubric: string[]
  }
  const folder = resolve(
    import.meta.dirname,
    '../../../docs/aulas-interativas/visionario/bibliotecas/matematica-olimpica/importacao',
  )
  const labs = new Map<string, { launch: Launch; rubric: string[] }[]>()
  for (const name of await readdir(folder)) {
    if (!name.startsWith('matematica-visionario-avancado')) continue
    const { activities } = JSON.parse(await readFile(resolve(folder, name), 'utf8'))
    for (const { content } of activities) {
      const lab = content.variants[0].steps[0].workspace.interaction
      if (lab?.kind !== 'lab') continue
      labs.set(content.title, [
        { launch: lab.config.launch, rubric: lab.solution.rubric },
        { launch: lab.config.transfer.launch, rubric: lab.solution.transferRubric },
      ])
    }
  }
  const scenes = run<(Scene | null)[]>(
    await scripts('visionario-avancado', 'visionario-intermediario'),
    `return data.map((d) => d.scene ?? null)`,
  )
  let checked = 0
  for (const [caso, scene] of scenes.entries()) {
    const link = advanced[caso]
    if (!scene || !link) continue
    const lab = labs.get(link.atividade)?.[Number(link.transferencia)]
    if (!lab) throw new Error(`Falta a prova do caso ${caso}.`)
    const servidor = proofScene(lab.launch)
    expect({ caso, claim: servidor.claim, cards: servidor.cards }).toEqual({
      caso,
      claim: scene.claim,
      cards: scene.cards,
    })
    expect(servidor.givenSteps).toEqual(scene.givenSteps)
    expect(scene.examples.map((_, n) => servidor.example(n + 1))).toEqual(scene.examples)
    expect({ caso, rubric: lab.rubric }).toEqual({ caso, rubric: scene.rubric })
    checked++
  }
  expect(checked).toBe(22)
})

test('Visionário Avançado escreve as contas sem “1x”, “0x” nem “+ (−3)”', async () => {
  expect(
    run<string[]>(
      await scripts('visionario-avancado', 'visionario-intermediario'),
      `return [
        algebra([1, 'x'], [-3, '']),
        algebra([0, 'x'], [5, '']),
        algebra([-1, 'x²'], [2, 'x'], [0, '']),
        algebra([0, 'x'], [0, '']),
      ]`,
    ),
  ).toEqual(['x − 3', '5', '−x² + 2x', '0'])
})

test('Visionário Avançado pede o porquê em toda conta que substituiu uma pergunta de escrever', async () => {
  const cases = run<{ kind: string; q: string; why: string; hints: string[] }[]>(
    await scripts('visionario-avancado', 'visionario-intermediario'),
    `return data.filter((d) => d.why)`,
  )
  expect(cases).toHaveLength(78)
  for (const { kind, q, why, hints } of cases) {
    expect(['numeric', 'choice']).toContain(kind)
    expect(why).toMatch(/[?.]$/)
    expect(why).not.toBe(q)
    expect(new Set(hints).size).toBe(2)
  }
})

test('as duas versões da mesma atividade, a da família e a profissional, fazem a mesma pergunta', async () => {
  const folder = resolve(
    import.meta.dirname,
    '../../../docs/aulas-interativas/visionario/bibliotecas/matematica-olimpica/importacao',
  )
  type Step = { workspace: { interaction?: unknown } }
  let pairs = 0
  for (const name of await readdir(folder)) {
    if (!/^matematica-visionario-.*\.json$/.test(name)) continue
    const { activities } = JSON.parse(await readFile(resolve(folder, name), 'utf8')) as {
      activities: { key: string; content: { variants: { steps: Step[] }[] } }[]
    }
    for (const { key, content } of activities) {
      const [family, professional] = content.variants.map(({ steps }) =>
        steps.map(({ workspace }) => workspace.interaction),
      )
      if (!family || !professional) continue
      pairs++
      expect({ key, steps: professional }).toEqual({ key, steps: family })
    }
  }
  expect(pairs).toBeGreaterThan(100)
})
