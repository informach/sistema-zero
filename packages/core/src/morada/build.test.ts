import { describe, expect, test } from 'bun:test'
import {
  applyMoradaPlacement,
  createMoradaHouse,
  emptyMoradaHistory,
  isMoradaMiudeza,
  MORADA_BUILD_TYPES,
  MORADA_CATALOG,
  MORADA_HISTORY_LIMIT,
  MORADA_INSERT_OPENINGS,
  type MoradaHouse,
  moradaBoundaryMargin,
  moradaBuildType,
  moradaFloorSpotNear,
  moradaFreeSpot,
  moradaGoesOnTop,
  moradaInsideRoom,
  moradaInstanceCenter,
  moradaInstanceWorld,
  moradaOpeningWallsFor,
  moradaOverlap,
  moradaPlace,
  moradaPlaceOnSurface,
  moradaPlaceTarget,
  moradaRemove,
  moradaRemoveProblem,
  moradaRotateAroundCenter,
  moradaSize,
  moradaSurfaces,
  moradaTrayTab,
  moradaWallOpenings,
  moradaWalls,
  moradaWallTop,
  pushMoradaHistory,
  redoMoradaHistory,
  undoMoradaHistory,
  validateMoradaHouse,
} from './index'

const piece = (id: string) => {
  const p = MORADA_CATALOG.pieces[id]
  if (!p) throw new Error(id)
  return p
}
const WINDOW = 'construcao/janela_quadrada_inteira_branca'
const WIDE = 'construcao/janela_larga_inteira_branca'
const DOOR = 'construcao/porta_classica_2_branca'
const RUG = 'moveis/tapetes/tapete_zigue_zague_rosa'
const BOARD = 'moveis/escola/quadro_avisos_corredor'
const BED = 'moveis/camas/cama_solteiro_classica_azul'
/** O comprimento de parede por trecho de cada lado do quarto (somado por direção). */
const wallLength = (house: MoradaHouse) => moradaWalls(house).reduce((sum, w) => sum + w.length, 0)
const pieceIds = (house: MoradaHouse) => house.instances.map((i) => i.pieceId)

