import { expect, test } from 'bun:test'
import {
  createMoradaHouse,
  emptyMoradaHistory,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaCatalog,
  type MoradaInstance,
  moradaPlace,
  pushMoradaHistory,
  redoMoradaHistory,
  undoMoradaHistory,
  validateMoradaHouse,
} from '@sistemazero/core/morada'
import {
  completeMoradaPlacement,
  currentMoradaPlacement,
  hiddenFromKidsShop,
  type MoradaPlacementSession,
  matchesMoradaShopFilter,
  moradaDropHint,
  moradaFitsRoom,
  moradaHeightAdjustable,
  moradaSurfaceOptions,
  moradaTrophyInstance,
  nearestSmallMoradaPiece,
  nextRoomGuideStep,
  nextTrophyPlacement,
  readRoomGuide,
  removeMoradaInstance,
  replaceMoradaRoom,
  trophyTileState,
  withMoradaHeight,
  writeRoomGuide,
} from '../src/components/cosmetics/room/morada-editor-model'

test('reaplicar o quarto sobre a revisão atual preserva a construção fora dele', () => {
  const current = createMoradaHouse()
  const garden: MoradaInstance = {
    id: 'jardim',
    pieceId: 'construcao/pisante',
    position: [8, 0, 0],
    rotation: 0,
  }
  current.instances.push(garden)
  const draft = structuredClone(current)
  draft.instances = draft.instances.filter((i) => i.id !== 'cadeira-inicial')
  draft.lot.size = [12, 12]
  const actual = replaceMoradaRoom(current, draft)
  expect(actual.instances).toContain(garden)
  expect(actual.lot).toBe(current.lot)
  expect(actual.instances.some((i) => i.id === 'cadeira-inicial')).toBe(false)
})

test('retirar uma estante retira somente os seus filhos, mesmo com duas estantes iguais', () => {
  const house = createMoradaHouse()
  const base = house.instances[0]
  if (!base) throw new Error('Falta o chão inicial')
  house.instances.push(
    { ...base, id: 'estante-1' },
    { ...base, id: 'estante-2' },
    { ...base, id: 'trofeu-1', parentId: 'estante-1', slotId: 'a' },
    { ...base, id: 'trofeu-2', parentId: 'estante-2', slotId: 'a' },
  )
  const next = removeMoradaInstance(house, 'estante-1')
  expect(next.instances.some((i) => i.id === 'trofeu-1')).toBe(false)
  expect(next.instances.some((i) => i.id === 'trofeu-2')).toBe(true)
})

test('limite do quarto considera a caixa real após a rotação', () => {
  const house = createMoradaHouse()
  const bed = house.instances.find((i) => i.id === 'cama-inicial')
  if (!bed) throw new Error('Falta a cama Morada')
  expect(moradaFitsRoom(house, bed)).toBe(true)
  expect(moradaFitsRoom(house, { ...bed, position: [4, 0, 3], rotation: Math.PI / 2 })).toBe(false)
})

test('as opções de apoio não oferecem uma instância descendente nem um slot ocupado', () => {
  const house = createMoradaHouse()
  const shelf = Object.values(MORADA_CATALOG.pieces).find((p) =>
    p.slots.some((s) => s.size.every((v) => v > 0.1)),
  )
  const small = Object.values(MORADA_CATALOG.pieces).find(
    (p) => p.kind === 'furniture' && p.size.every((v) => v < 0.05),
  )
  if (!shelf || !small) throw new Error('A biblioteca precisa de prateleira e objeto pequeno')
  const parent: MoradaInstance = {
    id: 'pai',
    roomId: house.roomId,
    pieceId: shelf.id,
    position: [0, 0, 0],
    rotation: 0,
  }
  const child: MoradaInstance = {
    id: 'filho',
    roomId: house.roomId,
    pieceId: small.id,
    position: [0, 0, 0],
    rotation: 0,
  }
  house.instances = [parent, child]
  const options = moradaSurfaceOptions(house, child)
  expect(options.every((o) => o.parent.id !== child.id)).toBe(true)
  expect(options.some((o) => o.parent.id === parent.id)).toBe(true)
})

