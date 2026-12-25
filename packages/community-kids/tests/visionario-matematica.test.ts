import { describe, expect, test } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'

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
    expect(semMarca).toContain('Falta marcar uma parte')
    expect(falta).toContain('Editar minha ideia')
    expect(completa).toBe('')
  })
})

test('Visionário Avançado mostra o recado do engano, e a dica só acompanha o recado geral', async () => {
  const [engano, geral, ordem] = run<[string, string, string | null]>(
    await scripts('visionario-avancado', 'visionario-intermediario'),
    `S = {}
     D = data.find((d) => d.kind === 'numeric' && d.why)
     const engano = responseTip('6 conta também 034 e 043.')
     const geral = responseTip('Seu valor ficou acima do esperado. Confira a conta.')
     D = data.find((d) => d.kind === 'ordering')
     return [engano, geral, responseTip('“A” precisa vir antes de “B”.')]`,
  )
  expect(engano).toBe('6 conta também 034 e 043.')
  expect(geral).toStartWith('Seu valor ficou acima do esperado. ')
  expect(geral).not.toContain('Confira a conta')
  expect(ordem).toBeNull()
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
  const cases = run<{ kind: string; q: string; why: string; hint: string }[]>(
    await scripts('visionario-avancado', 'visionario-intermediario'),
    `return data.filter((d) => d.why)`,
  )
  expect(cases).toHaveLength(76)
  for (const { kind, q, why, hint } of cases) {
    expect(['numeric', 'choice']).toContain(kind)
    expect(why).toMatch(/[?.]$/)
    expect(why).not.toBe(q)
    expect(hint).toBeTruthy()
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