describe('modo construção: aberturas e encaixes', () => {
  test('as aberturas saem das caixas de colisão da parede', () => {
    expect(moradaWallOpenings(piece('construcao/janela_2m'))).toEqual([
      expect.objectContaining({ kind: 'janela', from: 0.4, to: 1.6 }),
    ])
    expect(moradaWallOpenings(piece('construcao/janela_larga_2m'))[0]?.kind).toBe('janela')
    expect(moradaWallOpenings(piece('construcao/porta_2m'))[0]?.kind).toBe('porta')
    expect(moradaWallOpenings(piece('construcao/janela_dupla_4m'))).toHaveLength(2)
    expect(moradaWallOpenings(piece('construcao/parede_4m'))).toEqual([])
    // Mureta, chão e móvel não são parede de cômodo.
    expect(moradaWallOpenings(piece(BED))).toEqual([])
  })
  test('cada janela acha a parede com o vão do tamanho dela, pelo catálogo', () => {
    expect(moradaOpeningWallsFor(piece(WINDOW))[0]?.wall.id).toBe('construcao/janela_2m')
    expect(moradaOpeningWallsFor(piece(WIDE))[0]?.wall.id).toBe('construcao/janela_larga_2m')
    expect(moradaOpeningWallsFor(piece(DOOR))[0]?.opening.kind).toBe('porta')
    // Janela não entra em vão de porta.
    expect(moradaOpeningWallsFor(piece(WINDOW)).every((o) => o.opening.kind === 'janela')).toBe(
      true,
    )
  })
  test('cada janela e porta vai no vão que a arte desenhou para ela', () => {
    // A tabela vem do `vao` da arte (scripts/morada/encaixes.ts) e todo par existe no catálogo.
    const pairs = Object.entries(MORADA_INSERT_OPENINGS)
    expect(pairs.length).toBeGreaterThan(80)
    for (const [insert, { wall, index }] of pairs) {
      const opening = moradaWallOpenings(piece(wall))[index]
      expect(opening, `${insert} → ${wall}#${index}`).toBeDefined()
      expect(moradaOpeningWallsFor(piece(insert))[0]?.wall.id, insert).toBe(wall)
    }
  })
  test('a moldura que passa do vão encaixa: Natal na janela de 2 m, óculo na quadrada de 1 m', () => {
    // A moldura da janela quadrada de Natal (1,5 m) e a do óculo (0,9 m) cobrem a borda do vão
    // (1,2 m e 0,6 m), como a arte desenhou: não falta parede nenhuma no catálogo.
    for (const [insert, wall] of [
      ['construcao/janela_quadrada_natal', 'construcao/janela_2m'],
      ['construcao/janela_oculo_branca', 'construcao/janela_quadrada_1m'],
      ['construcao/janela_redonda_natal', 'construcao/janela_quadrada_1m'],
    ] as const) {
      const p = moradaPlace(createMoradaHouse(), insert, [-2.2, -2.6])
      expect(p.valid, insert).toBe(true)
      expect(
        p.replace?.add.map((i) => i.pieceId),
        insert,
      ).toContain(wall)
      const length = (p.replace?.add ?? []).reduce((sum, i) => sum + piece(i.pieceId).size[0], 0)
      expect(length, insert).toBeCloseTo(4)
      // A casa com ela passa na validação do servidor (a moldura funda do pacote de Natal sai
      // metade para fora da parede da borda).
      expect(validateMoradaHouse(applyMoradaPlacement(createMoradaHouse(), p)), insert).toEqual([])
    }
  })
  test('trecho curto demais para a parede da janela diz que falta espaço, não que falta parede', () => {
    // Abre o óculo no fundo (o trecho de 4 m vira 1 m com vão + 2 m + 1 m) e tenta a janela de
    // Natal, cuja parede tem 2 m, num pedaço de 1 m que sobrou.
    const house = createMoradaHouse()
    const oculo = moradaPlace(house, 'construcao/janela_oculo_branca', [-3.5, -2.6])
    expect(oculo.valid).toBe(true)
    const after = applyMoradaPlacement(house, oculo)
    const short = moradaWalls(after).find((w) => w.length === 1 && w.openings.length === 0)
    expect(short).toBeDefined()
    if (!short) return
    const mid = short.length / 2
    const point: [number, number] = [
      short.start[0] + short.dir[0] * mid + short.inward[0] * 0.3,
      short.start[1] + short.dir[1] * mid + short.inward[1] * 0.3,
    ]
    const natal = moradaPlace(after, 'construcao/janela_quadrada_natal', point)
    expect(natal.valid).toBe(false)
    expect(natal.reason).toMatch(/curto/)
  })
  test('o par da arte vence o tamanho: óculo não vai no vão em arco, porta em arco não vai na passagem', () => {
    expect(moradaOpeningWallsFor(piece('construcao/janela_oculo_branca'))[0]?.wall.id).toBe(
      'construcao/janela_quadrada_1m',
    )
    expect(
      moradaOpeningWallsFor(piece('construcao/janela_oculo_branca')).map((o) => o.wall.id),
    ).not.toContain('construcao/janela_arco_2m')
    expect(moradaOpeningWallsFor(piece('construcao/porta_arco_branca'))[0]?.wall.id).toBe(
      'construcao/arco_2m',
    )
    // A porta em arco de Natal (0,45 m de fundo) também salva.
    const natal = moradaPlace(createMoradaHouse(), 'construcao/porta_arco_natal', [-2.2, -2.6])
    expect(natal.valid).toBe(true)
    expect(validateMoradaHouse(applyMoradaPlacement(createMoradaHouse(), natal))).toEqual([])
    // A porta comum usa a parede de 2 m da arte (um trecho a menos que a de 1 m), mas cabe nas duas.
    const door = moradaOpeningWallsFor(piece('construcao/porta_classica_2_branca')).map(
      (o) => o.wall.id,
    )
    expect(door[0]).toBe('construcao/porta_2m')
    expect(door).toContain('construcao/porta_1m')
  })
  test('uma parede nova com o vão certo entra sozinha na tabela (vem do catálogo)', () => {
    const wall = piece('construcao/janela_2m')
    const catalog = {
      ...MORADA_CATALOG,
      pieces: {
        ...MORADA_CATALOG.pieces,
        'construcao/janela_teste_2m': { ...wall, id: 'construcao/janela_teste_2m' },
      },
    }
    expect(moradaOpeningWallsFor(piece(WINDOW), catalog).map((o) => o.wall.id)).toContain(
      'construcao/janela_teste_2m',
    )
  })
  test('os tipos do catálogo de construção', () => {
    expect(MORADA_BUILD_TYPES.map((t) => t.label)).toEqual([
      'Paredes',
      'Janelas',
      'Portas',
      'Pisos',
      'Acabamentos',
      'Festas',
    ])
    expect(moradaBuildType(piece('construcao/parede_4m'))).toBe('paredes')
    expect(moradaBuildType(piece(WINDOW))).toBe('janelas')
    expect(moradaBuildType(piece(BED))).toBeNull()
  })
})

