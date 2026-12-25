import {
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaRoom,
} from '@sistemazero/core/morada'
import { THEME_PRESETS } from '../../../lib/room-catalog'

/** As mudanças que valem para o quarto inteiro: a luz, a tinta, o chão e o tema. */

type Material = { texture?: string; color?: string }

const mudarLuz = (house: MoradaHouse, lighting: MoradaRoom['lighting']): MoradaHouse => ({
  ...house,
  rooms: house.rooms.map((room) => (room.id === house.roomId ? { ...room, lighting } : room)),
})

export const comLuz = (lighting: NonNullable<MoradaRoom['lighting']>) => (house: MoradaHouse) =>
  mudarLuz(house, lighting)

/** Pinta (ou reveste) as paredes ou o chão do quarto. */
export const comSuperficie = (onde: 'piso' | 'parede', valor: Material) => (house: MoradaHouse) => {
  const nomes = onde === 'piso' ? ['piso'] : ['face_a', 'face_b']
  return {
    ...house,
    instances: house.instances.map((instance) => {
      if (instance.roomId !== house.roomId || instance.parentId) return instance
      const mudam = MORADA_CATALOG.pieces[instance.pieceId]?.materials.filter((m) =>
        nomes.includes(m.name),
      )
      if (!mudam?.length) return instance
      return {
        ...instance,
        materials: {
          ...instance.materials,
          ...Object.fromEntries(mudam.map((m) => [m.name, valor])),
        },
      }
    }),
  }
}

const TEXTURA_DO_CHAO: Record<string, string> = {
  'piso-madeira-escura': 'madeira_nogueira',
  'piso-ladrilho': 'mosaico_cinza',
}

/** A luz, as duas cores da parede e o chão de um tema. */
export const comTema = (id: string) => (house: MoradaHouse) => {
  const tema = THEME_PRESETS[id]
  if (!tema) return house
  const novos: Record<string, Material> = {
    face_a: { color: tema.wallColors.left },
    face_b: { color: tema.wallColors.right },
    piso: { texture: TEXTURA_DO_CHAO[tema.floor] ?? 'madeira_clara' },
  }
  return {
    ...mudarLuz(house, tema.lighting as MoradaRoom['lighting']),
    instances: house.instances.map((instance) => {
      const model = MORADA_CATALOG.pieces[instance.pieceId]
      if (instance.roomId !== house.roomId || !model) return instance
      const materials: NonNullable<MoradaInstance['materials']> = { ...instance.materials }
      for (const { name } of model.materials) if (novos[name]) materials[name] = novos[name]
      return { ...instance, materials }
    }),
  }
}
