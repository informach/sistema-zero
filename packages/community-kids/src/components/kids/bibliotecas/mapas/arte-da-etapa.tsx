'use client'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import dynamic from 'next/dynamic'
import { pacotesDaTela } from '../../computacao/arquivos'
import type { Nivel } from '../../computacao/catalogo'
import { moduloDeComputacao } from './modulo-de-computacao'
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
          <link
            key={href}
            rel="preload"
            as="fetch"
            fetchPriority={href.endsWith('.svg') ? 'high' : 'low'}
            crossOrigin="anonymous"
            href={href}
          />
        ))}
      </>
    )
  }
}

// O import literal permite ao Next antecipar o módulo. A leitura do desenho usa
// a mesma promessa, mesmo quando o empacotador gera outro endereço para import().
function antecipar(faixa: AgeBand, carregar: () => Promise<{ default: MapasDaMateria }>) {
  return moduloDeComputacao(faixa, carregar).then(recursosDaEtapa, () => () => null)
}
const arte = {
  faisca: dynamic<Etapa>(() => antecipar('faisca', () => import('./faisca-computacao'))),
  explorador: dynamic<Etapa>(() =>
    antecipar('explorador', () => import('./explorador-computacao')),
  ),
  construtor: dynamic<Etapa>(() =>
    antecipar('construtor', () => import('./construtor-computacao')),
  ),
  inventor: dynamic<Etapa>(() => antecipar('inventor', () => import('./inventor-computacao'))),
  arquiteto: dynamic<Etapa>(() => antecipar('arquiteto', () => import('./arquiteto-computacao'))),
  visionario: dynamic<Etapa>(() =>
    antecipar('visionario', () => import('./visionario-computacao')),
  ),
  realizador: dynamic<Etapa>(() =>
    antecipar('realizador', () => import('./realizador-computacao')),
  ),
}
export function ArteDaEtapa({ faixa, ...etapa }: Etapa & { faixa: AgeBand }) {
  const Recursos = arte[faixa]
  return <Recursos {...etapa} />
}
