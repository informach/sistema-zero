import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { FieldCenaWord } from '../blocklyWords'
import { cenaVivaBlocks } from '../blocks'
import { CENA_DRAWERS } from '../catalog'
import { cenaDrawerCss } from '../faisca'
import { CENA_DOTS } from '../icons'
import {
  CENA_PILL_INK,
  cenaCountIcon,
  cenaPillLook,
  cenaPillOptions,
  cenaPillsOn,
  holdMenuToHear,
  tintCenaIcon,
} from '../pills'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

const decode = (src: string) => decodeURIComponent(src.slice(src.indexOf(',') + 1))
const svg = (body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg>${body}</svg>`)}`
const MOVER = CENA_DRAWERS.find((drawer) => drawer.id === 'mover')?.colour ?? ''

/** Um workspace headless com (ou sem) a marca das pílulas, posta antes dos blocos nascerem. */
function workspaceWith(pills: boolean): Blockly.Workspace {
  const workspace = new Blockly.Workspace()
  if (pills) (workspace as unknown as { __szCenaPills: boolean }).__szCenaPills = true
  return workspace
}

function optionSources(block: Blockly.Block, name: string): string[] {
  const field = block.getField(name) as Blockly.FieldDropdown
  return field
    .getOptions(false)
    .map(([content]) => (content as Blockly.ImageProperties).src ?? String(content))
}

describe('pílulas brancas (L3, A1 e F9)', () => {
  test('a marca vale no workspace e no flyout dele', () => {
    expect(cenaPillsOn({ __szCenaPills: true })).toBe(true)
    expect(cenaPillsOn({ targetWorkspace: { __szCenaPills: true } })).toBe(true)
    expect(cenaPillsOn({})).toBe(false)
    expect(cenaPillsOn(null)).toBe(false)
  })

  test('a figura branca ganha a cor da gaveta; as outras cores ficam', () => {
    const src = svg('<path fill="#FFFFFF"/><path fill="#ffc02e"/>')
    const tinted = decode(tintCenaIcon(src, '#2f6fe0'))
    expect(tinted).toContain('fill="#2f6fe0"')
    expect(tinted).toContain('#ffc02e')
    expect(tinted.toLowerCase()).not.toContain('#ffffff')
    // Imagem que não é SVG embutido fica como está.
    expect(tintCenaIcon('pronta:gato', '#000000')).toBe('pronta:gato')
  })

  test('a quantidade é o número escuro com as marcas na cor da gaveta', () => {
    for (const count of [1, 2, 3, 4]) {
      const bars = decode(cenaCountIcon(count, '#2f6fe0', 'bar'))
      expect(bars).toContain(`>${count}</text>`)
      expect(bars).toContain(`fill="${CENA_PILL_INK}"`)
      expect(bars.match(/<rect /g)?.length).toBe(count)
      expect(bars).toContain('font-family="Arial,Helvetica,sans-serif"')
      const dots = decode(cenaCountIcon(count, '#e0701a', 'dot'))
      expect(dots.match(/<circle /g)?.length).toBe(count)
      const stars = decode(cenaCountIcon(count, '#15935a', 'star'))
      expect(stars.match(/<path /g)?.length).toBe(count)
    }
    // Zero estrelas: só o número.
    expect(decode(cenaCountIcon(0, '#15935a', 'star')).match(/<path /g)).toBeNull()
  })

  test('o Esperar mostra o cronômetro com a palavra; o menu, o tempo de verdade', () => {
    const wait = Object.entries(CENA_DOTS)
      .slice(0, 3)
      .map(([count, src]) => [{ src, width: 40, height: 40, alt: count }, count] as const)
    const look = cenaPillLook(wait, 'repetir', 'T')
    expect(look?.options.map(([image]) => decode(image.src))).toEqual([
      expect.stringContaining('>Pouco</text>'),
      expect.stringContaining('>Mais</text>'),
      expect.stringContaining('>Bastante</text>'),
    ])
    expect(decode(look?.menu.get('1')?.src ?? '')).toContain('>0,5 s</text>')
    expect(look?.menu.get('3')?.word).toBe('Bastante')
  })

  test('as opções trocam só a figura: os valores ficam iguais', () => {
    const dots = Object.entries(CENA_DOTS) as [string, string][]
    const options = dots.map(([count, src]) => [{ src, width: 48, height: 48, alt: count }, count])
    const pills = cenaPillOptions(options as never, MOVER)
    expect(pills?.map(([, value]) => value)).toEqual(dots.map(([count]) => count))
    expect(decode(pills?.[1]?.[0].src ?? '')).toContain('>2</text>')
    // Um campo de texto (sem figura) não vira pílula.
    expect(cenaPillOptions([['andar', 'a']], MOVER)).toBeNull()
  })

  test('com a marca, o bloco nasce com a pílula; sem ela, igual a sempre', () => {
    const plain = workspaceWith(false).newBlock('sz_cv_andar')
    const pill = workspaceWith(true).newBlock('sz_cv_andar')
    const before = optionSources(plain, 'SETA')
    const after = optionSources(pill, 'SETA')
    expect(after).toHaveLength(before.length)
    expect(after).not.toEqual(before)
    // A figura na pílula leva um tom mais escuro da gaveta (o azul puro some no branco).
    expect(after.every((src) => decode(src).includes('#1f57c4'))).toBe(true)
    // O valor salvo é o mesmo nos dois jeitos.
    expect(pill.getFieldValue('SETA')).toBe(plain.getFieldValue('SETA'))
  })

  test('o CSS da pílula e do menu só vale nos blocos da Cena Viva', () => {
    const css = cenaDrawerCss()
    const pill =
      css.split('\n').find((line) => line.includes('.blocklyFieldRect{fill:#ffffff')) ?? ''
    expect(pill).toContain('[class*="sz_cv_"]')
    expect(pill).toContain('[data-sz-faisca]')
    expect(pill).toContain('[data-sz-explorador]')
    expect(css).toContain('.blocklyDropDownDiv.sz-cv-menu')
    expect(css).toContain('.sz-cv-menu--cruz .blocklyMenu{display:grid')
  })
})

describe('a ordem do bloco: figura, palavra, pílulas (canvas de 15/12/2026)', () => {
  const kinds = (block: Blockly.Block) =>
    (block.inputList[0]?.fieldRow ?? []).map((field) =>
      field instanceof FieldCenaWord
        ? `palavra:${field.getValue()}`
        : field instanceof Blockly.FieldImage
          ? 'figura'
          : field instanceof Blockly.FieldLabel
            ? `texto:${field.getValue()}`
            : (field.name ?? '?'),
    )

  test('o chapéu põe a figura antes de quem faz; o Encostar ganha o "em"', () => {
    const ws = workspaceWith(true)
    expect(kinds(ws.newBlock('sz_frame_cv_comecar'))).toEqual(['figura', 'palavra:Começar', 'QUEM'])
    expect(kinds(ws.newBlock('sz_frame_cv_encostar'))).toEqual([
      'figura',
      'palavra:Encostar',
      'QUEM',
      'texto:em',
      'EM',
    ])
    expect(kinds(ws.newBlock('sz_cv_andar'))).toEqual(['figura', 'palavra:Andar', 'SETA', 'CASAS'])
    expect(kinds(ws.newBlock('sz_cv_desenho'))).toEqual([
      'figura',
      'palavra:Trocar\npose',
      'QUADRO',
    ])
  })

  test('quem faz continua com o elenco (o menu não é congelado nem tingido)', () => {
    const plain = workspaceWith(false).newBlock('sz_frame_cv_comecar')
    const pill = workspaceWith(true).newBlock('sz_frame_cv_comecar')
    expect(optionSources(pill, 'QUEM')).toEqual(optionSources(plain, 'QUEM'))
  })

  test('o que é salvo não muda com a pílula', () => {
    const plain = workspaceWith(false).newBlock('sz_frame_cv_encostar')
    const pill = workspaceWith(true).newBlock('sz_frame_cv_encostar')
    const saved = (block: Blockly.Block) => {
      const { id: _id, ...state } = Blockly.serialization.blocks.save(block) ?? {}
      return state
    }
    expect(saved(pill)).toEqual(saved(plain))
  })
})

describe('segurar um item do menu diz o nome (F9)', () => {
  function menu() {
    const content = document.createElement('div')
    content.innerHTML =
      '<div class="blocklyMenu"><div class="blocklyMenuItem"><img alt="direita" src="x.svg"></div><div class="blocklyMenuItem"><img alt="esquerda" src="y.svg"></div></div>'
    document.body.append(content)
    const chosen: string[] = []
    // O Blockly escolhe no soltar, pelo próprio menu.
    content.querySelector('.blocklyMenu')?.addEventListener('pointerup', (event) => {
      const img = (event.target as Element).closest('.blocklyMenuItem')?.querySelector('img')
      if (img) chosen.push(img.alt)
    })
    return { content, chosen, item: content.querySelectorAll('img')[0] as HTMLImageElement }
  }
  const press = (target: Element, type: string) => {
    const event = new Event(type, { bubbles: true }) as Event & Record<string, number>
    Object.assign(event, { clientX: 5, clientY: 5, button: 0, pointerId: 1 })
    target.dispatchEvent(event)
  }
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  test('segurar fala o nome da figura e não escolhe; o toque curto escolhe', async () => {
    const { content, chosen, item } = menu()
    const said: string[] = []
    const stop = holdMenuToHear(content, (text) => said.push(text))
    press(item, 'pointerdown')
    await wait(650)
    press(item, 'pointerup')
    expect(said).toEqual(['direita'])
    expect(chosen).toEqual([])
    press(item, 'pointerdown')
    press(item, 'pointerup')
    expect(chosen).toEqual(['direita'])
    expect(said.length).toBe(1)
    stop()
    content.remove()
  })

  test('mexer o dedo antes do tempo não fala', async () => {
    const { content, item } = menu()
    const said: string[] = []
    const stop = holdMenuToHear(content, (text) => said.push(text))
    press(item, 'pointerdown')
    const move = new Event('pointermove', { bubbles: true }) as Event & Record<string, number>
    Object.assign(move, { clientX: 40, clientY: 5 })
    item.dispatchEvent(move)
    await wait(650)
    expect(said).toEqual([])
    stop()
    content.remove()
  })
})
