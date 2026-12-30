/** "Meus desenhos" no `PintaApp` inteiro, por faixa e no aparelho sem faixa (Família e Escola). */
import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createTilemapAsset,
  createTilesetAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
} from '../../core/project'
import type { PintaHostAdapter, PintaHostChrome, PintaRecoveryHelpReport } from '../../core/types'
import * as entrega from '../../export/download'
import { galleryToPintaJson } from '../../export/projectJson'
import { zipGallery } from '../../export/zip'
import { createMemoryPersistence } from '../../state/memoryPersistence'
import type { PintaPersistence, PintaPersistenceEvent } from '../../state/persistence'
import { clearIdbMock } from '../../testing/idbMock'
import { PintaHostChromeProvider } from '../hostChrome'
import { PintaApp } from '../PintaApp'

beforeEach(() => {
  clearIdbMock()
  localStorage.clear()
  sessionStorage.clear()
})

const botao = (name: string | RegExp) => screen.getByRole('button', { name })
const temBotao = (name: string | RegExp) => screen.queryByRole('button', { name }) !== null
const clicar = (name: string | RegExp) => fireEvent.click(botao(name))
const janela = () => screen.findByRole('dialog')
const naJanela = (dialogo: HTMLElement, name: string | RegExp) =>
  fireEvent.click(within(dialogo).getByRole('button', { name }))
const abrir = () => screen.queryAllByRole('button', { name: /^Abrir / })
const nomes = async (persistence: PintaPersistence) =>
  (await persistence.listAllAssets()).map(({ name }) => name).sort()

type Opcoes = Partial<PintaHostAdapter> & {
  faixa?: AgeBand
  persistence?: PintaPersistence
  chrome?: PintaHostChrome
}
async function galeria(
  assets: PintaAsset[],
  {
    faixa,
    chrome,
    persistence = createMemoryPersistence(assets) as PintaPersistence,
    ...adapter
  }: Opcoes = {},
): Promise<PintaPersistence> {
  render(
    <PintaHostChromeProvider value={chrome ?? null}>
      <PintaApp
        persistence={persistence}
        adapter={{
          ...(faixa ? { presentation: creatorPedagogicalPresentation('pinta', faixa) } : {}),
          ...adapter,
        }}
      />
    </PintaHostChromeProvider>,
  )
  await screen.findByRole('heading', { level: 1 })
  if (assets.length && !(faixa === 'explorador' && adapter.initialIntent))
    await waitFor(() => expect(abrir().length > 0).toBe(true))
  return persistence
}
/** Fora da galeria: o editor abriu. */
const saiuDaGaleria = () =>
  waitFor(() =>
    expect(document.querySelector('.kz-galeria') === null && !screen.queryByRole('dialog')).toBe(
      true,
    ),
  )

const pixel = (name: string, title?: string): PintaAsset => ({
  ...createPixelSpriteAsset({ name, frameSize: 8 }),
  ...(title ? { title } : {}),
})
const vetor = (name: string) => createVectorSpriteAsset({ name, frameSize: 64 })
const cenario = (name: string) => createVectorBackgroundAsset({ name, width: 480, height: 360 })
function faseComPecas() {
  const pecas = createTilesetAsset({ name: 'pecas', tileSize: 8 })
  return [pecas, createTilemapAsset({ name: 'fase', tilesetId: pecas.id, cols: 2, rows: 2 })]
}
const arquivo = (assets: PintaAsset[]) =>
  new Blob([galleryToPintaJson(assets)], { type: 'application/json' })

