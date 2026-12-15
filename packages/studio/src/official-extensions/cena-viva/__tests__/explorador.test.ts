import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { compileStatements } from '../../../generators/js'
import { generateProjectFilesWithMap } from '../../../generators/project'
import { findIdAtLine, reverseSourceMap } from '../../../generators/sourceMap'
import { parseJS } from '../../../parsers/js'
import { buildInputBridgeRuntime } from '../../../preview/inputBridge'
import { cenaVivaRuntime, cenaVivaRuntimeSource } from '../runtime'
import { CENA_VIVA_EXPLORADOR_HINT, CENA_VIVA_FAISCA_HINT, CENA_VIVA_HOLD_HINT } from '../stageHint'
import { CENA_MAX_RUNNING_LINES, readCenaRunningLines } from '../stageRequests'

/**
 * O jeito do Explorador no motor e no palco da Cena Viva (L8 da proposta visual de 11/12/2026): o
 * bloco aceso (as linhas que rodam vão ao Estúdio), o "Repetindo: vez N de M", o Começo e o número
 * das estrelas. Tudo depende da dica que só o Estúdio põe na prévia: sem ela (Faísca, as outras
 * faixas, o player, a conferência) o motor e o palco são os de sempre.
 */
type Loop = { vez: number; de: number } | null
interface CenaApi {
  runProject(fn: () => void): void
  restart(): void
  stop(): void
  disposeAll(): void
  usarPalco(stage: Record<string, (...args: never[]) => unknown>): void
  estado(): { estrelas: number; rodando: number; personagens: { quem: string; coluna: number }[] }
}
type Win = Window & {
  SZCenaViva?: CenaApi
  __szCenaVivaJeito?: string
  __szCenaVivaPassos?: (lines: number[]) => void
  __szCenaVivaReport?: (info: Record<string, unknown>) => void
  __SZ_USER_JS_TAIL?: string
}
const win = window as unknown as Win
const TAIL = 'aluno-explorador.js'

function clean() {
  for (const key of [
    'SZCenaViva',
    'SZGame2D',
    '__SZProjectLifecycle',
    '__szCenaVivaParado',
    '__szCenaVivaJeito',
    '__szCenaVivaPassos',
    '__szCenaVivaReport',
    '__SZ_USER_JS_TAIL',
  ])
    delete (win as unknown as Record<string, unknown>)[key]
}
beforeEach(() => {
  document.body.innerHTML = ''
  clean()
})
afterEach(() => {
  win.SZCenaViva?.disposeAll()
  clean()
})

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** As linhas do stack valem para o código como a prévia o carrega (a cauda do script do aluno). */
function lineOffset(): number {
  const stack = String(new Function('return new Error("x").stack\n//# sourceURL=probe.js')())
  const at = stack.indexOf('probe.js:')
  return Number.parseInt(stack.slice(at + 'probe.js:'.length), 10) - 1
}

/** Roda o código como o script do aluno na prévia (com a cauda que o interceptor também usa). */
function runAsStudent(code: string) {
  win.__SZ_USER_JS_TAIL = TAIL
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', `${code}\n//# sourceURL=${TAIL}`)
  api.runProject(() => program(api))
  return api
}

/** Um projeto de blocos de verdade: a IR com os ids dos blocos vira o código e o mapa de origem. */
function project() {
  const cmd = (id: string, method: string, args: string[], body?: unknown[]) => ({
    __id: id,
    type: 'cv:command',
    method,
    args,
    ...(body ? { body } : {}),
  })
  return generateProjectFilesWithMap({
    projectName: 'Explorador',
    ir: {
      html: [],
      css: [],
      extensions: [],
      js: [
        {
          type: 'cv:scene',
          stage: {
            palco: '2d',
            inicio: 'pronta:praia',
            elenco: [{ quem: 'pronta:gato', coluna: 0, linha: 1 }],
          },
          scripts: [
            {
              __id: 'quando-comecar',
              quando: 'comecar',
              quem: 'pronta:gato',
              com: [],
              body: [
                cmd('bloco-andar', 'andar', ['direita', '1']),
                cmd('bloco-repetir', 'repetir', ['3'], [cmd('bloco-pular', 'pular', [])]),
              ],
            },
            {
              __id: 'quando-tocar',
              quando: 'tocar',
              quem: 'pronta:gato',
              com: [],
              body: [cmd('bloco-cara', 'cara', ['feliz'])],
            },
          ],
        },
      ],
    } as never,
  })
}

