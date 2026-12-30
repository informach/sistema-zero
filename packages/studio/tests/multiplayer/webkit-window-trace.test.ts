/**
 * MP-35 (fim): o WebKit com janela das provas do Multiplayer grava o trace sem as imagens da tela.
 * Com as imagens, o processo da interface do WebKit fica ocupado a cada quadro das telas animadas e
 * o teclado do Playwright chega à página 0,3 a 0,8 s atrasado (docs/qa/multiplayer/MP-35-FIM-20261230.md).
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
    test(`${name}: sem as imagens da tela no WebKit`, () => {
      const webkit = config.projects?.find((project) => project.name === 'webkit')
      expect(webkit).toBeDefined()
      const trace = webkit?.use?.trace ?? config.use?.trace
      expect(typeof trace === 'object' && trace !== null ? trace.screenshots : true).toBe(false)
    })
})
