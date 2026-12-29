import { BotaoDeDesenho, Desenho, type Icone } from '@sistemazero/ui/kids'
import { AppWindow, CodeXml, Columns2, RefreshCw } from 'lucide-react'
import { type JSX, type ReactNode, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  cn,
  IconCode,
  IconColumns,
  IconMaximize,
  IconPlay,
  IconRefresh,
  IconStop,
  IconWindow,
  Menu,
} from '#ui'
import type { ProLayoutTier } from '../../../components/layout/layoutBreakpoints'
import { RodarEParar } from '../../../components/layout/topbar/RodarEParar'
import { CabecalhoDoJogo } from '../../../components/preview/CabecalhoDoJogo'
import { STAGE_PILL as PILL } from '../../../components/preview/stagePill'
import { useLadoDoJogo } from '../../../components/preview/useLadoDoJogo'
import { useFullscreen } from '../../../hooks/useFullscreen'
import { useMeasuredWidth } from '../../../hooks/useMeasuredWidth'
import { proRunLabelKey, useProRun, useProRunApi } from '../../../state/proRun'
import { useT } from '../../../studio/i18n'
import { useTelaDoKids } from '../../../studio/useTelaDoKids'
import type { ProWorkspacePreferences } from './model'

export type ProStageSubject = 'game' | 'program'
type Layout = ProWorkspacePreferences['layout']

/**
 * O palco do workspace Pro (redesenho de 11/2026): o cabeçalho [Jogo/Programa] [pílula de
 * estado] [Lado a lado · Só o código · Só o jogo] [⟳] [tela cheia] e, embaixo, a prévia (que
 * desenha o jogo ou o cartão de estado). No celular o segmentado sai (as abas do rodapé fazem
 * isso) e entra o par Rodar / Parar embaixo do palco, com os `data-live-target` que a Topbar
 * deixou de carregar nesse tamanho.
 */