describe('modo construção: onde a peça cai', () => {
  const house = createMoradaHouse()
  test('janela perto de uma parede lisa: o trecho ganha o vão e o resto continua liso', () => {
    const p = moradaPlace(house, WINDOW, [-2.2, -2.6])
    expect(p.valid).toBe(true)
    expect(p.replace?.remove).toEqual(['parede-fundo-esq'])
    expect(p.replace?.add.map((i) => i.pieceId)).toContain('construcao/janela_2m')
    const length = (p.replace?.add ?? []).reduce((sum, i) => sum + piece(i.pieceId).size[0], 0)
    expect(length).toBeCloseTo(4)
    expect(p.instance.rotation).toBe(0)
    const [, z] = moradaInstanceCenter(p.instance, piece(WINDOW))
    expect(z).toBeCloseTo(-3)
    // A casa continua válida para o servidor.
    expect(validateMoradaHouse(applyMoradaPlacement(house, p))).toEqual([])
  })
  test('a troca guarda as cores e os materiais da parede', () => {
    const painted: MoradaHouse = {
      ...house,
      instances: house.instances.map((i) =>
        i.id === 'parede-fundo-esq' ? { ...i, colors: { face_a: '#ff0000' } } : i,
      ),
    }
    const p = moradaPlace(painted, WINDOW, [-2.2, -2.6])
    expect(p.replace?.add.every((i) => i.colors?.face_a === '#ff0000')).toBe(true)
  })
  test('o mesmo vão não recebe duas janelas', () => {
    const next = applyMoradaPlacement(house, moradaPlace(house, WINDOW, [-2.2, -2.6]))
    const again = moradaPlace(next, WINDOW, [-3, -2.8])
    expect(again.valid).toBe(false)
  })
  test('janela na parede do lado vira de frente para ela', () => {
    const p = moradaPlace(house, WINDOW, [3.8, 1.2])
    expect(p.valid).toBe(true)
    expect(p.instance.rotation).toBeCloseTo(Math.PI / 2)
  })
  test('porta no vão de porta que já existe e está vazio', () => {
    // Tirar a porta deixa a passagem aberta: a porta nova entra no mesmo vão, sem trocar parede.
    const empty = moradaRemove(house, 'porta-entrada')
    const p = moradaPlace(empty, DOOR, [-1, 2.8])
    expect(p.valid).toBe(true)
    expect(p.replace).toBeUndefined()
  })
  test('janela perto de uma parede com vão (porta, passagem) não troca a parede', () => {
    // A parede da porta inicial tem vão de porta: soltar uma janela ali apagaria a passagem.
    const empty = moradaRemove(house, 'porta-entrada')
    const p = moradaPlace(empty, WINDOW, [-1, 2.8])
    expect(p.valid).toBe(false)
    expect(p.replace).toBeUndefined()
    expect(p.reason).toMatch(/parede lisa/)
  })
  test('mover a janela para outro trecho fecha o vão de onde ela saiu', () => {
    const placed = applyMoradaPlacement(house, moradaPlace(house, WINDOW, [-2.2, -2.6]))
    const window = placed.instances.find((i) => i.pieceId === WINDOW)
    if (!window) throw new Error('janela')
    const moved = moradaPlace(placed, WINDOW, [3.8, 1.2], { base: window })
    expect(moved.valid).toBe(true)
    const next = applyMoradaPlacement(placed, moved)
    // Só um trecho com vão de janela (o da parede nova); o antigo voltou a ser parede lisa.
    expect(pieceIds(next).filter((id) => id === 'construcao/janela_2m')).toHaveLength(1)
    expect(pieceIds(next).filter((id) => id === WINDOW)).toHaveLength(1)
    expect(wallLength(next)).toBeCloseTo(wallLength(house))
    expect(validateMoradaHouse(next)).toEqual([])
  })
  test('mover a janela dentro do mesmo vão não fecha nada', () => {
    const placed = applyMoradaPlacement(house, moradaPlace(house, WINDOW, [-2.2, -2.6]))
    const window = placed.instances.find((i) => i.pieceId === WINDOW)
    if (!window) throw new Error('janela')
    const center = moradaInstanceCenter(window, piece(WINDOW))
    const same = moradaPlace(placed, WINDOW, center, { base: window })
    expect(same.valid).toBe(true)
    expect(same.replace).toBeUndefined()
  })
  test('longe das paredes, a janela fica vermelha com o motivo', () => {
    const p = moradaPlace(house, WINDOW, [0, 0])
    expect(p.valid).toBe(false)
    expect(p.reason).toMatch(/parede/)
  })
  test('quadro gruda na face de dentro da parede, de costas para ela', () => {
    const p = moradaPlace(house, BOARD, [1, -2.5])
    expect(p.valid).toBe(true)
    const board = piece(BOARD)
    const [, z] = moradaInstanceCenter(p.instance, board)
    // A face de dentro da parede do fundo fica em −3 + metade da espessura; o quadro encosta nela.
    expect(z).toBeGreaterThan(-3)
    expect(z).toBeLessThan(-2.8)
    expect(p.instance.position[1]).toBeGreaterThan(0.5)
  })
  test('móvel no chão: o centro da caixa anda pela grade de meio metro', () => {
    const p = moradaPlace(house, RUG, [0.6, 0.7])
    expect(p.valid).toBe(true)
    const [x, z] = moradaInstanceCenter(p.instance, piece(RUG))
    expect(x).toBeCloseTo(0.5)
    expect(z).toBeCloseTo(0.5)
  })
  test('móvel no lugar de outro fica vermelho; tapete não bate', () => {
    const bed = moradaPlace(house, BED, [2.5, -1])
    expect(bed.valid).toBe(false)
    expect(bed.reason).toMatch(/Ocupa o lugar/)
    expect(moradaPlace(house, RUG, [2.5, -1]).valid).toBe(true)
  })
  test('fora do quarto fica vermelho', () => {
    const p = moradaPlace(house, BED, [9, 0])
    expect(p.valid).toBe(false)
    expect(p.reason).toMatch(/Fora do quarto/)
  })
  test('mover a peça (a base) não bate nela mesma', () => {
    const bed = house.instances.find((i) => i.id === 'cama-inicial')
    if (!bed) throw new Error('cama')
    const p = moradaPlace(house, BED, moradaInstanceCenter(bed, piece(BED)), { base: bed })
    expect(p.valid).toBe(true)
    expect(p.instance.id).toBe('cama-inicial')
  })
  test('girar mantém o centro da caixa no lugar', () => {
    const wall = house.instances.find((i) => i.id === 'parede-fundo-esq')
    if (!wall) throw new Error('parede')
    const p = piece(wall.pieceId)
    const before = moradaInstanceCenter(wall, p)
    const after = moradaInstanceCenter(moradaRotateAroundCenter(wall, p), p)
    expect(after[0]).toBeCloseTo(before[0])
    expect(after[1]).toBeCloseTo(before[1])
  })
})

