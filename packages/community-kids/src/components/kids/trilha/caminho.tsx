import type {
  LearnerTrackItemView,
  LearnerTrackUnitView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { itemHref, itemStatus, nextItem } from '@/lib/band-tracks'
import { type ParadaDoCaminho, paradasDoCaminho } from '@/lib/caminho'
import { fromTrack } from '@/lib/course-return'
import { faltaNaUnidade } from '@/lib/track-chest'
import type { TrailArtSide } from '../trail-layout'
import { TrailUnitBody } from '../trail-unit-body'
import { BauDaUnidade } from './bau'
import { EtapaQueAbre } from './etapa'
import { type ParadaDoPercurso, Percurso } from './percurso'
import { PlaquinhaDaBiblioteca } from './plaquinha-da-biblioteca'
import { SeloDaEtapa } from './selo-da-etapa'
import { TituloDaUnidade } from './unidade'

interface Trilha {
  track: LearnerTrackView
  nivelPara: LearnerTrackView['ageBand']
  readOnly: boolean
}

/**
 * O caminho da trilha, igual nas sete faixas: cada unidade é um trecho em "S" com as etapas em ordem,
 * a animação da unidade ao lado e o baú no fim. Só o tamanho muda. Sem unidades na leitura (a conta
 * do adulto), um trecho só.
 */
export function Caminho(trilha: Trilha) {
  const { track } = trilha
  const paradas = paradasDoCaminho(track)
  const unidades = track.units ?? []
  if (unidades.length === 0) return <Trecho {...trilha} paradas={paradas} />
  const trechos: { unidade: LearnerTrackUnitView; ordem: number; paradas: ParadaDoCaminho[] }[] = []
  for (const parada of paradas) {
    if (parada.tipo === 'unidade')
      trechos.push({ unidade: parada.unidade, ordem: parada.ordem, paradas: [] })
    else trechos.at(-1)?.paradas.push(parada)
  }
  return trechos.map(({ unidade, ordem, paradas: lista }) => {
    const lado: TrailArtSide = ordem % 2 === 0 ? 'left' : 'right'
    return (
      <section
        key={unidade.id}
        aria-labelledby={`unidade-${unidade.id}`}
        className="kz-caminho-unidade"
      >
        <TituloDaUnidade unidade={unidade} ordem={ordem} total={unidades.length} />
        <TrailUnitBody src={unidade.animation ?? null} preferredSide={lado}>
          <Trecho {...trilha} paradas={lista} />
        </TrailUnitBody>
      </section>
    )
  })
}

function Trecho({
  track,
  nivelPara,
  readOnly,
  paradas,
}: Trilha & { paradas: readonly ParadaDoCaminho[] }) {
  const atual = nextItem(track)
  const ultima = (track.units?.length ?? 0) - 1
  const doPercurso = paradas.flatMap((parada): ParadaDoPercurso[] => {
    if (parada.tipo === 'unidade') return []
    if (parada.tipo === 'etapa')
      return [
        {
          chave: `${parada.item.kind}:${parada.item.id}`,
          conteudo: (nomeAEsquerda) => (
            <Etapa
              item={parada.item}
              href={itemHref(parada.item, fromTrack(track.id))}
              agora={parada.item === atual}
              nomeAEsquerda={nomeAEsquerda}
              nivelPara={nivelPara}
            />
          ),
        },
      ]
    return [
      {
        chave: `bau:${parada.unidade.id}`,
        conteudo: (nomeAEsquerda) => (
          <BauDaUnidade
            alvo={{
              trackId: track.id,
              trackName: track.name,
              unitId: parada.unidade.id,
              unitTitle: parada.unidade.title,
              last: parada.ordem === ultima,
            }}
            chest={parada.unidade.chest}
            readOnly={readOnly}
            falta={faltaNaUnidade(track, parada.unidade)}
            onde="caminho"
            nomeAEsquerda={nomeAEsquerda}
          />
        ),
      },
    ]
  })
  return (
    <Percurso
      rotulo="Etapas da trilha"
      paradas={doPercurso}
      comBalao={paradas[0]?.tipo === 'etapa' && paradas[0].item === atual}
    />
  )
}

function Etapa({
  item,
  href,
  agora,
  nomeAEsquerda,
  nivelPara,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  nomeAEsquerda: boolean
  nivelPara: LearnerTrackView['ageBand']
}) {
  return (
    <EtapaQueAbre
      item={item}
      href={href}
      agora={agora}
      nivelPara={nivelPara}
      className="kz-parada-toque"
    >
      <SeloDaEtapa item={item} agora={agora} chamada={itemStatus(item).action} />
      <span
        data-trail-obstacle
        data-agora={agora || undefined}
        data-lado={nomeAEsquerda ? 'esquerda' : 'direita'}
        className="kz-parada-nome"
      >
        {item.title}
        <PlaquinhaDaBiblioteca item={item} />
      </span>
    </EtapaQueAbre>
  )
}
