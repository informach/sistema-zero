import type { AgeBand } from '@sistemazero/core/age-bands'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { BarraDaFerramenta, FiguraDaFerramenta } from '@sistemazero/ui/kids'
import { type ComponentProps, lazy, Suspense, useState } from 'react'
import { usePensaHostChrome } from '../components/hostChrome'
import type { usePensaBoard } from './usePensaBoard'

const MudarONome = lazy(() => import('./MudarONome'))

type DaBarra = ComponentProps<typeof BarraDaFerramenta>

/** Onde o quadro fica guardado, quando não é na conta. */
const NESTE_COMPUTADOR = {
  tone: 'warn',
  icon: 'check',
  label: 'Neste computador',
  text: 'O quadro fica guardado só aqui.',
} as const

/** A barra do alto do Pensa, no quadro livre e na história da Faísca. */
export function BarraDoPensa({
  faixa,
  estado,
  nome,
  porGuardar = false,
  soAqui,
  aoMudarONome,
  aoAndar = estado.travel,
  parada = false,
  ...resto
}: Pick<DaBarra, 'voltar' | 'paineis' | 'acoes' | 'mais' | 'extra' | 'fim' | 'parada'> & {
  faixa: AgeBand
  estado: ReturnType<typeof usePensaBoard>
  nome: string
  /** Um texto do painel ainda não foi para o quadro: Desfazer espera. */
  porGuardar?: boolean
  /** A aula e a prévia não guardam na conta. */
  soAqui: boolean
  /** `false` = não deu agora. Sem ele, o nome só se lê. */
  aoMudarONome?: (nome: string) => boolean
  /** Desfazer e Refazer, quando a tela tem mais a fazer junto. */
  aoAndar?: (para: 'undo' | 'redo') => void
}) {
  const chrome = usePensaHostChrome()
  const [nomeando, setNomeando] = useState(false)
  const travada = estado.blocked || porGuardar
  return (
    <>
      <BarraDaFerramenta
        {...resto}
        faixa={faixa}
        miniatura={<FiguraDaFerramenta ferramenta="pensa" />}
        nome={nome}
        onMudarNome={aoMudarONome ? () => setNomeando(true) : undefined}
        estado={
          estado.guardedInTab
            ? 'guardado'
            : estado.error
              ? 'falhou'
              : estado.dirty || estado.busy
                ? 'guardando'
                : 'guardado'
        }
        conta={soAqui || estado.guardedInTab ? NESTE_COMPUTADOR : null}
        apoios={<CreatorPresentationControls so="apoios" />}
        ajuda={chrome?.askHelp}
        desfazer={{ pode: estado.canUndo && !travada, onClick: () => aoAndar('undo') }}
        refazer={{ pode: estado.canRedo && !travada, onClick: () => aoAndar('redo') }}
        parada={parada}
      />
      {nomeando && aoMudarONome ? (
        <Suspense fallback={null}>
          <MudarONome
            faixa={faixa}
            atual={nome}
            usados={estado.items.flatMap(({ id, title }) =>
              id === estado.board?.id ? [] : [title],
            )}
            aoGuardar={aoMudarONome}
            onFechar={() => setNomeando(false)}
          />
        </Suspense>
      ) : null}
    </>
  )
}
