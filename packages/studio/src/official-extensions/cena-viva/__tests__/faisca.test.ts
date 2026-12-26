import { beforeAll, describe, expect, test } from 'bun:test'
import { waitFor } from '@testing-library/react'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { isPaletteBlockAllowed } from '../../../blockly/toolbox'
import { resolveStudioConfig } from '../../../studio/config'
import { cenaVivaBlocks } from '../blocks'
import { CENA_DRAWERS } from '../catalog'
import {
  cenaBlockSpeech,
  cenaBlockSpeechIsFixed,
  cenaDrawerCss,
  cenaDrawerSpeech,
  cenaRegularCategory,
  chosenActorOf,
  faiscaToolbox,
  isCenaCommandType,
  isCenaHatType,
  withCenaActor,
} from '../faisca'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

describe('editor no jeito da faixa Faísca', () => {
  test('a configuração vem desligada e só liga quando o host pede', () => {
    expect(resolveStudioConfig(undefined, undefined).faisca).toBe(false)
    expect(resolveStudioConfig(undefined, undefined).blockWords).toBe(false)
    expect(resolveStudioConfig({ faisca: true, blockWords: true }, undefined)).toMatchObject({
      faisca: true,
      blockWords: true,
    })
  })

  test('a paleta é só as 6 gavetas, com ícone e sem Pesquisar, Áreas ou Mais blocos', () => {
    const toolbox = faiscaToolbox()
    expect(toolbox.contents.map((c) => c.name)).toEqual(CENA_DRAWERS.map((drawer) => drawer.name))
    for (const [index, category] of toolbox.contents.entries()) {
      if (category.kind !== 'category') throw new Error('gaveta esperada')
      expect(category.cssconfig?.row).toContain(`sz-cv-gaveta--${CENA_DRAWERS[index]?.id}`)
      // O nome continua no rótulo (escondido da vista): leitor de tela e "segurar para ouvir".
      expect(category.cssconfig?.label).toContain('blocklyToolboxCategoryLabel')
    }
  })

  test('Aparecer e Sumir usam o mesmo bloco e a mesma permissão', () => {
    const visible = (allowed: boolean) =>
      faiscaToolbox(undefined, {
        allowed: (id) => allowed && id === 'sz_cv_mostrar',
      }).contents.flatMap((drawer) => drawer.contents)
    expect(visible(true)).toEqual([
      { kind: 'block', type: 'sz_cv_mostrar' },
      { kind: 'block', type: 'sz_cv_mostrar', fields: { MODO: 'sumir' } },
    ])
    expect(visible(false)).toEqual([])
  })

  test('os "Quando" nascem com o personagem escolhido na fileira do palco', () => {
    const quando = faiscaToolbox('pronta:peixe').contents[0]
    if (quando?.kind !== 'category') throw new Error('gaveta Quando esperada')
    for (const entry of quando.contents)
      expect('fields' in entry ? entry.fields : undefined).toEqual({ QUEM: 'pronta:peixe' })
    const mover = faiscaToolbox('pronta:peixe').contents[1]
    if (mover?.kind !== 'category') throw new Error('gaveta Mover esperada')
    for (const entry of mover.contents) expect('fields' in entry).toBe(false)
    expect(chosenActorOf({ szCenaViva: { escolhido: 'pronta:gato' } })).toBe('pronta:gato')
    expect(chosenActorOf({ szCenaViva: { escolhido: '<b>' } })).toBeUndefined()
    // Sem escolha guardada, vale o primeiro da fileira: o que o palco mostra marcado ao abrir.
    const casas = [{ quem: 'pronta:peixe' }, { quem: 'pronta:gato' }]
    expect(chosenActorOf({ szCenaViva: { casas } })).toBe('pronta:peixe')
    expect(chosenActorOf({ szCenaViva: { casas, escolhido: 'pronta:gato' } })).toBe('pronta:gato')
    expect(chosenActorOf({ szCenaViva: { casas: [] } })).toBeUndefined()
  })

  test('com a estrela escolhida, o Encostar não nasce com ela encostando nela mesma', () => {
    const encostar = (quem: string) =>
      faiscaToolbox(quem)
        .contents.flatMap((category) => category.contents)
        .find((entry) => 'type' in entry && entry.type === 'sz_frame_cv_encostar')
    expect(encostar('pronta:estrela')).toMatchObject({
      fields: { QUEM: 'pronta:estrela', EM: 'pronta:gato' },
    })
    expect(encostar('pronta:gato')).toMatchObject({ fields: { QUEM: 'pronta:gato' } })
  })

  test('segurar para ouvir: a fala diz a ação com as escolhas e quem faz', () => {
    expect(cenaBlockSpeech('sz_cv_andar', { SETA: 'direita', CASAS: '2' })).toBe(
      'Andar, para a direita, duas casas.',
    )
    expect(cenaBlockSpeech('sz_frame_cv_tocar', { QUEM: 'pronta:lampada' })).toBe(
      'Quando você toca no personagem, no palco. Quem faz: lâmpada.',
    )
    expect(cenaBlockSpeech('sz_cv_pular', {})).toBe('Pula e volta ao chão.')
    expect(cenaBlockSpeech('sz_js_console_log_text', {})).toBeNull()
    expect(cenaDrawerSpeech('Mover')).toBe('Mover: andar, pular e ir até.')
    expect(cenaDrawerSpeech('Programação')).toBeNull()
  })

  test('voz do Zappy: a fala do bloco só é fixa sem nome que a criança escreveu', () => {
    // Ações e escolhas: rótulos do catálogo.
    expect(cenaBlockSpeechIsFixed('sz_cv_andar', { SETA: 'direita', CASAS: '2' })).toBe(true)
    // Chapéu com arte pronta, com o Zappy do começo ou sem ninguém: fixa.
    expect(cenaBlockSpeechIsFixed('sz_frame_cv_tocar', { QUEM: 'pronta:lampada' })).toBe(true)
    expect(cenaBlockSpeechIsFixed('sz_frame_cv_tocar', { QUEM: 'zappy' })).toBe(true)
    expect(cenaBlockSpeechIsFixed('sz_frame_cv_tocar', {})).toBe(true)
    // ⚠️ Chapéu com um desenho do projeto: o nome foi a criança que deu, fica no aparelho.
    expect(cenaBlockSpeechIsFixed('sz_frame_cv_tocar', { QUEM: 'meu-gatinho' })).toBe(false)
    expect(cenaBlockSpeechIsFixed('sz_frame_cv_tocar', { QUEM: 'pronta:inventada' })).toBe(false)
  })

  test('tocar para encaixar reconhece chapéus e comandos', () => {
    expect(isCenaHatType('sz_frame_cv_comecar')).toBe(true)
    expect(isCenaCommandType('sz_frame_cv_comecar')).toBe(false)
    expect(isCenaCommandType('sz_cv_fim')).toBe(true)
    expect(isCenaHatType('sz_frame_start')).toBe(false)
  })

  test('o CSS das gavetas traz a cor e o ícone de cada uma, no escopo do modo Faísca', () => {
    const css = cenaDrawerCss()
    for (const drawer of CENA_DRAWERS) {
      expect(css).toContain(`.sz-cv-gaveta--${drawer.id}{--sz-cv-cor:${drawer.colour}`)
      expect(css).toContain(drawer.icon)
    }
    expect(css).toContain('[data-sz-faisca] .sz-cv-gaveta{')
  })
})

