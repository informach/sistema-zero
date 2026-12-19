import { describe, expect, test } from 'bun:test'
import { CENA_READY_ART } from '@sistemazero/core/cena-art'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import {
  PensaBoardDocumentSchema,
  pensaBoardNode,
  readPensaFaiscaStory,
} from '@sistemazero/core/pensa'
import {
  clearFaiscaSlot,
  FAISCA_ACTIONS,
  FAISCA_CHARACTERS,
  FAISCA_PLACES,
  faiscaActionCaption,
  faiscaActionsTitle,
  faiscaCaptionIsFree,
  faiscaEmptyBoard,
  faiscaItemName,
  faiscaNextSlot,
  faiscaSlots,
  faiscaStory,
  setFaiscaCaption,
  setFaiscaItem,
  simplifyStroke,
  upgradeFaiscaBoard,
} from './model'

function view(doc = faiscaEmptyBoard()) {
  const slots = faiscaSlots(doc)
  if (!slots) throw Error('o quadro devia caber nos lugares')
  return slots
}
function put(
  doc: ReturnType<typeof faiscaEmptyBoard>,
  slot: Parameters<typeof setFaiscaItem>[2],
  input: Parameters<typeof setFaiscaItem>[3],
) {
  return setFaiscaItem(doc, view(doc), slot, input).doc
}

describe('figuras e ações', () => {
  test('toda figura da Cena Viva entra, com as novas, na prancha certa', () => {
    const ids = [...FAISCA_CHARACTERS, ...FAISCA_PLACES].map((figure) => figure.id)
    expect(new Set(ids).size).toBe(CENA_READY_ART.length)
    expect(FAISCA_CHARACTERS.slice(0, 3).map((figure) => figure.id)).toEqual([
      'sapo',
      'gato',
      'cachorro',
    ])
    expect(FAISCA_PLACES[0]?.id).toBe('lagoa')
    expect(FAISCA_PLACES.every((figure) => figure.kind === 'place')).toBe(true)
  })

  test('cada ação tem ícone da Cena Viva e frase', () => {
    for (const action of FAISCA_ACTIONS) {
      expect(CENA_ICONS[action.icon]).toStartWith('data:image/svg+xml')
      expect(action.verb.length).toBeGreaterThan(0)
    }
    expect(new Set(FAISCA_ACTIONS.map((action) => action.id)).size).toBe(FAISCA_ACTIONS.length)
  })
})

describe('o documento', () => {
  test('o quadro vazio tem os cinco lugares e passa no schema', () => {
    const doc = faiscaEmptyBoard()
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    expect(faiscaNextSlot(view(doc))?.id).toBe('quem')
  })

  test('figura, ação, desenho e balão entram um por lugar e passam no schema', () => {
    let doc = faiscaEmptyBoard()
    doc = put(doc, 'quem', { figure: 'sapo' })
    doc = put(doc, 'onde', { figure: 'lagoa', caption: 'Uma lagoa cheia de flores' })
    doc = put(doc, 'primeiro', {
      action: 'pular',
      caption: faiscaActionCaption('pular', view(doc).items.quem),
    })
    doc = put(doc, 'depois', {
      strokes: [
        [
          { x: 1, y: 2 },
          { x: 30, y: 40 },
        ],
      ],
    })
    doc = setFaiscaCaption(doc, view(doc), 'final', 'Os dois brincam até a noite chegar')
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    const slots = view(doc)
    expect(slots.items.quem?.figure).toBe('sapo')
    expect(slots.items.primeiro?.caption).toBe('O sapo pula')
    expect(slots.items.depois?.strokes?.[0]).toHaveLength(2)
    expect(slots.items.final?.caption).toBe('Os dois brincam até a noite chegar')
    expect(faiscaNextSlot(slots)).toBeNull()
  })

  test('trocar mantém o mesmo nó e o balão; apagar esvazia o lugar', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { figure: 'gato', caption: 'Meu gato' })
    const id = view(doc).items.quem?.nodeId
    doc = put(doc, 'quem', { figure: 'sapo' })
    expect(view(doc).items.quem).toMatchObject({ nodeId: id, figure: 'sapo', caption: 'Meu gato' })
    doc = clearFaiscaSlot(doc, view(doc), 'quem')
    expect(view(doc).items.quem).toBeNull()
  })

  test('o balão sozinho que fica vazio some', () => {
    const empty = faiscaEmptyBoard()
    let doc = setFaiscaCaption(empty, view(empty), 'depois', 'Ele encontra um amigo')
    expect(view(doc).items.depois).not.toBeNull()
    doc = setFaiscaCaption(doc, view(doc), 'depois', '   ')
    expect(view(doc).items.depois).toBeNull()
  })

  test('mudar quem vai brincar atualiza a frase das ações, não a da criança', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { figure: 'gato' })
    doc = put(doc, 'primeiro', { action: 'pular', caption: 'O gato pula' })
    doc = put(doc, 'depois', { action: 'andar', caption: 'O gatinho passeia' })
    doc = put(doc, 'quem', { figure: 'sapo' })
    expect(view(doc).items.primeiro?.caption).toBe('O sapo pula')
    expect(view(doc).items.depois?.caption).toBe('O gatinho passeia')
    doc = clearFaiscaSlot(doc, view(doc), 'quem')
    expect(view(doc).items.primeiro?.caption).toBe('Alguém pula')
  })

  test('quadro que não cabe nos lugares devolve null (abre no quadro livre)', () => {
    const doc = put(faiscaEmptyBoard(), 'quem', { figure: 'sapo' })
    const group = view(doc).groups.quem
    const extra = { ...pensaBoardNode('text', 60, 60), text: 'outro', groupId: group }
    expect(faiscaSlots({ ...doc, nodes: [...doc.nodes, extra] })).toBeNull()
    const loose = pensaBoardNode('text', 60, 60)
    expect(faiscaSlots({ ...doc, nodes: [...doc.nodes, loose] })).toBeNull()
    const lagoaEmQuem = put(faiscaEmptyBoard(), 'quem', { figure: 'lagoa' })
    expect(faiscaSlots(lagoaEmQuem)).toBeNull()
    expect(faiscaSlots({ version: 1, title: 'x', nodes: [], links: [] })).toBeNull()
  })
})

