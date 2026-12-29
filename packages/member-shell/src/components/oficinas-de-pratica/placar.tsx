import { CupSoda, IceCreamCone, Store, TrendingDown, TrendingUp } from 'lucide-react'

export function Placar() {
  return (
    <div className="oc-placar">
      <span>
        <IceCreamCone aria-hidden />
        Sorveteria
        <TrendingDown aria-hidden />
        Caiu
      </span>
      <span>
        <CupSoda aria-hidden />
        Loja de sucos
        <TrendingUp aria-hidden />
        Subiu
      </span>
      <span>
        <Store aria-hidden />
        Grupo
        <TrendingUp aria-hidden />
        Subiu
      </span>
    </div>
  )
}