describe('gavetas com nome (faixa Explorador)', () => {
  test('a opção só liga junto com a Faísca desligada', () => {
    expect(resolveStudioConfig(undefined, undefined).explorador).toBe(false)
    expect(resolveStudioConfig({ explorador: true }, undefined).explorador).toBe(true)
    expect(resolveStudioConfig({ explorador: true, faisca: true }, undefined).explorador).toBe(
      false,
    )
  })

  test('Explorador: o escolhido aparece nas duas gavetas sem trocar o personagem do catálogo', () => {
    const cena = cenaRegularCategory({ gavetas: true })
    const toolbox = withCenaActor(
      {
        kind: 'categoryToolbox',
        contents: [
          {
            kind: 'category',
            name: 'Blocos deste jogo',
            colour: '#123',
            contents: [{ kind: 'block', type: 'sz_frame_cv_tocar' }],
          },
          cena,
        ],
      },
      'pronta:sapo',
    )
    const tocar = expect.objectContaining({
      type: 'sz_frame_cv_tocar',
      fields: { QUEM: 'pronta:sapo' },
    })
    const drawerWith = (entry: unknown) =>
      expect.objectContaining({ contents: expect.arrayContaining([entry]) })
    expect(toolbox.contents[0]).toEqual(drawerWith(tocar))
    expect(toolbox.contents[1]).toEqual(drawerWith(drawerWith(tocar)))
    expect(toolbox.contents[1]).toEqual(
      drawerWith(
        drawerWith(expect.objectContaining({ type: 'sz_cv_mostrar', fields: { MODO: 'sumir' } })),
      ),
    )
    expect(cena).not.toEqual(drawerWith(drawerWith(tocar)))
    expect(withCenaActor(toolbox, 'nome inválido')).toBe(toolbox)
  })

  test('cada gaveta ganha a classe da cor e o rótulo visível; sem a opção, a categoria é a de sempre', () => {
    const com = cenaRegularCategory({ gavetas: true })
    const gavetas = com.contents.filter((item) => item.kind === 'category')
    expect(gavetas).toHaveLength(CENA_DRAWERS.length)
    gavetas.forEach((gaveta, index) => {
      const css = (gaveta as { cssconfig?: { row?: string; label?: string } }).cssconfig
      expect(css?.row).toContain(`sz-cv-gaveta--${CENA_DRAWERS[index]?.id}`)
      expect(css?.label).toContain('sz-cv-gaveta-palavra')
    })
    const sem = cenaRegularCategory()
    expect(sem.contents.some((item) => 'cssconfig' in item)).toBe(false)
    // Sem a autorização dos responsáveis, o "falar" continua fora nas duas.
    const tipos = (c: typeof com) =>
      c.contents.flatMap((item) =>
        item.kind === 'category' && 'contents' in item
          ? item.contents.map((e) => ('type' in e ? String(e.type) : ''))
          : [],
      )
    expect(tipos(com)).not.toContain('sz_cv_falar')
    expect(tipos(cenaRegularCategory({ recordedSpeech: true }))).toContain('sz_cv_falar')
  })

  test('o CSS do Explorador mostra o nome embaixo do quadrado colorido', () => {
    const css = cenaDrawerCss()
    expect(css).toContain('[data-sz-explorador] .sz-cv-gaveta{')
    expect(css).toContain('[data-sz-explorador] .sz-cv-gaveta-palavra{')
  })

  test('a mesa e a coluna branca valem na Faísca e no Explorador, e o zoom redondo só na Faísca', () => {
    const css = cenaDrawerCss()
    const nasDuas = ':is([data-sz-faisca],[data-sz-explorador])'
    for (const peca of ['.injectionDiv .blocklySvg{', '.injectionDiv .blocklyToolbox{']) {
      expect(css).toContain(`${nasDuas} ${peca}`)
    }
    expect(css).toContain('[data-sz-faisca] .sz-dock-card{display:none}')
    expect(css).toContain('[data-sz-faisca] .sz-dock-botao{display:inline}')
    expect(css).not.toContain(`${nasDuas} .sz-dock`)
  })
})