test('oferece o encaixe que cabe na orientação escolhida, conservando a rotação', () => {
  const house = createMoradaHouse()
  const child: MoradaInstance = {
    id: 'prateleira',
    roomId: house.roomId,
    pieceId: 'moveis/banheiro/prateleira_madeira_escura',
    position: [0, 0, 0],
    rotation: Math.PI / 2,
  }
  house.instances = [
    {
      id: 'armario',
      roomId: house.roomId,
      pieceId: 'moveis/armarios/guarda_roupa_correr_espelho_verde',
      position: [0, 0, 0],
      rotation: 0,
    },
    child,
  ]
  const placed = { ...child, parentId: 'armario', slotId: 'slot_aberta_1' }
  expect(validateMoradaHouse({ ...house, instances: [house.instances[0]!, placed] })).toEqual([])
  expect(moradaSurfaceOptions(house, child).some((o) => o.slot.id === placed.slotId)).toBe(true)
  expect(
    moradaSurfaceOptions(house, { ...child, rotation: 0 }).some((o) => o.slot.id === placed.slotId),
  ).toBe(false)
})

const p = (id: string) => {
  const piece = MORADA_CATALOG.pieces[id]
  if (!piece) throw new Error(id)
  return piece
}

test('"Em cima…" dá um botão por móvel, no primeiro lugar livre, e aceita vários por nicho', () => {
  const house = createMoradaHouse()
  house.instances.push({
    id: 'estante',
    roomId: house.roomId,
    pieceId: 'moveis/estantes/estante_nichos_8_azul',
    position: [-2, 0, -2.5],
    rotation: 0,
  })
  const child: MoradaInstance = {
    id: 'bola',
    roomId: house.roomId,
    pieceId: 'moveis/plantas/planta_mini_cacto_flor',
    position: [0, 0, 0],
    rotation: 0,
  }
  house.instances.push(child)
  const options = moradaSurfaceOptions(house, child).filter((o) => o.parent.id === 'estante')
  expect(options).toHaveLength(1)
  const placed = options[0]!.placement
  expect(placed.valid).toBe(true)
  expect(placed.instance.position[1]).toBeCloseTo(-p(child.pieceId).min[1])
})

test('o troféu: um de cada na casa, e vai direto para a vitrine quando cabe', () => {
  const house = createMoradaHouse()
  const trophy = 'trophy/trofeu-console'
  expect(trophyTileState(house, trophy, false)).toBe('locked')
  expect(trophyTileState(house, trophy, true)).toBe('available')
  expect(trophyTileState(house, 'moveis/camas/cama_solteiro_classica_azul', true)).toBeNull()
  expect(nextTrophyPlacement(house, trophy).kind).toBe('no-shelf')
  house.instances.push({
    id: 'vitrine',
    roomId: house.roomId,
    pieceId: MORADA_TROPHY_SHELF,
    position: [-2, 0, -2.6],
    rotation: 0,
  })
  // Com o troféu na metade do tamanho (como a arte nova), ele vai para a prateleira de baixo.
  const half = p(trophy)
  const small: MoradaCatalog = {
    ...MORADA_CATALOG,
    pieces: {
      ...MORADA_CATALOG.pieces,
      [trophy]: {
        ...half,
        size: half.size.map((v) => v / 2) as [number, number, number],
        min: half.min.map((v) => v / 2) as [number, number, number],
        max: half.max.map((v) => v / 2) as [number, number, number],
      },
    },
  }
  const spot = nextTrophyPlacement(house, trophy, small)
  expect(spot.kind).toBe('shelf')
  if (spot.kind === 'shelf') expect(spot.placement.instance.slotId).toBe('slot_prateleira_1')
  house.instances.push({
    id: 't',
    roomId: 'outro',
    pieceId: trophy,
    position: [0, 0, 0],
    rotation: 0,
  })
  expect(trophyTileState(house, trophy, true)).toBe('otherRoom')
})