describe('começar', () => {
  test('sem faixa: o jeito, o que é, o tamanho e o nome; abre o editor e grava', async () => {
    const persistence = await galeria([])
    clicar(/^Criar novo/)
    naJanela(await janela(), new RegExp(`^${COPY.styles.vector.title}`))
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), /^Cenário de fundo/)
    naJanela(await janela(), 'Continuar')
    expect(within(await janela()).getByText('Passo 3 de 4') !== null).toBe(true)
    naJanela(await janela(), /^Pequeno/)
    naJanela(await janela(), 'Continuar')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Meu Céu' } })
    naJanela(nome, COPY.newAsset.createButton)
    await saiuDaGaleria()
    const [criado] = await persistence.listAllAssets()
    expect(criado?.name).toBe('meu-ceu')
    expect(criado?.kind).toBe('vector-background')
  })

  test('o tamanho escrito só segue quando cabe; o mapa espera um conjunto de peças', async () => {
    const persistence = await galeria([])
    clicar(/^Criar novo/)
    naJanela(await janela(), new RegExp(`^${COPY.styles.pixel.title}`))
    naJanela(await janela(), 'Continuar')
    expect(
      (within(await janela()).getByRole('button', { name: /^Mapa/ }) as HTMLButtonElement).disabled,
    ).toBe(true)
    naJanela(await janela(), 'Continuar')
    const tamanho = await janela()
    naJanela(tamanho, new RegExp(`^${COPY.newAsset.customSize.card}`))
    const largura = within(tamanho).getByLabelText(COPY.newAsset.customSize.width)
    const altura = within(tamanho).getByLabelText(COPY.newAsset.customSize.height)
    const continuar = within(tamanho).getByRole('button', {
      name: 'Continuar',
    }) as HTMLButtonElement
    fireEvent.change(largura, { target: { value: '2' } })
    expect(continuar.disabled).toBe(true)
    fireEvent.change(largura, { target: { value: '24' } })
    fireEvent.change(altura, { target: { value: '40' } })
    fireEvent.click(continuar)
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: '!!!' } })
    naJanela(nome, COPY.newAsset.createButton)
    expect(within(nome).getByText(COPY.newAsset.nameInvalid) !== null).toBe(true)
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'torre' } })
    naJanela(nome, COPY.newAsset.createButton)
    await saiuDaGaleria()
    const [torre] = await persistence.listAllAssets()
    const quadro = torre?.kind === 'pixel-sprite' ? torre.animations[0]?.frames[0]?.[0] : null
    expect([quadro?.width, quadro?.height]).toEqual([24, 40])
  })

  test('um pronto: o nome sugerido já vem livre', async () => {
    const persistence = await galeria([pixel('heroi')])
    fireEvent.click(screen.getAllByRole('button', { name: /^Criar novo/ })[0] as HTMLElement)
    naJanela(await janela(), new RegExp(`^${COPY.templates.styleCard.title}`))
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), new RegExp(`^${COPY.templates.items.heroi.title}`))
    naJanela(await janela(), 'Usar este')
    const nome = await janela()
    expect((within(nome).getByRole('textbox') as HTMLInputElement).value).toBe('heroi-2')
    naJanela(nome, COPY.newAsset.createButton)
    await saiuDaGaleria()
    expect(await nomes(persistence)).toEqual(['heroi', 'heroi-2'])
  })

  test('Explorador: com formas não pergunta o tamanho, e o nome é livre', async () => {
    const persistence = await galeria([], { faixa: 'explorador' })
    clicar(/^Um personagem/)
    naJanela(await janela(), 'Continuar')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Gato herói' } })
    naJanela(nome, COPY.newAsset.createButton)
    await saiuDaGaleria()
    const [salvo] = await persistence.listAllAssets()
    expect(salvo?.name).toBe('gato-heroi')
    expect(salvo && 'title' in salvo ? salvo.title : null).toBe('Gato herói')
  })

  test('Explorador: a medida dele anda de pouco em pouco', async () => {
    const persistence = await galeria([], { faixa: 'explorador' })
    clicar(/^Um personagem/)
    naJanela(await janela(), /^Com quadradinhos/)
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), /Você escolhe a largura e a altura/)
    const medida = await janela()
    const quanto = () => Number(within(medida).getByLabelText('Largura').textContent)
    const antes = quanto()
    naJanela(medida, 'Aumentar Largura')
    const depois = quanto()
    expect(depois > antes).toBe(true)
    naJanela(medida, 'Usar este tamanho')
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), COPY.newAsset.createButton)
    await saiuDaGaleria()
    const [criado] = await persistence.listAllAssets()
    expect(criado?.kind === 'pixel-sprite' ? [criado.frameWidth, criado.frameHeight] : []).toEqual([
      depois,
      antes,
    ])
  })

  test('Explorador: os prontos que aparecem são os do papel escolhido', async () => {
    await galeria([], { faixa: 'explorador' })
    clicar(/^Um lugar/)
    naJanela(await janela(), /^Mudar um pronto/)
    naJanela(await janela(), 'Continuar')
    const prontos = await janela()
    expect(within(prontos).queryByRole('button', { name: /^Gato/ }) === null).toBe(true)
    expect(
      within(prontos).getByRole('button', {
        name: new RegExp(`^${COPY.templates.items['ceu-com-sol'].title}`),
      }) !== null,
    ).toBe(true)
  })

  test('Faísca: desenhar um cenário nasce com nome; o modelo vem com os dois desenhos', async () => {
    const persistence = await galeria([], { faixa: 'faisca' })
    clicar(/^Desenhar/)
    naJanela(await janela(), /^Cenário/)
    naJanela(await janela(), 'Começar')
    await saiuDaGaleria()
    expect(await nomes(persistence)).toEqual(['meu-cenario'])
    cleanup()

    const outra = await galeria([], { faixa: 'faisca' })
    clicar(/^Começar de um modelo/)
    naJanela(await janela(), /^Gato/)
    naJanela(await janela(), 'Começar')
    await saiuDaGaleria()
    const [gato] = await outra.listAllAssets()
    expect(gato?.name).toBe('gato')
    expect(gato?.kind === 'vector-sprite' && gato.animations[0]?.frames.length === 2).toBe(true)
  })

  test('sem espaço para gravar: a janela diz, e nada se perde', async () => {
    const persistence = createMemoryPersistence() as PintaPersistence
    persistence.persistAsset = async () => {
      throw new Error('sem rede')
    }
    await galeria([], { faixa: 'faisca', persistence })
    clicar(/^Desenhar/)
    naJanela(await janela(), 'Começar')
    await waitFor(() => expect(temBotao('Tentar de novo')).toBe(true))
  })
})