describe('o mapa de origem da cena aponta cada bloco na linha dele', () => {
  test('o corpo de cada "Quando" é mapeado onde fica (não na linha logo abaixo do cena)', () => {
    const { files, sourceMap } = project()
    const code = files['script.js'] ?? ''
    const lineOf = (snippet: string) => code.split('\n').findIndex((l) => l.includes(snippet)) + 1
    expect(sourceMap['bloco-andar']?.startLine).toBe(lineOf('eu.andar('))
    expect(sourceMap['bloco-repetir']?.startLine).toBe(lineOf('eu.repetir('))
    expect(sourceMap['bloco-pular']?.startLine).toBe(lineOf('eu.pular('))
    // O segundo roteiro também (antes, todos os roteiros caíam na mesma linha).
    expect(sourceMap['bloco-cara']?.startLine).toBe(lineOf('eu.cara('))
  })
})

describe('motor: as linhas que rodam (o bloco aceso)', () => {
  function bootWithStage(jeito: boolean | 'faisca') {
    if (jeito)
      new Function(jeito === 'faisca' ? CENA_VIVA_FAISCA_HINT : CENA_VIVA_EXPLORADOR_HINT)()
    new Function(cenaVivaRuntimeSource)()
    const calls: { lines: number[]; loop: Loop }[] = []
    ;(win.SZCenaViva as CenaApi).usarPalco({
      passos: (lines: number[], loop: Loop) => {
        calls.push({ lines: [...lines], loop })
      },
    } as never)
    return calls
  }

  test('no Explorador, o palco recebe a linha de cada bloco e a volta do Repetir', async () => {
    const calls = bootWithStage(true)
    const { files, sourceMap } = project()
    const offset = lineOffset()
    runAsStudent(files['script.js'] ?? '')
    const reverse = reverseSourceMap(sourceMap)
    const blocks = new Set<string>()
    const loops: string[] = []
    for (let i = 0; i < 40; i++) {
      await wait(60)
      for (const call of calls.splice(0)) {
        for (const line of call.lines) {
          const id = findIdAtLine(reverse, 'script.js', line - offset)
          if (id) blocks.add(id)
        }
        if (call.loop) loops.push(`${call.loop.vez} de ${call.loop.de}`)
        if (!call.lines.length && blocks.has('bloco-pular')) i = 40
      }
    }
    expect([...blocks].sort()).toEqual(['bloco-andar', 'bloco-pular'])
    // As três voltas do Repetir, em ordem (o aviso junta o que acontece num instante).
    expect([...new Set(loops)]).toEqual(['1 de 3', '2 de 3', '3 de 3'])
  })

  test('na Faísca (L4, F6), o palco também recebe as linhas', async () => {
    const calls = bootWithStage('faisca')
    runAsStudent(project().files['script.js'] ?? '')
    await wait(400)
    expect(calls.some((call) => call.lines.length > 0)).toBe(true)
  })

  test('sem a dica (outras faixas, player): o palco nunca é avisado', async () => {
    const calls = bootWithStage(false)
    runAsStudent(project().files['script.js'] ?? '')
    await wait(400)
    expect(calls).toEqual([])
  })
})