export function ProStage({
  subject,
  layout,
  tier,
  onArrange,
  liveTargets = false,
  children,
}: {
  subject: ProStageSubject
  layout: Layout
  tier: ProLayoutTier
  onArrange: (layout: Layout) => void
  /** O par Rodar/Parar do celular leva os alvos da professora só quando está à vista. */
  liveTargets?: boolean
  children: ReactNode
}): JSX.Element {
  const t = useT()
  const api = useProRunApi()
  const card = useRef<HTMLDivElement>(null)
  const { phase, stale, canRun, canStop, canReload } = useProRun(
    useShallow((s) => ({
      phase: s.state?.phase ?? null,
      stale: Boolean(s.state?.stale),
      canRun: Boolean(s.actions && s.state?.canRun),
      canStop: Boolean(s.actions && s.state?.canStop),
      canReload: Boolean(
        s.actions?.reload && (s.state?.phase === 'running' || s.state?.phase === 'done'),
      ),
    })),
  )
  const phone = tier === 'phone'
  // O segmentado fica só no ícone quando o PRÓPRIO palco é estreito (o palco ocupa a fatia que a
  // criança deixou), não só pelo tamanho do Studio.
  const width = useMeasuredWidth(card)
  const compact = tier !== 'wide' || (width > 0 && width < 640)
  const stageOnly = subject === 'game' ? 'pro.layout.game' : 'pro.layout.program'
  const segment: { id: Layout; key: string; Icon: typeof IconColumns; icone: Icone }[] = [
    { id: 'split', key: 'pro.layout.split', Icon: IconColumns, icone: Columns2 },
    { id: 'code', key: 'pro.layout.code', Icon: IconCode, icone: CodeXml },
    { id: 'game', key: stageOnly, Icon: IconWindow, icone: AppWindow },
  ]
  const pill = phase ? PILL[phase] : null
  const kids = useTelaDoKids()
  const tela = useFullscreen(card)
  const alternarTela = () => void tela.toggle().catch(() => undefined)
  const { coberto } = useLadoDoJogo(card, width, kids)
  const atualizar = () => api.getState().actions?.reload?.()
  if (kids)
    return (
      <div
        ref={card}
        inert={coberto || undefined}
        className="sz-pro-stage sz-jogo flex h-full min-h-0 flex-col"
      >
        <CabecalhoDoJogo subject={subject} mudou={stale} cheia={tela.active} onCheia={alternarTela}>
          {phone ? null : compact ? (
            <Menu
              trigger={<Desenho icone={Columns2} />}
              label={t('pro.layout.label')}
              triggerClassName="sz-code-btn"
              sections={[
                {
                  id: 'layout',
                  items: segment.map(({ id, key, icone }) => ({
                    id,
                    label: t(key),
                    icon: <Desenho icone={icone} />,
                    active: layout === id,
                    onSelect: () => onArrange(id),
                  })),
                },
                ...(canReload
                  ? [
                      {
                        id: 'preview',
                        items: [
                          {
                            id: 'reload',
                            label: t('run.reload'),
                            icon: <Desenho icone={RefreshCw} />,
                            onSelect: atualizar,
                          },
                        ],
                      },
                    ]
                  : []),
              ]}
            />
          ) : (
            <fieldset className="sz-modos kz-abas sz-arrumar">
              <legend className="sr-only">{t('pro.layout.label')}</legend>
              {segment.map(({ id, key, icone }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={layout === id}
                  aria-label={t(key)}
                  title={t(key)}
                  onClick={() => onArrange(id)}
                >
                  <Desenho icone={icone} />
                </button>
              ))}
            </fieldset>
          )}
          {canReload && (phone || !compact) ? (
            <BotaoDeDesenho menor icone={RefreshCw} rotulo={t('run.reload')} onClick={atualizar} />
          ) : null}
        </CabecalhoDoJogo>
        <div className="sz-jogo__quadro relative min-h-0 flex-1">{children}</div>
        {phone ? (
          <div className="sz-jogo__pe">
            <RodarEParar alvo={liveTargets} />
          </div>
        ) : null}
      </div>
    )
  return (
    <div ref={card} className="sz-pro-stage flex h-full min-h-0 flex-col bg-sz-bg">
      <header className="sz-pro-stage__head">
        <h2 className="sz-pro-stage__title">{t(`pro.stage.title.${subject}`)}</h2>
        {pill ? (
          <span role="status" className={cn('sz-pro-pill', pill.tone)}>
            {t(pill.key)}
          </span>
        ) : null}
        {stale ? (
          <span className="sz-pro-pill sz-pro-pill--wait sz-pro-pill--quiet">
            {t('pro.stage.stale')}
          </span>
        ) : null}
        <span className="flex-1" />
        {!phone ? (
          <fieldset className="sz-pro-seg">
            <legend className="sr-only">{t('pro.layout.label')}</legend>
            {segment.map(({ id, key, Icon }) => (
              <button
                key={id}
                type="button"
                className={cn('sz-pro-seg-btn', compact && 'sz-pro-seg-btn--icon')}
                aria-pressed={layout === id}
                aria-label={t(key)}
                title={compact ? t(key) : undefined}
                onClick={() => onArrange(id)}
              >
                <Icon />
                {!compact ? <span>{t(key)}</span> : null}
              </button>
            ))}
          </fieldset>
        ) : null}
        {canReload ? (
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--sm sz-pro-btn--icon"
            aria-label={t('run.reload')}
            title={t('run.reload')}
            onClick={atualizar}
          >
            <IconRefresh />
          </button>
        ) : null}
        <button
          type="button"
          className="sz-pro-btn sz-pro-btn--sm sz-pro-btn--icon"
          aria-label={t('run.fullscreen')}
          title={t('run.fullscreen')}
          onClick={alternarTela}
        >
          <IconMaximize />
        </button>
      </header>
      <div className="relative min-h-0 flex-1">{children}</div>
      {phone ? (
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-sz-border bg-sz-panel p-2">
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--primary"
            data-live-target={liveTargets ? 'studio-run' : undefined}
            disabled={!canRun}
            onClick={() => api.getState().actions?.run()}
          >
            <IconPlay />
            <span>{t(proRunLabelKey(phase ? { phase } : null))}</span>
          </button>
          <button
            type="button"
            className="sz-pro-btn"
            data-live-target={liveTargets ? 'studio-stop' : undefined}
            disabled={!canStop}
            onClick={() => api.getState().actions?.stop()}
          >
            <IconStop />
            <span>{t('run.stop')}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
