import { describe, expect, test } from 'bun:test'
import { PensaBoardDocumentSchema, pensaBoardNode } from '@sistemazero/core/pensa'
import {
  ADULT_QUESTION_PLACES,
  addCard,
  addMedia,
  adultExampleBoard,
  adultStarterBoard,
  linkCards,
  moveCard,
  moveInList,
  questionNode,
  realign,
  referenceLink,
  setCardGroup,
  setCardLabels,
  titleFollowsIdea,
  writeIdea,
} from './model'

const valid = (doc: unknown) => PensaBoardDocumentSchema.safeParse(doc).success

describe('o quadro do Pensa do Família, lote B', () => {
  test('o título acompanha a ideia até ser escrito à mão', () => {
    let doc = writeIdea(adultStarterBoard(), 'Quero criar um jogo em que um robô limpa a praia')
    expect(doc.title).toBe('Um robô limpa a')
    doc = writeIdea(doc, 'Quero criar um jogo em que um gato pula muros altos')
    expect(doc.title).toBe('Um gato pula muros')
    doc = { ...doc, title: 'Gato saltador' }
    expect(titleFollowsIdea(doc)).toBe(false)
    doc = writeIdea(doc, 'Quero criar um jogo em que um gato voa')
    expect(doc.title).toBe('Gato saltador')
    doc = writeIdea(adultStarterBoard(), 'Uma ideia')
    doc = writeIdea(doc, '')
    expect(doc.title).toBe('Minha ideia')
    expect(doc.nodes).toHaveLength(0)
  })
  test('+ Cartão só nasce com texto e vira Anotação', () => {
    expect(addCard(adultStarterBoard(), 10, 10, '  ')).toBeNull()
    const added = addCard(adultStarterBoard(), 10, 10, 'Olhar o mar')
    expect(added?.doc.nodes[0]?.slot).toBe('anotacao')
    expect(valid(added?.doc)).toBe(true)
  })
  test('alinhar põe as perguntas nos lugares delas e o resto em fileiras', () => {
    let doc = adultExampleBoard()
    doc = { ...doc, nodes: doc.nodes.map((node) => ({ ...node, x: 3000, y: 3000 })) }
    const extra = addCard(doc, 0, 0, 'Nota solta')
    if (!extra) throw new Error('sem cartão')
    const aligned = realign(extra.doc)
    expect(questionNode(aligned, 'ideia')).toMatchObject(ADULT_QUESTION_PLACES.ideia)
    expect(questionNode(aligned, 'decisao')).toMatchObject(ADULT_QUESTION_PLACES.decisao)
    expect(aligned.nodes.find((node) => node.id === extra.id)).toMatchObject({ x: 40, y: 920 })
    expect(aligned.links).toEqual(extra.doc.links)
    expect(valid(aligned)).toBe(true)
  })
  test('a ordem da Lista troca vizinhos sem mexer no lugar do quadro', () => {
    const doc = adultExampleBoard()
    const [a, b] = doc.nodes
    const moved = moveInList(doc, b?.id ?? '', -1)
    expect(moved.nodes.slice(0, 2).map((n) => n.id)).toEqual([b?.id ?? '', a?.id ?? ''])
    expect(moved.nodes[0]).toEqual(b as never)
    expect(moveInList(doc, a?.id ?? '', -1)).toBe(doc)
  })
  test('grupos, ligações, etiquetas e referências', () => {
    let doc = adultExampleBoard()
    const [ideia, personagem] = doc.nodes
    doc = setCardGroup(doc, personagem?.id ?? '', { name: 'Jogador' })
    const group = doc.nodes.find((node) => node.kind === 'group')
    expect(group?.text).toBe('Jogador')
    expect(doc.nodes.find((n) => n.id === personagem?.id)?.groupId).toBe(group?.id ?? null)
    const moved = moveCard(doc, group?.id ?? '', 10, 20)
    expect(moved.nodes.find((n) => n.id === personagem?.id)?.x).toBe((personagem?.x ?? 0) + 10)
    doc = setCardGroup(doc, personagem?.id ?? '', null)
    expect(doc.nodes.find((n) => n.id === personagem?.id)?.groupId).toBeNull()
    expect(linkCards(doc, ideia?.id ?? '', personagem?.id ?? '')).toBe(doc)
    doc = setCardLabels(doc, ideia?.id ?? '', ['Testar', 'testar', ' ', 'Velocidade'])
    expect(doc.nodes[0]?.labels).toEqual(['Testar', 'Velocidade'])
    expect(referenceLink('http://exemplo.com')).toBeNull()
    expect(referenceLink('https://exemplo.com/x')).toBe('https://exemplo.com/x')
    expect(valid(doc)).toBe(true)
  })
  test('desenho e imagem entram como cartões válidos', () => {
    const drawing = addMedia(adultStarterBoard(), { strokes: [[{ x: 1, y: 2 }]] })
    expect(valid(drawing?.doc)).toBe(true)
    const image = addMedia(adultStarterBoard(), { image: 'data:image/png;base64,iVBORw0KGgo=' })
    expect(valid(image?.doc)).toBe(true)
    expect(
      addMedia(
        {
          ...adultStarterBoard(),
          nodes: Array.from({ length: 100 }, () => pensaBoardNode('text')),
        },
        { image: 'x' },
      ),
    ).toBeNull()
  })
})