describe('o desenho para o jogo', () => {
  const pedido = (artKind?: 'sprite' | 'tilemap', style?: 'vector' | 'pixel') => ({
    initialIntent: {
      projectRef: { id: 'jogo-1', name: 'O gato na praia', palette: [] },
      ...(artKind ? { artKind } : {}),
      ...(style ? { style } : {}),
    },
  })

  test('Construtor em diante: o papel já vem escolhido e o desenho nasce ligado ao jogo', async () => {
    const persistence = await galeria([], { faixa: 'construtor', ...pedido('sprite', 'vector') })
    const passo = await janela()
    expect(within(passo).getByText('Desenho para o jogo: O gato na praia') !== null).toBe(true)
    expect(within(passo).getByText('Passo 1 de 3') !== null).toBe(true)
    naJanela(passo, 'Continuar')
    naJanela(await janela(), 'Continuar')
    naJanela(await janela(), COPY.newAsset.createButton)
    await saiuDaGaleria()
    const [heroi] = await persistence.listAllAssets()
    expect(heroi?.name).toBe('heroi')
    expect(heroi?.projectRef?.id).toBe('jogo-1')
  })

  test('Explorador: a tela do pedido, com os que já servem e a volta para os desenhos', async () => {
    const enviados: string[] = []
    await galeria([{ ...vetor('dragao'), title: 'Dragão' }, cenario('praia')], {
      faixa: 'explorador',
      studioOwned: true,
      sendToStudio: async (asset) => {
        enviados.push(asset.name)
        return { ok: true }
      },
      ...pedido('sprite'),
    })
    await waitFor(() => expect(screen.queryByText('O gato na praia') !== null).toBe(true))
    clicar(/^Usar um que já fiz/)
    expect(temBotao('Usar Praia')).toBe(false)
    clicar('Usar Dragão')
    await waitFor(() => expect(enviados).toEqual(['dragao']))
    naJanela(await janela(), 'Ficar no Pinta')
    clicar('Voltar para Quem vai entrar no jogo?')
    clicar('Voltar para Meus desenhos')
    await waitFor(() => expect(temBotao(/^Um personagem/)).toBe(true))
  })

  test('Explorador: a fase sem peças manda fazer as peças antes', async () => {
    render(
      <PintaApp
        persistence={createMemoryPersistence()}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', 'explorador'),
          ...pedido('tilemap'),
        }}
      />,
    )
    await waitFor(() => expect(temBotao(/^Desenhar um novo/)).toBe(true))
    clicar(/^Desenhar um novo/)
    naJanela(await janela(), 'Fazer as peças')
    expect(within(await janela()).getByText(COPY.newAsset.styleTitle) !== null).toBe(true)
  })
})