describe('modo construção: tirar janela e porta fecha o vão', () => {
  const house = createMoradaHouse()
  test('tirar a janela volta o trecho a parede lisa, com as cores', () => {
    const painted: MoradaHouse = {
      ...house,
      instances: house.instances.map((i) =>
        i.id === 'parede-fundo-esq' ? { ...i, colors: { face_a: '#00ff00' } } : i,
      ),
    }
    const placed = applyMoradaPlacement(painted, moradaPlace(painted, WINDOW, [-2.2, -2.6]))
    const id = placed.instances.find((i) => i.pieceId === WINDOW)?.id
    if (!id) throw new Error('janela')
    const back = moradaRemove(placed, id)
    expect(pieceIds(back)).not.toContain('construcao/janela_2m')
    expect(pieceIds(back)).not.toContain(WINDOW)
    expect(wallLength(back)).toBeCloseTo(wallLength(house))
    expect(
      back.instances
        .filter((i) => piece(i.pieceId).category === 'paredes')
        .filter((i) => moradaInstanceCenter(i, piece(i.pieceId))[1] < -2.9)
        .every((i) => i.colors?.face_a === '#00ff00' || i.id === 'parede-fundo-dir'),
    ).toBe(true)
    expect(validateMoradaHouse(back)).toEqual([])
  })
  test('tirar a porta da casa inicial deixa a passagem aberta (o quarto não fica sem saída)', () => {
    const back = moradaRemove(house, 'porta-entrada')
    expect(pieceIds(back)).toContain('construcao/porta_2m')
    expect(pieceIds(back)).not.toContain(DOOR)
    expect(wallLength(back)).toBeCloseTo(wallLength(house))
  })
  test('a última parede com passagem não sai; a folha da porta e as paredes lisas saem', () => {
    const doorWall = house.instances.find((i) => i.pieceId === 'construcao/porta_2m')
    if (!doorWall) throw new Error('parede da porta')
    expect(moradaRemoveProblem(house, doorWall.id)).toMatch(/passagem do quarto/)
    expect(moradaRemoveProblem(house, 'porta-entrada')).toBeNull()
    expect(moradaRemoveProblem(house, 'parede-fundo-esq')).toBeNull()
    expect(moradaRemoveProblem(house, 'cama-inicial')).toBeNull()
  })
  test('com outra janela no mesmo trecho, o vão fica', () => {
    const base = moradaRemove(house, 'parede-fundo-esq')
    const wall = {
      id: 'dupla',
      pieceId: 'construcao/janela_dupla_4m',
      roomId: house.roomId,
      position: [-4, 0, -3] as [number, number, number],
      rotation: 0,
    }
    const withWall = { ...base, instances: [...base.instances, wall] }
    const first = applyMoradaPlacement(withWall, moradaPlace(withWall, WINDOW, [-3, -2.8]))
    const second = applyMoradaPlacement(first, moradaPlace(first, WINDOW, [-1, -2.8]))
    const windows = second.instances.filter((i) => i.pieceId === WINDOW)
    expect(windows).toHaveLength(2)
    const one = moradaRemove(second, windows[0]?.id ?? '')
    expect(pieceIds(one)).toContain('construcao/janela_dupla_4m')
  })
  test('tirar móvel leva junto o que está apoiado nele, e as paredes ficam', () => {
    const withChild: MoradaHouse = {
      ...house,
      instances: [
        ...house.instances,
        {
          id: 'em-cima',
          pieceId: BOARD,
          roomId: house.roomId,
          parentId: 'cama-inicial',
          position: [0, 0, 0],
          rotation: 0,
        },
      ],
    }
    const next = moradaRemove(withChild, 'cama-inicial')
    expect(next.instances.some((i) => i.id === 'em-cima' || i.id === 'cama-inicial')).toBe(false)
    expect(wallLength(next)).toBeCloseTo(wallLength(house))
  })
})

