import { afterEach, describe, expect, it } from 'bun:test'
import { generateProjectFiles } from '../../../generators/project'
import { behaviorStatements, normalizeSZIR } from '../../../ir'
import { parseProjectFiles } from '../../../parsers'
import { parseJS } from '../../../parsers/js'
import { BOLICHE_SOURCE } from '../__gen_boliche'
import { loadExampleWorld } from './kitHarness'

/**
 * O Mundo 3D declara o contexto descartável da execução (MP-38): o gerador abre a partida
 * com `begin(() => SZWorld3D.restart())`, a Ponte lê esse envelope de volta sem embrulhar de
 * novo, o Multiplayer se anexa à mesma execução e o jogo gerado roda no runtime real.
 */

const disposers: Array<() => void> = []

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose()
})

function worldIR(extensions: Array<{ extensionId: string }>) {
  return normalizeSZIR({ html: [], css: [], js: parseJS(BOLICHE_SOURCE), extensions })
}

describe('Mundo 3D — partida gerenciada no código gerado', () => {
  it('o gerador abre o contexto com o reinício leve do motor', () => {
    const files = generateProjectFiles({
      ir: worldIR([{ extensionId: 'world-3d' }]),
      projectName: 'Boliche',
    })
    const script = files['script.js'] ?? ''
    expect(script).toContain('window.__SZProjectLifecycle.begin(() => SZWorld3D.restart());')
    expect(script).toContain('SZWorld3D.runProject(function __szProjectRun() {')
    expect(script).toContain('SZWorld3D.start();')
    expect(script).not.toContain('SZMultiplayer')
  })

  it('a Ponte lê o envelope de volta sem duplicar os blocos', () => {
    const ir = worldIR([{ extensionId: 'world-3d' }])
    const files = generateProjectFiles({ ir, projectName: 'Boliche' })
    const parsed = parseProjectFiles(files)
    expect(JSON.stringify(parsed)).not.toContain('__SZProjectLifecycle')
    expect(behaviorStatements(parsed).length).toBe(behaviorStatements(ir).length)
    const again = generateProjectFiles({ ir: parsed, projectName: 'Boliche' })
    expect(again['script.js']).toBe(files['script.js'])
  })

  it('com o Multiplayer, o complemento se anexa à mesma execução', () => {
    const files = generateProjectFiles({
      ir: worldIR([{ extensionId: 'world-3d' }, { extensionId: 'multiplayer' }]),
      projectName: 'Boliche',
    })
    const script = files['script.js'] ?? ''
    const begin = script.match(
      /const (__szProjectRunContext\w*) = window\.__SZProjectLifecycle\.begin\(\(\) => SZWorld3D\.restart\(\)\);/,
    )
    expect(begin?.[1]).toBeDefined()
    expect(script).toContain(`SZMultiplayer.attachRun(${begin?.[1]});`)
  })

  it('o jogo gerado roda no runtime real e o reinício continua leve', async () => {
    const files = generateProjectFiles({
      ir: worldIR([{ extensionId: 'world-3d' }]),
      projectName: 'Boliche',
    })
    const script = files['script.js'] ?? ''
    const { api, step } = await loadExampleWorld(script)
    disposers.push(() => api.disposeAll())
    step(10)
    const restart = (api as unknown as { restart(): void }).restart
    expect(typeof restart).toBe('function')
    restart()
    step(5)
    // O mundo continua de pé (o palco e o laço não foram refeitos).
    expect(document.querySelectorAll('#szw3d-stage').length).toBeGreaterThan(0)
    expect(api.pinsDown()).toBe(0)
  })
})
