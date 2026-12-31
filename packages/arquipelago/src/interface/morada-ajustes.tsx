import { CATALOGO_DE_OBJETOS, type ObjetoDaCasa } from '@sistemazero/arquipelago-contracts'
import {
  MORADA_CATALOG,
  MORADA_HEIGHT_STEP,
  type MoradaHouse,
  type MoradaInstance,
  type MoradaPlacement,
} from '@sistemazero/avatar-quarto/morada/catalog'
import type { EstadoDoJogo } from '../estado/loja'
import { MORADA_FUNCTION, moradaComfort, snapMorada } from '../sistemas/morada'
import { alturaAjustavel, alturaDoCentro, comAltura } from '../sistemas/morada-editor'
import { MaterialEditor, SlotEditor } from './morada-edicao'

type Projetos = EstadoDoJogo['salvamento']['projetos']

interface Ajustes {
  house: MoradaHouse
  roomId: string
  selected: MoradaInstance | undefined
  selection: string | null
  setSelection(id: string | null): void
  dropHand(): void
  focusOn(instance: MoradaInstance): void
  change(next: MoradaHouse): void
  startMoving(instance: MoradaInstance): void
  updateSelected(values: Partial<MoradaInstance>): void
  remove(instance: MoradaInstance): void
  projects: Projetos
  applyPlacement(result: MoradaPlacement | { valid: false; reason: string }): void
}
export function AjustesMorada({
  house,
  roomId,
  selected,
  selection,
  setSelection,
  dropHand,
  focusOn,
  change,
  startMoving,
  updateSelected,
  remove,
  projects,
  applyPlacement,
}: Ajustes) {
  return (
    <>
      <details open={!!selected}>
        <summary>Ajustar uma peça</summary>
        <label>
          Peças da casa
          <select
            value={selection ?? ''}
            onChange={(e) => {
              setSelection(e.target.value || null)
              dropHand()
              const chosen = house.instances.find((i) => i.id === e.target.value)
              if (chosen) focusOn(chosen)
            }}
          >
            <option value="">Escolha uma peça</option>
            {house.instances.map((i) => (
              <option key={i.id} value={i.id}>
                {MORADA_CATALOG.pieces[i.pieceId]?.label}
              </option>
            ))}
          </select>
        </label>
        {selected ? (
          <fieldset>
            <legend>{MORADA_CATALOG.pieces[selected.pieceId]?.label}</legend>
            {alturaAjustavel(MORADA_CATALOG.pieces[selected.pieceId]) && !selected.parentId ? (
              <div className="arq-morada-altura">
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() =>
                    change({
                      ...house,
                      instances: house.instances.map((i) =>
                        i.id === selected.id ? comAltura(house, i, MORADA_HEIGHT_STEP) : i,
                      ),
                    })
                  }
                >
                  ⬆ Mais alto
                </button>
                <span aria-live="polite">{alturaDoCentro(selected)}</span>
                <button
                  type="button"
                  className="arq-botao"
                  onClick={() =>
                    change({
                      ...house,
                      instances: house.instances.map((i) =>
                        i.id === selected.id ? comAltura(house, i, -MORADA_HEIGHT_STEP) : i,
                      ),
                    })
                  }
                >
                  ⬇ Mais baixo
                </button>
              </div>
            ) : null}
            {selected.roomId ? (
              <button type="button" className="arq-botao" onClick={() => startMoving(selected)}>
                Mover
              </button>
            ) : (
              <div className="arq-morada-position">
                {([0, 1, 2] as const).map((axis) => (
                  <label key={axis}>
                    {['X', 'Altura', 'Z'][axis]}
                    <input
                      type="number"
                      step={0.5}
                      value={selected.position[axis]}
                      onChange={(e) => {
                        const position: [number, number, number] = [...selected.position]
                        position[axis] = snapMorada(Number(e.target.value))
                        updateSelected({ position })
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
            <button
              type="button"
              className="arq-botao"
              onClick={() =>
                updateSelected({
                  rotation: (selected.rotation + Math.PI / 2) % (Math.PI * 2),
                })
              }
            >
              Girar
            </button>
            <button
              type="button"
              className="arq-botao"
              onClick={() => {
                remove(selected)
              }}
            >
              Retirar
            </button>
            <label>
              Função
              <select
                value={selected.behavior ?? ''}
                onChange={(e) => {
                  const { behavior: _, ...rest } = selected
                  change({
                    ...house,
                    instances: house.instances.map((i) =>
                      i.id === selected.id
                        ? e.target.value
                          ? { ...rest, behavior: e.target.value }
                          : rest
                        : i,
                    ),
                  })
                }}
              >
                <option value="">Decoração</option>
                {Object.entries(MORADA_FUNCTION)
                  .filter(([id]) => projects[id as ObjetoDaCasa])
                  .map(([id]) => (
                    <option key={id} value={`objeto:${id}`}>
                      {CATALOGO_DE_OBJETOS[id as ObjetoDaCasa].molde.nome}
                    </option>
                  ))}
              </select>
            </label>
            <SlotEditor house={house} selected={selected} apply={applyPlacement} />
            <MaterialEditor instance={selected} update={updateSelected} />
          </fieldset>
        ) : null}
      </details>
      {roomId ? (
        <details>
          <summary>Aconchego</summary>
          <p>
            {(() => {
              const c = moradaComfort(house, roomId)
              return `${c.total} pontos de aconchego · ${c.area} m² · ${c.variety} tipos · ${c.plants} plantas · ${c.lights} luzes`
            })()}
          </p>
        </details>
      ) : null}
    </>
  )
}
