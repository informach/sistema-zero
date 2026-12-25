import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Botao, usePainelAberto, usePecasDoKids } from '@sistemazero/ui/kids'
import { type JSX, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '#ui'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'

/**
 * O passeio de primeiros passos (D6 do redesenho do clássico, 11/2026): quatro balões no
 * primeiro jogo de blocos — a paleta, as áreas, o Rodar e o caminho do erro — com "Pular".
 * Só no Estúdio livre (`firstStepsTour`, que só o host do Estúdio livre liga; a aula e a oficina
 * ao vivo nunca, o robô de gravação opera ali), só para
 * quem edita, e uma vez por perfil (a chave leva o namespace do perfil; neste navegador).
 */
const STEPS = [
  { key: 'tour.palette', anchors: ['.blocklyToolbox'] },
  // No Python, a área ⚙️ Ao iniciar (`sz_py_area_start`); num projeto em branco, o espaço dos blocos.
  { key: 'tour.areas', anchors: ['.sz_frame_start', '.sz_py_area_start', '.blocklySvg'] },
  // No Explorador o Rodar mora dentro do palco: o balão aponta para o jogo.
  { key: 'tour.run', anchors: ['[data-live-target="studio-run"]', '.sz-jogo'] },
  { key: 'tour.problems', anchors: ['.sz-classic-dock'] },
] as const

const BUBBLE_WIDTH = 300
const GAP = 12

function tourKey(): string {
  return `sz:first-steps-done:${captureProjectStorageScope().namespace || 'default'}`
}

function tourDone(): boolean {
  try {
    return localStorage.getItem(tourKey()) === '1'
  } catch {
    // Sem armazenamento: não insiste (o passeio voltaria a cada abertura).
    return true
  }
}

function markTourDone(): void {
  try {
    localStorage.setItem(tourKey(), '1')
  } catch {
    // Armazenamento bloqueado: vale só nesta visita.
  }
}

function visibleAnchor(selectors: readonly string[]): Element | null {
  for (const selector of selectors) {
    for (const element of document.querySelectorAll(selector)) {
      const box = element.getBoundingClientRect()
      if (box.width > 0 && box.height > 0) return element
    }
  }
  return null
}

/** No Explorador as gavetas ficam à vista, sem as Áreas e sem a barra de baixo. */
const EXPLORADOR_STEPS = STEPS.filter(({ key }) => key === 'tour.palette' || key === 'tour.run')

export function FirstStepsTour(): JSX.Element | null {
  const presentation = useCreatorPresentation()
  const kids = usePecasDoKids()
  const t = useT()
  const { firstStepsTour: enabled, explorador } = useStudioConfig()
  const steps = explorador ? EXPLORADOR_STEPS : STEPS
  const hasDrawers = useProjectStore((s) =>
    Boolean(
      explorador &&
        s.project?.installedExtensions?.some((extension) => extension.id === 'cena-viva'),
    ),
  )
  const eligible = useProjectStore(
    (s) =>
      s.editingAccess === 'author' &&
      !!s.project &&
      s.project.kind !== 'pro' &&
      s.project.mode === 'blocks' &&
      s.project.programmingLanguage !== 'python',
  )
  const [step, setStep] = useState<number | null>(null)
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null)
  const bubble = useRef<HTMLDivElement>(null)
  // A missão, a ajuda ou "Mais opções" aberta: o balão espera o painel fechar, no mesmo passo.
  const painel = usePainelAberto()
  const opcoes = useUIStore((s) => s.maisOpcoes)
  const espera = painel || opcoes

  useEffect(() => {
    // Deixou de valer no meio (foi para o código, outro projeto): o balão sai sem marcar.
    if (!enabled || !eligible) {
      setStep(null)
      return
    }
    if (tourDone()) return
    // Um respiro para o editor desenhar a paleta e as áreas antes do primeiro balão.
    const timer = setTimeout(() => setStep(0), 1200)
    return () => clearTimeout(timer)
  }, [enabled, eligible])

  useLayoutEffect(() => {
    if (step === null || espera) return
    const current = steps[step]
    if (!current) return
    const measure = () => {
      const anchor = visibleAnchor(current.anchors)
      const height = bubble.current?.offsetHeight ?? 160
      if (!anchor) {
        setPlace({
          top: Math.max(GAP, window.innerHeight / 2 - height / 2),
          left: Math.max(GAP, window.innerWidth / 2 - BUBBLE_WIDTH / 2),
        })
        return
      }
      const box = anchor.getBoundingClientRect()
      const width = Math.min(BUBBLE_WIDTH, window.innerWidth - GAP * 2)
      // Ao lado de uma coluna alta (a paleta), embaixo/em cima de uma peça baixa.
      const tall = box.height > window.innerHeight * 0.5
      const right = tall && box.right + GAP + width < window.innerWidth
      const beside = right || (tall && box.left - GAP - width > 0)
      const top = beside
        ? Math.min(Math.max(GAP, box.top + 24), window.innerHeight - height - GAP)
        : box.bottom + GAP + height < window.innerHeight
          ? box.bottom + GAP
          : Math.max(GAP, box.top - GAP - height)
      const left = beside
        ? right
          ? box.right + GAP
          : box.left - GAP - width
        : Math.min(
            Math.max(GAP, box.left + box.width / 2 - width / 2),
            window.innerWidth - width - GAP,
          )
      // Na mesa vazia do Explorador, o balão fica embaixo do "Começar" tracejado, nunca por cima.
      const starter = visibleAnchor(['.sz-cv-fantasma'])?.getBoundingClientRect()
      const covers =
        starter &&
        top < starter.bottom &&
        top + height > starter.top &&
        left < starter.right &&
        left + width > starter.left
      setPlace({ top: covers ? starter.bottom + GAP : top, left })
    }
    measure()
    window.addEventListener('resize', measure)
    const late = setTimeout(measure, 300)
    return () => {
      window.removeEventListener('resize', measure)
      clearTimeout(late)
    }
  }, [step, steps, espera])

  if (step === null || espera) return null
  const current = steps[step]
  if (!current) return null
  const last = step === steps.length - 1
  const finish = () => {
    markTourDone()
    setStep(null)
  }
  const seguir = () => (last ? finish() : setStep(step + 1))
  return (
    <div
      ref={bubble}
      role="dialog"
      aria-label={t('tour.title')}
      className="sz-tour"
      data-kids={kids || undefined}
      style={{
        top: place?.top ?? -9999,
        left: place?.left ?? -9999,
        width: Math.min(
          BUBBLE_WIDTH,
          typeof window === 'undefined' ? BUBBLE_WIDTH : window.innerWidth - GAP * 2,
        ),
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') finish()
      }}
    >
      <p className="sz-tour__step">
        {t('tour.title')} · {t('tour.step', { n: step + 1, total: steps.length })}
      </p>
      <p className="sz-tour__text">
        {step === 0
          ? hasDrawers
            ? t('tour.drawers')
            : (presentation?.help ?? t(current.key))
          : t(current.key)}
      </p>
      {kids ? (
        <div className="sz-tour__actions">
          <Botao papel="seguir" icone={null} onClick={seguir}>
            {last ? t('tour.done') : t('tour.next')}
          </Botao>
          {last ? null : (
            <Botao papel="outro" icone={null} onClick={finish}>
              {t('tour.skip')}
            </Botao>
          )}
        </div>
      ) : (
        <div className="sz-tour__actions">
          {!last ? (
            <Button variant="ghost" size="sm" className="sz-tour__skip" onClick={finish}>
              {t('tour.skip')}
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            // Sem autoFocus: o balão aparece sozinho e não pode roubar o foco de quem já está
            // arrastando um bloco ou escrevendo.
            onClick={seguir}
          >
            {last ? t('tour.done') : t('tour.next')}
          </Button>
        </div>
      )}
    </div>
  )
}
