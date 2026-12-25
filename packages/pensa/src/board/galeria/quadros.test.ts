import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { faiscaStarterBoard } from '../faiscaStarterBoard'
import {
  HISTORIAS_DO_EXPLORADOR,
  type HistoriaDoExplorador,
  historiaParaOEstudio,
  ideiaDaHistoria,
  ideiaNova,
  nomesDaIdeia,
  quadroQueFalta,
  quadrosDaIdeia,
} from './quadros'

const primeira = HISTORIAS_DO_EXPLORADOR[0] as HistoriaDoExplorador

function comFigura(doc: PensaBoardDocument, quadro: string, figura: string): PensaBoardDocument {
  const grupo = doc.nodes.find((node) => node.kind === 'group' && node.text === quadro)
  if (!grupo) throw new Error(quadro)
  return {
    ...doc,
    nodes: [
      ...doc.nodes,
      {
        ...pensaBoardNode('text', grupo.x + 40, 200),
        labels: [`figura:${figura}`],
        groupId: grupo.id,
      },
    ],
  }
}

test('a ideia nova nasce com os três quadros vazios: a pergunta da plataforma não conta', () => {
  const doc = ideiaNova('Minha ideia')
  expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
  const quadros = quadrosDaIdeia(doc)
  expect(quadros?.map((quadro) => quadro.coisas.length)).toEqual([0, 0, 0])
  expect(quadros && quadroQueFalta(quadros)).toBe(0)
})

test('as quatro histórias prontas abrem com o Começo feito e têm figura', () => {
  const publico = join(import.meta.dir, '../../../../community-kids/public/ilustra/explorador')
  for (const historia of HISTORIAS_DO_EXPLORADOR) {
    const doc = ideiaDaHistoria(historia, historia.titulo)
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
    const quadros = quadrosDaIdeia(doc)
    expect([historia.id, quadros && quadroQueFalta(quadros)]).toEqual([historia.id, 1])
    expect(nomesDaIdeia(quadros)[0]).toBe(historia.titulo)
    expect([historia.id, existsSync(join(publico, `${historia.arte}.svg`))]).toEqual([
      historia.id,
      true,
    ])
  }
})

test('com os três quadros feitos, a história vai ao Estúdio com quem e onde', () => {
  let doc = ideiaDaHistoria(primeira, 'O sapo')
  doc = comFigura(comFigura(doc, 'Acontece', 'robo'), 'Final', 'estrela')
  const quadros = quadrosDaIdeia(doc)
  expect(quadros && quadroQueFalta(quadros)).toBeNull()
  expect(historiaParaOEstudio(doc)).toMatchObject({
    titulo: 'O sapo',
    quem: 'sapo',
    onde: 'lagoa',
    passos: [{ figura: 'robo' }, { figura: null }, { figura: 'estrela' }],
  })
})

test('o quadro que veio da Faísca também é lido; sem os três grupos, não é história', () => {
  expect(quadrosDaIdeia(faiscaStarterBoard()) !== null).toBe(true)
  const doc = ideiaNova('x')
  expect(
    quadrosDaIdeia({ ...doc, nodes: doc.nodes.filter((node) => node.text !== 'Final') }),
  ).toBeNull()
})
