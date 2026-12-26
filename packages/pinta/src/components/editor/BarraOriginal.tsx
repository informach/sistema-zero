import type { AgeBand } from '@sistemazero/core/age-bands'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { type AcaoDaBarra, Ajuste, Ajustes, BarraDaFerramenta } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Smile } from 'lucide-react'
import {
  createContext,
  type Dispatch,
  type JSX,
  lazy,
  type SetStateAction,
  Suspense,
  useContext,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { drawingTitle } from '../../core/freeName'
import { isAnimatedSpriteKind } from '../../core/project'
import type { PintaEditorState } from '../../state/editorStore'
import { FotoDoDesenho } from '../gallery/miniatura'
import { usePintaHostChrome } from '../hostChrome'
import { NAO_GUARDOU } from './BarraDoPinta'
import { CarinhasDialog } from './Carinhas'

const MudarONome = lazy(() => import('./MudarONome'))
const VerODesenho = lazy(() => import('./VerODesenho'))

/** O lugar, em cima da folha, das opções do desenho inteiro: o tamanho e os atalhos. */
export const LinhaDoTrabalho = createContext<Dispatch<SetStateAction<HTMLElement | null>> | null>(
  null,
)
export function LugarDaLinha(): JSX.Element | null {
  const marcar = useContext(LinhaDoTrabalho)
  return marcar ? <div ref={marcar} className="pin-original__linha" /> : null
}

/**
 * A barra do editor original no Kids: o Realizador e, em toda faixa, os mapas e as peças. É a mesma
 * barra das outras telas; só muda o que cada desenho deixa fazer.
 */
export function BarraOriginal({
  faixa,
  estado,
  onBack,
  closing,
  comNome,
  acoes,
  doDesenho,
  linha,
  avisoDoEstudio,
}: {
  faixa: AgeBand
  estado: PintaEditorState<PintaWorkshopAsset>
  /** `null` dentro da aula. */
  onBack: (() => void) | null
  closing: boolean
  /** O cenário em pedaços e o mapa projetado mudam de nome só na galeria. */
  comNome: boolean
  acoes: readonly AcaoDaBarra[]
  /** Tamanho e atalhos: em cima da folha ou, sem lugar, em "Mais opções". */
  doDesenho: readonly AcaoDaBarra[]
  linha: HTMLElement | null
  avisoDoEstudio: string | null
}): JSX.Element {
  const { asset, savedAsset, saveState } = estado
  const chrome = usePintaHostChrome()
  const [janela, setJanela] = useState<'carinhas' | 'nome' | 'ver' | null>(null)
  const fechar = () => setJanela(null)
  return (
    <>
      <BarraDaFerramenta
        faixa={faixa}
        voltar={onBack ? { rotulo: COPY.editor.back, onClick: onBack, ocupado: closing } : null}
        miniatura={<FotoDoDesenho asset={savedAsset} />}
        nome={drawingTitle(asset)}
        onMudarNome={onBack && comNome ? () => setJanela('nome') : undefined}
        estado={saveState === 'saved' ? 'guardado' : saveState === 'error' ? 'falhou' : 'guardando'}
        conta={chrome?.status}
        comandos={
          isAnimatedSpriteKind(asset)
            ? [
                {
                  id: 'carinhas',
                  nome: 'Carinhas',
                  icone: Smile,
                  cor: 'amarelo',
                  onClick: () => setJanela('carinhas'),
                },
              ]
            : []
        }
        acoes={acoes}
        mais={linha ? [] : doDesenho}
        apoios={<CreatorPresentationControls so="apoios" />}
        ajuda={chrome?.askHelp}
        desfazer={{ pode: estado.canUndo, onClick: estado.undo }}
        refazer={{ pode: estado.canRedo, onClick: estado.redo }}
        extra={
          avisoDoEstudio ? (
            <span className="kz-so-leitor" role="status">
              {avisoDoEstudio}
            </span>
          ) : null
        }
        fim={
          faixa === 'realizador'
            ? { rotulo: 'Ver desenho', onClick: () => setJanela('ver') }
            : onBack && {
                rotulo: COPY.faisca.done,
                onClick: onBack,
                ocupado: closing && 'Guardando…',
              }
        }
        naoGuardou={{
          frases: NAO_GUARDOU,
          ouvir: <Dizer frases={NAO_GUARDOU} />,
          tentar: () => void estado.flush(),
        }}
      />
      {linha
        ? createPortal(
            <Ajustes nome="O desenho inteiro" colunas="linha">
              {doDesenho.map(({ id, nome, icone: Icone, onClick }) => (
                <Ajuste key={id} desenho={<Icone />} aria-haspopup="dialog" onClick={onClick}>
                  {nome}
                </Ajuste>
              ))}
            </Ajustes>,
            linha,
          )
        : null}
      {janela === 'carinhas' ? <CarinhasDialog close={fechar} /> : null}
      <Suspense fallback={null}>
        {janela === 'nome' ? <MudarONome onFechar={fechar} /> : null}
        {janela === 'ver' ? <VerODesenho asset={asset} onFechar={fechar} /> : null}
      </Suspense>
    </>
  )
}
