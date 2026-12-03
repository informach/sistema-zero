import { describe, expect, test } from 'bun:test'
import {
  applyMoradaPlacement,
  createMoradaHouse,
  MORADA_CATALOG,
  MORADA_HEIGHT_STEP,
  MORADA_TROPHY_SHELF,
  type MoradaHouse,
  type MoradaInstance,
  moradaWallTop,
} from '@sistemazero/avatar-quarto/morada/catalog'
import {
  ABAS_DOS_MOVEIS,
  alturaAjustavel,
  alturaDoCentro,
  apoiarNoEncaixe,
  apoiosDaPeca,
  colocarPecaAtual,
  comAltura,
  descerParaOChao,
  entraNosMoveis,
  funcaoDaPeca,
  nomeDoEncaixe,
  rotuloDoApoio,
} from '../src/sistemas/morada-editor'

const DESK = 'moveis/mesas/escrivaninha_gaveteiro_azul'
const CACTUS = 'moveis/plantas/planta_mini_cacto_flor'
const PICTURE = 'moveis/quadros/quadro_mar_ilha'

const piece = (id: string) => {
  const p = MORADA_CATALOG.pieces[id]
  if (!p) throw new Error(id)
  return p
}

/** A casa nova com a escrivaninha no fundo, um cacto no chão e um quadro na parede do fundo. */
function scenario(): MoradaHouse {
  const house = createMoradaHouse()
  const at = (id: string, pieceId: string, x: number, z: number, y?: number): MoradaInstance => {
    const p = piece(pieceId)
    return {
      id,
      pieceId,
      roomId: house.roomId,
      position: [x - (p.min[0] + p.max[0]) / 2, y ?? -p.min[1], z - (p.min[2] + p.max[2]) / 2],
      rotation: 0,
    }
  }
  house.instances.push(
    at('mesa', DESK, -2, -2.4),
    at('cacto', CACTUS, 1, 1),
    at('quadro', PICTURE, 0, -2.9, 1.2),
  )
  return house
}

