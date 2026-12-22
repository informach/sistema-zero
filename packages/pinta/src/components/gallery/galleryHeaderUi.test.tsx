/**
 * A galeria no desenho das telas-modelo (11/09/2026), o MESMO da "Meus Jogos" do Estúdio: três
 * faixas que rolam juntas (creme com o cabeçalho de duas linhas, céu com a grade, lilás com o
 * cartão de fechamento). Linha 1 = título + o que a imagem tem ali (o selo, o importar "Trazer
 * foto" e o "Criar novo" em pílula primária); linha 2 = os dois trilhos de chips (Estilo, Tipo)
 * e a busca. O arquivo dos desenhos (Selecionar, Baixar tudo, Trazer de volta) mora no cartão
 * lilás. A ordem no DOM é o que o leitor de tela e o Tab percorrem. Sem o
 * `@sistemazero/ui/tool-chrome.css` (o host importa) o DOM é o mesmo.
 */
import { beforeEach, describe, expect, it } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { createPixelSpriteAsset } from '../../core/project'
import { galleryToPintaJson } from '../../export/projectJson'
import { clearIdbMock } from '../../testing/idbMock'

const { PintaApp } = await import('../PintaApp')
const { setPintaStorageNamespace } = await import('../../state/persistence')
const { createMemoryPersistence } = await import('../../state/memoryPersistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

const precede = (a: Element, b: Element): boolean =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

/** O cartão "Criar novo" da grade: o nome dele é o título MAIS a dica (o do cabeçalho não). */
const NEW_CARD_NAME = `${COPY.gallery.create} ${COPY.gallery.newCardHint}`

async function galeriaCom(...nomes: string[]): Promise<void> {
  const assets = nomes.map((name) => createPixelSpriteAsset({ name, frameSize: 32 }))
  render(<PintaApp persistence={createMemoryPersistence(assets)} />)
  const primeiro = nomes[0]
  await waitFor(() => {
    const pronto = primeiro
      ? screen.getByRole('button', { name: new RegExp(`Abrir ${primeiro}`) })
      : screen.getByText(COPY.gallery.empty)
    expect(pronto).toBeTruthy()
  })
}

describe('galeria: as três faixas', () => {
  it('creme com o cabeçalho, céu com a grade e lilás com o fechamento, dentro da área que rola', async () => {
    await galeriaCom('nave')
    const root = document.querySelector('[data-pin-scroll-root]')
    const bands = root?.querySelector(':scope > .sz-tool-bands')
    expect(bands).not.toBeNull()
    const faixas = Array.from(bands?.children ?? []).map((el) => el.className)
    expect(faixas).toHaveLength(3)
    expect(faixas[0]).toContain('sz-tool-band--creme')
    expect(faixas[1]).toContain('sz-tool-band--ceu')
    expect(faixas[2]).toContain('sz-tool-band--lilas')
    // O cabeçalho é a faixa creme (e não uma barra presa em cima: rola com o resto).
    const header = screen.getByRole('heading', { name: COPY.gallery.title }).closest('header')
    expect(header?.className).toContain('sz-tool-band--creme')
    expect(screen.getByRole('heading', { name: COPY.gallery.title }).className).toContain(
      'sz-tool-title',
    )
  })

  it('linha 1 como a da imagem (Trazer foto + Criar novo) e linha 2 com os filtros e a busca', async () => {
    await galeriaCom('nave')
    const header = screen.getByRole('heading', { name: COPY.gallery.title }).closest('header')
    expect(header).not.toBeNull()
    // O menu é o quadrado das telas-modelo, dentro do padding: o cabeçalho não desconta mais o
    // respiro da raiz (a aba colada na sidebar saiu em 11/09/2026).
    expect(header?.className).not.toContain('--sz-tool-inset')

    // O importar é a pílula quieta; a pílula chapada não leva a base de utilitárias do Button,
    // que venceria a receita (44px, 16px, peso 700 em vez de 40px, 15px e 800).
    const foto = screen.getByRole('button', { name: COPY.gallery.importImage })
    expect(header?.contains(foto)).toBe(true)
    expect(foto.className).toContain('sz-tool-pill--quiet')
    expect(foto.className).not.toContain('min-h-11')
    expect(foto.className).not.toContain('sz-tool-btn')
    const criar = screen.getByRole('button', { name: COPY.gallery.create })
    expect(header?.contains(criar)).toBe(true)
    expect(criar.className).toContain('sz-tool-pill--primary')
    // Os três do arquivo dos desenhos moram no cartão lilás, não no cabeçalho.
    for (const name of [COPY.gallery.select, COPY.gallery.downloadAll, COPY.gallery.restore]) {
      expect(header?.contains(screen.getByRole('button', { name }))).toBe(false)
    }

    // Linha 2, na ordem: Estilo, Tipo, busca; tudo DEPOIS do título.
    const estilo = screen.getByRole('group', { name: COPY.gallery.filterStyle })
    const tipo = screen.getByRole('group', { name: COPY.gallery.filterRole })
    const busca = screen.getByRole('searchbox', { name: COPY.gallery.search })
    expect(header?.contains(busca)).toBe(true)
    expect(precede(criar, estilo)).toBe(true)
    expect(precede(estilo, tipo)).toBe(true)
    expect(precede(tipo, busca)).toBe(true)
    expect(estilo.className).toContain('sz-tool-chips')
    expect(busca.className).toContain('sz-tool-search')
    // Os chips com ícone de linha (os emojis saíram); o "Todos" fica sem.
    const pixel = screen.getByRole('button', { name: COPY.gallery.filterAria.pixel })
    expect(pixel.querySelector('svg')).not.toBeNull()
    const todos = screen.getByRole('button', { name: COPY.gallery.filterAria.allStyles })
    expect(todos.querySelector('svg')).toBeNull()
  })

  it('o cartão "Criar novo" abre a grade, com nome próprio, e abre o mesmo "Criar novo"', async () => {
    await galeriaCom('nave', 'lua')
    const card = screen.getByRole('button', { name: NEW_CARD_NAME })
    expect(card.className).toContain('sz-tool-card--new')
    const grade = card.parentElement
    expect(grade?.className).toContain('sz-tool-grid')
    expect(grade?.firstElementChild).toBe(card)
    // Os desenhos vêm DEPOIS dele, na mesma grade.
    expect(grade?.contains(screen.getByRole('button', { name: /Abrir nave/ }))).toBe(true)

    fireEvent.click(card)
    expect(screen.getByText(COPY.newAsset.styleTitle)).toBeTruthy()
  })

  it('o cartão some com a busca (no meio de um resultado ele seria ruído) e volta ao limpar', async () => {
    await galeriaCom('nave', 'lua')
    const busca = screen.getByRole('searchbox', { name: COPY.gallery.search })
    fireEvent.change(busca, { target: { value: 'nave' } })
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: NEW_CARD_NAME })).toBeNull()
    })
    fireEvent.change(busca, { target: { value: '' } })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: NEW_CARD_NAME })).toBeTruthy()
    })
  })

  it('o cartão branco sem a borda na cor do PAPEL, com o nome em cima e a capa cinza-clara', async () => {
    await galeriaCom('nave')
    const abrir = screen.getByRole('button', { name: /Abrir nave/ })
    const card = abrir.closest('.sz-tool-card')
    expect(card).not.toBeNull()
    expect(card?.className).not.toContain('--pin-panel-border')
    expect(card?.className).not.toContain('pin-panel')
    // A capa é a caixa compartilhada das galerias (o xadrez ficou no seletor do editor).
    expect(abrir.querySelector('.sz-tool-cover')).not.toBeNull()
    expect(abrir.querySelector('.pin-checkerboard')).toBeNull()
    // O nome vem ANTES da capa, como nos cartões do Estúdio.
    expect(precede(screen.getByText('nave'), abrir)).toBe(true)
  })

  it('o cartão lilás conta os desenhos NESTE aparelho (sem a nuvem) e leva o arquivo dos desenhos', async () => {
    await galeriaCom('nave', 'lua')
    const titulo = screen.getByRole('heading', { name: COPY.gallery.savedDevice(2) })
    const faixa = titulo.closest('section')
    expect(faixa?.className).toContain('sz-tool-band--lilas')
    // Levar (tudo ou só os escolhidos) e trazer de volta, nas pílulas creme da imagem.
    const botoes = [COPY.gallery.select, COPY.gallery.downloadAll, COPY.gallery.restore].map(
      (name) => screen.getByRole('button', { name }),
    )
    for (const botao of botoes) {
      expect(faixa?.contains(botao)).toBe(true)
      expect(botao.className).toContain('sz-tool-pill--creme')
    }
    // O "Trazer de volta" aciona o campo de arquivo de backup (um só na tela, sempre montado).
    const inputs = document.querySelectorAll('input[accept*=".pinta.json"]')
    expect(inputs).toHaveLength(1)
    let clicks = 0
    const input = inputs[0] as HTMLInputElement
    input.click = () => {
      clicks += 1
    }
    fireEvent.click(screen.getByRole('button', { name: COPY.gallery.restore }))
    expect(clicks).toBe(1)
  })

  it('a galeria vazia: o recado, o cartão "Criar novo" sozinho e o "Trazer de volta" no cartão lilás', async () => {
    await galeriaCom()
    const recado = screen.getByText(COPY.gallery.empty)
    const card = screen.getByRole('button', { name: NEW_CARD_NAME })
    expect(precede(recado, card)).toBe(true)
    // Sem desenhos não há filtros nem busca (nada para filtrar)...
    expect(screen.queryByRole('searchbox', { name: COPY.gallery.search })).toBeNull()
    // ...mas o cartão lilás fica: num aparelho novo, trazer os desenhos de volta é o 1º passo.
    const titulo = screen.getByRole('heading', { name: COPY.gallery.savedDevice(0) })
    expect(titulo.closest('section')?.className).toContain('sz-tool-band--lilas')
    expect(screen.getByRole('button', { name: COPY.gallery.restore })).toBeTruthy()
    // Nada para escolher nem para baixar.
    expect(screen.queryByRole('button', { name: COPY.gallery.select })).toBeNull()
    expect(screen.queryByRole('button', { name: COPY.gallery.downloadAll })).toBeNull()
  })
})

