import { BotaoDeDesenho, BotaoDePainel, Selo, type TipoDoSelo } from '@sistemazero/ui/kids'
import { Columns2, Maximize2, Minimize2, Play, RefreshCw, Square, X } from 'lucide-react'
import type { JSX } from 'react'
import { type ProRunState, useProRun } from '../../state/proRun'
import { useUIStore } from '../../state/uiStore'
import { useT } from '../../studio/i18n'
import { stagePillFor } from './stagePill'

const DO_SELO = {
  rodando: ['feito', Play],
  esperando: ['neutro', RefreshCw],
  parado: ['neutro', Square],
  problema: ['parou', X],
} as const satisfies Record<string, readonly [TipoDoSelo, typeof Play]>

function comoEsta({ phase, held }: Pick<ProRunState, 'phase' | 'held'>): keyof typeof DO_SELO {
  if (held) return 'parado'
  if (phase === 'running') return 'rodando'
  if (phase === 'preparing' || phase === 'waiting') return 'esperando'
  return phase === 'error' || phase === 'unsupported' ? 'problema' : 'parado'
}

/**
 * O alto do lado do jogo no Explorador (canvas dele, página 7c): "Jogo", o selo que conta se está
 * parado ou rodando, "Jogo maior" e tela cheia. As mesmas funções do cabeçalho do `ClassicStage`.
 */
export function CabecalhoDoJogo({
  onToggleLarge,
  cheia,
  onCheia,
}: {
  onToggleLarge?: () => void
  /** O jogo está em tela cheia. */
  cheia: boolean
  onCheia: () => void
}): JSX.Element {
  const t = useT()
  const state = useProRun((s) => s.state)
  const maior = useUIStore((s) => s.stageLarge)
  const palavra = stagePillFor(state)
  const [tipo, icone] = DO_SELO[state ? comoEsta(state) : 'parado']
  return (
    <header className="sz-jogo__linha">
      <h2 className="kz-nome">{t('pro.stage.title.game')}</h2>
      {palavra ? (
        <span role="status" data-sz-selo-do-jogo="">
          <Selo tipo={tipo} icone={icone}>
            {t(palavra.key)}
          </Selo>
        </span>
      ) : null}
      <div className="sz-jogo__acoes">
        {onToggleLarge ? (
          <BotaoDePainel
            icone={Columns2}
            aria-pressed={maior}
            className="sz-jogo__curto sz-jogo__so-desenho"
            onClick={onToggleLarge}
          >
            {t(maior ? 'stage.smaller' : 'stage.bigger')}
          </BotaoDePainel>
        ) : null}
        <BotaoDeDesenho
          menor
          rotulo={t(cheia ? 'run.exitFullscreen' : 'run.fullscreen')}
          icone={cheia ? Minimize2 : Maximize2}
          onClick={onCheia}
        />
      </div>
    </header>
  )
}
