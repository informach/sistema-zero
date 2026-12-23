import { describe, expect, test } from 'bun:test'
import { type CenaResultStep, isCenaVivaResultRule, playCenaViva } from './cena-viva-result'
import { evaluateProjectStructure } from './project-structure'

type Cmd = Record<string, unknown>
const cmd = (method: string, ...args: string[]): Cmd => ({ type: 'cv:command', method, args })
const script = (quando: string, quem: string, com: string[], ...body: Cmd[]) => ({
  quando,
  quem,
  com,
  body,
})
const GATO = 'pronta:gato'
const ESTRELA = 'pronta:estrela'
const projeto = (scripts: unknown[], gato = 0) => ({
  ir: {
    version: 2,
    html: [],
    css: [],
    behavior: {
      start: [
        {
          type: 'cv:scene',
          stage: {
            palco: '2d',
            inicio: 'pronta:praia',
            elenco: [
              { quem: GATO, coluna: gato, linha: 2 },
              { quem: ESTRELA, coluna: 2, linha: 1 },
            ],
          },
          scripts,
        },
      ],
      events: [],
      loops: [],
    },
    extensions: [{ extensionId: 'cena-viva' }],
  },
})
const vale = (project: unknown, start?: CenaResultStep[], tap?: CenaResultStep[]) =>
  evaluateProjectStructure(
    {
      type: 'cenaVivaResult',
      ...(start ? { start } : {}),
      ...(tap ? { tap: { who: GATO, steps: tap } } : {}),
    },
    project,
  )

describe('cenaVivaResult: o que acontece na partida', () => {
  const ANDA: CenaResultStep = { does: 'walk', who: GATO, when: 'comecar' }
  const PULA: CenaResultStep = { does: 'jump', who: GATO, when: 'comecar' }

  test('a ordem conta, e o que acontece no meio não atrapalha', () => {
    const anda = cmd('andar', 'direita', '1')
    const pula = cmd('pular')
    expect(vale(projeto([script('comecar', GATO, [], anda, pula)]), [ANDA, PULA])).toBe(true)
    expect(vale(projeto([script('comecar', GATO, [], pula, anda)]), [ANDA, PULA])).toBe(false)
    expect(vale(projeto([script('comecar', GATO, [], pula, anda, pula)]), [ANDA, PULA])).toBe(true)
  })

  test('chegar é encostar de verdade; parar é a distância até o outro', () => {
    const caminho = (...setas: string[]) =>
      projeto([script('comecar', GATO, [], ...setas.map((seta) => cmd('andar', seta, '1')))])
    const chega: CenaResultStep[] = [{ does: 'meet', who: GATO, near: ESTRELA }]
    const embaixo: CenaResultStep[] = [
      { does: 'stop', who: GATO, near: ESTRELA, columns: 0, rows: 1 },
    ]
    expect(vale(caminho('direita', 'direita', 'cima'), chega)).toBe(true)
    expect(vale(caminho('cima', 'direita', 'direita'), chega)).toBe(true)
    expect(vale(caminho('direita', 'cima'), chega)).toBe(false)
    expect(vale(caminho('direita', 'direita'), embaixo)).toBe(true)
    expect(vale(caminho('direita'), embaixo)).toBe(false)
  })

  test('o toque só vale em quem recebe o toque, e depois da bandeira', () => {
    const pulaNoToque: CenaResultStep[] = [{ does: 'jump', who: GATO, when: 'tocar' }]
    expect(vale(projeto([script('tocar', GATO, [], cmd('pular'))]), undefined, pulaNoToque)).toBe(
      true,
    )
    expect(
      vale(projeto([script('tocar', ESTRELA, [], cmd('pular'))]), undefined, pulaNoToque),
    ).toBe(false)
    expect(vale(projeto([script('comecar', GATO, [], cmd('pular'))]), undefined, pulaNoToque)).toBe(
      false,
    )
  })

  test('projeto sem Cena Viva não vale, e não derruba a conferência', () => {
    for (const project of [null, {}, { ir: { behavior: { start: [] } } }])
      expect(vale(project, [PULA])).toBe(false)
    expect(playCenaViva({})).toBeNull()
  })
})

describe('cenaVivaResult: a regra que a autoria pode guardar', () => {
  const com = (step: unknown) => isCenaVivaResultRule({ type: 'cenaVivaResult', start: [step] })

  test('aceita os feitos com os campos deles', () => {
    expect(com({ does: 'walk' })).toBe(true)
    expect(com({ does: 'star', when: 'encostar', times: 3 })).toBe(true)
    expect(com({ does: 'meet', who: GATO, near: ESTRELA })).toBe(true)
    expect(com({ does: 'stop', who: GATO, near: ESTRELA, columns: 0 })).toBe(true)
    expect(
      isCenaVivaResultRule({
        type: 'cenaVivaResult',
        tap: { who: GATO, steps: [{ does: 'jump' }] },
      }),
    ).toBe(true)
  })

  test('recusa o que ficaria sem sentido', () => {
    for (const step of [
      { does: 'voar' },
      { does: 'walk', near: ESTRELA },
      { does: 'walk', columns: 1 },
      { does: 'walk', times: 0 },
      { does: 'walk', when: 'nunca' },
      { does: 'walk', who: 'Gato Mau' },
      { does: 'walk', extra: 1 },
      { does: 'meet', who: GATO },
      { does: 'meet', who: GATO, near: GATO },
      { does: 'stop', who: GATO, near: ESTRELA },
      { does: 'stop', who: GATO, near: ESTRELA, columns: 6 },
    ])
      expect({ step, vale: com(step) }).toEqual({ step, vale: false })
    expect(isCenaVivaResultRule({ type: 'cenaVivaResult' })).toBe(false)
    expect(isCenaVivaResultRule({ type: 'cenaVivaResult', start: [] })).toBe(false)
  })
})
