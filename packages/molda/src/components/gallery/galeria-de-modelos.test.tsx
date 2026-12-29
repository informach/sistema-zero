/** "Meus modelos" no `MoldaApp` inteiro, por faixa e no aparelho sem faixa (Família e Escola). */
import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { CONSTRUTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import type { MoldaAsset } from '../../core/model'
import { galleryToJsonText } from '../../export/projectJson'
import { zipGallery } from '../../export/zip'
import { createMemoryPersistence, type MemoryPersistence } from '../../state/memoryPersistence'
import {
  createMoldaPersistence,
  moldaDbNameFor,
  resetMoldaPersistenceForTests,
  setMoldaGenerationStoreFactory,
} from '../../state/persistence'
import { DOCUMENT_KEY_PREFIX } from '../../state/storageKeys'
import { makeModel, makeSky, makeTexture } from '../../testing/fixtures'
import { idbMockStore } from '../../testing/idbMock'
import { nativeDatabase } from '../../testing/nativeDatabase'
import type { MoldaHostAdapter } from '../appContext'
import { MoldaApp } from '../MoldaApp'

beforeEach(resetMoldaPersistenceForTests)

const botao = (name: string | RegExp) => screen.getByRole('button', { name })
const temBotao = (name: string | RegExp) => screen.queryByRole('button', { name }) !== null
const clicar = (name: string | RegExp) => fireEvent.click(botao(name))
const janela = () => screen.findByRole('dialog')
const naJanela = (dialogo: HTMLElement, name: string | RegExp) =>
  fireEvent.click(within(dialogo).getByRole('button', { name }))
const nomes = (persistence: MemoryPersistence) =>
  persistence
    .snapshot()
    .map(({ name }) => name)
    .sort()

async function galeria(
  assets: MoldaAsset[],
  { faixa, ...adapter }: MoldaHostAdapter & { faixa?: AgeBand } = {},
): Promise<MemoryPersistence> {
  const persistence = createMemoryPersistence(assets)
  render(
    <MoldaApp
      persistence={persistence}
      adapter={{
        ...(faixa ? { presentation: creatorPedagogicalPresentation('molda', faixa) } : {}),
        ...adapter,
      }}
    />,
  )
  await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
  const primeiro = assets[0]
  if (primeiro)
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: /^Abrir / }).length > 0).toBe(true),
    )
  return persistence
}

