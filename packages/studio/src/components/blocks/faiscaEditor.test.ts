import { describe, expect, test } from 'bun:test'
import type * as Blockly from 'blockly/core'
import * as BlocklyCore from 'blockly/core'
import { registerExtensionBlocks } from '../../blockly/blocks'
import { storeExtensionWorkspaceData } from '../../blockly/extensionWorkspaceStore'
import {
  attachSnapFeedback,
  isUserSnap,
  OVER_TRASH_CLASS,
  SNAP_BOUNCE_CLASS,
  SNAP_BOUNCE_MS,
  TRASH_NEAR_CLASS,
} from '../../blockly/snapFeedback'
import { CENA_STAGE_DATA_KEY } from '../../official-extensions/cena-viva/areas'
import { cenaVivaBlocks } from '../../official-extensions/cena-viva/blocks'
import { cenaDrawerCss } from '../../official-extensions/cena-viva/faisca'
import { CENA_VENDO_CLASS } from '../../official-extensions/cena-viva/stageWorkspace'
import {
  attachCenaHold,
  attachCenaStarterGhost,
  CENA_GHOST_CLASS,
  CENA_GHOST_SPEECH,
  CENA_LIT_CLASS,
  CENA_STARTER_HAT,
  placeCenaStarterHat,
  setCenaLitBlocks,
  starterGhostWanted,
} from './faiscaEditor'

/** Um workspace de mentira: só os blocos pelo id e as classes de cada um. */
function fakeWorkspace(ids: string[]) {
  const classes = new Map(ids.map((id) => [id, new Set<string>()]))
  const workspace = {
    getBlockById: (id: string) => {
      const set = classes.get(id)
      return set
        ? {
            addClass: (name: string) => set.add(name),
            removeClass: (name: string) => set.delete(name),
          }
        : null
    },
  } as unknown as Blockly.WorkspaceSvg
  const lit = () => [...classes].filter(([, set]) => set.has(CENA_LIT_CLASS)).map(([id]) => id)
  return { workspace, lit }
}

describe('o bloco aceso do Explorador (L8)', () => {
  test('acende os blocos das linhas que rodam e apaga os que saíram', () => {
    const { workspace, lit } = fakeWorkspace(['andar', 'pular', 'cara'])
    let on = setCenaLitBlocks(workspace, [], ['andar'])
    expect(lit()).toEqual(['andar'])
    on = setCenaLitBlocks(workspace, on, ['pular', 'cara'])
    expect(lit()).toEqual(['pular', 'cara'])
    on = setCenaLitBlocks(workspace, on, [])
    expect(lit()).toEqual([])
    expect(on).toEqual([])
  })

  test('um bloco apagado no meio da partida é ignorado', () => {
    const { workspace, lit } = fakeWorkspace(['andar'])
    expect(setCenaLitBlocks(workspace, ['sumiu'], ['andar', 'outro'])).toEqual(['andar'])
    expect(lit()).toEqual(['andar'])
  })

  test('o contorno aceso vale no Explorador e na Faísca (L4, F6), não nas outras faixas', () => {
    const css = cenaDrawerCss()
    const rule = css.split('\n').find((line) => line.includes(CENA_LIT_CLASS)) ?? ''
    expect(rule.startsWith(':is([data-sz-faisca],[data-sz-explorador]) ')).toBe(true)
  })
})

