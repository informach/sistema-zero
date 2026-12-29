'use client'

import { COMMUNITY_AGREEMENT } from '@sistemazero/core/community-agreements'
import { ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { BOTAO_DA_PARTE } from '@/components/familia/comunidade-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { CommunityAgreementPanel } from './community-agreement-panel'
import type { AgreementPhase } from './use-community-agreement'

type Aceite = { phase: AgreementPhase; accept: () => void; refresh: () => void }

/**
 * Os combinados, com o TEXTO OFICIAL versionado (`COMMUNITY_AGREEMENT`): trocar pelas frases da
 * prancha mudaria o hash do documento e todo mundo teria de aceitar de novo.
 */
export function TextoDosCombinados({ className }: { className?: string }) {
  return (
    <ul className={className ?? 'm-0 flex list-disc flex-col gap-2 pl-5 text-[0.9375rem]'}>
      {COMMUNITY_AGREEMENT.text.split('\n').map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

/**
 * O cartão "Combinados" ao lado da lista de conversas (prancha Comunidade): o texto oficial e, para
 * quem ainda não aceitou, o aceite de sempre (marcar "Li e concordo" e confirmar). `aceite` nulo é
 * o visitante, que só lê.
 */
export function CartaoDosCombinados({ aceite }: { aceite: Aceite | null }) {
  return (
    <section
      id="combinados"
      aria-labelledby="combinados-titulo"
      className="sz-card flex scroll-mt-5 flex-col gap-3 p-5"
    >
      <h2 id="combinados-titulo" className="sz-h3 m-0">
        Combinados
      </h2>
      <TextoDosCombinados className="m-0 flex list-disc flex-col gap-2 pl-5 text-[0.85rem] leading-snug" />
      {aceite ? (
        <CommunityAgreementPanel
          phase={aceite.phase}
          onAccept={aceite.accept}
          onRetry={aceite.refresh}
        />
      ) : null}
    </section>
  )
}

/** "Problema com acesso ou pagamento?": a Comunidade é entre famílias; a equipe fica na Ajuda. */
export function CartaoDaAjuda() {
  return (
    <section
      aria-labelledby="comunidade-ajuda"
      className="flex flex-col gap-2 rounded-[20px] bg-(--parte-conta-suave) p-5"
    >
      <h2 id="comunidade-ajuda" className="sz-h3 m-0 text-(--parte-conta)">
        Problema com acesso ou pagamento?
      </h2>
      <p className="m-0 text-[0.9375rem]">
        Fale com a equipe em particular. Guarde seus dados de cadastro e de pagamento fora das
        conversas.
      </p>
      <Link
        href={FAMILIA_ROUTES.ajuda}
        prefetch={false}
        className="sz-link -my-3 inline-block self-start py-3 font-bold text-[0.9375rem]"
      >
        Fale com a gente em Ajuda
      </Link>
    </section>
  )
}

/**
 * A faixa de primeiro acesso da conversa (prancha Conversa): "Para participar, aceite os
 * combinados." Dá para ler à vontade antes de aceitar. "Ler os combinados" abre o texto oficial
 * na própria faixa; "Aceitar e participar" abre o aceite de sempre (marcar e confirmar).
 */
export function FaixaDosCombinados({ aceite }: { aceite: Aceite }) {
  const [aberta, setAberta] = useState<'ler' | 'aceitar' | null>(null)
  const regiao = useId()
  if (aceite.phase === 'accepted') return null
  return (
    <section
      id="combinados"
      aria-label="Combinados da Comunidade"
      className="flex flex-col gap-4 rounded-2xl bg-(--parte-comunidade-suave) px-5 py-4"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <ShieldCheck aria-hidden className="size-6 flex-none text-(--parte-comunidade)" />
        <p className="m-0 min-w-0 flex-1 basis-[18rem] text-[0.9375rem]">
          <strong>Para participar, aceite os combinados.</strong> Só adultos, por apelido, sem fotos
          de crianças, sem venda. Você pode ler à vontade antes de aceitar.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-expanded={aberta === 'ler'}
            aria-controls={regiao}
            onClick={() => setAberta((v) => (v === 'ler' ? null : 'ler'))}
            className="sz-btn-quiet text-(--parte-comunidade)"
          >
            Ler os combinados
          </button>
          <button
            type="button"
            aria-expanded={aberta === 'aceitar'}
            aria-controls={regiao}
            onClick={() => setAberta('aceitar')}
            className={BOTAO_DA_PARTE}
          >
            Aceitar e participar
          </button>
        </div>
      </div>
      <div id={regiao} hidden={!aberta} className="flex flex-col gap-3">
        {aberta ? (
          <>
            <TextoDosCombinados />
            {aberta === 'aceitar' ? (
              <CommunityAgreementPanel
                phase={aceite.phase}
                onAccept={aceite.accept}
                onRetry={aceite.refresh}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  )
}
