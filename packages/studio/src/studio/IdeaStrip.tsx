import { cenaReadyArtById, svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_DEFAULT_SCENE_ID } from '@sistemazero/core/cena-art/defaults'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { faiscaFigureArticle, type PensaFaiscaStoryStep } from '@sistemazero/core/pensa/faisca'
import { useId, useMemo, useState } from 'react'
import {
  pensaStoryActor,
  pensaStoryActorImage,
  pensaStoryProgress,
} from '../official-extensions/cena-viva/pensaStory'
import { useProjectStore } from '../state/projectStore'
import type { StudioPensaIdea } from './types'

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const STEP_TITLE: Record<PensaFaiscaStoryStep['lugar'], string> = {
  primeiro: 'Primeiro',
  depois: 'Depois',
  final: 'No final',
}

function LampIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" />
    </svg>
  )
}

function Figure({
  id,
  empty,
  image,
  imageLabel = 'Meu desenho',
  sketch,
}: {
  id: string | null
  empty: string
  image?: string | undefined
  imageLabel?: string
  sketch?: boolean | undefined
}) {
  const art = id ? cenaReadyArtById(id) : undefined
  return (
    <figure className="sz-idea-figure">
      {image ? (
        <img src={image} alt="" width={56} height={56} />
      ) : art ? (
        <img src={svgDataUrl(art.svg)} alt="" width={56} height={56} />
      ) : (
        <span className="sz-idea-figure__empty" aria-hidden="true">
          ?
        </span>
      )}
      <figcaption>{image ? imageLabel : art ? art.label : empty}</figcaption>
      {sketch ? <span className="text-xs">Rascunho no Pensa</span> : null}
    </figure>
  )
}

/**
 * A faixa "Minha ideia" (Pensa Faísca, 15/12/2026): a ideia que a criança montou no quadro do
 * Pensa, ao lado dos blocos, no lugar da missão. Mostra o palco (Quem e Onde) e os três passos
 * com a ação de cada um; o passo vira "Feito" quando o bloco da ação está embaixo de um "Quando"
 * do personagem (`pensaStepDone`, leitura local, não é entrega). Os blocos não vêm colocados: a
 * faixa só lembra o plano. Usa as receitas do painel da missão (`tool-chrome.css`): coluna à
 * direita com espaço, faixa embaixo na tela estreita, e recolhe numa linha.
 */
export const IDEIA_NAO_VEIO = 'Sua ideia não veio agora'

export function IdeaStrip({ idea, save }: { idea: StudioPensaIdea; save: () => Promise<void> }) {
  const { story } = idea
  return story ? (
    <IdeaStripLoaded idea={idea} story={story} save={save} />
  ) : (
    <IdeaStripNotLoaded idea={idea} />
  )
}

