import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KIDS_SCREEN_BAND } from '@/components/kids/kids-screen'
import { KidsMascot } from '@/components/kids/mascot'

const FALA = 'Esta página não existe. Toque em Ir para o Início.'

/**
 * Página 404 fora do menu (um endereço digitado errado); a de dentro é o `(app)/not-found.tsx`. No molde das telas de recado (`KidsRecado`, 11/09/2026).
 * É a boundary da RAIZ, então aparece sem o menu: a tela inteira é a faixa creme. Fora do layout
 * da área da criança ela não sabe a faixa: a frase curta, o Ouvir e um botão só valem para todas
 * (estados da Faísca, 16/12/2026).
 */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col">
      <KidsRecado
        bandClassName={KIDS_SCREEN_BAND}
        art={<KidsMascot expression="thinking" className="size-28" />}
        title="Esta página não existe"
        actions={
          <>
            <Link href="/" className="sz-btn-gradient min-h-14 px-8 text-lg">
              Ir para o Início
            </Link>
            <ZappyOuvirButton textos={[FALA]} />
          </>
        }
      >
        <p>O endereço pode estar errado ou a página mudou de lugar.</p>
      </KidsRecado>
    </main>
  )
}