describe('o desenho do Pinta ("Minhas criações")', () => {
  const WEBP = 'data:image/webp;base64,UklGRgAAAA'

  test('entra como imagem com a origem, troca pelo mesmo nó e sai', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { image: WEBP, source: 'sol-1' })
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    const item = view(doc).items.quem
    expect(item).toMatchObject({ image: WEBP, figure: null, action: null, strokes: null })
    const node = doc.nodes.find((n) => n.id === item?.nodeId)
    expect(node?.kind).toBe('image')
    expect(node?.labels).toEqual(['pinta:sol-1'])
    expect(faiscaItemName(item ?? null, null)).toBe('o desenho')
    doc = put(doc, 'quem', { figure: 'sapo' })
    expect(view(doc).items.quem).toMatchObject({
      nodeId: item?.nodeId,
      figure: 'sapo',
      image: null,
    })
    doc = clearFaiscaSlot(doc, view(doc), 'quem')
    expect(view(doc).items.quem).toBeNull()
  })

  test('com o desenho em Quem, a ação diz "o desenho"', () => {
    const doc = put(faiscaEmptyBoard(), 'quem', { image: WEBP, source: 'sol-1' })
    expect(faiscaActionCaption('pular', view(doc).items.quem)).toBe('O desenho pula')
  })

  test('a origem longa demais fica sem etiqueta; uma etiqueta que não é do Pinta não cabe', () => {
    const doc = put(faiscaEmptyBoard(), 'onde', { image: WEBP, source: 'x'.repeat(80) })
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    const id = view(doc).items.onde?.nodeId
    expect(doc.nodes.find((n) => n.id === id)?.labels).toEqual([])
    const outra = {
      ...doc,
      nodes: doc.nodes.map((n) => (n.id === id ? { ...n, labels: ['figura:sapo'] } : n)),
    }
    expect(faiscaSlots(outra)).toBeNull()
  })

  test('a ponte com o Estúdio lê o Quem desenhado como figura nula', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { image: WEBP, source: 'sol-1' })
    doc = put(doc, 'primeiro', { action: 'pular' })
    const story = readPensaFaiscaStory(doc)
    expect(story?.quem).toBeNull()
    expect(story?.personagemPintaId).toBe('sol-1')
    expect(story?.passos[0]).toEqual({ lugar: 'primeiro', acao: 'pular', figura: null })
  })
})