describe('o encaixe da Faísca (L3, A3)', () => {
  /** Um workspace de mentira para o retorno do encaixe: blocos, ouvintes e a lixeira. */
  function snapWorkspace() {
    const classes = new Set<string>()
    const trashClasses = new Set<string>()
    const injectionClasses = new Set<string>()
    const listeners: ((event: Blockly.Events.Abstract) => void)[] = []
    const calls: string[] = []
    const trashcan = {
      onDragEnter: () => calls.push('enter'),
      onDragExit: () => calls.push('exit'),
      onDrop: () => calls.push('drop'),
    }
    const block = {
      id: 'andar',
      addClass: (name: string) => classes.add(name),
      removeClass: (name: string) => classes.delete(name),
      isDisposed: () => false,
      getSvgRoot: () => ({ getBoundingClientRect: () => ({}) }),
    }
    const workspace = {
      addChangeListener: (fn: (event: Blockly.Events.Abstract) => void) => listeners.push(fn),
      removeChangeListener: (fn: (event: Blockly.Events.Abstract) => void) =>
        listeners.splice(listeners.indexOf(fn), 1),
      getBlockById: (id: string) => (id === 'andar' ? block : null),
      trashcan,
      getInjectionDiv: () => ({
        classList: {
          toggle: (name: string, on: boolean) =>
            on ? injectionClasses.add(name) : injectionClasses.delete(name),
        },
      }),
      getParentSvg: () => ({
        querySelector: () => ({
          classList: {
            toggle: (name: string, on: boolean) =>
              on ? trashClasses.add(name) : trashClasses.delete(name),
          },
        }),
      }),
    } as unknown as BlocklyCore.WorkspaceSvg
    const fire = (event: object) => {
      for (const fn of [...listeners]) fn(event as Blockly.Events.Abstract)
    }
    return { workspace, classes, trashClasses, injectionClasses, trashcan, calls, fire, listeners }
  }

  const snap = (extra: object = {}) => ({
    type: BlocklyCore.Events.BLOCK_MOVE,
    blockId: 'andar',
    recordUndo: true,
    newParentId: 'comecar',
    reason: ['connect'],
    ...extra,
  })

  test('só o encaixe da criança conta (não a carga, o arraste solto nem o desfazer)', () => {
    expect(isUserSnap(snap() as unknown as Blockly.Events.Abstract)).toBe(true)
    for (const other of [
      snap({ recordUndo: false }),
      snap({ newParentId: undefined }),
      snap({ reason: ['drag'] }),
      snap({ type: BlocklyCore.Events.BLOCK_CREATE }),
    ])
      expect(isUserSnap(other as unknown as Blockly.Events.Abstract)).toBe(false)
  })

  test('o bloco quica e faz "toc"; com o Estúdio mudo, quica sem som', async () => {
    let muted = false
    let clicks = 0
    const ws = snapWorkspace()
    const detach = attachSnapFeedback(ws.workspace, {
      isMuted: () => muted,
      playClick: () => {
        clicks += 1
      },
    })
    ws.fire(snap())
    expect(ws.classes.has(SNAP_BOUNCE_CLASS)).toBe(true)
    expect(clicks).toBe(1)
    muted = true
    ws.fire(snap())
    expect(clicks).toBe(1)
    await new Promise((resolve) => setTimeout(resolve, SNAP_BOUNCE_MS + 40))
    expect(ws.classes.has(SNAP_BOUNCE_CLASS)).toBe(false)
    detach()
    expect(ws.listeners.length).toBe(0)
  })

  test('a lixeira reage ao bloco por cima e volta ao soltar; os ganchos originais seguem', () => {
    const ws = snapWorkspace()
    const original = ws.trashcan.onDragEnter
    const detach = attachSnapFeedback(ws.workspace, { isMuted: () => true })
    ws.trashcan.onDragEnter()
    expect(ws.trashClasses.has(TRASH_NEAR_CLASS)).toBe(true)
    // A injeção também sabe: o bloco por cima fica translúcido e a lixeira aparece.
    expect(ws.injectionClasses.has(OVER_TRASH_CLASS)).toBe(true)
    ws.trashcan.onDragExit()
    expect(ws.trashClasses.has(TRASH_NEAR_CLASS)).toBe(false)
    expect(ws.injectionClasses.has(OVER_TRASH_CLASS)).toBe(false)
    ws.trashcan.onDragEnter()
    ws.trashcan.onDrop()
    expect(ws.trashClasses.has(TRASH_NEAR_CLASS)).toBe(false)
    expect(ws.injectionClasses.has(OVER_TRASH_CLASS)).toBe(false)
    expect(ws.calls).toEqual(['enter', 'exit', 'enter', 'drop'])
    detach()
    expect(ws.trashcan.onDragEnter).toBe(original)
  })

  test('o quique e a lixeira respeitam quem pediu menos movimento', () => {
    const css = cenaDrawerCss()
    expect(css).toContain(
      `@media (prefers-reduced-motion:no-preference){:is([data-sz-faisca],[data-sz-explorador]) .${SNAP_BOUNCE_CLASS}{`,
    )
    expect(css).toContain(`.blocklyTrash.${TRASH_NEAR_CLASS}`)
    // O bloco arrastado (camada própria por cima de tudo) fica translúcido sobre a lixeira.
    expect(css).toContain(
      `:is([data-sz-faisca],[data-sz-explorador]) .injectionDiv.${OVER_TRASH_CLASS} .blocklyBlockDragSurface{opacity:.4}`,
    )
    expect(css).toContain(
      '@media (prefers-reduced-motion:no-preference){:is([data-sz-faisca],[data-sz-explorador]) .blocklyBlockDragSurface{transition',
    )
  })

  test('F7: com os programas de um personagem em destaque, os outros esmaecem', () => {
    expect(cenaDrawerCss()).toContain(
      `.injectionDiv.${CENA_VENDO_CLASS} .blocklyBlockCanvas>.blocklyDraggable:not(.sz-cv-ver){opacity:.4}`,
    )
  })
})

