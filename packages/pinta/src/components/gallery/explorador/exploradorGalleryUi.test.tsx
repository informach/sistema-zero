/**
 * A galeria "Meus desenhos" do Explorador (24/12/2026): o `PintaApp` inteiro com a apresentação do
 * Explorador e o armazenamento em memória. ⚠️ Dentro de `waitFor`, compare com `null`.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import { createPixelSpriteAsset, type PintaAsset } from '../../../core/project'
import type { PintaHostAdapter } from '../../../core/types'
import { galleryToPintaJson } from '../../../export/projectJson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import type { PintaPersistence } from '../../../state/persistence'
import { clearIdbMock } from '../../../testing/idbMock'
import { PintaApp } from '../../PintaApp'

beforeEach(clearIdbMock)

const presentation = creatorPedagogicalPresentation('pinta', 'explorador')
const clicar = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const desenho = (name: string, title?: string): PintaAsset => ({
  ...createPixelSpriteAsset({ name, frameSize: 32 }),
  ...(title ? { title } : {}),
})

async function galeria(
  assets: PintaAsset[],
  adapter: Partial<PintaHostAdapter> = {},
  persistence: PintaPersistence = createMemoryPersistence(assets),
) {
  render(<PintaApp persistence={persistence} adapter={{ presentation, ...adapter }} />)
  await waitFor(() => expect(screen.queryByRole('heading', { level: 1 }) !== null).toBe(true))
  await waitFor(() =>
    expect(document.querySelector('.xg-comecos, .xg-primeiros') !== null).toBe(true),
  )
  return persistence
}

async function criarPersonagem(nome?: string) {
  clicar(/^(?!Ouvir).*Um personagem/)
  await waitFor(() => expect(screen.queryByText('Como você quer desenhar?') !== null).toBe(true))
  clicar(/^(?!Ouvir).*Com formas/)
  const janela = await screen.findByRole('dialog')
  const campo = within(janela).getByLabelText('Ou do seu jeito') as HTMLInputElement
  if (nome !== undefined) fireEvent.change(campo, { target: { value: nome } })
  const envio = janela.querySelector('button[type="submit"]')
  if (!envio) throw new Error('sem o botão de criar')
  fireEvent.click(envio)
  return campo.value
}

describe('a galeria do Pinta no Explorador', () => {
  test('mostra o nome livre, o Continuar e nada de arquivo', async () => {
    await galeria([desenho('gato-heroi', 'Gato herói')])
    expect(screen.getByRole('button', { name: 'Continuar Gato herói' }) !== null).toBe(true)
    expect(screen.queryByText('gato-heroi') === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.gallery.downloadAll }) === null).toBe(true)
  })

  test('começa sem digitar; o nome livre vira o do arquivo sozinho', async () => {
    const persistence = await galeria([])
    await criarPersonagem('Gato herói')
    await waitFor(async () =>
      expect((await persistence.listAllAssets()).map(({ name }) => name)).toEqual(['gato-heroi']),
    )
    const [salvo] = await persistence.listAllAssets()
    expect(salvo && 'title' in salvo ? salvo.title : null).toBe('Gato herói')
  })

  test('um desenho recebido com o mesmo arquivo durante o salvamento não é substituído', async () => {
    const recebido = desenho('gato-heroi')
    const memoria = createMemoryPersistence<PintaAsset>([desenho('nave')]) as PintaPersistence
    const comecou = Promise.withResolvers<void>()
    const terminar = Promise.withResolvers<void>()
    await galeria(
      [],
      {
        guardianInbox: {
          list: async () => [
            {
              id: 'enviado',
              name: 'gato.pinta.json',
              file: new Blob([galleryToPintaJson([recebido])], { type: 'application/json' }),
            },
          ],
          ack: async () => {},
        },
      },
      {
        ...memoria,
        async persistAsset(asset) {
          if (asset.name === recebido.name) {
            comecou.resolve()
            await terminar.promise
          }
          await memoria.persistAsset(asset)
        },
      },
    )
    try {
      await comecou.promise
      await criarPersonagem('Gato herói')
    } finally {
      terminar.resolve()
    }
    await waitFor(async () =>
      expect((await memoria.listAllAssets()).map(({ name }) => name).sort()).toEqual([
        'gato-heroi',
        'gato-heroi-2',
        'nave',
      ]),
    )
  })

  test('mudar o nome troca o livre e o do arquivo; a cópia ganha o próximo número', async () => {
    const persistence = await galeria([desenho('gato-heroi', 'Gato herói')])
    clicar('Opções de Gato herói')
    clicar(/^Mudar o nome/)
    const janela = await screen.findByRole('dialog')
    fireEvent.change(within(janela).getByLabelText('Ou do seu jeito'), {
      target: { value: 'Dragão verde' },
    })
    fireEvent.click(janela.querySelector('button[type="submit"]') as HTMLButtonElement)
    await screen.findByRole('button', { name: 'Continuar Dragão verde' })
    clicar('Opções de Dragão verde')
    clicar(/^Fazer uma cópia/)
    await screen.findByRole('button', { name: 'Opções de Dragão verde 2' })
    expect((await persistence.listAllAssets()).map(({ name }) => name).sort()).toEqual([
      'dragao-verde',
      'dragao-verde-2',
    ])
  })

  test('a caixa mostra o que saiu e a própria criança traz de volta', async () => {
    const tirado = desenho('fantasminha', 'Fantasminha')
    const resolvidas: string[] = []
    let aberta = true
    await galeria([desenho('nave'), tirado], {
      drawingMarks: {
        list: async () => ({
          removed: aberta
            ? [{ id: 'm1', itemId: tirado.id, expiresAt: '2999-01-01T00:00:00.000Z' }]
            : [],
          renames: [],
        }),
        remove: async () => {},
        resolve: async (id, como) => {
          aberta = false
          resolvidas.push(`${id} ${como}`)
        },
      },
    } as Partial<PintaHostAdapter>)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Ver e trazer de volta' }) !== null).toBe(true),
    )
    expect(screen.queryByRole('button', { name: 'Opções de Fantasminha' }) === null).toBe(true)
    clicar('Ver e trazer de volta')
    clicar('Trazer de volta Fantasminha')
    await waitFor(() => expect(resolvidas).toEqual(['m1 restored']))
  })
})
