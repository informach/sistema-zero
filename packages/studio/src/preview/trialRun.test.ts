import { describe, expect, it } from 'bun:test'
import { createEmptyProject } from '#core'
import { generateProjectFilesWithMap } from '#generators'
import type { SZIRV2 } from '#ir'
import { blockGenerationInput } from '../state/blockGenerationInput'
import { filtrarParaTeste, scriptDoTeste } from './trialRun'

const str = (value: string) => ({ type: 'str', value }) as const

function ir(): SZIRV2 {
  return {
    version: 2,
    html: [],
    css: [],
    behavior: {
      start: [{ type: 'consoleLog', value: str('começo') }],
      events: [
        {
          type: 'event',
          target: 'robo',
          event: 'click',
          body: [{ type: 'consoleLog', value: str('pulo do robo') }],
          __id: 'pilha-robo',
        },
        {
          type: 'event',
          target: 'drone',
          event: 'click',
          body: [{ type: 'consoleLog', value: str('patrulha do drone') }],
          __id: 'pilha-drone',
        },
        { type: 'rawJS', code: '// codigo avancado', advanced: true },
      ],
      loops: [{ type: 'animationLoop', body: [], __id: 'pilha-laco' }],
    },
    extensions: [],
  } as unknown as SZIRV2
}

/** Um projeto cujo script salvo é o que os blocos geram hoje. */
function projeto() {
  const base = createEmptyProject('01J0000000000000000000TEST', 'Estação')
  const entrada = blockGenerationInput(ir(), { ...base, ir: ir() } as never, false)
  const files = generateProjectFilesWithMap(entrada).files
  return { ...base, ir: ir(), files: { ...base.files, ...files } }
}

describe('Testar só esta parte', () => {
  it('o filtro deixa só as pilhas da parte em Eventos e Laços e mantém o começo e o código avançado', () => {
    const filtrada = filtrarParaTeste(ir(), ['pilha-drone'])
    expect(filtrada.behavior.start).toHaveLength(1)
    expect(filtrada.behavior.events.map((st) => (st as { __id?: string }).__id ?? st.type)).toEqual(
      ['pilha-drone', 'rawJS'],
    )
    expect(filtrada.behavior.loops).toEqual([])
  })

  it('o script do teste roda só a parte, sem mudar o projeto salvo', () => {
    const p = projeto()
    const salvo = p.files['script.js']
    const teste = scriptDoTeste(p as never, ['pilha-drone'])
    if (!('js' in teste)) throw new Error(`sem teste: ${teste.motivo}`)
    expect(teste.js).toContain('patrulha do drone')
    expect(teste.js).not.toContain('pulo do robo')
    expect(teste.js).toContain('começo')
    expect(p.files['script.js']).toBe(salvo)
  })

  it('não testa quando o script salvo não é o que os blocos geram, nem sem pilhas', () => {
    const p = projeto()
    expect(scriptDoTeste(p as never, [])).toEqual({ motivo: 'sem-pilhas' })
    const mexido = {
      ...p,
      files: { ...p.files, 'script.js': `${p.files['script.js']}\n// da Ponte` },
    }
    expect(scriptDoTeste(mexido as never, ['pilha-drone'])).toEqual({ motivo: 'diferente' })
    expect(scriptDoTeste(null, ['pilha-drone'])).toEqual({ motivo: 'sem-blocos' })
  })
})