describe('os desenhos da lista', () => {
  test('o estilo, o tipo e a busca por nome, tipo ou jogo se combinam', async () => {
    const nave = {
      ...pixel('nave'),
      projectRef: { id: 'j', name: 'Corrida espacial', palette: [] },
    } as PintaAsset
    await galeria([nave, vetor('lua'), cenario('ceu')])
    expect(abrir()).toHaveLength(3)
    // A seção do jogo e a dos avulsos.
    expect(screen.queryByText('Do jogo “Corrida espacial”') !== null).toBe(true)
    expect(screen.queryByText(COPY.gallery.looseSection) !== null).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: COPY.styles.vector.title }))
    await waitFor(() => expect(abrir()).toHaveLength(2))
    fireEvent.click(screen.getByRole('tab', { name: 'Personagem' }))
    await waitFor(() => expect(abrir()).toHaveLength(1))
    expect(temBotao('Abrir lua')).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Todos os estilos' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Todos' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'corrida' } })
    await waitFor(() => expect(abrir()).toHaveLength(1))
    expect(temBotao('Abrir nave')).toBe(true)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'cenário' } })
    await waitFor(() => expect(temBotao('Abrir ceu')).toBe(true))
  })

  test('mudar o nome, fazer uma cópia e tirar', async () => {
    const persistence = await galeria([pixel('nave')])
    clicar('Mudar o nome de nave')
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Foguete' } })
    naJanela(nome, 'Guardar')
    await screen.findByRole('button', { name: 'Abrir foguete' })
    clicar('Fazer uma cópia de foguete')
    await screen.findByRole('button', { name: 'Abrir foguete-2' })
    // Sem a caixa de 30 dias (Família e Escola) tirar apaga de vez, com pergunta antes.
    clicar('Tirar daqui foguete-2')
    naJanela(await janela(), 'Apagar')
    await waitFor(async () => expect(await nomes(persistence)).toEqual(['foguete']))
  })

  test('Explorador: o nome novo troca o livre e o do arquivo; a cópia ganha o próximo número', async () => {
    const persistence = await galeria([pixel('gato-heroi', 'Gato herói')], { faixa: 'explorador' })
    clicar('Mais opções de Gato herói')
    naJanela(await janela(), /^Mudar o nome/)
    const nome = await janela()
    fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Dragão verde' } })
    naJanela(nome, 'Guardar o nome')
    fireEvent.click(await screen.findByRole('button', { name: 'Mais opções de Dragão verde' }))
    naJanela(await janela(), /^Fazer uma cópia/)
    await screen.findByRole('button', { name: 'Mais opções de Dragão verde 2' })
    expect(await nomes(persistence)).toEqual(['dragao-verde', 'dragao-verde-2'])
  })

  test('as peças que um mapa usa não saem: a janela mostra o mapa', async () => {
    const persistence = await galeria(faseComPecas())
    clicar('Tirar daqui pecas')
    const presa = await janela()
    expect(within(presa).getByText(COPY.gallery.removeTilesetTitle) !== null).toBe(true)
    expect(within(presa).getByText('fase') !== null).toBe(true)
    naJanela(presa, 'Entendi')
    expect(await nomes(persistence)).toEqual(['fase', 'pecas'])
    cleanup()

    await galeria(faseComPecas(), { faixa: 'explorador' })
    clicar('Mais opções de Peças')
    naJanela(await janela(), /^Tirar daqui/)
    expect(within(await janela()).getByText('Este desenho está numa fase sua') !== null).toBe(true)
  })

  test('até o Explorador nada de arquivo; o Construtor baixa e não traz; o Inventor traz', async () => {
    const trazer = ['Trazer foto', 'Trazer um arquivo', 'Trazer mapa']
    for (const [faixa, baixa, traz] of [
      ['faisca', false, false],
      ['explorador', false, false],
      ['construtor', true, false],
      ['inventor', true, true],
      ['realizador', true, true],
    ] as const) {
      await galeria([pixel('nave')], { faixa })
      expect([faixa, temBotao('Baixar tudo'), temBotao('Selecionar')]).toEqual([
        faixa,
        baixa,
        baixa,
      ])
      for (const nome of trazer) expect([faixa, nome, temBotao(nome)]).toEqual([faixa, nome, traz])
      cleanup()
    }
  })

  test('muitos desenhos: a busca acha um que ainda não tinha aparecido', async () => {
    await galeria(Array.from({ length: 80 }, (_, i) => pixel(`bicho-${i}`)))
    expect(abrir()).toHaveLength(60)
    clicar('Ver mais')
    expect(abrir()).toHaveLength(80)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'bicho-3' } })
    await waitFor(() => expect(temBotao('Abrir bicho-3')).toBe(true))
  })
})

