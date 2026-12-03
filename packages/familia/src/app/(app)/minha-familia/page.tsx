import { Baby, Clock, MonitorSmartphone, UsersRound } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export const metadata: Metadata = { title: 'Minha família' }

const WHAT_COMES = [
  { icon: UsersRound, text: 'Os dois adultos responsáveis, com os mesmos recursos.' },
  { icon: Baby, text: 'Os perfis das crianças e o que cada uma praticou.' },
  { icon: MonitorSmartphone, text: 'Os aparelhos em que cada criança entra.' },
  { icon: Clock, text: 'O tempo de uso e os limites de cada uma.' },
] as const

/**
 * Minha família (proposta Família, 03/12/2026): adultos, crianças, tempo, aparelhos e o que foi
 * praticado. Página de transição honesta: a gestão dos perfis infantis ainda vive na área dos pais
 * do Kids e chega aqui com a sessão única do responsável (etapas 1.4 a 1.6). Nada aqui lê dado de
 * criança.
 */
export default function MinhaFamiliaPage() {
  return (
    <>
      <PageBand
        title="Minha família"
        lead="Adultos, crianças, aparelhos e o que cada um praticou, num lugar só."
      />
      <PageBody>
        <section aria-labelledby="em-breve" className="sz-card flex flex-col gap-4 p-6">
          <h2 id="em-breve" className="sz-h3">
            Em breve, tudo da família neste lugar
          </h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {WHAT_COMES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon className="size-5 shrink-0 text-(--link)" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
          <p className="m-0 text-muted-foreground">
            Até lá, os perfis das crianças continuam na área dos pais do Sistema Zero Kids, com a
            mesma conta.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={FAMILIA_ROUTES.conta} prefetch={false} className="sz-btn-outline">
              Ir para a Conta
            </Link>
            <Link href={FAMILIA_ROUTES.ajuda} prefetch={false} className="sz-link self-center">
              Precisa de ajuda?
            </Link>
          </div>
        </section>
      </PageBody>
    </>
  )
}
