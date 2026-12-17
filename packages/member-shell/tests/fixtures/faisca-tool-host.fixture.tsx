import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { AgeBand } from '@sistemazero/core/age-bands'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://kids.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { useFaiscaToolHost } = await import('../../src/components/creator/faisca-tool-host')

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

test('a galeria da Faísca e as outras faixas seguem com o menu', () => {
  const galeria = montar('faisca', false)
  expect(marcado()).toBe(false)
  galeria.desmontar()
  const explorador = montar('explorador', true)
  expect(marcado()).toBe(false)
  explorador.desmontar()
  const semFaixa = montar(null, true)
  expect(marcado()).toBe(false)
  semFaixa.desmontar()
})

test('o "Me ajuda" só existe na Faísca e leva à ajuda do Kids', () => {
  const faisca = montar('faisca', false)
  expect(faisca.vistos.at(-1)?.askHelp).toEqual({ href: '/como-fazer', label: 'Me ajuda' })
  const primeiro = faisca.vistos.at(-1)?.askHelp
  faisca.trocar('faisca', true)
  expect(faisca.vistos.at(-1)?.askHelp === primeiro).toBe(true)
  faisca.desmontar()
  const construtor = montar('construtor', true)
  expect(construtor.vistos.at(-1)?.askHelp).toBeNull()
  construtor.desmontar()
})
