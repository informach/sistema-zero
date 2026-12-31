import { CATALOGO_DE_OBJETOS, type ObjetoDaCasa } from '@sistemazero/arquipelago-contracts'
import {
  MORADA_CATALOG,
  type MoradaHouse,
  type MoradaTrayTab,
  moradaFileUrl,
} from '@sistemazero/avatar-quarto/morada/catalog'
import { useEffect, useMemo, useState } from 'react'
import type { EstadoDoJogo } from '../estado/loja'
import type { casaMoradaStore } from '../estado/morada'
import { isPlantingPiece, MORADA_FUNCTION, moradaPieceAllowed } from '../sistemas/morada'
import {
  ABAS_DOS_MOVEIS,
  BANDEJA_POR_VEZ,
  entraNosMoveis,
  funcaoDaPeca,
} from '../sistemas/morada-editor'

type Projetos = EstadoDoJogo['salvamento']['projetos']
function belongsToTool(
  piece: (typeof MORADA_CATALOG.pieces)[string],
  tool: string,
  aba: MoradaTrayTab | '' = '',
) {
  const name = `${piece.id} ${piece.category}`
  switch (tool) {
    case 'parede':
      return /parede|pilar|coluna|viga|telhado/.test(name)
    case 'porta':
      return /porta|portao|arco/.test(name)
    case 'janela':
      return /janela/.test(name)
    case 'piso':
      return /piso|laje|fundacao|chaos/.test(name)
    case 'cerca':
      return /cerca|grade|guarda_corpo|mureta/.test(name)
    case 'caminho':
      return /caminho|calcada|pavimento|piso/.test(name)
    case 'objeto':
      return Object.values(MORADA_FUNCTION).includes(piece.id)
    case 'canteiro':
      return isPlantingPiece(piece)
    case 'terreno':
      return /terreno|lote|pedra|rocha|grama/.test(name)
    case 'escada':
      return /escada|rampa/.test(name)
    case 'apagar':
    case 'olhar':
      return false
    case 'movel':
      return entraNosMoveis(piece, aba)
    default:
      return true
  }
}

type Estado = ReturnType<ReturnType<typeof casaMoradaStore>['getState']>
export function useBandeja(
  state: Pick<Estado, 'owned'>,
  tool: string,
  category: string,
  query: string,
  trayTab: MoradaTrayTab | '',
) {
  const [shown, setShown] = useState(BANDEJA_POR_VEZ)
  // A bandeja recomeça das primeiras peças quando a busca muda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: os filtros zeram a página.
  useEffect(() => setShown(BANDEJA_POR_VEZ), [tool, category, query, trayTab])
  const catalog = useMemo(
    () =>
      Object.values(MORADA_CATALOG.pieces).filter(
        (p) => p.kind !== 'pet' && moradaPieceAllowed(p.id, state.owned),
      ),
    [state.owned],
  )
  const categories = useMemo(() => [...new Set(catalog.map((p) => p.category))].sort(), [catalog])
  const results = useMemo(
    () =>
      catalog.filter(
        (p) =>
          belongsToTool(p, tool, trayTab) &&
          (!category || p.category === category) &&
          (!query || p.label.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))),
      ),
    [catalog, category, query, tool, trayTab],
  )

  return { categories, results, shown, setShown }
}
type Props = Omit<ReturnType<typeof useBandeja>, 'categories'> & {
  projects: Projetos
  house: MoradaHouse
  choosePiece(id: string, behavior?: string): void
  tool: string
  trayTab: MoradaTrayTab | ''
  setTrayTab(tab: MoradaTrayTab | ''): void
  pieceId: string
}
export function BandejaMorada({
  projects,
  house,
  choosePiece,
  tool,
  trayTab,
  setTrayTab,
  results,
  shown,
  pieceId,
  setShown,
}: Props) {
  return (
    <>
      <details>
        <summary>Projetos conquistados</summary>
        {Object.entries(MORADA_FUNCTION)
          .filter(
            ([id]) =>
              projects[id as ObjetoDaCasa] &&
              !house.instances.some((i) => i.behavior === `objeto:${id}`),
          )
          .map(([id, piece]) => (
            <button
              type="button"
              className="arq-botao"
              key={id}
              onClick={() => {
                choosePiece(piece, `objeto:${id}`)
              }}
            >
              {CATALOGO_DE_OBJETOS[id as ObjetoDaCasa].molde.nome}
            </button>
          ))}
      </details>
      {tool === 'movel' ? (
        <fieldset className="arq-obra-abas">
          <legend className="arq-sr">Tipo de peça</legend>
          {ABAS_DOS_MOVEIS.map((aba) => (
            <button
              type="button"
              key={aba.id || 'todos'}
              className="arq-botao leve"
              aria-pressed={trayTab === aba.id}
              onClick={() => setTrayTab(aba.id)}
            >
              {aba.rotulo}
            </button>
          ))}
        </fieldset>
      ) : null}
      <div className="arq-obra-escolhas rolar">
        {results.slice(0, shown).map((piece) => (
          <button
            type="button"
            className="arq-obra-escolha"
            key={piece.id}
            aria-pressed={piece.id === pieceId}
            aria-label={piece.label}
            title={piece.label}
            onClick={() => {
              // A peça de um projeto conquistado já entra com a função (a geladeira).
              choosePiece(
                piece.id,
                tool === 'objeto'
                  ? funcaoDaPeca(piece.id, MORADA_FUNCTION, projects, house)
                  : undefined,
              )
            }}
          >
            <img src={moradaFileUrl(piece.thumb)} alt="" loading="lazy" />
            <b>{piece.label}</b>
          </button>
        ))}
        {results.length > shown ? (
          <button
            type="button"
            className="arq-botao leve"
            onClick={() => setShown((n) => n + BANDEJA_POR_VEZ)}
          >
            Mostrar mais ({results.length - shown})
          </button>
        ) : null}
      </div>
    </>
  )
}
