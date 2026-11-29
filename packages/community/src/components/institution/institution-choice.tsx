import { AREA_TEXTS, type InstitutionSpaceSummaryView } from '@sistemazero/core/institutions'
import { ArrowRight, Building2 } from 'lucide-react'
import { areaHref, chooseCardLine } from '@/lib/institution-area'
import { AreaMessage } from './area-ui'
import { RetryButton } from './retry-button'

/**
 * As telas de `/instituicao` sem a moldura da instituição (lote 19, seção 3.2): a escolha (mais de
 * uma área), quem não tem área (também quem aceitou o convite e a sessão ainda não trouxe o
 * vínculo), a equipe sem a visita registrada e a leitura que falhou. Links de documento: a área
 * troca de moldura.
 */
export function InstitutionChoice({ spaces }: { spaces: readonly InstitutionSpaceSummaryView[] }) {
  return (
    <AreaMessage
      title={AREA_TEXTS.chooseTitle}
      actions={
        <a href="/" className="sz-btn-outline">
          {AREA_TEXTS.chooseGoCommunity}
        </a>
      }
    >
      <p className="sz-lead">{AREA_TEXTS.chooseText}</p>
      <ul className="m-0 grid list-none gap-3 p-0">
        {spaces.map((space) => (
          <li key={space.id}>
            <a
              href={areaHref(space.id)}
              className="sz-card flex items-center gap-4 p-5 no-underline hover:border-(--cta)"
            >
              <span className="sz-tile">
                <Building2 className="size-6" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="sz-h4">{space.name}</span>
                <span className="text-muted-foreground">{chooseCardLine(space)}</span>
              </span>
              <ArrowRight className="size-5 shrink-0" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </AreaMessage>
  )
}

/** Sem área: quem não trabalha numa instituição parceira (ou a equipe sem visita). */
export function NoAreaScreen({ team }: { team: boolean }) {
  return (
    <AreaMessage
      title={team ? AREA_TEXTS.navFallback : AREA_TEXTS.noAreaTitle}
      actions={
        <a href="/" className="sz-btn">
          {AREA_TEXTS.noAreaBack}
        </a>
      }
    >
      <p className="sz-lead">{team ? AREA_TEXTS.teamWithoutVisit : AREA_TEXTS.noAreaText}</p>
    </AreaMessage>
  )
}

/** A leitura falhou: "Não foi possível abrir agora." com "Tentar de novo". */
export function ReadFailedScreen() {
  return (
    <AreaMessage
      title={AREA_TEXTS.readFailed}
      actions={
        <>
          <RetryButton />
          <a href="/" className="sz-btn-outline">
            {AREA_TEXTS.noAreaBack}
          </a>
        </>
      }
    />
  )
}

/** A recusa do serviço (403), com a frase dele, dentro da moldura mínima, e "Voltar". */
export function ForbiddenScreen({ message, backHref }: { message: string; backHref: string }) {
  return (
    <AreaMessage
      title={AREA_TEXTS.navFallback}
      actions={
        <a href={backHref} className="sz-btn">
          {AREA_TEXTS.back}
        </a>
      }
    >
      <p className="sz-lead">{message}</p>
    </AreaMessage>
  )
}