describe('o "Começar" fantasma (L3, F8)', () => {
  function ghostWorkspace(options: { readOnly?: boolean; tops?: number; offers?: boolean }) {
    return {
      options: {
        readOnly: options.readOnly ?? false,
        languageTree: {
          contents: [
            { kind: 'block', type: options.offers === false ? 'sz_cv_andar' : CENA_STARTER_HAT },
          ],
        },
      },
      getTopBlocks: () => Array.from({ length: options.tops ?? 0 }, () => ({})),
    } as unknown as BlocklyCore.WorkspaceSvg
  }

  test('aparece só na bancada vazia, editável e com o chapéu na paleta', () => {
    registerExtensionBlocks(cenaVivaBlocks)
    expect(starterGhostWanted(ghostWorkspace({}))).toBe(true)
    expect(starterGhostWanted(ghostWorkspace({ tops: 1 }))).toBe(false)
    expect(starterGhostWanted(ghostWorkspace({ readOnly: true }))).toBe(false)
    expect(starterGhostWanted(ghostWorkspace({ offers: false }))).toBe(false)
  })

  test('com blocos ou só de leitura, o toque não põe nada', () => {
    registerExtensionBlocks(cenaVivaBlocks)
    expect(placeCenaStarterHat(ghostWorkspace({ tops: 2 }))).toBeNull()
    expect(placeCenaStarterHat(ghostWorkspace({ readOnly: true }))).toBeNull()
  })
})

