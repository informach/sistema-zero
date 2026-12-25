import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  Cartao,
  desde,
  Ladrilho,
  Nota,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { LiveTodayView } from '@sistemazero/member-shell/lib/live/journey'
import { liveHour } from '@sistemazero/member-shell/lib/live/schedule'
import {
  Blocks,
  Bot,
  Castle,
  Check,
  DoorOpen,
  Eye,
  Flag,
  Gamepad2,
  HandHeart,
  type LucideIcon,
  PartyPopper,
  Pizza,
  Rocket,
  Snowflake,
  TreePine,
  Trophy,
  Video,
  Volleyball,
  Waves,
} from 'lucide-react'
import Link from 'next/link'
import type { ChallengeMeView } from '@/lib/types'
import { FAISCA_FAMILY_WATCH_TEXT } from '../family-watch-notice'
import { Familia } from '../moldura/familia'

/** A sala abre 15 minutos antes. */
const ANTES = 15 * 60_000

/** O encontro ao vivo de hoje, acima de tudo. Só existe no dia dele. */
export function EncontroDeHoje({ faixa, encontro }: { faixa: AgeBand; encontro: LiveTodayView }) {
  const { session, cohort, state } = encontro
  const inicio = session.occurrenceStartsAt ?? session.startsAt
  const hora = liveHour(new Date(inicio), cohort.timeZone)
  const quando = `Hoje, às ${hora}`
  const aoVivo = state === 'live'
  const aberta = aoVivo || state === 'soon'
  const professor = cohort.teacherIds
    .map((id) => cohort.teacherNames?.[id])
    .find((nome) => Boolean(nome))
  const simples = !desde(faixa, 'construtor')
  const sala = aoVivo
    ? 'já começou'
    : aberta
      ? 'a sala já abriu'
      : `a sala abre às ${liveHour(new Date(Date.parse(inicio) - ANTES), cohort.timeZone)}`
  const chamada = aoVivo ? 'Seu encontro está ao vivo' : 'Seu encontro é hoje'
  return (
    <Cartao
      cor="teal"
      como="section"
      aria-labelledby="inicio-encontro"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)] p-[calc(var(--fx-vao)*0.8)]"
    >
      <Ladrilho
        icone={Video}
        className="bg-white text-(--kz-teal) shadow-none [--kz-lado:calc(var(--fx-ladrilho)*1.5)]"
      />
      <div className="min-w-0 flex-[1_1_18rem]">
        <p>
          <b>{simples ? (aoVivo ? 'Já começou' : quando) : chamada}</b>
        </p>
        <h2 id="inicio-encontro" className="kz-secao">
          {simples ? 'Sua oficina ao vivo' : session.title}
        </h2>
        {simples ? (
          <p>{session.title}</p>
        ) : (
          <p>
            {quando} · {sala}
            <span className="block">
              {cohort.title}
              {professor ? ` · com ${professor}` : ''}
            </span>
          </p>
        )}
        <p className="sm:hidden">
          No celular você assiste e conversa com a turma. Para criar junto, entre pelo computador.
        </p>
      </div>
      {desde(faixa, 'arquiteto') ? null : (
        <ZappyOuvirButton
          textos={simples ? ['Sua oficina ao vivo.', `${quando}.`] : [`${chamada}.`, `${quando}.`]}
          rotulo="Ouvir o encontro"
          compacto
        />
      )}
      {/* `<a>` e não `<Link>`: a sala libera câmera e microfone pelos cabeçalhos da própria rota. */}
      <Botao
        papel="outro"
        icone={DoorOpen}
        como="a"
        href={`/oficinas/aulas/${session.id}`}
        className="max-sm:w-full"
      >
        {aberta ? 'Entrar na sala' : 'Ver o encontro'}
      </Botao>
    </Cartao>
  )
}

/**
 * A criança sabe que a família acompanha (ECA Digital). A plataforma não sabe quem é o responsável,
 * então não diz "sua mãe". Na Faísca, com a cena da família. No Realizador não existe.
 */
export function AvisoDaFamilia({ faixa }: { faixa: AgeBand }) {
  const nome = 'Seus responsáveis acompanham'
  const simples = !desde(faixa, 'construtor')
  if (faixa === 'faisca')
    return (
      <Cartao como="section" aria-label={nome} className="kz-linha pb-0">
        <Familia arte="familia" faixa={faixa} className="h-24 w-40 object-contain max-sm:hidden" />
        <p className="kz-nome min-w-0 flex-1 pb-[calc(var(--fx-vao)*0.8)] text-balance">
          {FAISCA_FAMILY_WATCH_TEXT}
        </p>
        <span className="pb-[calc(var(--fx-vao)*0.8)]">
          <ZappyOuvirButton
            textos={[FAISCA_FAMILY_WATCH_TEXT]}
            rotulo="Ouvir o aviso da família"
            compacto
          />
        </span>
      </Cartao>
    )
  return (
    <Nota
      icone={HandHeart}
      cor="verde"
      tingida
      aria-label={nome}
      ouvir={simples ? [FAISCA_FAMILY_WATCH_TEXT] : null}
    >
      {simples ? (
        <b>{FAISCA_FAMILY_WATCH_TEXT}</b>
      ) : (
        <>
          <b className="block">{nome}</b>
          <span className="kz-apoio">
            Eles veem o que você faz aqui e quanto tempo você usa. É para ajudar você.
          </span>
        </>
      )}
    </Nota>
  )
}

/** O desenho de cada tema, no lugar do emoji que o members manda. */
const DESENHO_DO_TEMA: Readonly<Record<string, LucideIcon>> = {
  '🚀': Rocket,
  '🏁': Flag,
  '🌳': TreePine,
  '🎈': PartyPopper,
  '🌊': Waves,
  '🏰': Castle,
  '🤖': Bot,
  '⚽': Volleyball,
  '👾': Gamepad2,
  '🍕': Pizza,
  '⛄': Snowflake,
}

/** O Tema do mês do Mural, do Construtor em diante, para quem tem o Clube e o Estúdio. */
export function TemaDoMes({ data: { challenge, entered } }: { data: ChallengeMeView }) {
  return (
    <section
      aria-label="Tema do mês"
      className="kz-carta flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)] p-[calc(var(--fx-vao)*0.7)]"
    >
      <Ladrilho
        icone={DESENHO_DO_TEMA[challenge.emoji] ?? Trophy}
        cor="roxo"
        className="[--kz-lado:calc(var(--fx-ladrilho)*1.7)]"
      />
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="kz-apoio">Tema do mês</p>
        <h2 className="kz-secao">{challenge.title}</h2>
        <p>{challenge.description}</p>
        {entered ? null : (
          <p className="kz-apoio">
            Crie o jogo no Estúdio, aperte Compartilhar e marque “Participar do Tema do mês”.
          </p>
        )}
      </div>
      <div className="kz-linha flex-wrap">
        {entered ? (
          <Selo tipo="feito" icone={Check}>
            Você já está participando!
          </Selo>
        ) : (
          <Botao papel="outro" icone={Blocks} como={Link} href="/estudio" prefetch={false}>
            Criar no Estúdio
          </Botao>
        )}
        <Botao papel="outro" icone={Eye} como={Link} href="/mural-dos-criadores" prefetch={false}>
          Ver os jogos do tema
        </Botao>
      </div>
    </section>
  )
}