test('só parede e teto mudam de altura, em passos de 10 cm, entre o chão e o alto', () => {
  const house = createMoradaHouse()
  const picture = 'moveis/quadros/quadro_mar_ilha'
  expect(moradaHeightAdjustable(p(picture))).toBe(true)
  expect(moradaHeightAdjustable(p('moveis/camas/cama_solteiro_classica_azul'))).toBe(false)
  const instance: MoradaInstance = {
    id: 'q',
    roomId: house.roomId,
    pieceId: picture,
    position: [0, 1, -2.9],
    rotation: 0,
  }
  const middle = (p(picture).min[1] + p(picture).max[1]) / 2
  const center = withMoradaHeight(house, instance, 1.234).position[1] + middle
  expect(Math.round(center * 10) / 10).toBeCloseTo(center)
  expect(withMoradaHeight(house, instance, -5).position[1]).toBeCloseTo(-p(picture).min[1])
  expect(withMoradaHeight(house, instance, 99).position[1] + p(picture).max[1]).toBeLessThanOrEqual(
    3.01,
  )
})

test('altura do cômodo não desloca uma peça que está num encaixe', () => {
  const house = createMoradaHouse()
  const instance: MoradaInstance = {
    id: 'prateleira-apoiada',
    pieceId: 'moveis/banheiro/prateleira_madeira_escura',
    parentId: 'armario',
    slotId: 'slot_prateleira_1',
    roomId: house.roomId,
    position: [0, 0, 0],
    rotation: 0,
  }
  expect(withMoradaHeight(house, instance, 2)).toEqual(instance)
})

test('troféus antigos em dois cômodos priorizam a instância do quarto atual', () => {
  const house = createMoradaHouse()
  house.instances.push(
    {
      id: 'trofeu-da-sala',
      pieceId: 'trophy/trofeu-console',
      roomId: 'sala',
      position: [0, 0, 0],
      rotation: 0,
    },
    {
      id: 'trofeu-do-quarto',
      pieceId: 'trophy/trofeu-console',
      roomId: house.roomId,
      position: [1, 0, 0],
      rotation: 0,
    },
  )
  expect(trophyTileState(house, 'trophy/trofeu-console', true)).toBe('inRoom')
  expect(moradaTrophyInstance(house, 'trophy/trofeu-console')?.id).toBe('trofeu-do-quarto')
})

test('vitrine e troféu formam uma única casa para desfazer e refazer', () => {
  const before = createMoradaHouse()
  const shelf = moradaPlace(before, MORADA_TROPHY_SHELF, [0, 1.5])
  expect(shelf.valid).toBe(true)
  const completed = completeMoradaPlacement(before, shelf, 'trophy/trofeu-console')
  expect(completed.house.instances).toHaveLength(before.instances.length + 2)
  expect(completed.selected.pieceId).toBe('trophy/trofeu-console')
  expect(completed.selected.parentId).toBe(shelf.instance.id)
  const history = pushMoradaHistory(emptyMoradaHistory(), before, null)
  const undone = undoMoradaHistory(history, completed.house)
  if (!undone) throw new Error('O gesto precisa poder ser desfeito.')
  expect(undone.house).toEqual(before)
  expect(undoMoradaHistory(undone.history, undone.house)).toBeNull()
  expect(redoMoradaHistory(undone.history, undone.house)?.house).toEqual(completed.house)
  const independent = completeMoradaPlacement(before, shelf)
  expect(independent.house.instances).toHaveLength(before.instances.length + 1)
})

test('a peça na mão conserva as edições atuais e um giro explícito continua funcionando', () => {
  const house = createMoradaHouse()
  const piece = Object.values(MORADA_CATALOG.pieces).find(
    (p) => p.mount === 'ceiling' && p.size.every((v) => v < 1),
  )
  if (!piece) throw new Error('A biblioteca precisa ter uma luminária de teto pequena.')
  const original: MoradaInstance = {
    id: 'luminaria',
    pieceId: piece.id,
    roomId: house.roomId,
    position: [0, 1, 1],
    rotation: 0,
  }
  const current: MoradaInstance = {
    ...original,
    position: [0, 2, 1],
    rotation: Math.PI / 2,
    colors: { metal: '#112233' },
    materials: { metal: { color: '#445566' } },
  }
  house.instances.push(current)
  const session: MoradaPlacementSession = {
    pieceId: piece.id,
    base: original,
    moving: true,
    rotation: 0,
    session: 1,
  }
  const placement = currentMoradaPlacement(house, session, { kind: 'floor', point: [-1, 1] })
  expect(placement?.valid).toBe(true)
  expect(placement?.instance).toMatchObject({
    colors: current.colors,
    materials: current.materials,
    rotation: current.rotation,
  })
  expect(placement?.instance.position[1]).toBe(2)
  const rotated = currentMoradaPlacement(
    house,
    { ...session, rotation: Math.PI },
    { kind: 'floor', point: [-1, 1] },
  )
  expect(rotated?.instance.rotation).toBe(Math.PI)
})

