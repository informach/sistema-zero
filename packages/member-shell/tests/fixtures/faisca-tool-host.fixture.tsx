import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { AgeBand } from '@sistemazero/core/age-bands'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://kids.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { useFaiscaToolHost } = await import('../../src/components/creator/faisca-tool-host')
const { ARQUITETO_FORMATO, CONSTRUTOR_FORMATO, INVENTOR_FORMATO, VISIONARIO_FORMATO } =
  await import('@sistemazero/core/creations/named-versions')

type Visto = ReturnType<typeof useFaiscaToolHost>

function montar(band: AgeBand | null, editorOpen: boolean) {
  const vistos: Visto[] = []
  function Sonda(props: { band: AgeBand | null; editorOpen: boolean }) {
    vistos.push(useFaiscaToolHost(props.band, props.editorOpen))
    return null
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  act(() => root.render(<Sonda band={band} editorOpen={editorOpen} />))
  return {
    vistos,
    trocar: (proxima: AgeBand | null, aberto: boolean) =>
      act(() => root.render(<Sonda band={proxima} editorOpen={aberto} />)),
    desmontar: () => act(() => root.unmount()),
  }
}

const marcado = () => document.documentElement.hasAttribute('data-faisca-tela-cheia')

test('Faísca com o editor aberto tira o menu do Kids e devolve ao fechar', () => {
  const tela = montar('faisca', true)
  expect(marcado()).toBe(true)
  tela.trocar('faisca', false)
  expect(marcado()).toBe(false)
  tela.trocar('faisca', true)
  expect(marcado()).toBe(true)
  tela.desmontar()
  expect(marcado()).toBe(false)
})

test('o Explorador com o editor aberto também fica em tela cheia', () => {
  const tela = montar('explorador', true)
  expect(marcado()).toBe(true)
  tela.trocar('explorador', false)
  expect(marcado()).toBe(false)
  tela.desmontar()
  expect(marcado()).toBe(false)
})

test('o Construtor só tem tela cheia com o formato novo ligado (passo B)', () => {
  const antes = CONSTRUTOR_FORMATO.grava
  try {
    CONSTRUTOR_FORMATO.grava = true
    const ligado = montar('construtor', true)
    expect(marcado()).toBe(true)
    expect(ligado.vistos.at(-1)?.askHelp).toEqual({ href: '/como-fazer', label: 'Como fazer' })
    ligado.desmontar()
    CONSTRUTOR_FORMATO.grava = false
    const desligado = montar('construtor', true)
    expect(marcado()).toBe(false)
    expect(desligado.vistos.at(-1)?.askHelp).toBeNull()
    desligado.desmontar()
  } finally {
    CONSTRUTOR_FORMATO.grava = antes
  }
})

test('o Inventor só tem tela cheia e "Como fazer" com o formato dele ligado (passo B)', () => {
  const antes = INVENTOR_FORMATO.grava
  try {
    INVENTOR_FORMATO.grava = true
    const ligado = montar('inventor', true)
    expect(marcado()).toBe(true)
    expect(ligado.vistos.at(-1)?.inventor).toBe(true)
    expect(ligado.vistos.at(-1)?.askHelp).toEqual({ href: '/como-fazer', label: 'Como fazer' })
    ligado.trocar('inventor', false)
    expect(marcado()).toBe(false)
    ligado.desmontar()
    INVENTOR_FORMATO.grava = false
    const desligado = montar('inventor', true)
    expect(marcado()).toBe(false)
    expect(desligado.vistos.at(-1)?.inventor).toBe(false)
    expect(desligado.vistos.at(-1)?.askHelp).toBeNull()
    desligado.desmontar()
  } finally {
    INVENTOR_FORMATO.grava = antes
  }
})

test('o Arquiteto só tem tela cheia e "Como fazer" com o formato dele ligado (passo B)', () => {
  const antes = ARQUITETO_FORMATO.grava
  try {
    ARQUITETO_FORMATO.grava = true
    const ligado = montar('arquiteto', true)
    expect(marcado()).toBe(true)
    expect(ligado.vistos.at(-1)?.arquiteto).toBe(true)
    expect(ligado.vistos.at(-1)?.askHelp?.href).toBe('/como-fazer')
    ligado.trocar('arquiteto', false)
    expect(marcado()).toBe(false)
    ligado.desmontar()
    ARQUITETO_FORMATO.grava = false
    const desligado = montar('arquiteto', true)
    expect(marcado()).toBe(false)
    expect(desligado.vistos.at(-1)?.arquiteto).toBe(false)
    expect(desligado.vistos.at(-1)?.askHelp).toBeNull()
    desligado.desmontar()
  } finally {
    ARQUITETO_FORMATO.grava = antes
  }
})

test('o Visionário: tela cheia, "Como fazer" e "Pedir orientação à equipe" só com o formato dele', () => {
  const antes = VISIONARIO_FORMATO.grava
  try {
    VISIONARIO_FORMATO.grava = true
    const ligado = montar('visionario', true)
    expect(marcado()).toBe(true)
    expect(ligado.vistos.at(-1)?.visionario).toBe(true)
    expect(ligado.vistos.at(-1)?.askHelp?.href).toBe('/como-fazer')
    expect(ligado.vistos.at(-1)?.askGuidance).toEqual({
      href: '/recados',
      label: 'Pedir orientação à equipe',
    })
    const primeira = ligado.vistos.at(-1)?.askGuidance
    ligado.trocar('visionario', false)
    expect(marcado()).toBe(false)
    expect(ligado.vistos.at(-1)?.askGuidance === primeira).toBe(true)
    ligado.desmontar()
    VISIONARIO_FORMATO.grava = false
    const desligado = montar('visionario', true)
    expect(marcado()).toBe(false)
    expect(desligado.vistos.at(-1)?.visionario).toBe(false)
    expect(desligado.vistos.at(-1)?.askHelp).toBeNull()
    expect(desligado.vistos.at(-1)?.askGuidance).toBeNull()
    desligado.desmontar()
    // As outras faixas nunca pedem orientação pela barra.
    VISIONARIO_FORMATO.grava = true
    const arquiteto = montar('arquiteto', true)
    expect(arquiteto.vistos.at(-1)?.askGuidance).toBeNull()
    arquiteto.desmontar()
  } finally {
    VISIONARIO_FORMATO.grava = antes
  }
})

test('a galeria e as outras faixas seguem com o menu', () => {
  const galeria = montar('faisca', false)
  expect(marcado()).toBe(false)
  galeria.desmontar()
  const galeriaExplorador = montar('explorador', false)
  expect(marcado()).toBe(false)
  galeriaExplorador.desmontar()
  const realizador = montar('realizador', true)
  expect(marcado()).toBe(false)
  realizador.desmontar()
  const semFaixa = montar(null, true)
  expect(marcado()).toBe(false)
  semFaixa.desmontar()
})

test('o "Me ajuda" existe na Faísca e no Explorador e leva à ajuda do Kids', () => {
  const faisca = montar('faisca', false)
  expect(faisca.vistos.at(-1)?.askHelp).toEqual({ href: '/como-fazer', label: 'Me ajuda' })
  const primeiro = faisca.vistos.at(-1)?.askHelp
  faisca.trocar('faisca', true)
  expect(faisca.vistos.at(-1)?.askHelp === primeiro).toBe(true)
  faisca.desmontar()
  const explorador = montar('explorador', true)
  expect(explorador.vistos.at(-1)?.askHelp).toEqual({ href: '/como-fazer', label: 'Me ajuda' })
  explorador.desmontar()
  const realizador = montar('realizador', true)
  expect(realizador.vistos.at(-1)?.askHelp).toBeNull()
  realizador.desmontar()
})

test('a ajuda da Faísca fica sobre a criação e fecha sem tirar o editor', async () => {
  const { useFaiscaEditorHost } = await import('../../src/components/creator/faisca-editor-help')
  function Oficina({ tool, band }: { tool: 'pinta' | 'molda'; band: AgeBand }) {
    const { askHelp, helpDialog } = useFaiscaEditorHost(tool, band, true)
    const open = askHelp && 'onNavigate' in askHelp ? askHelp.onNavigate : null
    return (
      <>
        <button
          type="button"
          disabled={typeof open !== 'function'}
          onClick={() => {
            if (typeof open === 'function') open()
          }}
        >
          {askHelp?.label}
        </button>
        {helpDialog}
      </>
    )
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const dialog = () => container.querySelector('[role="dialog"]')
  try {
    for (const tool of ['pinta', 'molda'] as const) {
      act(() => root.render(<Oficina tool={tool} band="faisca" />))
      const button = container.querySelector('button')
      act(() => button?.click())
      expect(dialog()?.textContent).toContain(tool === 'pinta' ? 'Levar' : 'Subir')
      expect(dialog()?.querySelector('a')?.getAttribute('href')).toBe('/como-fazer')
      expect(dialog()?.querySelector('a')?.target).toBe('_blank')
      const back = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.startsWith('Voltar'),
      )
      act(() => back?.click())
      expect(dialog() === null).toBe(true)
      expect(container.querySelector('button') === button).toBe(true)
    }
    act(() => root.render(<Oficina tool="molda" band="explorador" />))
    expect(container.querySelector('button')?.disabled).toBe(true)
  } finally {
    act(() => root.unmount())
    container.remove()
  }
})
