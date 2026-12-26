import { cenaReadyArtById, svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_DEFAULT_SCENE_ID } from '@sistemazero/core/cena-art/defaults'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { faiscaFigureArticle, type PensaFaiscaStoryStep } from '@sistemazero/core/pensa/faisca'
import {
  AvisoDeFalha,
  Botao,
  EsperaCurta,
  Linha,
  Lista,
  PainelComResumo,
  Selo,
} from '@sistemazero/ui/kids'
import { ArrowLeft, Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  pensaStoryActor,
  pensaStoryActorImage,
  pensaStoryProgress,
} from '../official-extensions/cena-viva/pensaStory'
import { useProjectStore } from '../state/projectStore'
import type { StudioPensaIdea } from './types'
import { useLugarDasOpcoes } from './use-lugar-das-opcoes'

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const STEP_TITLE: Record<PensaFaiscaStoryStep['lugar'], string> = {
  primeiro: 'Primeiro',
  depois: 'Depois',
  final: 'No final',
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
      {sketch ? <span className="kz-apoio">Rascunho no Pensa</span> : null}
    </figure>
  )
}

/**
 * "Minha ideia": a história que a criança montou no quadro do Pensa, ao lado dos blocos, no lugar da
 * missão. Mostra o palco (Quem e Onde) e os três passos; o passo vira "Feito" quando o bloco da ação
 * está embaixo de um "Quando" do personagem (leitura local, não é entrega). Os blocos não vêm
 * colocados: ela só lembra o plano.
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

/** A leitura do quadro falhou: a linha do pé avisa, com "Tentar de novo"; o jogo segue aberto. */
function IdeaStripNotLoaded({ idea }: { idea: StudioPensaIdea }) {
  return (
    <section aria-label="Minha ideia" className="kz-resumo-do-painel">
      <AvisoDeFalha>{IDEIA_NAO_VEIO}</AvisoDeFalha>
      {idea.retry ? (
        <Botao papel="denovo" onClick={() => idea.retry?.()}>
          Tentar de novo
        </Botao>
      ) : null}
    </section>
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
  const [querVer, setQuerVer] = useState(true)
  const { aberto, onMudar } = useLugarDasOpcoes(querVer, setQuerVer)
  const project = useProjectStore((state) => state.project)
  const actor = pensaStoryActor(story)
  const actorImage = useMemo(() => pensaStoryActorImage(story), [story])
  const steps = pensaStoryProgress(project?.ir, story)
  const withAction = steps.filter((entry) => entry.action)
  const doneCount = withAction.filter((entry) => entry.done).length
  const title = story.titulo.trim() || 'Minha ideia'
  const status =
    withAction.length === 0
      ? null
      : doneCount === withAction.length
        ? 'Vamos testar!'
        : `${doneCount} de ${withAction.length} feitos`
  const tudoFeito = doneCount === withAction.length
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

  const selo = status ? (
    <Selo tipo={tudoFeito ? 'feito' : 'neutro'} icone={tudoFeito ? Check : undefined}>
      {status}
    </Selo>
  ) : null

  return (
    <PainelComResumo
      titulo="Minha ideia"
      abrir="Ver a minha ideia"
      aberto={aberto}
      onMudar={onMudar}
      resumo={
        <>
          {title === 'Minha ideia' ? null : <b className="kz-nome">{title}</b>}
          {selo}
        </>
      }
      avisos={
        leaving === 'failed' ? (
          <AvisoDeFalha>Não consegui confirmar se o jogo foi guardado. Tente de novo.</AvisoDeFalha>
        ) : null
      }
      pe={
        idea.onBack ? (
          <>
            <Botao
              papel="outro"
              cheio
              icone={ArrowLeft}
              disabled={leaving === 'saving'}
              onClick={() => void goBack()}
            >
              Voltar ao meu plano
            </Botao>
            {leaving === 'saving' ? <EsperaCurta>Guardando o seu jogo</EsperaCurta> : null}
          </>
        ) : null
      }
    >
      <div className="kz-linha">
        {title === 'Minha ideia' ? null : <h3 className="kz-nome">{title}</h3>}
        {selo}
      </div>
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
      <Lista juntas>
        {steps.map(({ step, action, done }) => {
          const figure = step.figura ? cenaReadyArtById(step.figura) : undefined
          return (
            <Linha
              key={step.lugar}
              figura={
                <span className="sz-idea-icone" data-colour={action?.drawer} aria-hidden="true">
                  {action ? (
                    <img src={CENA_ICONS[action.icon]} alt="" width={36} height={36} />
                  ) : figure ? (
                    <img src={svgDataUrl(figure.svg)} alt="" width={36} height={36} />
                  ) : null}
                </span>
              }
              nome={STEP_TITLE[step.lugar]}
              frase={
                action
                  ? `${Who} ${action.verb}`
                  : figure
                    ? `${capitalize(faiscaFigureArticle(figure.id))} ${figure.label} aparece`
                    : 'Do seu jeito'
              }
              lado={
                done ? (
                  <Selo tipo="feito" icone={Check}>
                    Feito
                  </Selo>
                ) : null
              }
            />
          )
        })}
      </Lista>
      <p className="kz-apoio">
        {drawingOnlyInPlan
          ? 'Seu desenho aparece no plano. O jogo abriu com os personagens que você guardou.'
          : `Use os blocos ${article === 'a' ? 'da' : 'do'} ${actorName} para fazer cada passo. A ideia é sua: pode mudar!`}
      </p>
    </PainelComResumo>
  )
}