describe('modo construção: desfazer', () => {
  const a = createMoradaHouse()
  const b = { ...a, roomId: a.roomId }
  const c = { ...a }
  test('passos com a mesma chave em seguida viram um só; desfazer e refazer voltam a casa', () => {
    let h = pushMoradaHistory(emptyMoradaHistory(), a, 'mover:1', 1000)
    h = pushMoradaHistory(h, b, 'mover:1', 1200)
    expect(h.past).toHaveLength(1)
    const undo = undoMoradaHistory(h, c)
    expect(undo?.house).toBe(a)
    const redo = undo ? redoMoradaHistory(undo.history, undo.house) : null
    expect(redo?.house).toBe(c)
  })
  test('a mesma chave depois de um tempo é outro passo; sem chave, cada gesto é um passo', () => {
    let h = pushMoradaHistory(emptyMoradaHistory(), a, 'cor:1', 1000)
    h = pushMoradaHistory(h, b, 'cor:1', 5000)
    expect(h.past).toHaveLength(2)
    h = pushMoradaHistory(h, c, null, 5100)
    h = pushMoradaHistory(h, a, null, 5150)
    expect(h.past).toHaveLength(4)
  })
  test('um gesto novo apaga o refazer; o desfazer guarda até 60 passos', () => {
    let h = emptyMoradaHistory()
    for (let i = 0; i < MORADA_HISTORY_LIMIT + 5; i++) h = pushMoradaHistory(h, a, null, i * 1000)
    expect(h.past).toHaveLength(MORADA_HISTORY_LIMIT)
    const undo = undoMoradaHistory(h, b)
    if (!undo) throw new Error('desfazer')
    expect(undo.history.future).toHaveLength(1)
    expect(pushMoradaHistory(undo.history, c, null, 999_999).future).toEqual([])
    expect(undoMoradaHistory(emptyMoradaHistory(), a)).toBeNull()
    expect(redoMoradaHistory(emptyMoradaHistory(), a)).toBeNull()
  })
})

