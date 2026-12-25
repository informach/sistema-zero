import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Coins, Flame, type LucideIcon, Zap } from 'lucide-react'
import Link from 'next/link'
import type { GamificationMeView } from '@/lib/types'

function Numero({
  de,
  icone: Icone,
  fala,
  children,
}: {
  de: 'dias' | 'xp' | 'moedas'
  icone: LucideIcon
  fala: string
  children: string | number
}) {
  return (
    <span className="kz-numero" data-de={de} role="img" aria-label={fala} title={fala}>
      <Icone strokeWidth={2.6} aria-hidden />
      {children}
    </span>
  )
}

/**
 * Dias seguidos, XP e moedas: no fundo marinho do menu ou no alto da página, onde levam ao Meu
 * espaço. No alto do celular cabe um só: os dias ou, quando a família escondeu os dias, o XP.
 */
export function Numeros({
  dados,
  no,
}: {
  dados: GamificationMeView | null
  no: 'menu' | 'topo' | 'pagina'
}) {
  if (!dados) return null
  const { streak, xp, coins } = dados
  const comDias = parentShowsStreak(dados)
  const dias = comDias ? (
    <Numero
      de="dias"
      icone={Flame}
      fala={`${streak.current} ${streak.current === 1 ? 'dia seguido' : 'dias seguidos'}${streak.activeToday ? ', e hoje já conta' : ''}`}
    >
      {streak.current}
    </Numero>
  ) : null
  const pontos = (
    <Numero de="xp" icone={Zap} fala={`${xp.toLocaleString('pt-BR')} XP`}>
      {xp.toLocaleString('pt-BR')}
    </Numero>
  )
  if (no === 'topo') return dias ?? pontos
  const saldo = coins?.unlimited ? '∞' : coins?.balance?.toLocaleString('pt-BR')
  const moedas =
    saldo === undefined ? null : (
      <Numero
        de="moedas"
        icone={Coins}
        fala={coins?.unlimited ? 'Moedas sem limite' : `${saldo} moedas`}
      >
        {saldo}
      </Numero>
    )
  if (no === 'pagina')
    return (
      <Link href="/perfil" prefetch={false} className="kz-numeros kz-numeros--pagina">
        {dias}
        {moedas}
        {pontos}
      </Link>
    )
  return (
    <div className="kz-numeros">
      {dias}
      {pontos}
      {moedas}
    </div>
  )
}
