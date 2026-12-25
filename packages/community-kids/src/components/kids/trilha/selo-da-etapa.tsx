import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { Desenho } from '@sistemazero/member-shell/components/kids'
import { TrailBadgeArt } from '@sistemazero/ui/trail-badge'
import { Check, Lock, Play } from 'lucide-react'

/**
 * A imagem redonda de cada etapa, ou de cada aula de um curso: dourada com o visto (feita), azul com o anel (a de agora) ou cinza
 * (a fazer). É o mesmo desenho nas sete faixas; o tamanho vem do lugar e da régua. É enfeite para o
 * leitor de tela: o nome e o estado vêm escritos em volta.
 */
export function SeloDaEtapa({
  item,
  agora = false,
  trancada = false,
  lugar = 'caminho',
  chamada,
}: {
  item: Pick<LearnerTrackItemView, 'title' | 'kind' | 'trailBadge' | 'done'>
  agora?: boolean
  /** Só na aula que abre depois da anterior: as etapas da trilha não ficam trancadas por ordem. */
  trancada?: boolean
  lugar?: 'caminho' | 'lista' | 'janela' | 'bau' | 'meta'
  /** "Começar" ou "Continuar", no balão em cima da etapa de agora do caminho. */
  chamada?: string
}) {
  const estado = item.done ? 'feita' : agora ? 'agora' : undefined
  return (
    <span aria-hidden className="kz-etapa-selo" data-estado={estado} data-lugar={lugar}>
      {estado === 'agora' ? <span className="kz-etapa-selo__anel" /> : null}
      <TrailBadgeArt item={item} />
      {estado || trancada ? (
        <span className="kz-etapa-selo__marca">
          <Desenho
            icone={item.done ? Check : estado ? Play : Lock}
            traco={item.done ? 4 : estado ? 2 : 3}
          />
        </span>
      ) : null}
      {estado === 'agora' && chamada ? (
        <span className="kz-etapa-selo__balao" data-trail-obstacle>
          {chamada}
        </span>
      ) : null}
    </span>
  )
}
