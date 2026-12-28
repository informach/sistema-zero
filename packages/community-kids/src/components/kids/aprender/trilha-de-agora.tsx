import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import {
  Bolinhas,
  Botao,
  Destaque,
  desde,
  Progresso,
} from '@sistemazero/member-shell/components/kids'
import { Route } from 'lucide-react'
import Link from 'next/link'
import { capaDaTrilha, faltaNaTrilha, hrefDaTrilha } from '@/lib/aprender'
import {
  etapasFalada,
  etapasLine,
  nextItem,
  nomeCurtoDaTrilha,
  trackAction,
} from '@/lib/band-tracks'
import { cenaComposta } from '../faisca/cena-art'
import { arteDaFamilia } from '../moldura/familia'

const floresta = () =>
  cenaComposta({
    fundo: 'floresta',
    pecas: [
      { id: 'gato', x: 470, y: 430, escala: 2 },
      { id: 'estrela', x: 820, y: 330, escala: 1.5 },
    ],
  })

/** "faltam 5 etapas" no meio da linha, sem o ponto de exclamação. */
const semFesta = (frase: string) =>
  `${frase.charAt(0).toLocaleLowerCase('pt-BR')}${frase.slice(1).replace(/!$/, '')}`

function sobreA(track: LearnerTrackView, faixa: AgeBand): string {
  const acao = trackAction(track)
  if (faixa === 'faisca')
    return acao === 'Continuar' ? 'Vamos continuar a trilha?' : faltaNaTrilha(track)
  if (faixa === 'explorador') return faltaNaTrilha(track)
  const nome = nomeCurtoDaTrilha(track.name)
  if (acao === 'Rever') return `${nome} · você terminou`
  if (acao === 'Começar') return `${nome} · para começar`
  return `${nome} · ${desde(faixa, 'arquiteto') ? 'em andamento' : semFesta(faltaNaTrilha(track))}`
}

/** A trilha da pessoa, pelo nome da etapa de agora, com o único botão amarelo da página. */
export function TrilhaDeAgora({ faixa, track }: { faixa: AgeBand; track: LearnerTrackView }) {
  const crianca = !desde(faixa, 'construtor')
  const jovem = desde(faixa, 'arquiteto')
  const proxima = nextItem(track)
  const nome = nomeCurtoDaTrilha(track.name)
  const titulo = proxima?.title ?? nome
  const sobre = sobreA(track, faixa)
  const conta = etapasLine(track.done, track.total)
  const caminho = `/trilhas/${track.id}`
  const seguir = hrefDaTrilha(track)
  return (
    <Destaque
      lugar="aprender"
      id="aprender-agora"
      cor="verde"
      pose={proxima ? 'happy' : 'celebrating'}
      sobre={sobre}
      ouvir={crianca ? [sobre, `${titulo}.`, etapasFalada(track.done, track.total)] : null}
      titulo={titulo}
      arte={
        capaDaTrilha(track) ??
        (jovem ? null : proxima ? floresta() : arteDaFamilia('brincar', faixa))
      }
      acoes={
        <>
          <Botao papel="seguir" grande como={Link} href={seguir} prefetch={false}>
            {trackAction(track)}
          </Botao>
          {seguir === caminho ? null : (
            <Botao
              papel="outro"
              grande={faixa === 'faisca'}
              className="kz-ver-caminho"
              icone={Route}
              como={Link}
              href={caminho}
              prefetch={false}
            >
              Ver o caminho
            </Botao>
          )}
        </>
      }
    >
      {crianca ? null : proxima ? (
        proxima.subtitle && <p>{proxima.subtitle}</p>
      ) : (
        <p>Todas as etapas estão abertas para rever.</p>
      )}
      {track.total === 0 ? null : jovem ? (
        <Progresso
          feito={track.done}
          total={track.total}
          rotulo="Etapas da trilha"
          conta={conta}
          className="max-w-md"
        />
      ) : (
        <div>
          <Bolinhas feitas={track.done} total={track.total} rotulo={conta} />
          {faixa === 'faisca' ? null : (
            <p aria-hidden className="mt-1.5">
              {faixa === 'explorador' ? `${nome} · ${conta}` : conta}
            </p>
          )}
        </div>
      )}
    </Destaque>
  )
}