describe('o quadro antigo da Faísca', () => {
  function old() {
    const quem = { ...pensaBoardNode('group', 40, 40), text: 'Quem?' }
    const onde = { ...pensaBoardNode('group', 520, 40), text: 'Onde?' }
    const acontece = { ...pensaBoardNode('group', 40, 360), text: 'O que acontece?' }
    const passos = ['Primeiro', 'Depois', 'No final'].map((text, index) => ({
      ...pensaBoardNode('text', 80 + index * 260, 420),
      text,
      groupId: acontece.id,
    }))
    const links = [
      { id: crypto.randomUUID(), from: passos[0]!.id, to: passos[1]!.id, label: '' },
      { id: crypto.randomUUID(), from: passos[1]!.id, to: passos[2]!.id, label: '' },
    ]
    return {
      version: 1 as const,
      title: 'Minha ideia',
      nodes: [quem, onde, acontece, ...passos],
      links,
      quem,
      onde,
    }
  }

  test('o inicial intocado vira os cinco lugares', () => {
    const { quem: _q, onde: _o, ...doc } = old()
    const next = upgradeFaiscaBoard(doc)
    expect(PensaBoardDocumentSchema.safeParse(next).success).toBe(true)
    expect(faiscaSlots(next)).not.toBeNull()
    expect(next.links).toHaveLength(0)
  })

  test('leva o que a criança pôs em Quem e Onde', () => {
    const { quem, onde, ...doc } = old()
    const drawing = {
      ...pensaBoardNode('drawing', 60, 60),
      strokes: [[{ x: 1, y: 1 }]],
      groupId: quem.id,
    }
    const text = { ...pensaBoardNode('text', 560, 60), text: 'Na praia', groupId: onde.id }
    const next = upgradeFaiscaBoard({ ...doc, nodes: [...doc.nodes, drawing, text] })
    const slots = view(next)
    expect(slots.items.quem?.nodeId).toBe(drawing.id)
    expect(slots.items.onde?.caption).toBe('Na praia')
  })

  test('preserva a organização do quadro livre ao voltar à Faísca', () => {
    const { quem, onde: _onde, ...doc } = old()
    const card = { ...pensaBoardNode('text'), groupId: quem.id, text: 'Uma ideia' }
    const [first, second] = doc.links
    for (const changed of [
      { ...doc, nodes: [...doc.nodes, { ...card, labels: ['meu time'] }] },
      { ...doc, nodes: [...doc.nodes, { ...card, reference: 'https://example.org/' }] },
      { ...doc, nodes: [...doc.nodes, { ...card, text: 'x'.repeat(121) }] },
      {
        ...doc,
        nodes: doc.nodes.map((n) => (n.text === 'Depois' ? { ...n, text: 'Primeiro' } : n)),
      },
      {
        ...doc,
        nodes: doc.nodes.map((n) => (n.text === 'Depois' ? { ...n, role: 'question' } : n)),
      },
      { ...doc, links: [{ ...first!, label: 'escolha' }, second!] },
      { ...doc, links: [first!, { ...second!, to: first!.from }] },
    ]) {
      const parsed = PensaBoardDocumentSchema.parse(changed)
      expect(upgradeFaiscaBoard(parsed)).toBe(parsed)
    }
  })

  test('o quadro de cinco lugares com conteúdo do editor livre reabre livre', () => {
    const doc = put(faiscaEmptyBoard(), 'quem', { figure: 'sapo' })
    const { groups, items } = view(doc)
    const attached = {
      id: crypto.randomUUID(),
      from: items.quem!.nodeId,
      to: groups.onde,
      label: 'Destino',
    }
    expect(faiscaSlots({ ...doc, links: [attached] })).toBeNull()
    for (const change of [
      { labels: ['projeto'] },
      { text: 'x'.repeat(121) },
      { role: 'decision' as const },
      { reference: 'https://example.org/' },
    ]) {
      const nodes = doc.nodes.map((n) => (n.id === items.quem!.nodeId ? { ...n, ...change } : n))
      expect(faiscaSlots({ ...doc, nodes })).toBeNull()
    }
  })

  test('quadro mexido fora disso fica como está', () => {
    const { quem, ...doc } = old()
    const two = [0, 1].map(() => ({
      ...pensaBoardNode('text', 60, 60),
      text: 'x',
      groupId: quem.id,
    }))
    const crowded = { ...doc, nodes: [...doc.nodes, ...two] }
    expect(upgradeFaiscaBoard(crowded)).toBe(crowded)
    const renamed = {
      ...doc,
      nodes: doc.nodes.map((node) => (node.text === 'Depois' ? { ...node, text: 'Aí' } : node)),
    }
    expect(upgradeFaiscaBoard(renamed)).toBe(renamed)
  })
})

