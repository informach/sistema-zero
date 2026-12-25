'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import type { PublicPortfolioPage } from '@sistemazero/core/hub-access'
import {
  Botao,
  Cartao,
  CartaoDeCriacao,
  Foto,
  Grade,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, ChevronDown, Gamepad2, Play } from 'lucide-react'
import Link from 'next/link'
import type { PublicProfileDTO } from '@/lib/types'
import { OuvirTexto } from '../convivio/quem-fez'
import { KidsAvatar } from '../kids-avatar'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { voltarPara } from '../nav'
import { LazyRoomCanvas } from '../room/lazy-room-canvas'
import { usePublicPortfolio } from '../use-public-portfolio'
import { enderecoDeJogar, MURAL } from './enderecos'

const contarJogos = (total: number, temMais: boolean) =>
  temMais
    ? `Mais de ${total} jogos no Mural`
    : total === 0
      ? 'Ainda sem jogo no Mural'
      : total === 1
        ? '1 jogo no Mural'
        : `${total} jogos no Mural`

/**
 * O espaço de outra criança, para a Faísca e o Explorador: o rosto, o nome, os jogos e o quarto. XP,
 * posição no ranking e conquistas entram do Construtor em diante. O Ouvir da plataforma não lê o
 * nome da criança: quem lê é a voz do aparelho.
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
  const faisca = useFaixa() === 'faisca'
  const { page, pending, failed, closed, load } = usePublicPortfolio({
    profileId: profile.profileId,
    viewerId,
    initial: portfolio,
  })
  const itens = page?.items ?? []
  // A faixa mais nova com que ela publicou: a página não recebe outra informação de faixa.
  const faixa = itens.find((item) => item.ageBand)?.ageBand ?? null
  const { name: nome } = profile
  const quarto = profile.room ? (
    <LazyRoomCanvas state={profile.room} avatarPhotoUrl={profile.avatarPhotoUrl ?? null} />
  ) : null
  return (
    <>
      <AltoDaPagina
        titulo={`O espaço de ${nome}`}
        fala={['O espaço de quem cria aqui.', 'Veja os jogos e o quarto.']}
        voltar={voltarPara(MURAL)}
      />
      <Cartao
        como="section"
        cor="laranja"
        aria-label={`O espaço de ${nome}`}
        className="flex flex-wrap items-center gap-x-(--fx-vao) gap-y-4"
      >
        <KidsAvatar
          photoUrl={profile.avatarPhotoUrl ?? null}
          name={nome}
          size="xl"
          className="size-[calc(var(--fx-toque-g)*1.8)] flex-none ring-6 ring-white"
          label={`Personagem de ${nome}`}
        />
        <div className="flex min-w-0 flex-[1_1_12rem] flex-col gap-1">
          <div className="flex items-center gap-3">
            <h2 className="kz-titulo min-w-0">{nome}</h2>
            {faisca ? <OuvirTexto texto={nome} rotulo="Ouvir o nome" /> : null}
          </div>
          {!faisca && page ? (
            <p className="m-0">
              {faixa ? `Faixa ${AGE_BAND_DEFINITIONS[faixa].defaultName}, ` : null}
              {contarJogos(itens.length, Boolean(page.nextCursor))}
            </p>
          ) : null}
        </div>
        {!faisca && quarto ? (
          <div className="h-52 w-full max-w-sm flex-[1_1_16rem] overflow-hidden rounded-(--fx-raio) bg-white [&>*]:h-full">
            {quarto}
          </div>
        ) : null}
      </Cartao>
      {closed || (page && itens.length === 0) ? (
        <SemJogoNenhum
          titulo={closed ? 'Estes jogos saíram do Mural' : 'Ainda não tem jogo aqui'}
        />
      ) : itens.length === 0 ? (
        <NaoAbriu
          titulo="Os jogos não vieram agora"
          saida="jogos"
          tentarDeNovo={() => void load()}
        />
      ) : (
        <section
          aria-labelledby="jogos-do-perfil"
          className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
        >
          <TituloDaParte id="jogos-do-perfil" ouvir={['Os jogos.', 'Toque num jogo para jogar.']}>
            Os jogos de {nome}
          </TituloDaParte>
          <Grade>
            {itens.map((item) => (
              <li key={item.publicationKey}>
                <JogoDoPerfil item={item} completo={!faisca} />
              </li>
            ))}
          </Grade>
          {page?.nextCursor || failed ? (
            <Botao
              papel={failed ? 'denovo' : 'outro'}
              {...(failed ? {} : { icone: ChevronDown })}
              ocupado={pending && 'Buscando'}
              onClick={() => void load()}
              className="self-center"
            >
              {failed ? 'Tentar de novo' : 'Ver mais'}
            </Botao>
          ) : null}
        </section>
      )}
      {faisca && quarto ? (
        <Cartao
          como="section"
          aria-labelledby="quarto-do-perfil"
          className="flex flex-wrap items-center gap-(--fx-vao)"
        >
          <div className="h-52 flex-[1_1_16rem] overflow-hidden rounded-(--fx-raio) bg-(--sz-ground-alt) [&>*]:h-full">
            {quarto}
          </div>
          <div className="flex-[1_1_14rem]">
            <TituloDaParte id="quarto-do-perfil" ouvir={['Este é o quarto de quem fez os jogos.']}>
              O quarto de {nome}
            </TituloDaParte>
          </div>
        </Cartao>
      ) : null}
    </>
  )
}

function JogoDoPerfil({
  item,
  completo,
}: {
  item: PublicPortfolioPage['items'][number]
  completo: boolean
}) {
  const { title, coverUrl, playId } = item
  const nova = { target: '_blank', rel: 'noopener noreferrer' } as const
  return (
    <CartaoDeCriacao
      nome={title}
      foto={<Foto src={coverUrl} icone={Gamepad2} />}
      abrir={(foto, classe) =>
        playId ? (
          <a
            className={classe}
            href={enderecoDeJogar(playId)}
            {...nova}
            aria-label={`Jogar ${title}`}
          >
            {foto}
          </a>
        ) : (
          <span className={classe}>{foto}</span>
        )
      }
      lado={
        completo ? (
          playId ? (
            <Botao
              como="a"
              papel="outro"
              icone={Play}
              href={enderecoDeJogar(playId)}
              {...nova}
              aria-hidden
              tabIndex={-1}
            >
              Jogar
            </Botao>
          ) : null
        ) : (
          <OuvirTexto texto={title} rotulo={`Ouvir o nome do jogo ${title}`} />
        )
      }
    />
  )
}

function SemJogoNenhum({ titulo }: { titulo: string }) {
  const frase = 'Tem outros jogos para jogar no Mural.'
  return (
    <Recado
      titulo={titulo}
      pose="happy"
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao como={Link} papel="seguir" icone={ArrowLeft} href={MURAL} prefetch={false}>
          Voltar para o Mural
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

/** A família escolhe se o espaço aparece. A página não diz de quem ele é nem quem fechou. */
export function EspacoFechado() {
  const titulo = 'Este espaço não está aberto'
  const frase = `Cada ${useFaixa() === 'realizador' ? 'pessoa' : 'família'} escolhe se quer mostrar. Os jogos continuam no Mural.`
  return (
    <>
      <AltoDaPagina titulo="Um espaço" fala={['Um espaço.']} voltar={voltarPara(MURAL)} />
      <Recado
        daPagina
        titulo={titulo}
        pose="thinking"
        ouvir={[`${titulo}.`, frase]}
        acoes={
          <Botao como={Link} papel="seguir" icone={ArrowLeft} grande href={MURAL} prefetch={false}>
            Voltar para o Mural
          </Botao>
        }
      >
        {frase}
      </Recado>
    </>
  )
}