/** A leitura do quadro falhou: a faixa avisa, com "Tentar de novo"; o jogo segue aberto. */
function IdeaStripNotLoaded({ idea }: { idea: StudioPensaIdea }) {
  return (
    <aside
      className="sz-tool-guide sz-tool-mission-panel sz-idea"
      aria-label="Minha ideia do Pensa"
      data-workshop="studio"
      data-idea-state="failed"
    >
      <h2 className="sz-tool-mission-panel__heading">
        <span className="sz-tool-mission-panel__head">
          <span className="sz-tool-mission-panel__lamp">
            <LampIcon />
          </span>
          <span className="sz-tool-mission-panel__head-text">
            <span className="sz-tool-mission-panel__kicker">Pensa · Minha ideia</span>
          </span>
        </span>
      </h2>
      <div className="sz-tool-mission-panel__main">
        <div className="sz-tool-mission-panel__body" role="alert">
          <p className="sz-idea-failed">{IDEIA_NAO_VEIO}</p>
        </div>
        {idea.retry ? (
          <div className="sz-tool-mission-panel__foot">
            <button
              type="button"
              className="sz-tool-mission-panel__btn"
              onClick={() => idea.retry?.()}
            >
              Tentar de novo
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  )
}

function IdeaStripLoaded({
  idea,
  story,
  save,
}: {
  idea: StudioPensaIdea
  story: NonNullable<StudioPensaIdea['story']>
  save: () => Promise<void>
}) {
  const [leaving, setLeaving] = useState<'idle' | 'saving' | 'failed'>('idle')
  async function goBack() {
    if (!idea.onBack || leaving === 'saving') return
    setLeaving('saving')
    try {
      await save()
      await idea.onBack()
      setLeaving('idle')
    } catch {
      setLeaving('failed')
    }
  }
  const mainId = useId()
  const [collapsed, setCollapsed] = useState(false)
  const project = useProjectStore((state) => state.project)
  const actor = pensaStoryActor(story)
  const actorImage = useMemo(() => pensaStoryActorImage(story), [story])
  const steps = pensaStoryProgress(project?.ir, story)
  const withAction = steps.filter((entry) => entry.action)
  const doneCount = withAction.filter((entry) => entry.done).length
  const title = story.titulo.trim() || 'Minha ideia'
  const suffix = title === 'Minha ideia' ? '' : ` · ${title}`
  const status =
    withAction.length === 0
      ? null
      : doneCount === withAction.length
        ? 'Vamos testar!'
        : `${doneCount} de ${withAction.length} feitos`
  // O personagem do palco: o Quem, ou o gato do começo quando o Quem ficou vazio.
  const actorId = actor.replace(/^pronta:/, '')
  const article = faiscaFigureArticle(actorId)
  const actorName = actorImage
    ? story.quemContado
      ? 'personagem'
      : 'desenho'
    : (cenaReadyArtById(actorId)?.label ?? 'gato')
  const Who = `${capitalize(article)} ${actorName}`
  const drawingOnlyInPlan =
    story.tracosQuem?.length &&
    project?.id === idea.projectId &&
    !project.assets?.some((asset) => asset.kind === 'image' && asset.name === actor)

  return (
    <aside
      className={`sz-tool-guide sz-tool-mission-panel sz-idea${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Minha ideia do Pensa"
      data-workshop="studio"
    >
      <h2 className="sz-tool-mission-panel__heading">
        <button
          type="button"
          className={collapsed ? 'sz-tool-mission-panel__rail' : 'sz-tool-mission-panel__head'}
          aria-expanded={!collapsed}
          aria-controls={collapsed ? undefined : mainId}
          title={collapsed ? undefined : 'Recolher a minha ideia'}
          onClick={() => setCollapsed((value) => !value)}
        >
          <span className="sz-tool-mission-panel__lamp">
            <LampIcon />
          </span>
          {collapsed ? (
            <>
              <span className="sz-tool-mission-panel__rail-text">Ver minha ideia{suffix}</span>
              <span className="sz-tool-mission-panel__bar-text">Minha ideia{suffix}</span>
            </>
          ) : (
            <span className="sz-tool-mission-panel__head-text">
              <span className="sz-tool-mission-panel__kicker">Pensa · Minha ideia</span>
              <span className="sz-tool-guide__title sz-tool-mission-panel__title">{title}</span>
            </span>
          )}
          {status ? (
            <span
              className="sz-tool-mission-panel__state"
              data-state={doneCount === withAction.length ? 'done' : 'open'}
            >
              {status}
            </span>
          ) : null}
        </button>
      </h2>
      {collapsed ? null : (
        <div id={mainId} className="sz-tool-mission-panel__main">
          <div className="sz-tool-mission-panel__body">
            <section className="sz-idea-stage" aria-label="O palco">
              <Figure
                image={actorImage}
                imageLabel={story.quemContado ? 'Meu personagem' : 'Meu desenho'}
                id={story.quem}
                empty="Quem?"
              />
              <Figure
                image={story.imagens?.onde}
                id={story.rascunhoOnde ? CENA_DEFAULT_SCENE_ID : story.onde}
                empty="Onde?"
                sketch={story.rascunhoOnde}
              />
            </section>
            <ol className="sz-idea-steps">
              {steps.map(({ step, action, done }) => {
                const figure = step.figura ? cenaReadyArtById(step.figura) : undefined
                return (
                  <li
                    key={step.lugar}
                    className="sz-idea-step"
                    data-done={done ? 'true' : undefined}
                    data-colour={action?.drawer}
                  >
                    <span className="sz-idea-step__icon" aria-hidden="true">
                      {action ? (
                        <img src={CENA_ICONS[action.icon]} alt="" width={36} height={36} />
                      ) : figure ? (
                        <img src={svgDataUrl(figure.svg)} alt="" width={36} height={36} />
                      ) : null}
                    </span>
                    <span className="sz-idea-step__text">
                      <span className="sz-idea-step__title">{STEP_TITLE[step.lugar]}</span>
                      <span className="sz-idea-step__what">
                        {action
                          ? `${Who} ${action.verb}`
                          : figure
                            ? `${capitalize(faiscaFigureArticle(figure.id))} ${figure.label} aparece`
                            : 'Do seu jeito'}
                      </span>
                    </span>
                    {done ? <span className="sz-idea-step__done">Feito</span> : null}
                  </li>
                )
              })}
            </ol>
            {drawingOnlyInPlan ? (
              <p className="sz-idea-hint">
                Seu desenho aparece no plano. O jogo abriu com os personagens que você guardou.
              </p>
            ) : (
              <p className="sz-idea-hint">
                Use os blocos {article === 'a' ? 'da' : 'do'} {actorName} para fazer cada passo. A
                ideia é sua: pode mudar!
              </p>
            )}
          </div>
          {idea.onBack ? (
            <div className="sz-tool-mission-panel__foot">
              <button
                type="button"
                className="sz-tool-mission-panel__btn"
                disabled={leaving === 'saving'}
                onClick={() => void goBack()}
              >
                {leaving === 'saving' ? 'Guardando…' : 'Voltar ao meu plano'}
              </button>
              {leaving === 'failed' ? (
                <p role="alert">Não consegui confirmar se o jogo foi guardado. Tente de novo.</p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </aside>
  )
}
