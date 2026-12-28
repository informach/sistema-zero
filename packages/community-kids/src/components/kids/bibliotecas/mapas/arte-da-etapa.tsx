'use client'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import dynamic from 'next/dynamic'
import { pacotesDaTela } from '../../computacao/arquivos'
import type { Nivel } from '../../computacao/catalogo'
import type { MapasDaMateria, NivelDoMapa } from './tipos'

type Etapa = { nivel: NivelDoMapa; tela: Nivel }

// O Next inclui no HTML a referência do módulo selecionado. Os links são da arte
// pública do nível, antes da hidratação. A tela, as estrelas e os acessos continuam
// dependendo do catálogo atual. O desenho também é usado na navegação interna.
export function recursosDaEtapa({ default: desenhos }: { default: MapasDaMateria }) {
  return function Recursos({ nivel, tela }: Etapa) {
    const cena = desenhos[nivel].cena
    const arquivos = process.env.NODE_ENV === 'production' ? Object.values(pacotesDaTela(tela)) : []
    if (cena) arquivos.push(`/mapas/${cena}.svg`)
    return (
      <>
        {arquivos.map((href) => (
          <link key={href} rel="preload" as="fetch" crossOrigin="anonymous" href={href} />
        ))}
      </>
    )
  }
}

// Em caso de falha, a leitura normal do desenho ainda oferece "Tentar de novo".
const semAntecipacao = () => () => null

// Os imports literais permitem que o Next emita o preload só para a faixa solicitada.
const arte = {
  faisca: dynamic<Etapa>(() => import('./faisca-computacao').then(recursosDaEtapa, semAntecipacao)),
  explorador: dynamic<Etapa>(() =>
    import('./explorador-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
  construtor: dynamic<Etapa>(() =>
    import('./construtor-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
  inventor: dynamic<Etapa>(() =>
    import('./inventor-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
  arquiteto: dynamic<Etapa>(() =>
    import('./arquiteto-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
  visionario: dynamic<Etapa>(() =>
    import('./visionario-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
  realizador: dynamic<Etapa>(() =>
    import('./realizador-computacao').then(recursosDaEtapa, semAntecipacao),
  ),
}
export function ArteDaEtapa({ faixa, ...etapa }: Etapa & { faixa: AgeBand }) {
  const Recursos = arte[faixa]
  return <Recursos {...etapa} />
}