describe('arquivos', () => {
  const trazer = (file: File) =>
    fireEvent.change(document.querySelector('input[name="pinta-backup"]') as HTMLInputElement, {
      target: { files: [file] },
    })

  test('os escolhidos saem num pacote que volta, com as peças do mapa', async () => {
    const baixados: Array<[Blob, string]> = []
    const espiao = spyOn(entrega, 'triggerDownload').mockImplementation((blob, nome) => {
      baixados.push([blob, nome])
    })
    try {
      await galeria([pixel('heroi'), ...faseComPecas()])
      clicar('Selecionar')
      clicar(/fase/)
      clicar(/^Baixar/)
      await waitFor(() => expect(baixados.map(([, nome]) => nome)).toEqual(['pack-pinta.zip']))
      await screen.findByText(new RegExp(COPY.gallery.selectionTilesetIncluded))
      cleanup()

      const outra = await galeria([])
      const bytes = await (baixados[0]?.[0] as Blob).arrayBuffer()
      trazer(new File([bytes], 'pack-pinta.zip'))
      await waitFor(async () => expect(await nomes(outra)).toEqual(['fase', 'pecas']))
      await screen.findByText(COPY.gallery.restoredMapBundle)
    } finally {
      espiao.mockRestore()
    }
  })

  test('tudo de uma vez também volta', async () => {
    const outra = await galeria([])
    const bytes = await zipGallery([pixel('nave'), vetor('lua')])
    trazer(new File([bytes.slice().buffer as ArrayBuffer], 'meus.zip'))
    await waitFor(async () => expect(await nomes(outra)).toEqual(['lua', 'nave']))
  })

  test('um arquivo de outro lugar: a janela diz o que fazer, e nada muda', async () => {
    const persistence = await galeria([pixel('nave')])
    trazer(new File(['{}'], 'lista.json', { type: 'application/json' }))
    expect(within(await janela()).getByText('Este arquivo não é do Pinta') !== null).toBe(true)
    expect(await nomes(persistence)).toEqual(['nave'])
  })
})

describe('o que chega de fora', () => {
  const caixa = (itens: { id: string; assets: PintaAsset[] }[], confirmados: string[]) => ({
    guardianInbox: {
      list: async () =>
        itens.map(({ id, assets }) => ({ id, name: `${id}.pinta.json`, file: arquivo(assets) })),
      ack: async (id: string) => {
        confirmados.push(id)
      },
    },
  })

  test('o desenho que o adulto mandou entra, é confirmado e abre pelo "Ver"', async () => {
    const confirmados: string[] = []
    await galeria([], {
      faixa: 'faisca',
      ...caixa([{ id: 'drop-1', assets: [cenario('casa-do-vovo')] }], confirmados),
    })
    await waitFor(() =>
      expect(screen.queryByText('Chegou um desenho que um adulto mandou para você.') !== null).toBe(
        true,
      ),
    )
    expect(confirmados).toEqual(['drop-1'])
    clicar('Ver')
    await saiuDaGaleria()
  })

  test('um arquivo que não abre não é confirmado, e os outros entram', async () => {
    const aviso = spyOn(console, 'warn').mockImplementation(() => {})
    const confirmados: string[] = []
    try {
      const persistence = await galeria([], {
        ...caixa(
          [
            { id: 'ruim', assets: [] },
            { id: 'bom', assets: [pixel('nave')] },
          ],
          confirmados,
        ),
      })
      await waitFor(() => expect(confirmados).toEqual(['bom']))
      expect(await nomes(persistence)).toEqual(['nave'])
      expect(aviso).toHaveBeenCalled()
    } finally {
      aviso.mockRestore()
    }
  })

  test('um desenho recebido durante o salvamento não é trocado pelo novo de mesmo nome', async () => {
    const recebido = pixel('gato-heroi')
    const memoria = createMemoryPersistence([pixel('nave')]) as PintaPersistence
    const comecou = Promise.withResolvers<void>()
    const terminar = Promise.withResolvers<void>()
    await galeria([], {
      faixa: 'explorador',
      ...caixa([{ id: 'enviado', assets: [recebido] }], []),
      persistence: {
        ...memoria,
        async persistAsset(asset) {
          if (asset.name === recebido.name) {
            comecou.resolve()
            await terminar.promise
          }
          await memoria.persistAsset(asset)
        },
      },
    })
    try {
      await comecou.promise
      clicar(/^Um personagem/)
      naJanela(await janela(), 'Continuar')
      const nome = await janela()
      fireEvent.change(within(nome).getByRole('textbox'), { target: { value: 'Gato herói' } })
      naJanela(nome, COPY.newAsset.createButton)
    } finally {
      terminar.resolve()
    }
    await waitFor(async () =>
      expect(await nomes(memoria)).toEqual(['gato-heroi', 'gato-heroi-2', 'nave']),
    )
  })

  test('não anuncia o primeiro desenho enquanto chegam os da conta', async () => {
    const persistence = createMemoryPersistence() as PintaPersistence
    const ouvintes = new Set<(evento: PintaPersistenceEvent) => void>()
    persistence.subscribe = (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    }
    await galeria([], { faixa: 'faisca', persistence })
    act(() => {
      for (const ouvinte of ouvintes) ouvinte({ type: 'sync-start' })
    })
    expect(temBotao(/^Desenhar/)).toBe(false)
    await persistence.persistAsset(vetor('gatinho'))
    await act(async () => {
      for (const ouvinte of ouvintes) ouvinte({ type: 'sync-end' })
      await Bun.sleep(0)
    })
    await waitFor(() => expect(temBotao('Abrir Gatinho')).toBe(true))
  })

  test('a lista que não veio diz que os desenhos continuam guardados', async () => {
    const memoria = createMemoryPersistence([pixel('nave')]) as PintaPersistence
    let falhar = true
    await galeria([], {
      faixa: 'explorador',
      persistence: {
        ...memoria,
        listAllAssets: async () => {
          if (falhar) throw new Error('rede')
          return memoria.listAllAssets()
        },
      },
    })
    await waitFor(() => expect(temBotao('Tentar de novo')).toBe(true))
    falhar = false
    clicar('Tentar de novo')
    await waitFor(() => expect(temBotao('Abrir Nave')).toBe(true))
  })

  test('um desenho feito numa versão mais nova pede para atualizar, e ele não vira cartão', async () => {
    const persistence: PintaPersistence = {
      ...(createMemoryPersistence([pixel('nave')]) as PintaPersistence),
      subscribe: () => () => {},
      getReadIssues: () => [{ id: 'm1', name: 'vila', status: 'unsupported', version: 9 }],
    }
    await galeria([pixel('nave')], { persistence })
    const nova = await janela()
    expect(within(nova).getByText('Chegou uma versão nova!') !== null).toBe(true)
    expect(within(nova).getByRole('button', { name: 'Atualizar' }) !== null).toBe(true)
    expect(temBotao('Abrir vila')).toBe(false)
    cleanup()

    // Já atualizou nesta visita e o aviso continua: vira uma linha, e a galeria abre.
    sessionStorage.setItem('sz-versao-nova:pinta', '1')
    await galeria([pixel('nave')], { persistence })
    await waitFor(() => expect(temBotao('Atualizar')).toBe(true))
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })
})