describe('palavras ao lado das figuras (faixa Explorador)', () => {
  const labels = (block: Blockly.Block) =>
    block.inputList.flatMap((input) =>
      input.fieldRow.flatMap((field) =>
        field instanceof Blockly.FieldLabel ? [field.getValue()] : [],
      ),
    )

  test('sem a opção, o bloco é só figura', () => {
    const workspace = new Blockly.Workspace()
    const block = workspace.newBlock('sz_cv_cara')
    expect(labels(block)).toEqual([])
    workspace.dispose()
  })

  test('ao reabrir, as palavras acompanham os valores salvos nas pílulas de Jeito', async () => {
    const novo = () => Object.assign(new Blockly.Workspace(), { __szCenaPills: true })
    const original = novo()
    const copia = novo()
    try {
      const escolhas = [
        ['sz_cv_mostrar', 'MODO', 'sumir', 'Sumir'],
        ['sz_cv_tamanho', 'TAM', 'diminuir', 'Diminuir'],
        ['sz_cv_luz', 'LUZ', 'apagar', 'Apagar'],
      ] as const
      for (const [tipo, campo, valor] of escolhas)
        original.newBlock(tipo).setFieldValue(valor, campo)
      Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(original), copia)
      // O Blockly entrega FINISHED_LOADING e BLOCK_CHANGE em lotes, depois da renderização.
      await waitFor(() => {
        for (const [tipo, campo, valor, palavra] of escolhas) {
          const [bloco] = copia.getBlocksByType(tipo, false)
          if (!bloco) throw new Error(tipo)
          expect(bloco.getFieldValue(campo)).toBe(valor)
          expect(labels(bloco)).toEqual([palavra])
        }
      })
    } finally {
      original.dispose()
      copia.dispose()
    }
  })

  test('com a opção, a palavra aparece e acompanha a escolha', async () => {
    const workspace = new Blockly.Workspace() as Blockly.Workspace & { __szBlockWords?: boolean }
    workspace.__szBlockWords = true
    const face = workspace.newBlock('sz_cv_cara')
    const show = workspace.newBlock('sz_cv_mostrar')
    const hat = workspace.newBlock('sz_frame_cv_comecar')
    // Canvas de 15/12/2026: a palavra do bloco com maiúscula; a Carinha não muda com a cara.
    expect(labels(face)).toEqual(['Carinha'])
    expect(labels(hat)).toEqual(['Começar'])
    expect(labels(show)).toEqual(['Aparecer'])
    face.setFieldValue('surpreso', 'CARA')
    show.setFieldValue('sumir', 'MODO')
    await waitFor(() => expect(labels(show)).toEqual(['Sumir']))
    expect(labels(face)).toEqual(['Carinha'])
    // A palavra não é campo do programa: não é salva nem vira dado do chapéu.
    const saved = Blockly.serialization.blocks.save(hat) as { fields?: Record<string, unknown> }
    expect(Object.keys(saved.fields ?? {})).toEqual(['QUEM'])
    workspace.dispose()
  })
})

