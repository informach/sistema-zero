import { describe, expect, test } from 'bun:test'
import { PensaBoardDocumentSchema, pensaBoardNode } from '@sistemazero/core/pensa'
import {
  adultCardKind,
  adultExampleBoard,
  adultStarterBoard,
  duplicateNode,
  hasUsefulText,
  isPreChangeBoard,
  manualMissions,
  planCandidates,
  questionNode,
  suggestedTitle,
  writeQuestion,
} from './model'

describe('o quadro do Pensa do Família', () => {
  test('a ideia nova começa vazia e válida, sem guardar as perguntas', () => {
    const doc = adultStarterBoard()
    expect(doc.title).toBe('Minha ideia')
    expect(doc.nodes).toHaveLength(0)
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    expect(hasUsefulText(doc)).toBe(false)
  })
  test('escrever cria o cartão da pergunta; apagar o texto o tira quando não tem mais nada', () => {
    let doc = writeQuestion(adultStarterBoard(), 'ideia', 'Quero criar um jogo em que')
    expect(questionNode(doc, 'ideia')?.slot).toBe('ideia')
    doc = writeQuestion(doc, 'personagem', '')
    expect(doc.nodes).toHaveLength(1)
    doc = writeQuestion(doc, 'ideia', '   ')
    expect(doc.nodes).toHaveLength(0)
  })
  test('o cartão com ligação ou etiqueta fica mesmo sem texto', () => {
    let doc = writeQuestion(adultStarterBoard(), 'desafio', 'Caranguejos')
    const node = questionNode(doc, 'desafio')
    doc = { ...doc, nodes: doc.nodes.map((item) => ({ ...item, labels: ['Testar depois'] })) }
    doc = writeQuestion(doc, 'desafio', '')
    expect(doc.nodes.map((item) => item.id)).toEqual([node?.id ?? ''])
    expect(doc.nodes[0]?.text).toBe('')
  })
  test('Decisão e Dúvida usam o tipo de sempre, sem lugar', () => {
    const doc = writeQuestion(
      writeQuestion(adultStarterBoard(), 'decisao', 'Só setas'),
      'duvida',
      'Mais rápido?',
    )
    expect(doc.nodes.map(adultCardKind)).toEqual(['dec', 'duv'])
    expect(doc.nodes.every((node) => !node.slot)).toBe(true)
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
  })
  test('o título sugerido tira o começo da frase e fica com quatro palavras', () => {
    expect(suggestedTitle('Quero criar um jogo em que uma tartaruga corre até o mar.')).toBe(
      'Uma tartaruga corre até',
    )
    expect(suggestedTitle('corrida até o mar!')).toBe('Corrida até o mar')
    expect(suggestedTitle('Quero criar um jogo em que')).toBeNull()
    expect(suggestedTitle('   ')).toBeNull()
  })
  test('duplicar uma pergunta vira anotação, para o quadro continuar válido', () => {
    const doc = writeQuestion(adultStarterBoard(), 'vencer', 'Chegar à água')
    const id = doc.nodes[0]?.id ?? ''
    const copy = duplicateNode(doc, id)
    expect(copy.nodes.map((node) => node.slot)).toEqual(['vencer', 'anotacao'])
    expect(PensaBoardDocumentSchema.safeParse(copy).success).toBe(true)
  })
  test('o plano usa só os cartões escolhidos com texto, uma missão por cartão', () => {
    const doc = adultExampleBoard()
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    const ids = planCandidates(doc).map(({ node }) => node.id)
    expect(planCandidates(doc)[0]?.kind).toBe('main')
    const escolhidos = ids.filter((id) => id !== questionNode(doc, 'desafio')?.id)
    const missions = manualMissions(doc, escolhidos)
    expect(missions).toHaveLength(5)
    expect(missions.some((mission) => mission.text.includes('caranguejos atravessam'))).toBe(false)
    expect(missions.every((mission) => mission.from.length === 1 && !mission.later)).toBe(true)
  })
  test('o quadro de antes da mudança é o que tem cartões sem nenhuma pergunta', () => {
    expect(isPreChangeBoard(adultStarterBoard())).toBe(false)
    expect(isPreChangeBoard({ ...adultStarterBoard(), nodes: [pensaBoardNode('text')] })).toBe(true)
    expect(isPreChangeBoard(adultExampleBoard())).toBe(false)
  })
})
