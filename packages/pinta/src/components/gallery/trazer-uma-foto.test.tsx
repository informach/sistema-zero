/** A foto que vira desenho. O happy-dom não abre imagens: a leitura do arquivo é trocada aqui. */
import { afterAll, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import { sanitizePintaAsset } from '../../core/project'
import type { RGBAImage } from '../../import/quantize'
import { clearIdbMock } from '../../testing/idbMock'
import { converterFoto, desenhoDaFoto, fotoServe } from './foto-em-desenho'

function foto(lado: number, cor: (x: number) => readonly [number, number, number, number]) {
  const data = new Uint8ClampedArray(lado * lado * 4)
  for (let i = 0; i < lado * lado; i++) data.set(cor(i % lado), i * 4)
  return { data, width: lado, height: lado } satisfies RGBAImage
}
const vermelha = (lado = 16) => foto(lado, () => [255, 0, 0, 255])
const transparente = foto(16, () => [0, 0, 0, 0])
const quadrado = (lado: number) => ({ largura: lado, altura: lado })

describe('converter', () => {
  test('peças: as diferentes, com a colisão de cada uma e a paleta da foto', () => {
    const pecas = desenhoDaFoto(converterFoto(vermelha(), 'pecas', quadrado(16)), 'pecas', null)
    if (pecas.kind !== 'tileset') throw new Error('não virou peças')
    expect([pecas.tiles.length, pecas.solid.length, pecas.platform.length]).toEqual([1, 1, 1])
    expect(pecas.customPalette?.colors.filter(Boolean)).toEqual(['#ff0000'])
    expect(pecas.paletteId).toBe('custom')
  })

  test('uma foto menor que a peça vira uma peça com o resto transparente', () => {
    const { quadros } = converterFoto(vermelha(8), 'pecas', quadrado(16))
    expect(quadros).toHaveLength(1)
    expect(Array.from(quadros[0]?.data ?? []).includes(0)).toBe(true)
  })

  test('o personagem entra inteiro e o cenário enche a folha', () => {
    const personagem = desenhoDaFoto(
      converterFoto(vermelha(), 'personagem', { largura: 16, altura: 8 }),
      'heroi',
      'Livro da biblioteca',
    )
    if (personagem.kind !== 'pixel-sprite') throw new Error('não virou personagem')
    const quadro = personagem.animations[0]?.frames[0]?.[0]
    expect([quadro?.width, quadro?.height]).toEqual([16, 8])
    expect(Array.from(quadro?.data ?? []).includes(0)).toBe(true)
    expect(personagem.credits?.[0]?.text).toBe('Livro da biblioteca')

    const { quadros } = converterFoto(vermelha(), 'lugar', { largura: 32, altura: 24 })
    expect([quadros[0]?.width, quadros[0]?.height]).toEqual([32, 24])
    expect(Array.from(quadros[0]?.data ?? []).includes(0)).toBe(false)
  })

  test('uma foto sem nada à vista não vira peça e, no cenário, fica com a paleta de sempre', () => {
    expect(fotoServe(converterFoto(transparente, 'pecas', quadrado(16)))).toBe(false)
    const cenario = desenhoDaFoto(
      converterFoto(transparente, 'lugar', { largura: 32, altura: 24 }),
      'vazio',
      null,
    )
    expect('customPalette' in cenario).toBe(false)
  })

  test('duas cores voltam iguais depois de guardar', () => {
    const duas = foto(16, (x) => (x < 8 ? [255, 0, 0, 255] : [0, 0, 255, 255]))
    const convertida = converterFoto(duas, 'lugar', { largura: 32, altura: 24 })
    expect(convertida.pintadas).toBe(2)
    const lido = sanitizePintaAsset(structuredClone(desenhoDaFoto(convertida, 'duas', null)))
    expect(
      lido && 'customPalette' in lido ? lido.customPalette?.colors.filter(Boolean) : [],
    ).toEqual(convertida.cores.filter(Boolean))
  })
})

describe('na galeria', () => {
  const antes = INVENTOR_FORMATO.grava
  let PintaApp: typeof import('../PintaApp').PintaApp
  let createMemoryPersistence: typeof import('../../state/memoryPersistence').createMemoryPersistence
  let original: typeof import('../../import/decodeImage')
  beforeAll(async () => {
    original = { ...(await import('../../import/decodeImage')) }
    mock.module('../../import/decodeImage', () => ({
      ...original,
      decodeImageFile: async () => vermelha(),
    }))
    INVENTOR_FORMATO.grava = true
    ;({ PintaApp } = await import('../PintaApp'))
    ;({ createMemoryPersistence } = await import('../../state/memoryPersistence'))
  })
  afterAll(() => {
    INVENTOR_FORMATO.grava = antes
    mock.module('../../import/decodeImage', () => original)
  })
  beforeEach(clearIdbMock)

  const naJanela = async (nome: string | RegExp) =>
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: nome }))
  async function escolher(faixa: AgeBand) {
    const persistence = createMemoryPersistence()
    render(
      <PintaApp
        persistence={persistence}
        adapter={{ presentation: creatorPedagogicalPresentation('pinta', faixa) }}
      />,
    )
    await screen.findByRole('button', { name: COPY.gallery.importImage })
    fireEvent.change(document.querySelector('input[name="pinta-foto"]') as HTMLInputElement, {
      target: { files: [new File([new Uint8Array([137, 80])], 'foto.png')] },
    })
    return persistence
  }

  test('Inventor: conta de onde veio antes, e o crédito fica no desenho', async () => {
    const persistence = await escolher('inventor')
    await waitFor(() => expect(screen.queryByText(COPY.inventor.fotoTitulo) !== null).toBe(true))
    await naJanela(COPY.inventor.fotoSeguir)
    expect(screen.queryByText(COPY.importImage.title) === null).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Livro de bichos da biblioteca' },
    })
    await naJanela(COPY.inventor.fotoSeguir)
    await naJanela(new RegExp(`^${COPY.importImage.asBackground.title}`))
    await naJanela('Continuar')
    await naJanela('Continuar')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'bichos' } })
    await naJanela(COPY.importImage.create)
    await waitFor(async () => {
      const [criado] = await persistence.listAllAssets()
      expect(criado?.kind === 'pixel-background' ? criado.credits?.[0]?.text : null).toBe(
        'Livro de bichos da biblioteca',
      )
    })
    await screen.findByText(COPY.gallery.importDone)
  })

  test('Arquiteto: segue direto, e o tamanho escrito só vale quando cabe', async () => {
    const persistence = await escolher('arquiteto')
    await waitFor(() => expect(screen.queryByText(COPY.importImage.title) !== null).toBe(true))
    await naJanela(new RegExp(`^${COPY.importImage.asBackground.title}`))
    await naJanela('Continuar')
    await naJanela(new RegExp(`^${COPY.newAsset.customSize.card}`))
    const largura = screen.getByLabelText(COPY.newAsset.customSize.width) as HTMLInputElement
    expect(largura.value).toBe('240')
    fireEvent.change(largura, { target: { value: '4' } })
    const continuar = () => screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement
    expect(continuar().disabled).toBe(true)
    fireEvent.change(largura, { target: { value: '32' } })
    fireEvent.change(screen.getByLabelText(COPY.newAsset.customSize.height), {
      target: { value: '24' },
    })
    fireEvent.click(continuar())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'ceu' } })
    await naJanela(COPY.importImage.create)
    await waitFor(async () => {
      const [criado] = await persistence.listAllAssets()
      const cel = criado?.kind === 'pixel-background' ? criado.cels[0] : null
      expect([cel?.width, cel?.height]).toEqual([32, 24])
    })
  })
})
