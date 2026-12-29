import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import {
  Bolinhas,
  Botao,
  Cartao,
  type CorDeFuncao,
  desde,
  Foto,
  Grade,
  Progresso,
} from '@sistemazero/member-shell/components/kids'
import { Play, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { areaDaTrilha, capaDaTrilha, coresDasTrilhas, hrefDaTrilha } from '@/lib/aprender'
import { etapasLine, nomeCurtoDaTrilha, proximaEtapa, trackAction } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { Parte } from '../moldura/parte'

/** A capa redonda, com o aro branco sobre a cor ou da cor sobre o branco. */
function Rosto({
  track,
  cor,
  faixa,
}: {
  track: LearnerTrackView
  cor?: CorDeFuncao
  faixa: AgeBand
}) {
  return (
    <Foto
      src={capaDaTrilha(track)}
      icone={areaDaTrilha(track.areaSlug).icone}
      className={cn(
        'kz-outras-capa aspect-square shrink-0 rounded-full bg-white text-(--sz-action) ring-4',
        faixa === 'faisca' && 'lg:ring-6',
        cor ? 'ring-(--da-area)' : 'ring-white',
      )}
    />
  )
}

function Trilha({
  faixa,
  track,
  cor,
}: {
  faixa: AgeBand
  track: LearnerTrackView
  cor: CorDeFuncao
}) {
  const crianca = !desde(faixa, 'construtor')
  const jovem = desde(faixa, 'arquiteto')
  const nome = nomeCurtoDaTrilha(track.name)
  const conta = etapasLine(track.done, track.total)
  const caminho = `/trilhas/${track.id}`
  const acao = trackAction(track)
  const seguinte = proximaEtapa(track)
  const linha = 'flex min-w-0 flex-1 items-start gap-[calc(var(--fx-vao)*0.6)]'
  const resumo = (
    <>
      <Rosto faixa={faixa} track={track} cor={jovem ? cor : undefined} />
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          faixa === 'faisca' ? 'self-center gap-[0.35em] lg:gap-3' : 'gap-[0.35em]',
        )}
      >
        <h3 className="kz-nome">{nome}</h3>
        {faixa !== 'faisca' && track.objective ? (
          <p className="kz-apoio line-clamp-2">{track.objective}</p>
        ) : null}
        {jovem ? (
          <Progresso
            feito={track.done}
            total={track.total}
            rotulo={`Etapas de ${nome}`}
            cor={cor}
          />
        ) : (
          <Bolinhas menor feitas={track.done} total={track.total} rotulo={conta} />
        )}
        {faixa === 'faisca' ? null : (
          <p className="kz-apoio" aria-hidden={jovem ? undefined : true}>
            {conta}
          </p>
        )}
      </div>
    </>
  )
  const dentro = (
    <>
      {crianca ? (
        <div className={linha}>{resumo}</div>
      ) : (
        <Link
          href={caminho}
          prefetch={false}
          aria-label={nome}
          className={cn(linha, 'min-h-11 hover:[&_.kz-nome]:underline')}
        >
          {resumo}
        </Link>
      )}
      {jovem && seguinte ? <p className="kz-apoio">{seguinte}</p> : null}
      {crianca ? null : (
        <Botao
          papel="outro"
          icone={acao === 'Rever' ? RotateCcw : Play}
          como={Link}
          href={hrefDaTrilha(track)}
          prefetch={false}
          aria-label={`${acao}: ${nome}`}
          className="self-start"
        >
          {acao}
        </Botao>
      )}
    </>
  )
  const comum = {
    solto: true,
    cor: jovem ? undefined : cor,
    className: cn(
      'flex h-full flex-col gap-[calc(var(--fx-vao)*0.5)] p-[calc(var(--fx-vao)*0.65)]',
      faixa === 'faisca' && 'lg:px-5 lg:py-[1.125rem]',
    ),
  }
  return (
    <li style={{ '--da-area': `var(--kz-${cor})` } as CSSProperties}>
      {crianca ? (
        <Cartao {...comum} como={Link} href={caminho} prefetch={false}>
          {dentro}
        </Cartao>
      ) : (
        <Cartao {...comum} como="article">
          {dentro}
        </Cartao>
      )}
    </li>
  )
}

/**
 * As outras trilhas da faixa. Até o Inventor, blocos da cor da matéria; do Arquiteto em diante,
 * cartões brancos. Faísca e Explorador abrem pelo bloco inteiro; depois, o resumo abre a trilha e o
 * botão vai direto à próxima etapa.
 */
export function OutrasTrilhas({
  faixa,
  tracks,
}: {
  faixa: AgeBand
  tracks: readonly LearnerTrackView[]
}) {
  if (!tracks.length) return null
  const cores = coresDasTrilhas(tracks)
  const titulo = faixa === 'faisca' ? 'Mais trilhas' : 'Outras trilhas'
  return (
    <Parte
      id="aprender-outras"
      className={faixa === 'faisca' ? 'lg:gap-5' : undefined}
      titulo={titulo}
      ouvir={
        desde(faixa, 'construtor')
          ? null
          : [`${titulo}.`, ...tracks.map((track) => `${nomeCurtoDaTrilha(track.name)}.`)]
      }
    >
      <Grade colunas={tracks.length === 2 || tracks.length === 4 ? 2 : 3}>
        {tracks.map((track, i) => (
          <Trilha key={track.id} faixa={faixa} track={track} cor={cores[i] ?? 'azul'} />
        ))}
      </Grade>
    </Parte>
  )
}
