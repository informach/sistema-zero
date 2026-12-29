import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde, Zappy } from '@sistemazero/member-shell/components/kids'
import { type CenaDaVitoria, Vitoria } from '@sistemazero/ui/kids/jogo'
import { arteDaFamilia } from './familia'

/** Os endereços da cena: até o Construtor, as crianças; depois, Dedé e Debinha na idade certa. */
export const cenaDaVitoria = <Z,>(
  faixa: AgeBand | null,
  zappy: Z,
): { pronta: string } | { dede: string; debinha: string; zappy: Z } =>
  faixa && desde(faixa, 'inventor')
    ? {
        dede: arteDaFamilia('corpo-dede', faixa),
        debinha: arteDaFamilia('corpo-debinha', faixa),
        zappy,
      }
    : { pronta: '/ilustra/vitoria.webp' }

/** A cena da comemoração, com o Zappy animado: a trilha completa e o fim de um jogo. */
export function VitoriaDaFaixa({ faixa }: { faixa: AgeBand | null }) {
  const cena: CenaDaVitoria = cenaDaVitoria(faixa, <Zappy pose="celebrating" />)
  return <Vitoria cena={cena} />
}
