import { expect, test } from 'bun:test'
import { INVENTOR_WORK_LIMITS } from '@sistemazero/core/creations/inventor-work'
import { inventorVoiceInput } from '../src/components/creator/inventor-host'
import { VoiceInputButton } from '../src/components/voice-input/voice-input-button'
import { createInventorPintaSketches } from '../src/lib/inventor-pinta-sketches'

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg=='

test('o "Falar" do Registro só existe com a fala ligada e um perfil', () => {
  expect(inventorVoiceInput(null, true, 'Pinta')).toBeUndefined()
  expect(inventorVoiceInput('perfil-1', false, 'Pinta')).toBeUndefined()
  const render = inventorVoiceInput('perfil-1', true, 'Pinta: registro do meu desenho')
  expect(render).toBeDefined()
  const recebidos: string[] = []
  const element = render?.({ rotulo: 'Falar o que vi', onTexto: (t) => recebidos.push(t) }) as {
    type: unknown
    props: Record<string, unknown>
  }
  // O botão de sempre, com a caixa vazia: cada fala chega sozinha à tela do pacote.
  expect(element.type).toBe(VoiceInputButton)
  expect(element.props).toMatchObject({
    viewerId: 'perfil-1',
    value: '',
    label: 'Falar o que vi',
    context: 'Pinta: registro do meu desenho',
    maxLength: INVENTOR_WORK_LIMITS.seenText,
  })
  ;(element.props.onChange as (texto: string) => void)('a nave ficou pequena')
  expect(recebidos).toEqual(['a nave ficou pequena'])
})

test('o esboço do Pinta lista só desenhos com imagem, no namespace do perfil', async () => {
  const pedidos: string[] = []
  const sketches = createInventorPintaSketches('perfil-1', {
    listGallery: async (namespace) => {
      pedidos.push(`list:${namespace}`)
      return [
        { id: 'a', name: 'nave', thumbDataUrl: PNG },
        { id: 'b', name: 'sem-imagem', thumbDataUrl: null },
      ]
    },
    exportAsset: async (id, namespace) => {
      pedidos.push(`export:${id}:${namespace}`)
      if (id === 'a') return { ok: true, asset: { dataUrl: PNG } }
      if (id === 'svg') return { ok: true, asset: { dataUrl: 'data:image/svg+xml,<svg/>' } }
      if (id === 'erro') throw new Error('falhou')
      return { ok: false }
    },
  })
  expect(await sketches.list()).toEqual([{ id: 'a', name: 'nave' }])
  expect(await sketches.png('a')).toBe(PNG)
  expect(await sketches.png('sumiu')).toBeNull()
  expect(await sketches.png('svg')).toBeNull()
  expect(await sketches.png('erro')).toBeNull()
  expect(pedidos).toEqual([
    'list:perfil-1',
    'export:a:perfil-1',
    'export:sumiu:perfil-1',
    'export:svg:perfil-1',
    'export:erro:perfil-1',
  ])
})

test('o desenho que a criança tirou da galeria do Pinta não aparece no Molda (19/12/2026)', async () => {
  const sketches = createInventorPintaSketches('perfil-1', {
    listGallery: async () => [
      { id: 'a', name: 'nave', thumbDataUrl: PNG },
      { id: 'c', name: 'gato', thumbDataUrl: PNG },
    ],
    hidden: async () => new Set(['c']),
  })
  expect(await sketches.list()).toEqual([{ id: 'a', name: 'nave' }])
})