describe('começar', () => {
  test('sem faixa: o que criar, qual céu e o nome; abre a oficina e grava', async () => {
    const persistence = await galeria([])
    clicar(/^Criar novo/)
    const passos = await janela()
    fireEvent.click(within(passos).getByRole('button', { name: /^Céu/ }))
    naJanela(passos, 'Continuar')
    expect(within(await janela()).getByText('Passo 2 de 3') !== null).toBe(true)
    fireEvent.click(within(await janela()).getByRole('button', { name: /Noite/ }))
    naJanela(await janela(), 'Continuar')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Meu Céu' } })
    naJanela(nome, 'Fazer o céu')
    await screen.findByRole('heading', { level: 1, name: 'meu-ceu' })
    const [criado] = persistence.snapshot()
    expect(criado?.kind === 'sky' ? criado.params.preset : null).toBe('noite')
  })

  test('a grade inteira fica visível e o botão indica o tamanho da textura', async () => {
    await galeria([], { faixa: 'inventor' })
    clicar(/^Novo projeto/)
    fireEvent.click(within(await janela()).getByRole('button', { name: /^Textura/ }))
    naJanela(await janela(), 'Continuar')
    const tamanhos = within(await janela())
    const media = tamanhos.getByRole('button', { name: '32 × 32', pressed: true })
    expect(media.querySelector('.kz-ladrilho')).toBeNull()
    const grande = tamanhos.getByRole('button', { name: '64 × 64' })
    fireEvent.click(grande)
    expect(media.getAttribute('aria-pressed')).toBe('false')
    expect(grande.getAttribute('aria-pressed')).toBe('true')
  })

  test('nome que não vale não cria', async () => {
    const persistence = await galeria([])
    clicar(/^Criar novo/)
    fireEvent.click(within(await janela()).getByRole('button', { name: /^Textura/ }))
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), 'Continuar')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: '!!!' } })
    naJanela(nome, 'Começar a pintar')
    expect(within(nome).getByText(COPY.newAsset.nameInvalid) !== null).toBe(true)
    expect(persistence.snapshot()).toHaveLength(0)
  })

  test('sair no meio da gravação guarda o modelo sem abrir a oficina depois', async () => {
    const persistence = createMemoryPersistence()
    const gravar = persistence.save
    let soltar!: () => void
    const espera = new Promise<void>((resolve) => {
      soltar = resolve
    })
    persistence.save = async (asset) => {
      await espera
      await gravar(asset)
    }
    render(<MoldaApp persistence={persistence} />)
    await screen.findByRole('heading', { level: 1, name: COPY.gallery.title })
    clicar(/^Criar novo/)
    // A saída só aparece quando a espera demora: aqui a demora vem na hora.
    const esperar = globalThis.setTimeout
    globalThis.setTimeout = ((feito: () => void, ms = 0) =>
      esperar(feito, ms > 7000 ? 0 : ms)) as typeof setTimeout
    try {
      naJanela(await janela(), 'Continuar')
      fireEvent.click(await screen.findByRole('button', { name: /^Voltar/ }))
    } finally {
      globalThis.setTimeout = esperar
    }
    await act(async () => {
      soltar()
      await espera
    })
    await waitFor(() => expect(persistence.snapshot()).toHaveLength(1))
    expect(screen.queryByRole('heading', { level: 1, name: COPY.gallery.title }) !== null).toBe(
      true,
    )
  })

  test('um modelo pronto: o nome sugerido já vem livre e as oito peças chegam', async () => {
    const db = await nativeDatabase()
    setMoldaGenerationStoreFactory(() => db.store)
    // A galeria JÁ tem uma "nave": a sugestão vira "nave-2".
    const persistence = createMemoryPersistence([makeModel()])
    const gravar = persistence.save
    persistence.save = async (asset) => {
      await gravar(asset)
      await db.seed(`${DOCUMENT_KEY_PREFIX}${asset.id}`, { ...asset, formatVersion: 1 })
    }
    const tela = render(<MoldaApp persistence={persistence} />)
    try {
      await screen.findByRole('button', { name: 'Abrir nave' })
      fireEvent.click(screen.getAllByRole('button', { name: /^Criar novo/ })[0] as HTMLElement)
      fireEvent.click(within(await janela()).getByRole('button', { name: /^Modelos prontos/ }))
      naJanela(await janela(), 'Continuar')
      const prontos = await janela()
      const nave = COPY.templates.items.nave.title
      fireEvent.click(within(prontos).getByRole('button', { name: new RegExp(`^${nave}`) }))
      naJanela(prontos, 'Usar este')
      const nome = await janela()
      expect((within(nome).getByRole('textbox') as HTMLInputElement).value).toBe('nave-2')
      naJanela(nome, 'Começar a montar')
      await screen.findByRole('heading', { level: 1, name: 'nave-2' })
      const criado = persistence.snapshot().find((asset) => asset.name === 'nave-2')
      expect(criado?.kind === 'model' ? criado.parts.length : 0).toBe(8)
    } finally {
      tela.unmount()
      db.close()
      setMoldaGenerationStoreFactory(null)
    }
  })

  test('Explorador: do zero, com o nome do jeito que a criança escreve', async () => {
    const persistence = await galeria([makeModel()], { faixa: 'explorador' })
    clicar(/^Começar do zero/)
    naJanela(await janela(), 'Continuar')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Casa do gato' } })
    naJanela(nome, 'Começar a montar')
    await waitFor(() => expect(nomes(persistence)).toEqual(['casa-do-gato', 'nave']))
  })
})

