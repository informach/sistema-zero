import {
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { apoiarNoEncaixe, apoiosDaPeca, descerParaOChao } from '../sistemas/morada-editor'

/** A casa nativa cobre a cena antiga, com seu próprio avatar e física. Os painéis continuam sendo os do jogo. */
export function RoomEditor({
  house,
  change,
  selectedRoom,
}: {
  house: MoradaHouse
  change(house: MoradaHouse): void
  selectedRoom: string
}) {
  const room = house.rooms.find((r) => r.id === selectedRoom)
  return (
    <details>
      <summary>Cômodos e andares</summary>
      <button
        type="button"
        className="arq-botao"
        onClick={() =>
          change({
            ...house,
            rooms: [
              ...house.rooms,
              {
                id: crypto.randomUUID(),
                label: `Cômodo ${house.rooms.length + 1}`,
                origin: [0, 0, 0],
                size: [4, 4],
              },
            ],
          })
        }
      >
        Novo cômodo
      </button>
      {room ? (
        <>
          {([0, 1, 2] as const).map((axis) => (
            <label key={axis}>
              {['Posição X', 'Andar, altura em metros', 'Posição Z'][axis]}
              <input
                type="number"
                step={axis === 1 ? 3.2 : 0.5}
                value={room.origin[axis]}
                onChange={(e) => {
                  const origin: [number, number, number] = [...room.origin]
                  origin[axis] = Number(e.target.value)
                  change({
                    ...house,
                    rooms: house.rooms.map((r) => (r.id === room.id ? { ...r, origin } : r)),
                  })
                }}
              />
            </label>
          ))}
          {([0, 1] as const).map((axis) => (
            <label key={axis}>
              {['Largura', 'Profundidade'][axis]}
              <input
                type="number"
                min={1}
                step={0.5}
                value={room.size[axis]}
                onChange={(e) => {
                  const size: [number, number] = [...room.size]
                  size[axis] = Number(e.target.value)
                  change({
                    ...house,
                    rooms: house.rooms.map((r) => (r.id === room.id ? { ...r, size } : r)),
                  })
                }}
              />
            </label>
          ))}
        </>
      ) : null}
    </details>
  )
}

/**
 * Apoiar num móvel com o nome dele (01/12/2026; antes "Cama · slot_tampo"): escolher um lugar põe a
 * peça no primeiro espaço livre de cima, e "No chão" procura o chão livre em volta do móvel.
 */
export function SlotEditor({
  house,
  selected,
  apply,
}: {
  house: MoradaHouse
  selected: MoradaInstance
  apply(result: MoradaPlacement | { valid: false; reason: string }): void
}) {
  if (!selected.roomId) return null
  const options = apoiosDaPeca(house, selected)
  return (
    <label>
      Apoiar em cima de
      <select
        value={selected.parentId ? `${selected.parentId}|${selected.slotId}` : ''}
        onChange={(e) => {
          if (!e.target.value) {
            if (selected.parentId) apply(descerParaOChao(house, selected))
            return
          }
          const found = options.find((o) => o.value === e.target.value)
          if (found) apply(apoiarNoEncaixe(house, selected, found))
        }}
      >
        <option value="">No chão</option>
        {options.map((o) => (
          <option value={o.value} key={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function MaterialEditor({
  instance,
  update,
}: {
  instance: MoradaInstance
  update(values: Partial<MoradaInstance>): void
}) {
  const piece = MORADA_CATALOG.pieces[instance.pieceId]
  return (
    <details>
      <summary>Cores e texturas</summary>
      {piece?.materials.map((material) => (
        <div key={material.name}>
          <label>
            {material.name}
            <input
              type="color"
              value={instance.materials?.[material.name]?.color ?? '#ffffff'}
              onChange={(e) =>
                update({
                  materials: {
                    ...instance.materials,
                    [material.name]: {
                      ...instance.materials?.[material.name],
                      color: e.target.value,
                    },
                  },
                })
              }
            />
          </label>
          <select
            aria-label={`Textura de ${material.name}`}
            value={instance.materials?.[material.name]?.texture ?? ''}
            onChange={(e) => {
              const prior = instance.materials?.[material.name]
              update({
                materials: {
                  ...instance.materials,
                  [material.name]: {
                    ...(prior?.color ? { color: prior.color } : {}),
                    ...(e.target.value ? { texture: e.target.value } : {}),
                  },
                },
              })
            }}
          >
            <option value="">Textura da peça</option>
            {Object.values(MORADA_CATALOG.textures).map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      ))}
    </details>
  )
}
