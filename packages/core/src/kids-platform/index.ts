import { z } from 'zod'
import { type AgeBand, AgeBandSchema } from '../age-bands'

export * from './learning'
export * from './pages'
export * from './preferences'

/** Apresentação privada da própria sessão. Não concede acesso nem muda a faixa curricular. */
export interface KidsPlatformContext {
  readonly presentationBand: AgeBand | null
  readonly state: 'ready' | 'stale' | 'unavailable'
}

export const KidsPlatformContextSchema = z.strictObject({
  presentationBand: AgeBandSchema.nullable(),
  state: z.enum(['ready', 'stale', 'unavailable']),
}) satisfies z.ZodType<KidsPlatformContext>

export interface KidsPlatformPresentation {
  readonly band: AgeBand | null
  readonly directNavigation: boolean
  readonly showCommunity: boolean
  readonly communityLabel: 'Mural' | 'Comunidade'
  readonly showWorkshops: boolean
  readonly helpLabel: string
  readonly startTitle: string
  readonly startDescription: string
  readonly resumeTitle: string
}

const COPY: Record<AgeBand, readonly [string, string, string]> = {
  faisca: [
    'Vamos criar alguma coisa?',
    'Escolha uma experiência. Você pode ouvir a explicação e pedir ajuda.',
    'Vamos continuar?',
  ],
  explorador: [
    'Sua primeira criação começa aqui',
    'Conheça uma experiência, escolha o que mudar e veja o resultado.',
    'Veja o próximo passo',
  ],
  construtor: [
    'Comece um projeto do seu jeito',
    'Conheça a proposta, organize as partes e teste uma escolha sua.',
    'Continue seu projeto',
  ],
  inventor: [
    'Construa sua primeira versão',
    'Comece por uma ideia pequena. Os exemplos e as referências ajudam durante o projeto.',
    'Qual parte você vai testar agora?',
  ],
  arquiteto: [
    'Escolha uma ideia para desenvolver',
    'Veja o que pode construir e comece por uma primeira versão possível.',
    'Retome suas decisões e seus testes',
  ],
  visionario: [
    'O que você quer criar ou aprender?',
    'Escolha um percurso ou comece pelos fundamentos com um projeto guiado.',
    'Seu próximo passo',
  ],
  realizador: [
    'O que você quer desenvolver agora?',
    'Aprenda criando um projeto, explore uma ferramenta ou avance em algo que já conhece.',
    'Continue de onde faz sentido para você',
  ],
}

export function kidsPlatformPresentation(band: AgeBand | null): KidsPlatformPresentation {
  const young = band === 'faisca' || band === 'explorador'
  const [startTitle, startDescription, resumeTitle] =
    band === null
      ? [
          'Escolha por onde começar',
          'Abra Aprender ou encontre suas criações. Você pode pedir ajuda a qualquer momento.',
          'Encontre seu próximo passo',
        ]
      : COPY[band]
  return {
    band,
    directNavigation: young || band === null,
    showCommunity: band !== null && band !== 'faisca',
    communityLabel: band === 'explorador' ? 'Mural' : 'Comunidade',
    showWorkshops: band !== null && !young && band !== 'construtor',
    helpLabel: young ? 'Me ajuda' : 'Como fazer',
    startTitle,
    startDescription,
    resumeTitle,
  }
}

export type HomeEvidence = 'empty' | 'started' | 'complete' | 'history' | 'unavailable'
export type KidsHomeState = 'start' | 'resume' | 'review' | 'return' | 'unavailable'

/** Uma fonte positiva basta para retomar; fontes incompletas nunca comprovam uma estreia. */
export function kidsHomeState(evidence: readonly HomeEvidence[]): KidsHomeState {
  if (evidence.includes('started')) return 'resume'
  if (evidence.length === 0 || evidence.includes('unavailable')) return 'unavailable'
  if (evidence.includes('complete')) return 'review'
  if (evidence.includes('history')) return 'return'
  return 'start'
}

export function kidsRankingEligible(band: AgeBand | null): boolean {
  return (
    band === 'inventor' || band === 'arquiteto' || band === 'visionario' || band === 'realizador'
  )
}