describe('o editor da casa do jogo com as regras do Meu quarto (01/12/2026)', () => {
  test('mover conserva a cor, o material, a rotação e a altura editados na casa atual', () => {
    const house = createMoradaHouse()
    const lamp: MoradaInstance = {
      id: 'luz-movida',
      pieceId: 'moveis/luzes/lustre_velas',
      roomId: house.roomId,
      position: [0, 2, 1],
      rotation: Math.PI / 2,
      colors: { metal: '#112233' },
      materials: { metal: { color: '#445566' } },
    }
    const ceiling = Object.values(MORADA_CATALOG.pieces).find(
      (p) => p.mount === 'ceiling' && p.size.every((v) => v < 1),
    )
    if (!ceiling) throw new Error('A biblioteca precisa ter uma luminária de teto.')
    lamp.pieceId = ceiling.id
    house.instances.push(lamp)
    const placed = colocarPecaAtual(
      house,
      lamp.pieceId,
      { kind: 'floor', point: [-1, 1] },
      {
        roomId: house.roomId,
        rotation: 0,
        movingId: lamp.id,
      },
    )
    expect(placed?.valid).toBe(true)
    expect(placed?.instance).toMatchObject({
      id: lamp.id,
      rotation: lamp.rotation,
      colors: lamp.colors,
      materials: lamp.materials,
    })
    expect(placed?.instance.position[1]).toBe(lamp.position[1])
    expect(
      colocarPecaAtual(
        house,
        lamp.pieceId,
        { kind: 'floor', point: [-1, 1] },
        {
          roomId: house.roomId,
          rotation: 0,
          movingId: 'peça-retirada',
        },
      ),
    ).toBeNull()
  })
  test('o encaixe tem o nome do móvel, sem "slot_"', () => {
    expect(nomeDoEncaixe('slot_tampo')).toBe('tampo')
    expect(nomeDoEncaixe('prateleira_2')).toBe('prateleira 2')
    const house = scenario()
    const desk = house.instances.find((i) => i.id === 'mesa')!
    const label = rotuloDoApoio(desk, 'slot_tampo')
    expect(label).toContain(piece(DESK).label)
    expect(label).not.toContain('slot_')
    const options = apoiosDaPeca(house, house.instances.find((i) => i.id === 'cacto')!)
    expect(options.some((o) => o.parentId === 'mesa')).toBe(true)
    expect(options.every((o) => !o.label.includes('slot_'))).toBe(true)
  })

  test('apoiar põe no primeiro lugar livre do tampo, em pé na base; "No chão" volta ao chão', () => {
    let house = scenario()
    const cactus = house.instances.find((i) => i.id === 'cacto')!
    const top = apoiosDaPeca(house, cactus).find((o) => o.parentId === 'mesa')!
    const up = apoiarNoEncaixe(house, cactus, top)
    expect(up.valid).toBe(true)
    if (!('instance' in up)) throw new Error('sem lugar')
    expect(up.instance.parentId).toBe('mesa')
    expect(up.instance.position[1]).toBeCloseTo(-piece(CACTUS).min[1], 5)
    house = applyMoradaPlacement(house, up)
    const placed = house.instances.find((i) => i.id === 'cacto')!
    const down = descerParaOChao(house, placed)
    expect(down.valid).toBe(true)
    if (!('instance' in down)) throw new Error('sem chão')
    expect(down.instance.parentId).toBeUndefined()
    expect(down.instance.slotId).toBeUndefined()
    expect(down.instance.position[1]).toBeCloseTo(-piece(CACTUS).min[1], 5)
  })

  test('só peça de parede e de teto muda de altura, em passos de 10 cm, até o alto da parede', () => {
    const house = scenario()
    expect(alturaAjustavel(piece(PICTURE))).toBe(true)
    expect(alturaAjustavel(piece(DESK))).toBe(false)
    const desk = house.instances.find((i) => i.id === 'mesa')!
    expect(comAltura(house, desk, MORADA_HEIGHT_STEP)).toBe(desk)
    const picture = house.instances.find((i) => i.id === 'quadro')!
    const p = piece(PICTURE)
    const middle = (p.min[1] + p.max[1]) / 2
    const before = picture.position[1] + middle
    const higher = comAltura(house, picture, MORADA_HEIGHT_STEP)
    const after = higher.position[1] + middle
    expect(after - Math.round(before * 10) / 10).toBeCloseTo(0.1, 6)
    expect(Math.abs(after * 10 - Math.round(after * 10))).toBeLessThan(1e-6)
    let top = picture
    for (let k = 0; k < 60; k++) top = comAltura(house, top, MORADA_HEIGHT_STEP)
    expect(top.position[1] + p.max[1]).toBeLessThanOrEqual(moradaWallTop(house) + 1e-6)
    let bottom = picture
    for (let k = 0; k < 60; k++) bottom = comAltura(house, bottom, -MORADA_HEIGHT_STEP)
    expect(bottom.position[1] + p.min[1]).toBeGreaterThanOrEqual(-1e-6)
    expect(alturaDoCentro(higher)).toMatch(/^\d,\d{2} m$/)
  })

  test('a ferramenta Móveis usa as abas do core e não mostra parede, piso nem bichinho', () => {
    expect(ABAS_DOS_MOVEIS.map((a) => a.rotulo)).toContain('Troféus')
    expect(entraNosMoveis(piece(DESK), '')).toBe(true)
    expect(entraNosMoveis(piece(DESK), 'moveis')).toBe(true)
    expect(entraNosMoveis(piece(DESK), 'plantas')).toBe(false)
    expect(entraNosMoveis(piece(CACTUS), 'plantas')).toBe(true)
    expect(entraNosMoveis(piece(MORADA_TROPHY_SHELF), 'trofeus')).toBe(true)
    const wall = Object.values(MORADA_CATALOG.pieces).find((p) => p.kind === 'construction')!
    expect(entraNosMoveis(wall, '')).toBe(false)
    const pet = Object.values(MORADA_CATALOG.pieces).find((p) => p.kind === 'pet')!
    expect(entraNosMoveis(pet, '')).toBe(false)
  })

  test('a geladeira pela ferramenta Objetos já entra com a função, uma vez', () => {
    const house = scenario()
    const funcoes = { geladeira: 'moveis/cozinha/geladeira' }
    expect(funcaoDaPeca('moveis/cozinha/geladeira', funcoes, { geladeira: {} }, house)).toBe(
      'objeto:geladeira',
    )
    expect(funcaoDaPeca('moveis/cozinha/geladeira', funcoes, {}, house)).toBeUndefined()
    const withFridge: MoradaHouse = {
      ...house,
      instances: [
        ...house.instances,
        { ...house.instances[0]!, id: 'g', behavior: 'objeto:geladeira' },
      ],
    }
    expect(
      funcaoDaPeca('moveis/cozinha/geladeira', funcoes, { geladeira: {} }, withFridge),
    ).toBeUndefined()
  })
})
