/**
 * MP-35 (fim): o WebKit com janela das provas do Multiplayer grava o trace sem as imagens da tela e
 * sem as fotos do DOM. Com elas, o processo da interface do WebKit fica ocupado com as telas
 * animadas e o teclado do Playwright chega à página 0,3 a 0,8 s atrasado
 * (docs/qa/multiplayer/MP-35-FIM-20261230.md).
 */
import { describe, expect, test } from 'bun:test'
import online from '../../playwright.multiplayer-online.config'
import modes from '../../playwright.multiplayer-online-modes.config'
import examples from '../../playwright.multiplayer-reference-examples.config'
import pythonExamples from '../../playwright.python-multiplayer-reference-examples.config'

describe('o trace do WebKit com janela nas provas do Multiplayer', () => {
  for (const [name, config] of [
    ['multiplayer-online-modes', modes],
    ['multiplayer-online', online],
    ['multiplayer-reference-examples', examples],
    ['python-multiplayer-reference-examples', pythonExamples],
  ] as const)
    test(`${name}: sem as imagens da tela nem as fotos do DOM no WebKit`, () => {
      const webkit = config.projects?.find((project) => project.name === 'webkit')
      expect(webkit).toBeDefined()
      const trace = webkit?.use?.trace ?? config.use?.trace
      // Sem trace ou só com a linha do tempo: nem as imagens da tela nem as fotos do DOM.
      const recorded =
        trace === undefined || trace === 'off'
          ? { screenshots: false, snapshots: false }
          : typeof trace === 'object'
            ? { screenshots: trace.screenshots ?? true, snapshots: trace.snapshots ?? true }
            : { screenshots: true, snapshots: true }
      expect(recorded).toEqual({ screenshots: false, snapshots: false })
    })
})