describe('as criações da lista', () => {
  test('filtro, busca e a volta de quando nada aparece', async () => {
    await galeria([makeModel(), makeTexture(), makeSky()])
    const abrir = () => screen.queryAllByRole('button', { name: /^Abrir / })
    expect(abrir()).toHaveLength(3)
    fireEvent.click(screen.getByRole('tab', { name: 'Texturas' }))
    await waitFor(() => expect(abrir()).toHaveLength(1))
    expect(temBotao('Abrir grama')).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Todos' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'céu' } })
    await waitFor(() => expect(abrir()).toHaveLength(1))
    expect(temBotao('Abrir fim-de-tarde')).toBe(true)
  })

  test('mudar o nome, fazer uma cópia e tirar', async () => {
    const persistence = await galeria([makeTexture()])
    clicar('Mudar o nome de grama')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Terra' } })
    naJanela(nome, 'Guardar o nome')
    await screen.findByRole('button', { name: 'Abrir terra' })
    clicar('Fazer uma cópia de terra')
    await screen.findByRole('button', { name: 'Abrir terra-2' })
    // Sem a caixa de 30 dias (Família e Escola) tirar apaga de vez, com pergunta antes.
    clicar('Tirar daqui terra-2')
    naJanela(await janela(), 'Apagar')
    await waitFor(() => expect(nomes(persistence)).toEqual(['terra']))
  })

  test('o nome que não gravou: a galeria conta, e tentar de novo leva o nome já escrito', async () => {
    const persistence = await galeria([makeTexture()])
    const gravar = persistence.saveIfUnchanged
    persistence.saveIfUnchanged = async () => {
      throw new Error('disco indisponível')
    }
    clicar('Mudar o nome de grama')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Terra' } })
    naJanela(nome, 'Guardar o nome')
    await screen.findByText('O nome não mudou agora.')
    expect(nomes(persistence)).toEqual(['grama'])
    persistence.saveIfUnchanged = gravar
    clicar('Tentar de novo')
    await waitFor(() => expect(nomes(persistence)).toEqual(['terra']))
  })
})

describe('os arquivos', () => {
  const colocar = (arquivo: File) =>
    fireEvent.change(screen.getByLabelText(COPY.gallery.importJson), {
      target: { files: [arquivo] },
    })

  test('o pacote do "Baixar tudo" e o arquivo de um modelo só voltam para a lista', async () => {
    const persistence = await galeria([])
    const zip = await zipGallery([makeTexture(), makeSky()], {
      yieldBetween: null,
      skySize: { width: 16, height: 8 },
    })
    colocar(new File([zip.slice().buffer as ArrayBuffer], 'molda.zip', { type: 'application/zip' }))
    await waitFor(() => expect(nomes(persistence)).toEqual(['fim-de-tarde', 'grama']))
    colocar(new File([galleryToJsonText([makeModel()])], 'galeria.molda.json'))
    await waitFor(() => expect(nomes(persistence)).toEqual(['fim-de-tarde', 'grama', 'nave']))
  })

  test('um arquivo de outro lugar: a janela diz o que fazer, e nada muda', async () => {
    const persistence = await galeria([makeModel()])
    colocar(new File(['isto não é um projeto'], 'lista.json'))
    const recusa = await janela()
    expect(within(recusa).getByRole('heading').textContent).toBe('Este arquivo não é do Molda')
    expect(within(recusa).queryByRole('button', { name: 'Escolher outro' }) !== null).toBe(true)
    expect(nomes(persistence)).toEqual(['nave'])
  })

  test('a lista que não abriu ainda deixa trazer um arquivo', async () => {
    const persistence = createMemoryPersistence([makeModel()])
    const fora = async () => {
      throw new Error('indexeddb fora')
    }
    render(<MoldaApp persistence={{ ...persistence, listSummaries: fora, loadAll: fora }} />)
    await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(temBotao(COPY.gallery.importJson)).toBe(true)
  })
})