test('loja: filtros que a criança entende e miudeza fora, menos a dela', () => {
  const cactus = p('moveis/plantas/planta_mini_cacto_flor')
  const picture = p('moveis/quadros/quadro_mar_ilha')
  const bed = p('moveis/camas/cama_solteiro_classica_azul')
  expect(matchesMoradaShopFilter(cactus, 'em-cima')).toBe(true)
  expect(matchesMoradaShopFilter(picture, 'parede')).toBe(true)
  expect(matchesMoradaShopFilter(bed, 'grandes')).toBe(true)
  expect(matchesMoradaShopFilter(cactus, 'grandes')).toBe(false)
  const tiny = Object.values(MORADA_CATALOG.pieces).find((x) => Math.max(...x.size) < 0.05)!
  const house = createMoradaHouse()
  expect(hiddenFromKidsShop(tiny, house, new Set())).toBe(true)
  expect(hiddenFromKidsShop(tiny, house, new Set([tiny.id]))).toBe(false)
  house.instances.push({
    id: 'm',
    roomId: house.roomId,
    pieceId: tiny.id,
    position: [0, 0, 0],
    rotation: 0,
  })
  expect(hiddenFromKidsShop(tiny, house, new Set())).toBe(false)
  expect(hiddenFromKidsShop(cactus, house, new Set())).toBe(false)
})

test('tocar perto escolhe a peça pequena mais próxima dentro do raio', () => {
  const points = [
    { id: 'a', x: 100, y: 100 },
    { id: 'b', x: 110, y: 104 },
  ]
  expect(nearestSmallMoradaPiece(points, { x: 112, y: 103 }, 16)).toBe('b')
  expect(nearestSmallMoradaPiece(points, { x: 160, y: 160 }, 16)).toBeNull()
})

test('o guia da primeira vez: três passos, lembrados no aparelho, sem armazenamento não quebra', () => {
  const store = new Map<string, string>()
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  }
  expect(nextRoomGuideStep(readRoomGuide(storage))).toBe(1)
  writeRoomGuide(storage, [1, 2])
  expect(nextRoomGuideStep(readRoomGuide(storage))).toBe(3)
  writeRoomGuide(storage, [1, 2, 3])
  expect(nextRoomGuideStep(readRoomGuide(storage))).toBeNull()
  const broken = {
    getItem: () => {
      throw new Error('bloqueado')
    },
  }
  expect(readRoomGuide(broken)).toEqual([])
})

test('a frase junto da peça: em cima do móvel, solte para pôr, ou o motivo', () => {
  const house = createMoradaHouse()
  house.instances.push({
    id: 'mesa',
    roomId: house.roomId,
    pieceId: 'moveis/mesas/escrivaninha_gaveteiro_azul',
    position: [-2, 0, -2],
    rotation: 0,
  })
  const ok = { instance: house.instances[0]!, valid: true }
  expect(
    moradaDropHint(
      ok,
      { kind: 'surface', parentId: 'mesa', slotId: 'slot_tampo', point: [0, 0] },
      true,
      MORADA_CATALOG,
      house,
    )?.text,
  ).toContain('Solte em cima de escrivaninha')
  expect(moradaDropHint(ok, { kind: 'floor', point: [0, 0] }, true)?.text).toBe('Solte para pôr')
  expect(
    moradaDropHint(
      { ...ok, valid: false, reason: 'Ocupa o lugar de cama.' },
      { kind: 'floor', point: [0, 0] },
      false,
    ),
  ).toEqual({ text: 'Ocupa o lugar de cama.', tone: 'erro' })
})