describe('palco no jeito do Explorador', () => {
  const SOURCE = `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [{ quem: "pronta:gato", coluna: 1, linha: 2 }],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.estrela(); eu.repetir(2, function () { eu.andar("direita", 1); }); } },
  ],
});`
  const byLabel = (label: string) =>
    document.querySelector(`[aria-label="${label}"]`) as HTMLElement | null

  function boot(jeito: boolean | 'faisca') {
    if (jeito)
      new Function(jeito === 'faisca' ? CENA_VIVA_FAISCA_HINT : CENA_VIVA_EXPLORADOR_HINT)()
    const forwarded: number[][] = []
    win.__szCenaVivaPassos = (lines) => forwarded.push(lines)
    new Function(cenaVivaRuntime)()
    const api = win.SZCenaViva as CenaApi
    win.__SZ_USER_JS_TAIL = TAIL
    const code = compileStatements(parseJS(SOURCE), 0)
    const program = new Function('SZCenaViva', `${code}\n//# sourceURL=${TAIL}`)
    api.runProject(() => program(api))
    return { api, forwarded }
  }

  test('Rodar, Parar e Começo com o nome embaixo; "Estrelas" com o número ao lado', async () => {
    boot(true)
    expect(byLabel('Voltar ao começo')).not.toBeNull()
    const text = document.body.textContent ?? ''
    for (const word of ['Rodar', 'Parar', 'Começo', 'Estrelas']) expect(text).toContain(word)
    await wait(80)
    expect(byLabel('Placar: 1 de 3 estrelas')).not.toBeNull()
    expect(document.querySelector('[data-sz-cena-estrelas]')?.textContent).toBe('1')
  })

  test('o selo "Repetindo: vez N de M" e as linhas avisadas ao Estúdio', async () => {
    const { forwarded } = boot(true)
    await wait(150)
    const seal = document.querySelector('[data-sz-cena-repetindo]') as HTMLElement | null
    expect(seal?.textContent).toBe('Repetindo: vez 1 de 2')
    expect(forwarded.length > 0 && forwarded.some((lines) => lines.length === 1)).toBe(true)
    await wait(1200)
    // O programa acabou: nada aceso e o selo some.
    expect(forwarded.at(-1)).toEqual([])
    expect(seal?.style.display).toBe('none')
  })

  test('o Parar deixa tudo onde está; o Começo volta as casas e as estrelas', async () => {
    const { api } = boot(true)
    await wait(500)
    byLabel('Parar')?.click()
    const stopped = api.estado().personagens[0]?.coluna ?? 0
    expect(stopped).toBeGreaterThan(1)
    // O placar fica como parou (no jeito de sempre, o Parar já volta ao começo).
    expect(document.querySelector('[data-sz-cena-estrelas]')?.textContent).toBe('1')
    byLabel('Voltar ao começo')?.click()
    expect(document.querySelector('[data-sz-cena-estrelas]')?.textContent).toBe('0')
    expect(byLabel('Placar: 0 de 3 estrelas')).not.toBeNull()
  })

  test('na Faísca (L4, F6): Começo e bloco aceso, sem nenhum texto; o Parar deixa onde está', async () => {
    const { api, forwarded } = boot('faisca')
    expect(byLabel('Voltar ao começo')).not.toBeNull()
    const text = document.body.textContent ?? ''
    for (const word of ['Rodar', 'Parar', 'Começo', 'Estrelas'])
      expect(text.includes(word)).toBe(false)
    expect(document.querySelector('[data-sz-cena-estrelas]')).toBeNull()
    await wait(150)
    expect(document.querySelector('[data-sz-cena-repetindo]')).toBeNull()
    expect(forwarded.some((lines) => lines.length > 0)).toBe(true)
    await wait(350)
    byLabel('Parar')?.click()
    expect(api.estado().personagens[0]?.coluna ?? 0).toBeGreaterThan(1)
    // O Começo volta a VISTA do palco (as casas guardadas); o motor fica parado onde parou.
    expect(() => byLabel('Voltar ao começo')?.click()).not.toThrow()
  })

  test('sem a dica (as outras faixas) o palco é o de sempre', async () => {
    const { forwarded } = boot(false)
    await wait(150)
    expect(byLabel('Voltar ao começo')).toBeNull()
    expect(document.querySelector('[data-sz-cena-estrelas]')).toBeNull()
    expect(document.querySelector('[data-sz-cena-repetindo]')).toBeNull()
    const text = document.body.textContent ?? ''
    expect(text.includes('Começo')).toBe(false)
    expect(text.includes('Estrelas')).toBe(false)
    expect(forwarded).toEqual([])
    // Os botões de sempre, 72 px.
    expect(byLabel('Rodar')?.style.width).toBe('72px')
  })

  test('as dicas do Estúdio são texto sem crase (entram na CSP como os outros scripts)', () => {
    for (const hint of [CENA_VIVA_EXPLORADOR_HINT, CENA_VIVA_FAISCA_HINT, CENA_VIVA_HOLD_HINT])
      expect(hint.includes('`')).toBe(false)
  })
})

describe('o aviso das linhas (__szCenaVivaPassos e a leitura no Estúdio)', () => {
  test('o Estúdio só aceita inteiros de linha, no máximo oito, sem repetição', () => {
    const read = (linhas: unknown, projectId: unknown = 'p') =>
      readCenaRunningLines({ type: 'sz:cena-viva-passos', projectId, linhas })
    expect(read([12, 12, 30])).toEqual({ projectId: 'p', linhas: [12, 30] })
    expect(read([])).toEqual({ projectId: 'p', linhas: [] })
    expect(read([1.5])).toBeNull()
    expect(read([0])).toBeNull()
    expect(read(['3'])).toBeNull()
    expect(read(Array.from({ length: CENA_MAX_RUNNING_LINES + 1 }, (_, i) => i + 1))).toBeNull()
    expect(read([3], 7)?.projectId).toBeNull()
    expect(readCenaRunningLines({ type: 'sz:cena-viva', linhas: [3] })).toBeNull()
  })

  test('a ponte da prévia manda só números, carimbados com o projeto, sem precisar de toque', () => {
    const sent: unknown[] = []
    const fake = {
      addEventListener() {},
      parent: { postMessage: (message: unknown) => sent.push(message) },
      document: { querySelector: () => null, querySelectorAll: () => [] },
      navigator: { getGamepads: () => [] },
    } as unknown as Record<string, unknown>
    new Function('window', 'document', buildInputBridgeRuntime('https://kids.test', 'projeto-1'))(
      fake,
      fake.document,
    )
    const passos = fake.__szCenaVivaPassos as (lines: unknown) => void
    passos([4, '5', 6.5, -1, 9])
    passos('nada')
    expect(sent.filter((m) => (m as { type?: string }).type === 'sz:cena-viva-passos')).toEqual([
      { type: 'sz:cena-viva-passos', projectId: 'projeto-1', linhas: [4, 9] },
    ])
  })
})
