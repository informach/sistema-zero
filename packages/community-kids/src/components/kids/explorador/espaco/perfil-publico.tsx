'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import type { PublicPortfolioPage } from '@sistemazero/core/hub-access'
import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { ChevronDown, Compass, Gamepad2, Play } from 'lucide-react'
import Link from 'next/link'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { CREATORS_WALL_HREF, voltarPara } from '@/components/kids/nav'
import { cn } from '@/lib/cn'
import type { PublicProfileDTO } from '@/lib/types'
import { corDa } from '../../faisca/faisca-parts'
import { KidsAvatar } from '../../kids-avatar'
import { KidsBand } from '../../kids-band'
import { LazyRoomCanvas } from '../../room/lazy-room-canvas'
import { usePublicPortfolio } from '../../use-public-portfolio'
import { ExploradorSecao } from '../pagina'
import { Pilula } from './pecas'

const contarJogos = (total: number, temMais: boolean) =>
  temMais
    ? `Mais de ${total} no Mural`
    : total === 1
      ? '1 jogo no Mural'
      : `${total} jogos no Mural`

/**
 * O perfil de outra criança (prancha PerfilPublico): só o nome, a faixa, o quarto e os jogos. A
 * posição no ranking e as conquistas ficam fora no Explorador. O Ouvir não lê nome de criança.
 */
export function PerfilPublico({
  profile,
  portfolio,
  viewerId,
}: {
  profile: PublicProfileDTO
  portfolio: PublicPortfolioPage | null
  viewerId: string
}) {
  const { page, pending, failed, closed, load } = usePublicPortfolio({
    profileId: profile.profileId,
    viewerId,
    initial: portfolio,
  })
  const itens = page?.items ?? []
  // A faixa mais nova com que ela publicou: a página não recebe outra informação de faixa.
  const faixa = itens.find((item) => item.ageBand)?.ageBand ?? null
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo={profile.name}
        fala={['O espaço de quem cria aqui', 'Veja o quarto e os jogos do Mural.']}
        voltar={voltarPara(CREATORS_WALL_HREF)}
      />
      <section
        aria-label={`O espaço de ${profile.name}`}
        className={cn(
          'fx-hero grid items-center gap-5 overflow-hidden max-md:p-5 md:min-h-67 md:grid-cols-[15rem_minmax(0,1fr)_minmax(0,24rem)]',
          !profile.room && 'md:grid-cols-[15rem_minmax(0,1fr)]',
        )}
        style={corDa('molda')}
      >
        <KidsAvatar
          photoUrl={profile.avatarPhotoUrl ?? null}
          name={profile.name}
          size="xl"
          className="mx-auto size-32 shadow-[0_0_0_6px_#fff] md:size-45"
          label={`Personagem de ${profile.name}`}
        />
        <div className="flex min-w-0 flex-col items-start gap-3.5 max-md:items-center max-md:text-center">
          <h2 className="sz-display m-0 text-3xl leading-tight [overflow-wrap:anywhere] md:text-[2.75rem]">
            {profile.name}
          </h2>
          {faixa ? (
            <Pilula icone={Compass}>{AGE_BAND_DEFINITIONS[faixa].defaultName}</Pilula>
          ) : null}
          {page && itens.length ? (
            <p className="m-0 font-extrabold text-xl">
              {contarJogos(itens.length, Boolean(page.nextCursor))}
            </p>
          ) : null}
        </div>
        {profile.room ? (
          <div className="overflow-hidden bg-[#cfe0fb] max-md:rounded-3xl md:h-full md:min-h-67 [&>*]:h-full">
            <LazyRoomCanvas state={profile.room} avatarPhotoUrl={profile.avatarPhotoUrl ?? null} />
          </div>
        ) : null}
      </section>
      <ExploradorSecao id="jogos-do-perfil" titulo={`Jogos de ${profile.name}`}>
        {closed ? (
          <p className="fx-carta m-0 p-5 font-extrabold text-lg">
            Estes jogos não estão mais no Mural.
          </p>
        ) : page && !itens.length ? (
          <p className="fx-carta m-0 p-5 font-extrabold text-lg">Ainda não tem jogo no Mural.</p>
        ) : null}
        {itens.length ? (
          <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:gap-6 xl:grid-cols-3">
            {itens.map((item) => (
              <li key={item.publicationKey} className="min-w-0">
                <Jogo titulo={item.title} capa={item.coverUrl} playId={item.playId} />
              </li>
            ))}
          </ul>
        ) : null}
        {failed ? (
          <p role="status" className="m-0 font-extrabold text-lg">
            Os jogos não vieram agora. Tente de novo.
          </p>
        ) : null}
        {!closed && (!page || page.nextCursor || failed) ? (
          <div className="flex justify-center">
            <BotaoDoExplorador icone={ChevronDown} disabled={pending} onClick={() => void load()}>
              {failed ? 'Tentar de novo' : 'Ver mais'}
            </BotaoDoExplorador>
          </div>
        ) : null}
      </ExploradorSecao>
    </KidsBand>
  )
}

function Jogo({
  titulo,
  capa,
  playId,
}: {
  titulo: string
  capa: string | null
  playId: string | null
}) {
  const corpo = (
    <>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[1.125rem] bg-(--sz-ground-alt)">
        {capa ? (
          <img
            src={capa}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-(--sz-ink-muted)">
            <Gamepad2 className="size-14" strokeWidth={2} aria-hidden />
          </span>
        )}
        {playId ? (
          <span
            aria-hidden
            className="absolute right-3 bottom-3 grid size-12 place-items-center rounded-full bg-(--sz-yellow) text-[#0f1a33] shadow-[0_5px_0_#b98100] md:size-15.5"
          >
            <Play className="size-1/2" strokeWidth={2.8} />
          </span>
        ) : null}
      </span>
      <span className="sz-display block px-2 pt-3.5 pb-2 text-lg leading-tight [overflow-wrap:anywhere] md:text-[1.4375rem]">
        {titulo}
      </span>
    </>
  )
  return playId ? (
    <Link
      href={`/jogar/${encodeURIComponent(playId)}`}
      prefetch={false}
      aria-label={`Jogar ${titulo}`}
      className="fx-carta block h-full p-2.5"
    >
      {corpo}
    </Link>
  ) : (
    <span className="fx-carta block h-full p-2.5">{corpo}</span>
  )
}
