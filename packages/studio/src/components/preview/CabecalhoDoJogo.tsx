import { BotaoDeDesenho, BotaoDePainel, Selo, type TipoDoSelo } from '@sistemazero/ui/kids'
import {
  Check,
  Columns2,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  RefreshCw,
  Square,
  X,
} from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { type ProRunState, useProRun } from '../../state/proRun'
import { useUIStore } from '../../state/uiStore'
import { useT } from '../../studio/i18n'
import type { ProStageSubject } from './ProStageState'
import { stagePillFor } from './stagePill'

const DO_SELO = {
  pronto: ['neutro', Play],
  rodando: ['feito', Play],
  esperando: ['neutro', RefreshCw],
  terminou: ['feito', Check],
  parado: ['neutro', Square],
  problema: ['parou', X],
} as const satisfies Record<string, readonly [TipoDoSelo, typeof Play]>

function comoEsta({ phase, held }: Pick<ProRunState, 'phase' | 'held'>): keyof typeof DO_SELO {
  if (held) return 'parado'
  if (phase === 'running') return 'rodando'
  if (phase === 'preparing' || phase === 'waiting') return 'esperando'
  if (phase === 'done') return 'terminou'
  return phase === 'error' || phase === 'unsupported' ? 'problema' : 'pronto'
}

/**
 * O alto do lado do jogo no design system, do Explorador ao Realizador, no Estúdio de blocos e no de
 * código: "Jogo", o selo que conta como ele está, a arrumação da tela e a tela cheia.
 */
export function CabecalhoDoJogo({
  subject,
  onToggleLarge,
  cheia,
  onCheia,
  mudou = false,
  children,
}: {
  subject: ProStageSubject
  onToggleLarge?: () => void
  /** O jogo está em tela cheia. */
  cheia: boolean
  onCheia: () => void
  /** O código mudou depois que o jogo começou a rodar. */
  mudou?: boolean
  /** Os botões que só o Estúdio de código tem, antes da tela cheia. */
  children?: ReactNode
}): JSX.Element {
  const t = useT()
  const state = useProRun((s) => s.state)
  const maior = useUIStore((s) => s.stageLarge)
  const palavra = stagePillFor(state)
  const [tipo, icone] = DO_SELO[state ? comoEsta(state) : 'parado']
  return (
    <header className="sz-jogo__linha">
      <h2 className="kz-nome">{t(`pro.stage.title.${subject}`)}</h2>
      {palavra ? (
        <span role="status" data-sz-selo-do-jogo="">
          <Selo tipo={tipo} icone={icone}>
            {/* A espera inteira está no meio do jogo; aqui, só a palavra. */}
            {t(palavra.key === 'run.status.preparing' ? 'run.status.loading' : palavra.key)}
          </Selo>
        </span>
      ) : null}
      {mudou ? (
        <Selo tipo="lembrete" icone={Pencil}>
          {t('pro.stage.stale')}
        </Selo>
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
        {children}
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
