/** As contas puras do Molda do Inventor (17/12/2026). */
import { describe, expect, test } from 'bun:test'
import { INVENTOR_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { renameSceneNode, transformSceneNodes } from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { setSceneNodesNoContact } from '../../../../scene/inventorFormat'
import { identityMatrix } from '../../../../scene/matrix'
import { addScenePrimitiveStacked, stretchSceneNodes } from '../../../../scene/placement'
import { adjustScene } from '../sceneAdjustment'
import {
  INVENTOR_PIECES,
  inventorAlinharPar,
  inventorArquivo,
  inventorBounds,
  inventorCameraMostra,
  inventorCasas,
  inventorCerca,
  inventorComMovimento,
  inventorComparacao,
  inventorCoresDa,
  inventorEixos,
  inventorGiro,
  inventorGiroTexto,
  inventorMedidas,
  inventorMedidasTexto,
  inventorModelo,
  inventorMovimento,
  inventorNomeDaVersao,
  inventorPalco,
  inventorPar,
  inventorParceiro,
  inventorPartesDaVersao,
  inventorPlanoDoHost,
  inventorRelacao,
  inventorRobo,
  paintSceneTop,
} from './inventorScene'

const empty = () => createSceneProject({ kind: 'empty', name: 'Drone' })
const nodeId = (doc: MoldaSceneDocument, name: string) => doc.nodes.find((n) => n.name === name)!.id

function move(doc: MoldaSceneDocument, id: string, d: [number, number, number]) {
  const delta = identityMatrix()
  delta[12] = d[0]
  delta[13] = d[1]
  delta[14] = d[2]
  return transformSceneNodes(doc, [id], delta)
}

/** Um corpo no meio e dois braços espelhados, um de cada lado. */
function drone() {
  let doc = addScenePrimitiveStacked(empty(), 'box', 'corpo', [])
  doc = addScenePrimitiveStacked(doc, 'box', 'braço esquerdo', [])
  doc = addScenePrimitiveStacked(doc, 'box', 'braço direito', [])
  const corpo = nodeId(doc, 'corpo')
  const esq = nodeId(doc, 'braço esquerdo')
  const dir = nodeId(doc, 'braço direito')
  // Corpo em x −1..1; braços em x −4..−2 e 2..4, na mesma fileira.
  const at = (id: string, x: number) => {
    const b = inventorBounds(doc, [id])!
    doc = move(doc, id, [x - b.min[0], -b.min[1], -1 - b.min[2]])
  }
  at(corpo, -1)
  at(esq, -4)
  at(dir, 2)
  return { doc, corpo, esq, dir }
}

describe('vistas e câmera do jogo', () => {
  test('o palco de cada vista e da câmera do jogo', () => {
    expect(inventorPalco('montar', 'perspectiva', 'lado')).toEqual({ view: 'mesa', quad: false })
    expect(inventorPalco('montar', 'frente', 'lado')).toEqual({ view: 'front', quad: false })
    expect(inventorPalco('pintar', 'lado', 'lado')).toEqual({ view: 'right', quad: false })
    expect(inventorPalco('animar', 'cima', 'lado')).toEqual({ view: 'top', quad: false })
    expect(inventorPalco('montar', 'quatro', 'lado')).toEqual({ view: 'mesa', quad: true })
    // No Conferir a vista é a câmera do jogo, sem as 4 vistas.
    expect(inventorPalco('conferir', 'quatro', 'lado')).toEqual({ view: 'front', quad: false })
    expect(inventorPalco('conferir', 'quatro', 'cima')).toEqual({ view: 'top', quad: false })
    expect(inventorPalco('conferir', 'quatro', 'perspectiva')).toEqual({
      view: 'mesa',
      quad: false,
    })
  })
})

describe('medidas, casas e eixos', () => {
  test('o bloco novo: 1 × 1 × 1, numa casa, eixos a partir do canto A1, sem negativo', () => {
    const { doc, corpo } = drone()
    const b = inventorBounds(doc, [corpo])!
    const m = inventorMedidas(b)
    expect(m).toEqual({ largura: 1, altura: 1, fundo: 1 })
    expect(inventorMedidasTexto(m)).toBe('1 × 1 × 1')
    expect(inventorCasas(b, 5)).toBe('na casa C3')
    expect(inventorEixos(b, 5)).toEqual({ x: 2, y: 0, z: 2 })
    const alto = move(doc, corpo, [0, 1, 0])
    expect(inventorEixos(inventorBounds(alto, [corpo])!, 5).y).toBe(0.5)
    const largo = stretchSceneNodes(doc, [corpo], 0, 4)
    expect(inventorCasas(inventorBounds(largo, [corpo])!, 5)).toBe('nas casas C3 a D3')
    expect(inventorMedidasTexto(inventorMedidas(inventorBounds(largo, [corpo])!))).toBe('2 × 1 × 1')
  })

  test('o giro em oitavos e o texto em frações ou em graus', () => {
    const { doc, corpo } = drone()
    expect(inventorGiro(doc, corpo)).toBe(0)
    const girado = adjustScene(doc, [corpo], 'rotate', [0, 90, 0])
    expect(inventorGiro(girado, corpo)).toBe(2)
    expect(inventorGiroTexto(0, false)).toBe('sem giro')
    expect(inventorGiroTexto(2, false)).toBe('girada ¼')
    expect(inventorGiroTexto(1, true)).toBe('girada 45°')
    expect(inventorGiroTexto(4, false)).toBe('girada meia volta')
  })

  test('comparar a mudança: o que mudou e o que ficou igual', () => {
    const { doc, corpo } = drone()
    const antes = { bounds: inventorBounds(doc, [corpo])!, giro: 0 }
    const movido = { bounds: inventorBounds(move(doc, corpo, [1, 0, 0]), [corpo])!, giro: 0 }
    expect(inventorComparacao(antes, movido)).toEqual({
      mudou: ['o lugar'],
      igual: ['o tamanho', 'a proporção', 'a direção'],
    })
    const esticado = {
      bounds: inventorBounds(stretchSceneNodes(doc, [corpo], 1, 4), [corpo])!,
      giro: 0,
    }
    expect(inventorComparacao(antes, esticado).mudou).toEqual(['o tamanho', 'a proporção'])
  })
})

describe('par, relação e espelho de montagem', () => {
  test('o par pelo nome e, sem lado no nome, pela forma espelhada no meio da mesa', () => {
    const { doc, corpo, esq, dir } = drone()
    expect(inventorPar(doc, esq)).toBe(dir)
    expect(inventorPar(doc, dir)).toBe(esq)
    expect(inventorPar(doc, corpo)).toBeNull()
    const semNome = renameSceneNode(renameSceneNode(doc, esq, 'asa'), dir, 'aleta')
    expect(inventorPar(semNome, esq)).toBe(dir)
    // Fora do espelho (outra altura) não é par.
    expect(inventorPar(move(semNome, dir, [0, 2, 0]), esq)).toBeNull()
  })

  test('a relação com a outra peça em palavras e casas', () => {
    const { doc, corpo, esq, dir } = drone()
    expect(inventorParceiro(doc, esq)).toBe(dir)
    const a = inventorBounds(doc, [esq])!
    const b = inventorBounds(doc, [dir])!
    expect(inventorRelacao(a, b)).toEqual([
      'na mesma altura',
      'à esquerda, a 3 casas de distância',
      'no mesmo fundo',
    ])
    const emCima = move(doc, corpo, [0, 2, 0])
    expect(inventorRelacao(inventorBounds(emCima, [corpo])!, a)[0]).toBe('em cima')
    expect(INVENTOR_SCENE_COPY.side.relacao('braço direito', ['centrada'])).toBe(
      'Em relação ao braço direito: centrada.',
    )
  })

  test('alinhar o par: o outro lado fica espelhado, na mesma altura e no mesmo fundo', () => {
    const { doc, esq, dir } = drone()
    const movido = move(doc, esq, [-1, 1, 2])
    const alinhado = inventorAlinharPar(movido, esq, dir)
    const a = inventorBounds(alinhado, [esq])!
    const b = inventorBounds(alinhado, [dir])!
    expect(b.min[0]).toBeCloseTo(-a.max[0], 9)
    expect(b.min[1]).toBeCloseTo(a.min[1], 9)
    expect(b.min[2]).toBeCloseTo(a.min[2], 9)
  })
})

describe('conferir no jogo', () => {
  test('o modelo, o corpo sem as peças sem contato e o tamanho em casas', () => {
    const { doc, esq, dir } = drone()
    const inteiro = inventorModelo(doc)
    expect(inteiro.pecas).toBe(3)
    expect(inteiro.bounds!.max[0] - inteiro.bounds!.min[0]).toBe(8)
    expect(inventorCerca(8)).toBe('4 casas')
    expect(inventorCerca(5.2)).toBe('cerca de 2½ casas')
    const corpo = inventorModelo(setSceneNodesNoContact(doc, [esq, dir], true))
    expect(corpo.fora.sort()).toEqual(['braço direito', 'braço esquerdo'])
    expect(corpo.corpo!.max[0] - corpo.corpo!.min[0]).toBe(2)
  })

  test('o que a câmera mostra: de cima, a peça embaixo de outra fica escondida', () => {
    let { doc } = drone()
    doc = addScenePrimitiveStacked(doc, 'box', 'cúpula', [nodeId(doc, 'corpo')])
    expect(inventorCameraMostra(doc, 'cima')).toEqual({
      total: 4,
      vistas: 3,
      escondidas: ['corpo'],
    })
    expect(inventorCameraMostra(doc, 'lado').vistas).toBe(4)
    expect(inventorCameraMostra(doc, 'perspectiva').escondidas).toEqual([])
  })

  test('o robô fica na casa ao lado do modelo (1 casa por 2 blocos), dentro da mesa', () => {
    const { doc, corpo } = drone()
    // Só o corpo (x −1..1): à direita dele, na mesma fileira.
    const so = inventorBounds(doc, [corpo])!
    expect(inventorRobo(so, 5)).toEqual({ min: [1, 0, -1], max: [3, 4, 1] })
    // O drone inteiro (x −4..4) não deixa casa dos lados: o robô vai para a frente.
    expect(inventorRobo(inventorModelo(doc).bounds, 5)).toEqual({
      min: [-1, 0, 1],
      max: [1, 4, 3],
    })
    expect(inventorRobo(null, 5)).toEqual({ min: [-1, 0, -1], max: [1, 4, 1] })
  })
})

describe('animar e pintar', () => {
  test('um movimento por peça, com a velocidade; trocar substitui; parada tira', () => {
    const { doc, esq } = drone()
    const girando = inventorComMovimento(doc, esq, 'girar', 2, 'braço esquerdo')
    expect(inventorMovimento(girando, esq)).toMatchObject({ kind: 'girar', vel: 2 })
    expect(girando.animations).toHaveLength(1)
    const pulando = inventorComMovimento(girando, esq, 'pular', 1, 'braço esquerdo')
    expect(pulando.animations).toHaveLength(1)
    expect(inventorMovimento(pulando, esq)).toMatchObject({ kind: 'pular', vel: 1 })
    const balancando = inventorComMovimento(pulando, esq, 'balancar', 0.5, 'braço esquerdo')
    expect(inventorMovimento(balancando, esq)).toMatchObject({ kind: 'balancar', vel: 0.5 })
    const parada = inventorComMovimento(balancando, esq, 'nenhum', 1, 'braço esquerdo')
    expect(inventorMovimento(parada, esq)).toBeNull()
    expect(parada.animations ?? []).toHaveLength(0)
  })

  test('só o topo: a face de cima ganha a cor; a bola não tem topo', () => {
    const { doc, corpo } = drone()
    const topo = paintSceneTop(doc, corpo, [1, 0, 0, 1])!
    expect(inventorCoresDa(topo, corpo)).toMatchObject({ topo: '#FF0000', temTopo: true })
    expect(inventorCoresDa(topo, corpo).peca).not.toBe('#FF0000')
    // De novo no mesmo topo: troca a cor no material dele, sem criar outro.
    const outra = paintSceneTop(topo, corpo, [0, 0, 1, 1])!
    expect(outra.materials).toHaveLength(topo.materials.length)
    expect(inventorCoresDa(outra, corpo).topo).toBe('#0000FF')
    const bola = addScenePrimitiveStacked(doc, 'sphere', 'bola', [])
    expect(paintSceneTop(bola, bola.nodes.at(-1)!.id, [1, 0, 0, 1])).toBeNull()
  })
})

describe('trilho, plano, versões e arquivo', () => {
  test('as sete peças do protótipo, na ordem', () => {
    expect(INVENTOR_PIECES.map((piece) => piece.label)).toEqual([
      'Bloco',
      'Rampa',
      'Tubo',
      'Bola',
      'Cone',
      'Telhado',
      'Anel',
    ])
  })

  test('o plano do host: cada parte espera a anterior', () => {
    const plan = inventorPlanoDoHost([
      { id: 'corpo', name: 'Corpo e cúpula' },
      { id: 'id com espaço', name: 'Hélices' },
      { id: 'x', name: '  ' },
    ])
    expect(plan.map((part) => part.name)).toEqual(['Corpo e cúpula', 'Hélices'])
    expect(plan[0]!.dependsOn).toBeNull()
    expect(plan[1]!.dependsOn).toBe('corpo')
    expect(plan[1]!.id).toMatch(/^p[A-Za-z0-9]+$/)
  })

  test('o "por quê" mora no nome da versão; o arquivo baixado leva o nome sem acento', () => {
    const name = inventorNomeDaVersao('Hélices menores', 'cabem no corredor', 60)
    expect(name).toBe('Hélices menores: cabem no corredor')
    expect(inventorPartesDaVersao(name)).toEqual({
      nome: 'Hélices menores',
      porque: 'cabem no corredor',
    })
    expect(inventorPartesDaVersao('Drone')).toEqual({ nome: 'Drone', porque: '' })
    expect(inventorArquivo('Drone patrulha!')).toBe('drone-patrulha')
  })
})
