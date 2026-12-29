import type { AiCreditsView } from '@sistemazero/core/ai-credits'
import {
  FAMILY_WELCOME_PURPOSES,
  type FamilyWelcomeAudience,
  type FamilyWelcomePurpose,
  purposesForWelcomeAudience,
} from '@sistemazero/core/family-membership/nickname'
import type { PalettePreference } from '@sistemazero/core/palette'
import type { AdultProfilePreferences } from '@sistemazero/core/profiles'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import type { AmbassadorEnrollmentView, UserView } from '@/lib/types'
import { welcomePurposeLabel } from '@/lib/welcome-purposes'

/**
 * A Conta da Mesa da família (lote 6, 16/12/2026, prancha `Conta`). Só regras puras e tipos: o
 * Client Component importa daqui sem levar `server/*`.
 */

/**
 * As partes do menu lateral, na ordem da prancha. `href` sem `#` é outra página (Compras, o
 * bilhete da escola). `quando` diz de que a parte depende para aparecer.
 */
export type ParteDaConta = {
  id: string
  rotulo: string
  href: string
  quando?: 'creditos' | 'indicacoes' | 'contaPropria' | 'assistentes'
}

export const PARTES_DA_CONTA: readonly ParteDaConta[] = [
  { id: 'voce', rotulo: 'Meu Início', href: '#voce', quando: 'contaPropria' },
  { id: 'dados', rotulo: 'Dados pessoais', href: '#dados' },
  { id: 'identidade', rotulo: 'Na Comunidade', href: '#identidade' },
  { id: 'creditos', rotulo: 'Créditos e voz', href: '#creditos', quando: 'creditos' },
  { id: 'senha', rotulo: 'Senha', href: '#senha' },
  { id: 'como-prefiro-usar', rotulo: 'Como prefiro usar', href: '#como-prefiro-usar' },
  { id: 'cor', rotulo: 'Cor da plataforma', href: '#cor' },
  {
    id: 'assistentes',
    rotulo: 'Assistentes no Estúdio',
    href: '#assistentes',
    quando: 'assistentes',
  },
  { id: 'indicacoes', rotulo: 'Indicações', href: '#indicacoes', quando: 'indicacoes' },
  { id: 'compras', rotulo: 'Compras e assinatura', href: FAMILIA_ROUTES.compras },
  { id: 'codigo', rotulo: 'Código da escola', href: '/bilhete', quando: 'contaPropria' },
  { id: 'ajuda', rotulo: 'Ajuda e chamados', href: '/ajuda#chamados' },
]

/** As partes que a página monta para esta conta, na ordem da prancha. */
export function partesDaConta(mostra: {
  creditos: boolean
  indicacoes: boolean
  contaPropria: boolean
  assistentes?: boolean
}): ParteDaConta[] {
  return PARTES_DA_CONTA.filter((parte) => !parte.quando || mostra[parte.quando])
}

/** A linha embaixo do nome no cartão marinho: "Lua Criadora · mariana@exemplo.com.br". */
export function linhaDaPessoa(apelido: string | null, email: string): string {
  return apelido ? `${apelido} · ${email}` : email
}

/**
 * "Você no Sistema Zero": as respostas das boas-vindas na ordem em que a pessoa marcou
 * (`welcomePurposes`, lote 6) e as que ela não marcou. Sem as marcações gravadas, mas com a
 * resposta antiga (`welcomeAudience`), as escolhas vêm na ordem da pergunta e sem número (a
 * ordem não é conhecida). Sem nada, o convite para responder. A leitura que falhou não vira
 * "sem resposta".
 */
export type VoceNoSistemaZero =
  | { kind: 'falhou' }
  | { kind: 'sem-resposta' }
  | {
      kind: 'respostas'
      /** `true` quando a ordem é a que a pessoa marcou (o Início segue esta ordem). */
      emOrdem: boolean
      escolhidas: readonly { purpose: FamilyWelcomePurpose; rotulo: string }[]
      outras: readonly { purpose: FamilyWelcomePurpose; rotulo: string }[]
    }

export type BoasVindasLidas = {
  welcomeAudience: FamilyWelcomeAudience | null
  welcomePurposes?: readonly FamilyWelcomePurpose[]
}

export function voceNoSistemaZero(read: Read<BoasVindasLidas>): VoceNoSistemaZero {
  if (read.state !== 'ok') return { kind: 'falhou' }
  const { welcomePurposes, welcomeAudience } = read.value
  const emOrdem = Boolean(welcomePurposes?.length)
  const escolhidas = [...purposesForWelcomeAudience(welcomeAudience, welcomePurposes)]
  if (escolhidas.length === 0) return { kind: 'sem-resposta' }
  const rotular = (purpose: FamilyWelcomePurpose) => ({
    purpose,
    rotulo: welcomePurposeLabel(purpose, welcomeAudience),
  })
  return {
    kind: 'respostas',
    emOrdem,
    escolhidas: escolhidas.map(rotular),
    outras: FAMILY_WELCOME_PURPOSES.filter((purpose) => !escolhidas.includes(purpose)).map(rotular),
  }
}

/** O editor do avatar (a foto do avatar 3D é a imagem da pessoa); volta para a Conta. */
export const AVATAR_EDITOR_HREF = '/meu-avatar?returnTo=%2Fperfil'

/** O que `server/conta.ts` lê para a página (cada parte em melhor esforço). */
export interface ContaDados {
  /** O cadastro do Auth (com o telefone); na falha, as claims da sessão. */
  user: UserView
  /** A foto do avatar 3D; `null` sem avatar (as iniciais). */
  avatarUrl: string | null
  /** O apelido público; `null` sem apelido ou sem a leitura. */
  apelido: string | null
  /** As respostas das boas-vindas. `null`: não se aplica (sessão de suporte ou de perfil). */
  boasVindas: Read<BoasVindasLidas> | null
  /** ⚠️ O `sub` da sessão (o `x-sz-viewer` que o BFF confere), nunca o `id` do `/auth/me`. */
  viewerId: string
  /** Sessão de suporte só de leitura: nada se salva. */
  readOnly: boolean
  /** Sessão de suporte (qualquer modo): a senha não muda. */
  impersonating: boolean
  /** A conta adulta própria (sem suporte, perfil ou Kids): o bilhete, o OpenRouter. */
  contaPropria: boolean
  /** A cor que o layout raiz leu do espelho (o primeiro quadro). */
  paleta: PalettePreference
  /** "Na comunidade": as preferências públicas; `null` sem a leitura (a gaveta pede de novo). */
  preferencias: AdultProfilePreferences | null
  /** "Créditos e voz": só com a capacidade `ai` da jornada. */
  ai: { credits: AiCreditsView | null; voiceConfigured: boolean; pensaUnlocked: boolean } | null
  /** "Indicações": a inscrição; `null` sem a leitura ou fora da conta própria (a parte some). */
  indicacoes: AmbassadorEnrollmentView | null
  cadastroIndisponivel?: boolean
  passwordSet: boolean
}