describe('as marcas do host', () => {
  function marcas(estado: {
    checkedAt?: string
    removed?: { id: string; itemId: string; expiresAt: string }[]
    renames?: { id: string; itemId: string; name: string }[]
  }) {
    const gravadas: Array<[string, string]> = []
    const resolvidas: Array<[string, string]> = []
    return {
      gravadas,
      resolvidas,
      drawingMarks: {
        list: async () => ({
          ...(estado.checkedAt ? { checkedAt: estado.checkedAt } : {}),
          removed: estado.removed ?? [],
          renames: estado.renames ?? [],
        }),
        remove: async (itemId: string, nome: string) => {
          gravadas.push([itemId, nome])
        },
        resolve: async (id: string, resolucao: 'deleted' | 'applied') => {
          resolvidas.push([id, resolucao])
        },
      },
    }
  }
  const sempre = '2099-01-01T00:00:00.000Z'

  test('tirar guarda a marca e o desenho fica no aparelho', async () => {
    const { drawingMarks, gravadas } = marcas({})
    const persistence = await galeria([vetor('gato'), cenario('praia')], { drawingMarks })
    clicar('Tirar daqui gato')
    await waitFor(() => expect(temBotao('Abrir gato')).toBe(false))
    expect(gravadas.map(([, nome]) => nome)).toEqual(['gato'])
    expect(await nomes(persistence)).toEqual(['gato', 'praia'])
  }, 15_000)

  test('ao voltar à galeria, reflete a retirada e a restauração de outro aparelho', async () => {
    const gato = vetor('gato')
    const removed = [{ id: 'm1', itemId: gato.id, expiresAt: sempre }]
    const { drawingMarks } = marcas({ removed })
    await galeria([gato, cenario('praia')], { drawingMarks })
    await waitFor(() => expect(temBotao('Abrir gato')).toBe(false))
    const marca = removed.pop()
    window.dispatchEvent(new Event('focus'))
    await waitFor(() => expect(temBotao('Abrir gato')).toBe(true))
    if (marca) removed.push(marca)
    window.dispatchEvent(new Event('online'))
    await waitFor(() => expect(temBotao('Abrir gato')).toBe(false))
  })

  test('busca o desenho no primeiro acesso e só confirma o nome com o recibo da conta', async () => {
    const asset = vetor('nuvem')
    const persistence = createMemoryPersistence() as PintaPersistence
    const listeners = new Set<(e: PintaPersistenceEvent) => void>()
    persistence.subscribe = (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    }
    const sync = async (type: 'sync-start' | 'sync-end') =>
      act(async () => {
        for (const fn of listeners) fn({ type })
        await Bun.sleep(0)
      })
    const { drawingMarks, resolvidas } = marcas({
      renames: [{ id: 'm', itemId: asset.id, name: 'Pipa' }],
    })
    let claims = 0
    let saved = false
    const checks: string[] = []
    await galeria([], {
      persistence,
      drawingMarks: {
        ...drawingMarks,
        claimRename: async () => ++claims === 1,
        renameSaved: async (id, name) => {
          checks.push(name)
          return id === asset.id && saved
        },
      },
    })
    await sync('sync-start')
    await persistence.persistAsset(asset)
    await persistence.persistAsset(vetor('pipa'))
    expect(claims).toBe(0)
    await sync('sync-end')
    await waitFor(() => expect(checks).toEqual(['pipa-2']))
    expect(resolvidas).toEqual([])
    await sync('sync-start')
    saved = true
    await sync('sync-end')
    await waitFor(() => expect(resolvidas).toEqual([['m', 'applied']]))
    expect(claims).toBe(1)
    expect(await nomes(persistence)).toEqual(['pipa', 'pipa-2'])
  })

  test('a reserva indisponível agenda outra sincronização sem confirmar nem gravar', async () => {
    const asset = vetor('nuvem')
    const { drawingMarks, resolvidas } = marcas({
      renames: [{ id: 'm', itemId: asset.id, name: 'Pipa' }],
    })
    let retries = 0
    const persistence = await galeria([asset], {
      drawingMarks: {
        ...drawingMarks,
        claimRename: async () => {
          throw new Error('503')
        },
        refreshGallery: () => {
          retries++
        },
      },
    })
    await waitFor(() => expect(retries).toBe(1), { timeout: 5000 })
    expect(await nomes(persistence)).toEqual(['nuvem'])
    expect(resolvidas).toEqual([])
  }, 8000)

  test('outro aparelho já está gravando o nome, então não há segunda gravação', async () => {
    const asset = vetor('nuvem')
    const { drawingMarks, resolvidas } = marcas({
      renames: [{ id: 'm', itemId: asset.id, name: 'Pipa' }],
    })
    let claims = 0
    const persistence = await galeria([asset], {
      drawingMarks: {
        ...drawingMarks,
        claimRename: async () => {
          claims++
          return false
        },
      },
    })
    await waitFor(() => expect(claims).toBe(1))
    expect(await nomes(persistence)).toEqual(['nuvem'])
    expect(resolvidas).toEqual([])
  })

  test('o nome de um tirado segue em uso', async () => {
    const original = vetor('meu-personagem')
    const persistence = await galeria([original, vetor('gato')], {
      faixa: 'faisca',
      drawingMarks: marcas({ removed: [{ id: 'm1', itemId: original.id, expiresAt: sempre }] })
        .drawingMarks,
    })
    await waitFor(() => expect(temBotao('Abrir Meu personagem')).toBe(false))
    clicar(/^Desenhar/)
    naJanela(await janela(), 'Começar')
    await saiuDaGaleria()
    expect(await nomes(persistence)).toEqual(['gato', 'meu-personagem', 'meu-personagem-2'])
  })

  test('o vencido sai pelo relógio do servidor; o nome novo ganha o número livre', async () => {
    const velho = vetor('velho')
    const outro = vetor('bicho')
    const { drawingMarks, resolvidas } = marcas({
      checkedAt: '2027-02-01T00:00:00.000Z',
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2027-01-15T00:00:00.000Z' }],
      renames: [{ id: 'm2', itemId: outro.id, name: 'Gato' }],
    })
    const persistence = await galeria([vetor('gato'), velho, outro], { drawingMarks })
    await waitFor(() => expect(resolvidas).toHaveLength(2))
    expect(resolvidas).toEqual([
      ['m1', 'deleted'],
      ['m2', 'applied'],
    ])
    expect(await nomes(persistence)).toEqual(['gato', 'gato-2'])
  })

  test('ao receber o prazo vencido, esconde a recuperação mesmo se a limpeza ainda não ocorreu', async () => {
    const gato = vetor('gato')
    const estado = {
      checkedAt: '2027-01-01T12:00:00.000Z',
      removed: [{ id: 'm1', itemId: gato.id, expiresAt: '2027-01-31T12:00:00.000Z' }],
    }
    const { drawingMarks } = marcas(estado)
    await galeria([gato, cenario('praia')], { drawingMarks })
    await waitFor(() => expect(temBotao('Ver e trazer de volta')).toBe(true))
    estado.checkedAt = estado.removed[0]?.expiresAt ?? ''
    window.dispatchEvent(new Event('focus'))
    await waitFor(() => expect(temBotao('Ver e trazer de volta')).toBe(false))
    expect(temBotao('Abrir gato')).toBe(false)
  })

  test('sem o relógio do servidor, o vencido só fica escondido', async () => {
    const velho = vetor('velho')
    const { drawingMarks, resolvidas } = marcas({
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2000-01-01T00:00:00.000Z' }],
    })
    const persistence = await galeria([vetor('gato'), velho], { drawingMarks })
    await waitFor(() => expect(temBotao('Abrir velho')).toBe(false))
    expect(resolvidas).toEqual([])
    expect(await nomes(persistence)).toEqual(['gato', 'velho'])
  })
})

