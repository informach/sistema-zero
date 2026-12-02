import { describe, expect, it } from 'bun:test'
import {
  openTutorCategory,
  type TutorToolbox,
  type TutorToolboxItem,
  type TutorWorkspace,
} from './tutorCategory'

function category(name: string, blockType: string): TutorToolboxItem {
  return {
    getName: () => name,
    getContents: () => [{ kind: 'block', type: blockType }],
  }
}

describe('openTutorCategory', () => {
  it('pula a busca mesmo quando o resultado da última procura tem o bloco', () => {
    const search: TutorToolboxItem = {
      ...category('Procurar um bloco', 'sz_py_text'),
      szSearch: true,
    }
    const text = category('Textos', 'sz_py_text')
    const selected: TutorToolboxItem[] = []
    expect(
      openTutorCategory(
        {
          getToolbox: () => ({
            getToolboxItems: () => [search, text],
            setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
          }),
        },
        'sz_py_text',
        'Programação',
        'Textos',
      ),
    ).toBe(true)
    expect(selected).toEqual([text])
  })
  it('abre a folha real e expande ancestrais quando os conteúdos do pai incluem os blocos filhos', () => {
    const text = category('Textos', 'sz_py_text')
    const selected: TutorToolboxItem[] = []
    const expanded: string[] = []
    const parent: TutorToolboxItem = {
      getName: () => 'Programação',
      getContents: () => [
        { kind: 'category', name: 'Textos', contents: [{ kind: 'block', type: 'sz_py_text' }] },
      ],
      getChildToolboxItems: () => [text],
      setExpanded: (value) => {
        if (value) expanded.push('Programação')
      },
    }
    expect(
      openTutorCategory(
        {
          getToolbox: () => ({
            getToolboxItems: () => [parent],
            setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
          }),
        },
        'sz_py_text',
        'Programação',
        'Textos',
      ),
    ).toBe(true)
    expect(selected).toEqual([text])
    expect(expanded).toEqual(['Programação'])
  })
  it('usa o blockType para distinguir categorias homônimas de extensões', () => {
    const firstSound = category('Som', 'sz_audio_play')
    const secondSound = category('Som', 'sz_g2d_play_sound')
    const selected: TutorToolboxItem[] = []
    const toolbox: TutorToolbox = {
      getToolboxItems: () => [
        { getName: () => 'Áudio', getChildToolboxItems: () => [firstSound] },
        { getName: () => 'Jogo 2D', getChildToolboxItems: () => [secondSound] },
      ],
      setSelectedItem: (item) => {
        selected.push(item)
      },
    }
    const workspace: TutorWorkspace = {
      getToolbox: () => toolbox,
    }

    expect(openTutorCategory(workspace, 'sz_g2d_play_sound', 'Som')).toBe(true)
    expect(selected).toEqual([secondSound])
  })

  it('aceita somente o nome exato quando a categoria é dinâmica', () => {
    const sound = { getName: () => 'Som' }
    const selected: TutorToolboxItem[] = []
    const toolbox: TutorToolbox = {
      getToolboxItems: () => [{ getName: () => 'Sombreamento' }, sound],
      setSelectedItem: (item) => {
        selected.push(item)
      },
    }
    const workspace: TutorWorkspace = {
      getToolbox: () => toolbox,
    }

    expect(openTutorCategory(workspace, 'unknown', 'Som')).toBe(true)
    expect(selected).toEqual([sound])
  })

  it('no fallback por rótulo, a subcategoria (nó folha) vence a categoria de topo', () => {
    const sprites = { getName: () => '🎮 Sprites' }
    const topLevel: TutorToolboxItem = {
      getName: () => 'Jogo 2D',
      getChildToolboxItems: () => [sprites],
    }
    const selected: TutorToolboxItem[] = []
    const toolbox: TutorToolbox = {
      getToolboxItems: () => [topLevel],
      setSelectedItem: (item) => {
        selected.push(item)
      },
    }
    const workspace: TutorWorkspace = { getToolbox: () => toolbox }

    expect(openTutorCategory(workspace, 'unknown', 'Jogo 2D', '🎮 Sprites')).toBe(true)
    expect(selected).toEqual([sprites])
  })

  it('sem subcategoria (histórico antigo), o fallback continua na categoria', () => {
    const topLevel = { getName: () => 'Jogo 2D' }
    const selected: TutorToolboxItem[] = []
    const toolbox: TutorToolbox = {
      getToolboxItems: () => [topLevel],
      setSelectedItem: (item) => {
        selected.push(item)
      },
    }
    const workspace: TutorWorkspace = { getToolbox: () => toolbox }

    expect(openTutorCategory(workspace, 'unknown', 'Jogo 2D')).toBe(true)
    expect(selected).toEqual([topLevel])
  })

  it('limita a seção dinâmica ao ramo indicado pelo tutor', () => {
    const wrong = { getName: () => 'Na sua tela' }
    const right = { getName: () => 'Na sua tela' }
    const expanded: string[] = []
    const selected: TutorToolboxItem[] = []
    const items: TutorToolboxItem[] = [
      { getName: () => 'Outro motor', getChildToolboxItems: () => [wrong] },
      {
        getName: () => 'Multiplayer',
        getChildToolboxItems: () => [
          {
            getName: () => 'Sala e jogadores',
            getChildToolboxItems: () => [right],
            setExpanded: () => expanded.push('Sala e jogadores'),
          },
        ],
        setExpanded: () => expanded.push('Multiplayer'),
      },
    ]
    const workspace = {
      getToolbox: () => ({
        getToolboxItems: () => items,
        setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
      }),
    }
    expect(openTutorCategory(workspace, 'dynamic', 'Multiplayer', 'Na sua tela')).toBe(true)
    expect(selected).toEqual([right])
    expect(expanded).toEqual(['Multiplayer', 'Sala e jogadores'])
  })

  it('não escolhe uma seção homônima quando o rótulo não identifica um ramo único', () => {
    const selected: TutorToolboxItem[] = []
    const workspace = {
      getToolbox: () => ({
        getToolboxItems: () => [{ getName: () => 'Na sua tela' }, { getName: () => 'Na sua tela' }],
        setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
      }),
    }
    expect(openTutorCategory(workspace, 'dynamic', 'Na sua tela')).toBe(false)
    expect(selected).toEqual([])
  })

  it('não procura uma seção fora de uma categoria ausente', () => {
    const selected: TutorToolboxItem[] = []
    const workspace = {
      getToolbox: () => ({
        getToolboxItems: () => [{ getName: () => 'Na sua tela' }],
        setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
      }),
    }
    expect(openTutorCategory(workspace, 'dynamic', 'Multiplayer', 'Na sua tela')).toBe(false)
    expect(selected).toEqual([])
  })

  it('o fallback por nome também ignora a categoria de busca', () => {
    const selected: TutorToolboxItem[] = []
    const workspace = {
      getToolbox: () => ({
        getToolboxItems: () => [{ getName: () => 'Som', szSearch: true }],
        setSelectedItem: (item: TutorToolboxItem) => selected.push(item),
      }),
    }
    expect(openTutorCategory(workspace, 'dynamic', 'Som')).toBe(false)
    expect(selected).toEqual([])
  })

  it('mantém aberta a seção ao pedir outro bloco que já está nela', () => {
    const leaf = category('Na sua tela', 'sz_py_multiplayer_my_player')
    let selected: TutorToolboxItem | null = null
    const selections: TutorToolboxItem[] = []
    const workspace = {
      getToolbox: () => ({
        getToolboxItems: () => [leaf],
        getSelectedItem: () => selected,
        setSelectedItem: (item: TutorToolboxItem) => {
          selections.push(item)
          selected = item
        },
      }),
    }
    expect(openTutorCategory(workspace, 'sz_py_multiplayer_my_player', 'Multiplayer')).toBe(true)
    expect(openTutorCategory(workspace, 'sz_py_multiplayer_my_player', 'Multiplayer')).toBe(true)
    expect(selections).toEqual([leaf])
  })
})