describe('falas gravadas (C5)', () => {
  const som = (recordedSpeech: boolean) => {
    const drawer = faiscaToolbox(undefined, { recordedSpeech }).contents[3]
    if (drawer?.kind !== 'category') throw new Error('gaveta Som esperada')
    return drawer.contents.map((entry) => ('type' in entry ? entry.type : ''))
  }

  test('sem a autorização dos responsáveis, o "falar" nem aparece na paleta', () => {
    expect(som(false)).toEqual(['sz_cv_som', 'sz_cv_nota'])
    expect(som(true)).toEqual(['sz_cv_falar', 'sz_cv_som', 'sz_cv_nota'])
  })

  test('com a autorização, o menu oferece "gravar uma fala", que escolhe o som guardado', () => {
    type Ws = Blockly.Workspace & {
      __szAssets?: () => unknown[]
      __szRecordSpeech?: (onSaved: (name: string) => void) => void
    }
    const workspace = new Blockly.Workspace() as Ws
    const recorded = [
      {
        name: 'fala-1',
        kind: 'audio',
        dataUrl: 'data:audio/webm;base64,AA',
        id: 'a',
        source: 'upload',
      },
    ]
    workspace.__szAssets = () => recorded
    const block = workspace.newBlock('sz_cv_falar')
    const field = block.getField('GRAV') as Blockly.FieldDropdown
    const values = () => field.getOptions(false).map(([, value]) => value)
    // Sem o gravador ligado (a escolha dos pais), só as falas que já existem.
    expect(values()).toEqual(['fala-1'])
    let opened = 0
    let saveAs: ((name: string) => void) | undefined
    workspace.__szRecordSpeech = (onSaved) => {
      opened += 1
      saveAs = onSaved
    }
    expect(values()).toEqual(['fala-1', 'fala-nova'])
    // Carregar, colar ou reconstruir com "fala-nova" não abre o gravador nem muda o bloco.
    block.setFieldValue('fala-nova', 'GRAV')
    expect(opened).toBe(0)
    expect(block.getFieldValue('GRAV')).toBe('fala-1')
    // Só a escolha no menu dispara a ação: abre o gravador e o bloco continua com o que tinha.
    const choose = field as unknown as {
      onItemSelected_(menu: unknown, item: { getValue(): string }): void
    }
    choose.onItemSelected_(null, { getValue: () => 'fala-nova' })
    expect(opened).toBe(1)
    expect(block.getFieldValue('GRAV')).toBe('fala-1')
    recorded.push({ ...recorded[0]!, id: 'b', name: 'fala-2' })
    saveAs?.('fala-2')
    expect(block.getFieldValue('GRAV')).toBe('fala-2')
    workspace.dispose()
  })
})

describe('os blocos da aula (C7)', () => {
  test('só os blocos liberados entram, e a gaveta vazia some', () => {
    const allowBlocks = ['sz_cv_andar', 'sz_cv_pular', 'sz_frame_cv_comecar']
    const toolbox = faiscaToolbox(undefined, {
      allowed: (type) =>
        isPaletteBlockAllowed(type, { level: 'avancado-3d', revealed: false, allowBlocks }),
    })
    expect(toolbox.contents.map((c) => c.name)).toEqual(
      CENA_DRAWERS.slice(0, 2).map((drawer) => drawer.name),
    )
    const types = toolbox.contents.flatMap((c) =>
      c.contents.map((entry) => ('type' in entry ? entry.type : '')),
    )
    expect(types.sort()).toEqual([...allowBlocks].sort())
  })
})
