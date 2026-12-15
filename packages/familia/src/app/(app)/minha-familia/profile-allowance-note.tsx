'use client'

import { comunidadeContinuarUrl } from '@sistemazero/member-shell/lib/kids-links'
import {
  comunidadeRaisesLimit,
  type ProfileAllowance,
} from '@sistemazero/member-shell/lib/profile-allowance'
import { Button } from '@sistemazero/ui/button'
import { RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { FAMILY_CHILD_HREF, FAMILY_PLANS_HREF, PARENT_SUPPORT_HREF } from './parent-routes'

/** O caminho para a Comunidade, com a origem `pais-limite-perfis` no UTM. */
const OFFER_HREF = comunidadeContinuarUrl('pais-limite-perfis')

const OFFER_LINK =
  'font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2'

/**
 * O perfil extra que a família pode incluir agora (lote 15): o preço da oferta do catálogo, só com
 * o plano da família ativo e abaixo do limite de perfis extras (o `plan-options` do funil diz).
 */
export interface ExtraProfileOffer {
  /** "R$ 39,90 por mês" (da oferta). */
  priceText: string
}

/**
 * O limite de perfis do plano, dito com clareza na área dos pais (a trava real é o servidor).
 * Volta o que a grade antiga mostrava: "Perfis ilimitados", a chamada para ampliar o acesso no
 * limite e o "Tentar de novo" quando a consulta falhou. No teto com o plano da família ativo, a
 * criança a mais entra com um perfil extra (lote 15: o link vai à tela Planos, com o preço da
 * oferta). Sem o perfil extra, a chamada só aparece quando a Comunidade de fato aumenta o limite
 * (`comunidadeRaisesLimit`); no teto dela, o caminho é o Atendimento.
 */
export function ProfileAllowanceNote({
  allowance,
  profilesCount,
  extraProfile = null,
}: {
  allowance: ProfileAllowance
  profilesCount: number
  extraProfile?: ExtraProfileOffer | null
}) {
  if (allowance.kind === 'unlimited')
    return <p className="mt-3 text-sm text-muted-foreground">Perfis ilimitados neste acesso.</p>
  if (allowance.kind === 'limited') {
    const max = allowance.maxProfiles
    const word = max === 1 ? 'perfil' : 'perfis'
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        {profilesCount >= max ? (
          extraProfile ? (
            <>
              Você usou todos os <strong>{max}</strong> {word} do seu plano. Cada criança a mais
              entra com um perfil extra, por {extraProfile.priceText}.{' '}
              <Link href={FAMILY_PLANS_HREF} className={OFFER_LINK}>
                Incluir um perfil extra
              </Link>
            </>
          ) : comunidadeRaisesLimit(max) ? (
            <>
              Você usou todos os <strong>{max}</strong> {word} do seu plano. Para liberar mais,{' '}
              <a href={OFFER_HREF} target="_blank" rel="noopener noreferrer" className={OFFER_LINK}>
                amplie o seu acesso
              </a>
              .
            </>
          ) : (
            // Quem já tem o teto da Comunidade (o assinante) não ganha vaga assinando de novo:
            // mandar para a oferta seria vender o que a família já tem.
            <>
              Você usou todos os <strong>{max}</strong> {word} do seu plano. Se a família precisa de
              mais,{' '}
              <Link href={PARENT_SUPPORT_HREF} className={OFFER_LINK}>
                fale com a gente no Atendimento
              </Link>
              .
            </>
          )
        ) : (
          <>
            {profilesCount} de {max} {word} do seu plano.
          </>
        )}
      </p>
    )
  }
  // O limite individual não inclui as vagas compradas pela família, mesmo antes do primeiro filho.
  if (allowance.kind === 'none')
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Para adicionar uma criança,{' '}
        <Link href={FAMILY_CHILD_HREF} className={OFFER_LINK}>
          confira as vagas da família
        </Link>
        .
      </p>
    )
  return (
    <div className="mt-3 flex flex-col items-start gap-2 text-sm text-muted-foreground">
      <p>
        Não foi possível verificar novas vagas agora. Tente de novo antes de adicionar outra
        criança.
      </p>
      <Button
        variant="ghost"
        className="min-h-11 rounded-full"
        onClick={() => window.location.reload()}
      >
        <RefreshCw className="size-4" aria-hidden="true" /> Tentar de novo
      </Button>
    </div>
  )
}