describe('as mudanças que não entraram na conta', () => {
  function recuperacao(ajuda: 'manda' | 'falha' | null, faixa?: AgeBand) {
    const vila = pixel('vila')
    const enviados: PintaRecoveryHelpReport[] = []
    let lidos = 0
    const persistence: PintaPersistence = {
      ...(createMemoryPersistence([vila]) as PintaPersistence),
      needsRetainedRecovery: () => true,
      loadRetainedRecoveryFiles: async () => {
        lidos++
        return new Map([['op/vila.pinta.json.gz', new Blob(['x'])]])
      },
      describeRetainedRecovery: async () => [{ opId: 'op-1', itemIds: [vila.id, 'apagado'] }],
    }
    const chrome: PintaHostChrome = {
      menu: null,
      status: null,
      back: null,
      account: null,
      help: ajuda && {
        async send(pedido) {
          enviados.push(pedido)
          if (ajuda === 'falha') throw new Error('fora do ar')
          return { label: 'nos seus recados', href: '/recados/conversa-1' }
        },
      },
    }
    return {
      vila,
      enviados,
      lidos: () => lidos,
      montar: () => galeria([vila], { persistence, chrome, faixa }),
    }
  }

  test('o pedido leva o que identifica a recuperação, sem nenhum arquivo', async () => {
    const { vila, enviados, lidos, montar } = recuperacao('manda')
    await montar()
    clicar(COPY.gallery.recoveryHelp)
    const pronto = await janela()
    expect(within(pronto).getByRole('link', { name: 'Ver a conversa' }).getAttribute('href')).toBe(
      '/recados/conversa-1',
    )
    naJanela(pronto, 'Voltar aos desenhos')
    expect(temBotao(COPY.gallery.recoveryHelp)).toBe(false)
    expect(enviados).toHaveLength(1)
    expect(enviados[0]).toMatchObject({
      kind: 'retained-recovery',
      operations: [
        {
          opId: 'op-1',
          drawings: [
            { id: vila.id, name: 'vila' },
            { id: 'apagado', name: null },
          ],
        },
      ],
    })
    expect(lidos()).toBe(0)
  })

  test('sem os recados da casa, o aviso não oferece um botão que não existe', async () => {
    await recuperacao(null).montar()
    expect(temBotao(COPY.gallery.recoveryHelp)).toBe(false)
    expect(screen.queryByText(COPY.gallery.retainedRecovery) !== null).toBe(true)
    expect(temBotao(COPY.gallery.downloadRetainedRecovery)).toBe(true)
  })

  test('o pedido que falhou pode ser feito de novo', async () => {
    const { montar } = recuperacao('falha')
    await montar()
    clicar(COPY.gallery.recoveryHelp)
    await waitFor(() =>
      expect(screen.queryByText(COPY.gallery.recoveryHelpError) !== null).toBe(true),
    )
    expect((botao(COPY.gallery.recoveryHelp) as HTMLButtonElement).disabled).toBe(false)
  })

  test('os arquivos originais saem num pacote para a equipe', async () => {
    const baixados: string[] = []
    const espiao = spyOn(entrega, 'triggerDownload').mockImplementation((_, nome) => {
      baixados.push(nome)
    })
    try {
      await recuperacao(null).montar()
      clicar(COPY.gallery.downloadRetainedRecovery)
      await waitFor(() => expect(baixados).toEqual(['edicoes-guardadas-pinta.zip']))
    } finally {
      espiao.mockRestore()
    }
  })
})

test('um cenário de quadradinhos e um mapa aparecem com o tipo escrito', async () => {
  await galeria(
    [createPixelBackgroundAsset({ name: 'noite', width: 32, height: 24 }), ...faseComPecas()],
    { faixa: 'construtor' },
  )
  const tipos = [COPY.kinds['pixel-background'].title, COPY.kinds.tilemap.title]
  for (const tipo of tipos)
    expect(screen.queryAllByText(new RegExp(`^${tipo}, pixel art$`)).length > 0).toBe(true)
})