describe('o que cada faixa tem', () => {
  const formato = CONSTRUTOR_FORMATO.grava
  for (const [faixa, trazer, baixar] of [
    ['faisca', false, false],
    ['explorador', false, false],
    ['construtor', false, true],
    ['inventor', true, true],
    ['arquiteto', true, true],
    ['visionario', true, true],
    ['realizador', true, true],
  ] as const)
    test(`${faixa}: ${trazer ? 'traz' : 'não traz'} arquivo e ${baixar ? 'baixa' : 'não baixa'} tudo`, async () => {
      CONSTRUTOR_FORMATO.grava = true
      try {
        await galeria([makeModel()], { faixa })
        expect(temBotao(COPY.gallery.importJson)).toBe(trazer)
        expect(temBotao(COPY.gallery.downloadAll)).toBe(baixar)
      } finally {
        CONSTRUTOR_FORMATO.grava = formato
      }
    })

  test('até o Explorador o nome aparece como se fala; depois, como está no bloco', async () => {
    await galeria([{ ...makeModel(), name: 'casa-da-praia' }], { faixa: 'explorador' })
    expect(temBotao('Abrir Casa da praia')).toBe(true)
    expect(temBotao(/^Começar do zero/)).toBe(true)
    expect(temBotao(/^Mudar um pronto/)).toBe(true)
  })

  test('Faísca: os dois começos dela', async () => {
    await galeria([makeModel()], { faixa: 'faisca' })
    expect(temBotao(/^Montar/)).toBe(true)
    expect(temBotao(/^Começar de um modelo/)).toBe(true)
  })

  test('Cenários e o Estúdio só quando a casa oferece', async () => {
    let cenarios = 0
    let estudio = 0
    const casa = { onOpenCenarios: () => cenarios++, onOpenStudio: () => estudio++ }
    await galeria([makeModel()], { faixa: 'arquiteto', ...casa })
    expect(temBotao(COPY.gallery.openStudio)).toBe(false)
    clicar(COPY.gallery.openCenarios)
    expect(cenarios).toBe(1)
  })

  test('com o Estúdio liberado o atalho aparece', async () => {
    let estudio = 0
    await galeria([], { studioOwned: true, onOpenStudio: () => estudio++ })
    clicar(COPY.gallery.openStudio)
    expect(estudio).toBe(1)
  })
})

describe('o que chega de fora', () => {
  const envio = (id: string, conteudo: string) => ({
    id,
    name: `${id}.molda.json`,
    file: new Blob([conteudo], { type: 'application/json' }),
  })

  for (const faixa of ['faisca', 'construtor'] as const)
    test(`${faixa}: o envio do responsável entra, é confirmado e avisa uma vez`, async () => {
      const confirmados: string[] = []
      const persistence = await galeria([], {
        faixa,
        guardianInbox: {
          list: async () => [
            envio('bom', galleryToJsonText([makeModel()])),
            envio('torto', '{ isto não é json'),
          ],
          ack: async (id) => {
            confirmados.push(id)
          },
        },
      })
      await waitFor(() => expect(nomes(persistence)).toEqual(['nave']))
      const aviso =
        faixa === 'faisca'
          ? 'Chegou um modelo que um adulto mandou para você.'
          : 'Chegou uma criação do seu responsável.'
      await screen.findByText(aviso)
      expect(screen.getAllByText(aviso)).toHaveLength(1)
      // O arquivo torto fica para a próxima vez.
      expect(confirmados).toEqual(['bom'])
      expect(temBotao('Ver')).toBe(true)
    })

  test('uma criação que este aparelho não abre continua à vista, com a cópia para baixar', async () => {
    const original = { ...makeModel(), formatVersion: 2, animations: [{ name: 'andar' }] }
    const disco = idbMockStore(moldaDbNameFor('nao-abriu'))
    disco.set('molda:asset:model-1', original)
    const persistence = createMoldaPersistence({ namespace: 'nao-abriu' })
    const baixados: Blob[] = []
    const antes = URL.createObjectURL
    URL.createObjectURL = (blob) => {
      baixados.push(blob as Blob)
      return 'blob:copia'
    }
    const clique = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      render(<MoldaApp persistence={persistence} adapter={{ initialAssetId: 'model-1' }} />)
      const lista = await screen.findByRole('region', { name: COPY.gallery.recoveryTitle })
      expect(within(lista).queryByText(COPY.gallery.recoveryNewer) !== null).toBe(true)
      // Ela existe: nem "não está mais aqui", nem o recado de galeria vazia.
      expect(screen.queryByText(/não está mais aqui/) === null).toBe(true)
      expect(screen.queryByRole('region', { name: /primeir/i }) === null).toBe(true)
      fireEvent.click(
        within(lista).getByRole('button', { name: COPY.gallery.recoveryDownloadAria('nave') }),
      )
      await waitFor(() => expect(baixados).toHaveLength(1))
      expect(JSON.parse(await (baixados[0] as Blob).text())).toMatchObject({
        id: 'model-1',
        formatVersion: 2,
        animations: [{ name: 'andar' }],
      })
      expect(disco.get('molda:asset:model-1')).toEqual(original)
    } finally {
      clique.mockRestore()
      URL.createObjectURL = antes
      persistence.dispose?.()
    }
  })
})