/**
 * A tela inicial por faixa (11/12/2026): só a apresentação muda. Abrir, renomear, copiar e apagar
 * continuam lá em todas as faixas.
 */
async function galeriaNaFaixa(band: AgeBand, ...nomes: string[]) {
  const assets = nomes.map((name) => createPixelSpriteAsset({ name, frameSize: 32 }))
  const persistence = createMemoryPersistence<PintaWorkshopAsset>(assets)
  render(
    <PintaApp
      persistence={persistence}
      adapter={{ presentation: creatorPedagogicalPresentation('pinta', band) }}
    />,
  )
  await waitFor(() => {
    expect(screen.getByRole('button', { name: new RegExp(`Abrir ${nomes[0]}`) })).toBeTruthy()
  })
  return persistence
}

describe('galeria: a tela inicial por faixa', () => {
  it('Faísca: a galeria própria no lugar das três faixas (detalhes em faisca/faiscaGalleryUi)', async () => {
    render(
      <PintaApp
        persistence={createMemoryPersistence([
          createPixelSpriteAsset({ name: 'nave', frameSize: 32 }),
        ])}
        adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'faisca') }}
      />,
    )
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'nave' }) !== null).toBe(true)
    })
    expect(document.querySelector('[data-pin-faisca-galeria]') !== null).toBe(true)
    expect(document.querySelector('.sz-tool-bands') === null).toBe(true)
    expect(screen.queryByRole('button', { name: COPY.gallery.create }) === null).toBe(true)
    expect(screen.queryByText(COPY.gallery.savedHintFaisca) === null).toBe(true)
  })

  it('só a Faísca tem o bloco "Começar de um modelo"', async () => {
    await galeriaNaFaixa('explorador', 'nave')
    expect(screen.queryByRole('button', { name: COPY.gallery.startFromTemplate })).toBeNull()
  })

  it('Explorador pode começar sem digitar e editar a sugestão sem substituir outro desenho', async () => {
    const persistence = await galeriaNaFaixa('explorador', 'heroi-2', 'heroi')
    const click = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }))
    click('Novo desenho')
    click(/Vetor/)
    click(/^Personagem/)
    click(COPY.newAsset.next)
    const input = screen.getByRole('textbox', { name: COPY.newAsset.nameTitle }) as HTMLInputElement
    expect(input.value).toBe('heroi-3')
    const start = screen.getByRole('button', {
      name: COPY.newAsset.createButton,
    }) as HTMLButtonElement
    expect(start.disabled).toBe(false)
    fireEvent.change(input, { target: { value: 'heroi' } })
    expect(start.disabled).toBe(true)
    fireEvent.change(input, { target: { value: 'foguete' } })
    expect(start.disabled).toBe(false)
    fireEvent.click(start)
    await waitFor(async () => {
      const names = (await persistence.listAllAssets()).map((asset) => asset.name).sort()
      expect(names).toEqual(['foguete', 'heroi', 'heroi-2'])
    })
  })

  it('Explorador recalcula a sugestão se uma criação recebida ocupar o nome durante o salvamento', async () => {
    const incoming = createPixelSpriteAsset({ name: 'heroi-2', frameSize: 32 })
    const persistence = createMemoryPersistence<PintaWorkshopAsset>([
      createPixelSpriteAsset({ name: 'heroi', frameSize: 32 }),
    ])
    const importStarted = Promise.withResolvers<void>()
    const finishImport = Promise.withResolvers<void>()
    render(
      <PintaApp
        persistence={{
          ...persistence,
          async persistAsset(asset) {
            if (asset.name === incoming.name) {
              importStarted.resolve()
              await finishImport.promise
            }
            await persistence.persistAsset(asset)
          },
        }}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', 'explorador'),
          guardianInbox: {
            list: async () => [
              {
                id: 'enviado',
                name: 'heroi.pinta.json',
                file: new Blob([galleryToPintaJson([incoming])], { type: 'application/json' }),
              },
            ],
            ack: async () => {},
          },
        }}
      />,
    )
    const novo = await screen.findByRole('button', { name: 'Novo desenho' })
    try {
      await importStarted.promise
      fireEvent.click(novo)
      const click = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }))
      click(/Vetor/)
      click(/^Personagem/)
      click(COPY.newAsset.next)
      const input = screen.getByRole('textbox', {
        name: COPY.newAsset.nameTitle,
      }) as HTMLInputElement
      expect(input.value).toBe('heroi-2')
      click(COPY.newAsset.createButton)
    } finally {
      finishImport.resolve()
    }
    await screen.findByRole('button', { name: COPY.faisca.back })
    const assets = await persistence.listAllAssets()
    expect(assets.map(({ name }) => name).sort()).toEqual(['heroi', 'heroi-2', 'heroi-3'])
    expect(assets.find(({ name }) => name === 'heroi-3')?.kind).toBe('vector-sprite')
  })

  it.each([
    ['explorador', 'Novo desenho'],
    ['construtor', 'Novo projeto'],
    ['inventor', 'Novo projeto'],
    ['arquiteto', COPY.gallery.create],
    ['visionario', COPY.gallery.create],
    ['realizador', COPY.gallery.create],
  ] as const)('%s: cria e reabre a galeria com dois personagens e dois cenários', async (band, start) => {
    const persistence = await galeriaNaFaixa(band, 'nave')
    const novos = [
      { name: 'bicho-1', kind: 'vector-sprite', role: /^Personagem/ },
      { name: 'bicho-2', kind: 'vector-sprite', role: /^Personagem/ },
      { name: 'lugar-1', kind: 'vector-background', role: /^Cenário/ },
      { name: 'lugar-2', kind: 'vector-background', role: /^Cenário/ },
    ] as const

    for (const { name, role } of novos) {
      fireEvent.click(await screen.findByRole('button', { name: start }))
      const click = (name: RegExp | string) =>
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))
      click(/Vetor/)
      click(role)
      click(COPY.newAsset.next)
      fireEvent.change(screen.getByRole('textbox', { name: COPY.newAsset.nameTitle }), {
        target: { value: name },
      })
      click(COPY.newAsset.createButton)
      await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
      const back = await screen.findByRole('button', {
        name: /^Voltar(?: para (?:Meus desenhos|Minhas criações))?$/,
      })
      fireEvent.click(back)
      await screen.findByRole('button', { name: new RegExp(`^Abrir ${name}(?:$|[ ,])`) })
    }

    const saved = await persistence.listAllAssets()
    expect(saved).toHaveLength(5)
    expect(new Set(saved.map(({ id }) => id)).size).toBe(5)
    expect(saved.find(({ name }) => name === 'nave')?.kind).toBe('pixel-sprite')
    for (const { name, kind } of novos)
      expect(saved.find((asset) => asset.name === name)?.kind).toBe(kind)
  })

  it('Explorador: a frase do que fazer e o "Novo desenho" grande, com os cartões de sempre', async () => {
    await galeriaNaFaixa('explorador', 'nave')
    expect(screen.getByText('Desenhe, copie e mude partes.')).toBeTruthy()
    const novo = screen.getByRole('button', { name: 'Novo desenho' })
    expect(novo.className).toContain('sz-tool-band-start')
    // O "Novo desenho" é o "Criar novo" de hoje (o do cabeçalho saiu para não haver dois).
    expect(screen.queryByRole('button', { name: COPY.gallery.create })).toBeNull()
    expect(screen.getByRole('button', { name: `${COPY.gallery.rename} nave` })).toBeTruthy()
    fireEvent.click(novo)
    await waitFor(() => expect(screen.queryByRole('dialog') !== null).toBe(true))
  })

  it('Construtor: o nível na faixa, a tabela de projetos e o "Ordenar"', async () => {
    await galeriaNaFaixa('construtor', 'nave', 'arvore')
    expect(screen.queryByText(COPY.gallery.savedHint)).toBeNull()
    expect(screen.getByText(COPY.gallery.savedHintFaisca)).toBeTruthy()
    expect(screen.getByText('Na sua faixa: Completo')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novo projeto' })).toBeTruthy()
    const tabela = screen.getByRole('list', { name: COPY.gallery.title })
    const linhas = within(tabela).getAllByRole('listitem')
    expect(linhas).toHaveLength(2)
    expect(linhas[0]?.textContent).toContain('Mudou hoje')
    expect(within(tabela).getByRole('button', { name: `${COPY.gallery.remove} nave` })).toBeTruthy()
    // O "Ordenar" é a Escolha da faixa (três botões), sem lista nativa.
    expect(screen.queryByRole('combobox', { name: 'Ordenar' })).toBeNull()
    const ordenar = screen.getByRole('group', { name: 'Ordenar' })
    fireEvent.click(within(ordenar).getByRole('button', { name: 'Nome (A–Z)' }))
    const nomes = within(tabela)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.sz-tool-row__name')?.textContent)
    expect(nomes).toEqual(['arvore', 'nave'])
  })

  it('Inventor: a galeria do Construtor, com a tabela de projetos', async () => {
    await galeriaNaFaixa('inventor', 'nave')
    expect(screen.getByText(COPY.gallery.savedHint)).toBeTruthy()
    expect(document.querySelector('[data-sz-gallery-band="construtor"]')).toBeTruthy()
  })

  it('Arquiteto: a galeria de sempre com UM começo, o "Criar novo" do cabeçalho', async () => {
    await galeriaNaFaixa('arquiteto', 'nave')
    expect(document.querySelector('.sz-tool-band-intro')).toBeNull()
    // Saem o cartão "Criar novo" da grade e o "Desenhar" do cabeçalho (eram o 2º e o 3º começo).
    expect(screen.queryByRole('button', { name: NEW_CARD_NAME })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Desenhar' })).toBeNull()
    expect(screen.getAllByRole('button', { name: COPY.gallery.create })).toHaveLength(1)
    expect(screen.getByRole('button', { name: `${COPY.gallery.rename} nave` })).toBeTruthy()
  })

  it('Visionário: o portfólio, sem versão nem "Publicado" (o Pinta não guarda esse dado)', async () => {
    await galeriaNaFaixa('visionario', 'nave')
    const abrir = screen.getByRole('button', { name: /Abrir nave/ })
    expect(abrir.closest('.sz-tool-grid--portfolio') !== null).toBe(true)
    expect(screen.queryByRole('button', { name: NEW_CARD_NAME })).toBeNull()
    expect(document.querySelector('.sz-tool-meta')).toBeNull()
    expect(screen.queryByText(/Publicado|Rascunho|Versão/)).toBeNull()
  })

  it('Realizador: a tabela com o Tipo e o "Ordenar" junto dos filtros', async () => {
    await galeriaNaFaixa('realizador', 'nave', 'arvore')
    const tabela = screen.getByRole('list', { name: COPY.gallery.title })
    expect(tabela.className).toContain('sz-tool-table--tipo')
    expect(document.querySelector('.sz-tool-table__head--tipo')?.textContent).toBe('NomeTipoMudou')
    expect(screen.getByRole('group', { name: 'Ordenar' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: COPY.gallery.create })).toHaveLength(1)
  })

  it('a galeria vazia do Arquiteto em diante: só o texto, sem o Zappy', async () => {
    render(
      <PintaApp
        persistence={createMemoryPersistence([])}
        adapter={{ presentation: creatorPedagogicalPresentation('pinta', 'realizador') }}
      />,
    )
    await waitFor(() => {
      expect(screen.getByText('Crie um em Criar novo ou importe um arquivo do Pinta.')).toBeTruthy()
    })
    expect(document.querySelector('.sz-tool-empty--zappy')).toBeNull()
  })
})