describe('modo construção: a folga da borda é uma só', () => {
  test('móvel 1 mm, construção 0,2 m, janela e porta com metade do fundo', () => {
    expect(moradaBoundaryMargin(piece(BED))).toBeCloseTo(0.001)
    expect(moradaBoundaryMargin(piece('construcao/parede_4m'))).toBeCloseTo(0.2)
    const natal = piece('construcao/janela_quadrada_natal')
    expect(moradaBoundaryMargin(natal)).toBeCloseTo((natal.max[2] - natal.min[2]) / 2 + 0.01)
    expect(moradaBoundaryMargin(natal)).toBeGreaterThan(0.2)
  })
  test('a janela de Natal na borda cabe para o motor e para o servidor', () => {
    const house = createMoradaHouse()
    const p = moradaPlace(house, 'construcao/janela_quadrada_natal', [-2.2, -2.6])
    expect(p.valid).toBe(true)
    const next = applyMoradaPlacement(house, p)
    expect(moradaInsideRoom(next, p.instance)).toBe(true)
    expect(validateMoradaHouse(next)).toEqual([])
  })
})

describe('quarto mais fácil: superfícies, altura e troféus (01/12/2026)', () => {
  test('a peça de parede mais alta que a parede não recebe uma altura impossível', () => {
    const house = createMoradaHouse()
    for (const id of [
      'moveis/escola/cortina_palco_fechada',
      'moveis/escola/cortina_palco_aberta',
    ]) {
      const placement = moradaPlace(house, id, [0, -2.8], { height: 1.6 })
      expect(placement.valid).toBe(false)
      expect(placement.reason).toContain('mais alta')
    }
  })
  const DESK = 'moveis/mesas/escrivaninha_gaveteiro_azul'
  const CACTUS = 'moveis/plantas/planta_mini_cacto_flor'
  const FRAME = 'moveis/objetos/porta_retrato_rosa'
  const PICTURE = 'moveis/quadros/quadro_mar_ilha'
  const SHOWCASE = 'moveis/escola/vitrine_trofeus'
  const withDesk = (rotation = 0) => {
    const house = createMoradaHouse()
    house.instances.push({
      id: 'mesa',
      pieceId: DESK,
      roomId: house.roomId,
      position: [-2, 0, -2],
      rotation,
    })
    return house
  }
  const top = (house: MoradaHouse) => {
    const s = moradaSurfaces(house).find((x) => x.parentId === 'mesa' && x.slotId === 'slot_tampo')
    if (!s) throw new Error('tampo')
    return s
  }

  test('as superfícies são os encaixes à vista, na base, girados com o móvel', () => {
    const house = withDesk(Math.PI / 2)
    const surfaces = moradaSurfaces(house).filter((s) => s.parentId === 'mesa')
    // As gavetas (`part`) ficam de fora.
    expect(surfaces.map((s) => s.slotId)).toEqual(['slot_tampo'])
    expect(top(house).center[1]).toBeCloseTo(0.75)
    expect(
      moradaSurfaces(house, undefined, undefined, 'mesa').some((s) => s.parentId === 'mesa'),
    ).toBe(false)
  })

  test('pôr em cima: passos de 5 cm, em pé na base, vários por tampo sem encostar', () => {
    let house = withDesk()
    const s = top(house)
    const a = moradaPlaceOnSurface(house, CACTUS, s, [s.center[0] - 0.31, s.center[2] + 0.02])
    expect(a.valid).toBe(true)
    expect(a.instance.parentId).toBe('mesa')
    expect(a.instance.position[1]).toBeCloseTo(-piece(CACTUS).min[1])
    const cx = a.instance.position[0] + (piece(CACTUS).min[0] + piece(CACTUS).max[0]) / 2
    expect(Math.round(cx / 0.05) * 0.05).toBeCloseTo(cx)
    house = applyMoradaPlacement(house, a)
    const same = moradaPlaceOnSurface(house, FRAME, s, [s.center[0] - 0.31, s.center[2]])
    expect(same.valid).toBe(false)
    expect(same.reason).toContain('Encosta')
    const b = moradaPlaceOnSurface(house, FRAME, s, [s.center[0] + 0.3, s.center[2]])
    expect(b.valid).toBe(true)
    house = applyMoradaPlacement(house, b)
    expect(validateMoradaHouse(house)).toEqual([])
    // Onde a peça fica no cômodo: em cima do tampo.
    const world = moradaInstanceWorld(house, a.instance.id)
    expect(world?.position[1]).toBeCloseTo(0.75 - piece(CACTUS).min[1])
  })

  test('não põe em cima de si mesma nem do que está em cima dela', () => {
    const house = withDesk()
    const desk = house.instances.find((i) => i.id === 'mesa')!
    const s = top(house)
    expect(
      moradaPlaceOnSurface(house, DESK, s, [s.center[0], s.center[2]], { base: desk }).valid,
    ).toBe(false)
  })

  test('o primeiro lugar livre vai de baixo para cima e da esquerda para a direita', () => {
    let house = createMoradaHouse()
    house.instances.push({
      id: 'vitrine',
      pieceId: SHOWCASE,
      roomId: house.roomId,
      position: [-2, 0, -2.6],
      rotation: 0,
    })
    const surfaces = () => moradaSurfaces(house).filter((s) => s.parentId === 'vitrine')
    const first = moradaFreeSpot(house, CACTUS, surfaces())
    expect(first?.instance.slotId).toBe('slot_prateleira_1')
    house = applyMoradaPlacement(house, first!)
    const second = moradaFreeSpot(house, FRAME, surfaces())
    expect(second?.instance.slotId).toBe('slot_prateleira_1')
    expect(second!.instance.position[0]).toBeGreaterThan(first!.instance.position[0])
  })

  test('descer de um móvel cai no chão perto dele', () => {
    const house = withDesk()
    const p = moradaFloorSpotNear(house, CACTUS, [-2, -2])
    expect(p?.valid).toBe(true)
    expect(p?.instance.parentId).toBeUndefined()
    expect(Math.hypot(p!.instance.position[0] + 2, p!.instance.position[2] + 2)).toBeLessThan(1.6)
  })

  test('móvel de chão volta ao chão; a peça de parede segue a altura do ponteiro em 10 cm', () => {
    const house = createMoradaHouse()
    const bed = house.instances.find((i) => i.id === 'cama-inicial')!
    const raised = {
      ...bed,
      position: [bed.position[0], 0.5, bed.position[2]] as [number, number, number],
    }
    const moved = moradaPlace(house, bed.pieceId, [2.5, 0], { base: raised })
    expect(moved.instance.position[1]).toBeCloseTo(-piece(bed.pieceId).min[1])
    const p = moradaPlace(house, PICTURE, [0, -2.8], { height: 1.83 })
    expect(p.valid).toBe(true)
    const middle = (piece(PICTURE).min[1] + piece(PICTURE).max[1]) / 2
    expect(p.instance.position[1] + middle).toBeCloseTo(1.8)
    const high = moradaPlace(house, PICTURE, [0, -2.8], { height: 9 })
    expect(high.instance.position[1] + piece(PICTURE).max[1]).toBeLessThanOrEqual(3.01)
  })

  test('troféu entra uma vez na casa; mover o mesmo continua valendo', () => {
    let house = createMoradaHouse()
    const trophy = 'trophy/trofeu-console'
    const p = moradaPlace(house, trophy, [1, 1])
    expect(p.valid).toBe(true)
    house = applyMoradaPlacement(house, p)
    const again = moradaPlace(house, trophy, [-1, 1])
    expect(again.valid).toBe(false)
    expect(again.reason).toContain('já está na sua casa')
    expect(moradaPlace(house, trophy, [-1, 1], { base: p.instance }).valid).toBe(true)
  })

  test('peça de apoio solta no chão não atravessa a cama; a altura conta na colisão', () => {
    const house = createMoradaHouse()
    const bed = house.instances.find((i) => i.id === 'cama-inicial')!
    const [x, z] = moradaInstanceCenter(bed, piece(bed.pieceId))
    expect(moradaPlace(house, CACTUS, [x, z]).valid).toBe(false)
    const lamp = {
      id: 'alto',
      pieceId: BED,
      roomId: house.roomId,
      position: [bed.position[0], 3, bed.position[2]] as [number, number, number],
      rotation: bed.rotation,
    }
    expect(moradaOverlap(house, lamp, undefined, undefined)).toBeNull()
  })

  test('o alvo do ponteiro decide: chão, superfície ou parede', () => {
    const house = withDesk()
    const s = top(house)
    const floor = moradaPlaceTarget(house, CACTUS, { kind: 'floor', point: [1, 1] })
    expect(floor.instance.parentId).toBeUndefined()
    const onTop = moradaPlaceTarget(house, CACTUS, {
      kind: 'surface',
      parentId: 'mesa',
      slotId: 'slot_tampo',
      point: [s.center[0], s.center[2]],
    })
    expect(onTop.valid).toBe(true)
    expect(onTop.instance.parentId).toBe('mesa')
    const wall = moradaPlaceTarget(house, PICTURE, { kind: 'wall', point: [0, -2.8], height: 2 })
    const middle = (piece(PICTURE).min[1] + piece(PICTURE).max[1]) / 2
    expect(wall.instance.position[1] + middle).toBeCloseTo(2)
    expect(moradaGoesOnTop(piece(CACTUS))).toBe(true)
    expect(moradaGoesOnTop(piece(BED))).toBe(false)
    expect(moradaWallTop(house)).toBeGreaterThanOrEqual(2.5)
  })

  test('tamanho, miudeza e a aba da loja', () => {
    expect(moradaSize(piece(CACTUS))).toEqual({ classe: 'P', cm: 17 })
    expect(moradaSize(piece(BED)).classe).toBe('G')
    expect(isMoradaMiudeza(piece('moveis/brinquedos/arvore_madeira_redonda'))).toBe(false)
    const tiny = Object.values(MORADA_CATALOG.pieces).find((p) => Math.max(...p.size) < 0.05)
    expect(tiny && isMoradaMiudeza(tiny)).toBe(true)
    expect(moradaTrayTab(piece(CACTUS))).toBe('plantas')
    expect(moradaTrayTab(piece('trophy/trofeu-console'))).toBe('trofeus')
    expect(moradaTrayTab(piece(SHOWCASE))).toBe('trofeus')
    expect(moradaTrayTab(piece(PICTURE))).toBe('enfeites')
    expect(moradaTrayTab(piece(BED))).toBe('moveis')
  })
})