describe('as frases', () => {
  test('nome, título das ações e balão livre', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { figure: 'sapo' })
    doc = put(doc, 'primeiro', { action: 'pular', caption: 'O sapo pula' })
    const slots = view(doc)
    expect(faiscaItemName(slots.items.primeiro, slots.items.quem)).toBe('o sapo pulando')
    expect(faiscaActionsTitle('depois', slots.items.quem)).toBe('E depois, o que o sapo faz?')
    expect(faiscaActionsTitle('depois', null)).toBe('E depois, o que acontece?')
    expect(faiscaCaptionIsFree(slots.items.primeiro, slots.items.quem)).toBe(false)
    expect(
      faiscaCaptionIsFree({ ...slots.items.primeiro!, caption: 'Pula alto' }, slots.items.quem),
    ).toBe(true)
  })

  test('a história separa o que a plataforma diz do que a criança escreveu', () => {
    let doc = put(faiscaEmptyBoard(), 'quem', { figure: 'sapo' })
    doc = put(doc, 'onde', { figure: 'lagoa' })
    doc = put(doc, 'primeiro', { action: 'pular', caption: 'O sapo pula' })
    doc = setFaiscaCaption(doc, view(doc), 'depois', 'Ele acha o Rafael')
    const pages = faiscaStory(view(doc))
    expect(pages.map((page) => page.label)).toEqual(['Começo', 'Primeiro', 'Depois', 'No final'])
    expect(pages[0]?.text).toBe('Esta é a história do sapo, na lagoa.')
    expect(pages[1]?.text).toBe('Primeiro: O sapo pula.')
    expect(pages[1]?.freeText).toBeNull()
    expect(pages[2]?.text).toBe('Depois: a ideia.')
    expect(pages[2]?.freeText).toBe('Ele acha o Rafael')
    expect(pages[3]?.text).toBe('No final: ainda vazio.')
  })
})

test('simplifyStroke tira pontos da reta e respeita o teto', () => {
  const line = Array.from({ length: 100 }, (_, i) => ({ x: i, y: i }))
  expect(simplifyStroke(line)).toHaveLength(2)
  const zigzag = Array.from({ length: 5000 }, (_, i) => ({ x: i % 3000, y: (i % 2) * 50 }))
  expect(simplifyStroke(zigzag).length).toBeLessThanOrEqual(2000)
})

test('a leitura da ponte (core) vê a mesma história que o quadro, sem o texto da criança', () => {
  let doc = faiscaEmptyBoard()
  const step = (
    slot: 'quem' | 'onde' | 'primeiro' | 'depois' | 'final',
    input: Parameters<typeof setFaiscaItem>[3],
  ) => {
    const view = faiscaSlots(doc)
    if (!view) throw new Error('quadro fora dos lugares')
    doc = setFaiscaItem(doc, view, slot, input).doc
  }
  step('quem', { figure: 'sapo' })
  step('onde', { figure: 'lagoa' })
  step('primeiro', { action: 'pular', caption: 'O sapo pula alto no meu quintal' })
  step('depois', { figure: 'peixe' })
  step('final', {
    strokes: [
      [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
      ],
    ],
  })
  doc = { ...doc, title: 'O sapo' }
  const view = faiscaSlots(doc)
  const story = readPensaFaiscaStory(doc)
  expect(view).not.toBeNull()
  expect(story).toEqual({
    titulo: 'O sapo',
    quem: view?.items.quem?.figure ?? null,
    onde: view?.items.onde?.figure ?? null,
    passos: (['primeiro', 'depois', 'final'] as const).map((lugar) => ({
      lugar,
      acao: view?.items[lugar]?.action ?? null,
      figura: view?.items[lugar]?.figure ?? null,
    })),
  })
  expect(story?.passos.map((passo) => [passo.acao, passo.figura])).toEqual([
    ['pular', null],
    [null, 'peixe'],
    [null, null],
  ])
  expect(JSON.stringify(story)).not.toContain('quintal')
  expect(
    readPensaFaiscaStory({ ...doc, nodes: doc.nodes.filter((node) => node.kind !== 'group') }),
  ).toBeNull()
})