describe('o "Começar" fantasma com a figura, a mão e a voz (F8 do canvas)', () => {
  function liveWorkspace() {
    const host = document.createElement('div')
    document.body.append(host)
    let listener: ((event: { isUiEvent: boolean; type: string }) => void) | null = null
    const workspace = {
      options: {
        readOnly: false,
        languageTree: { contents: [{ kind: 'block', type: CENA_STARTER_HAT }] },
      },
      getTopBlocks: () => [],
      getInjectionDiv: () => host,
      getMetricsManager: () => ({ getAbsoluteMetrics: () => ({ left: 0, top: 0 }) }),
      addChangeListener: (fn: typeof listener) => {
        listener = fn
      },
      removeChangeListener: () => {
        listener = null
      },
    } as unknown as BlocklyCore.WorkspaceSvg
    const changed = () => listener?.({ isUiEvent: false, type: 'change' })
    return { host, workspace, changed }
  }
  const press = (target: Element, type: string) => {
    const event = new Event(type, { bubbles: true }) as Event & Record<string, number>
    Object.assign(event, { clientX: 10, clientY: 10, button: 0, pointerId: 1 })
    target.dispatchEvent(event)
  }
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  test('mostra a figura do escolhido e a mãozinha, e diz "Comece pela bandeira" ao aparecer', () => {
    registerExtensionBlocks(cenaVivaBlocks)
    const { host, workspace, changed } = liveWorkspace()
    storeExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, { escolhido: 'pronta:gato' })
    const said: string[] = []
    const detach = attachCenaStarterGhost(workspace, { speak: (text) => said.push(text) })
    const ghost = host.querySelector(`.${CENA_GHOST_CLASS}`) as HTMLButtonElement
    expect(ghost.hidden).toBe(false)
    expect(said).toEqual([CENA_GHOST_SPEECH])
    const figure = ghost.querySelector(`.${CENA_GHOST_CLASS}__figura`) as HTMLImageElement
    expect(figure.hidden).toBe(false)
    expect(figure.src.startsWith('data:image/svg+xml')).toBe(true)
    const hand = ghost.querySelector(`.${CENA_GHOST_CLASS}__mao`) as HTMLElement
    expect(hand.getAttribute('aria-hidden')).toBe('true')
    // Trocar o escolhido troca a figura; a fala não se repete.
    const before = figure.src
    storeExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, { escolhido: 'pronta:peixe' })
    changed()
    expect(figure.src === before).toBe(false)
    expect(said.length).toBe(1)
    // Sem escolhido (ou um desenho do projeto): só a bandeira.
    storeExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, { escolhido: 'meu-desenho' })
    changed()
    expect(figure.hidden).toBe(true)
    detach()
    host.remove()
  })

  test('no Explorador mostra a palavra "Começar" e não fala sozinho', () => {
    registerExtensionBlocks(cenaVivaBlocks)
    const { host, workspace } = liveWorkspace()
    const said: string[] = []
    const detach = attachCenaStarterGhost(workspace, {
      word: 'Começar',
      speak: (text) => said.push(text),
    })
    const ghost = host.querySelector(`.${CENA_GHOST_CLASS}`) as HTMLButtonElement
    expect(ghost.hidden).toBe(false)
    expect(ghost.querySelector(`.${CENA_GHOST_CLASS}__palavra`)?.textContent).toBe('Começar')
    expect(said).toEqual([])
    detach()
    host.remove()
  })

  test('segurar fala e não põe o bloco; o toque curto põe', async () => {
    registerExtensionBlocks(cenaVivaBlocks)
    const { host, workspace } = liveWorkspace()
    const said: string[] = []
    const placed: unknown[] = []
    const detach = attachCenaStarterGhost(workspace, {
      speak: (text) => said.push(text),
      place: (ws) => placed.push(ws),
    })
    const ghost = host.querySelector(`.${CENA_GHOST_CLASS}`) as HTMLButtonElement
    said.length = 0
    press(ghost, 'pointerdown')
    await wait(650)
    press(ghost, 'pointerup')
    ghost.click()
    expect(said).toEqual([CENA_GHOST_SPEECH])
    expect(placed.length).toBe(0)
    press(ghost, 'pointerdown')
    press(ghost, 'pointerup')
    ghost.click()
    expect(placed).toEqual([workspace])
    expect(said.length).toBe(1)
    detach()
    host.remove()
  })
})

describe('segurar para ouvir, na Faísca e no Explorador', () => {
  test('liga no toque dentro do editor e solta tudo ao desmontar', () => {
    const root = document.createElement('div')
    const ouvintes: string[] = []
    const { addEventListener, removeEventListener } = root
    root.addEventListener = ((tipo: string, ...resto: unknown[]) => {
      ouvintes.push(`+${tipo}`)
      Reflect.apply(addEventListener, root, [tipo, ...resto])
    }) as typeof root.addEventListener
    root.removeEventListener = ((tipo: string, ...resto: unknown[]) => {
      ouvintes.push(`-${tipo}`)
      Reflect.apply(removeEventListener, root, [tipo, ...resto])
    }) as typeof root.removeEventListener
    const soltar = attachCenaHold({
      getInjectionDiv: () => root,
    } as unknown as Blockly.WorkspaceSvg)
    expect(ouvintes).toEqual(['+pointerdown'])
    soltar()
    expect(ouvintes).toEqual(['+pointerdown', '-pointerdown'])
  })
})
