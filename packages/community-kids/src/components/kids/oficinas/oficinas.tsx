'use client'

import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  Balao,
  Botao,
  Cartao,
  desde,
  Grade,
  Ladrilho,
  Lembrete,
  Linha,
  Lista,
  Recado,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import {
  type LearnerCatalogView,
  type LearnerMeeting,
  LiveCatalog,
} from '@sistemazero/member-shell/components/live/live-catalog'
import { useDeviceCheck } from '@sistemazero/member-shell/components/live/live-journey'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { devicesPassed } from '@sistemazero/member-shell/lib/live/device-check'
import {
  CalendarDays,
  Check,
  CircleCheck,
  Clock,
  CloudOff,
  DoorOpen,
  Film,
  House,
  type LucideIcon,
  Mail,
  Play,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { FimDaLista } from '../convivio/fim-da-lista'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { altoDoCaminho } from '../moldura/lugares'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import { ComoParticipar } from './como-participar'

/** A Helena apresenta as oficinas: aqui não muda com a faixa. */
const HELENA = '/ilustra/explorador/helena.webp'
const VIDEO = 'Vai entrar com vídeo? Chame um adulto para ajudar!'
const DA_TURMA = 'Crie junto com uma turma pequena, teste escolhas e converse sobre o projeto.'
const FRASES = {
  inventor: 'Aulas ao vivo com a equipe. Você escolhe como participar.',
  realizador:
    'Encontros para desenvolver projetos com orientação. Os fundamentos e o apoio continuam disponíveis.',
} as const

/** Os que ainda vão acontecer, ou estão acontecendo. */
const ADIANTE = new Set<LearnerMeeting['state']>(['live', 'soon', 'today', 'upcoming'])
const abriu = ({ state }: LearnerMeeting) => state === 'live' || state === 'soon'
const jaFoi = ({ state }: LearnerMeeting) => state === 'ended' || state === 'expired'

/** Oficinas ao vivo, nas sete faixas. */
export function Oficinas({ viewerId, numeros }: { viewerId: string | null; numeros?: ReactNode }) {
  const faixa = useFaixa()
  const { titulo, voltar } = altoDoCaminho('/oficinas', faixa)
  const frase = (faixa && FRASES[faixa as keyof typeof FRASES]) || DA_TURMA
  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        frase={frase}
        fala={['Oficinas ao vivo', frase]}
        voltar={faixa === 'faisca' ? null : voltar}
        numeros={faixa === 'inventor' ? numeros : null}
      />
      <LiveCatalog renderLearner={(agenda) => <Agenda agenda={agenda} viewerId={viewerId} />} />
    </>
  )
}

const CARTOES_POR_VEZ = 3

export function Agenda({
  agenda,
  viewerId = null,
}: {
  agenda: LearnerCatalogView
  viewerId?: string | null
}) {
  const faixa = useFaixa() ?? 'construtor'
  const [limite, setLimite] = useState(CARTOES_POR_VEZ)
  const { meetings } = agenda
  if (!meetings)
    return agenda.error ? (
      <NaoAbriu
        titulo="As oficinas não vieram agora"
        frase="Os seus encontros continuam marcados."
        saida={{ nome: 'Ir para o Início', href: '/', icone: House }}
        tentarDeNovo={agenda.reload}
      />
    ) : (
      <EsqueletoDeLinhas frase="Buscando as oficinas" />
    )
  const proximo = meetings.find(({ state }) => ADIANTE.has(state)) ?? null
  if (faixa === 'faisca') {
    // Um encontro só: o próximo ou, sem ele, o último que dá para rever.
    const um = proximo ?? meetings.filter(({ state }) => state === 'ended').at(-1)
    return um ? <Encontro encontro={um} /> : <SemOficina agenda={agenda} />
  }
  const outros = meetings.filter(({ id }) => id !== proximo?.id)
  // O Explorador revela primeiro os cartões que já chegaram. Só depois pede mais à agenda.
  const temCartoes = faixa === 'explorador' && outros.length > limite
  function verMais() {
    if (faixa === 'explorador') setLimite(Math.min(outros.length, limite) + CARTOES_POR_VEZ)
    if (!temCartoes) agenda.loadMore()
  }
  return (
    <>
      {proximo ? <Encontro encontro={proximo} /> : null}
      {faixa === 'inventor' && proximo ? <ComoParticipar viewerId={viewerId} /> : null}
      {meetings.length === 0 && agenda.explore.length === 0 ? (
        <SemOficina agenda={agenda} />
      ) : desde(faixa, 'construtor') ? (
        <EmLinhas agenda={agenda} outros={outros} />
      ) : outros.length ? (
        <Parte id="oficinas-encontros" titulo="Os encontros" ouvir={['Os encontros']}>
          <Grade colunas={3}>
            {/* Primeiro o que vem; depois o que já foi, do mais novo para o mais antigo. */}
            {[...outros.filter((item) => !jaFoi(item)), ...outros.filter(jaFoi).reverse()]
              .slice(0, limite)
              .map((item) => (
                <CartaoDoEncontro key={item.id} encontro={item} />
              ))}
          </Grade>
        </Parte>
      ) : null}
      {agenda.error ? (
        <Lembrete icone={CloudOff} urgente>
          Não veio tudo agora. Tente de novo.
        </Lembrete>
      ) : null}
      <FimDaLista
        ha={temCartoes || agenda.hasMore}
        buscando={agenda.loadingMore}
        onMais={verMais}
      />
      {faixa === 'explorador' && proximo ? (
        <Balao pose="happy" ouvir={[VIDEO]}>
          {VIDEO}
        </Balao>
      ) : null}
    </>
  )
}

/** Nada marcado. Até o Explorador, quem marca é a professora. */
function SemOficina({ agenda }: { agenda: LearnerCatalogView }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const titulo =
    faixa === 'faisca'
      ? 'A próxima oficina aparece aqui'
      : crianca
        ? 'Nenhuma oficina por enquanto'
        : 'Sua próxima oficina vai aparecer aqui'
  const frase =
    faixa === 'faisca'
      ? null
      : crianca
        ? 'Quando a professora Helena marcar um encontro para você, ele aparece aqui.'
        : 'Os encontros aparecem aqui quando houver uma vaga confirmada para você. Você pode ver os Recados ou pedir orientação à equipe.'
  // A agenda pode ter mais uma página, e a vaga estar nela.
  if (agenda.hasMore) return null
  return (
    <Recado
      daPagina
      className="kz-oficinas-vazio"
      figura={<img src={HELENA} alt="" />}
      titulo={titulo}
      ouvir={[`${titulo}.`, ...(frase ? [frase] : [])]}
      acoes={
        <Botao
          como={Link}
          papel="seguir"
          icone={crianca ? House : Mail}
          href={crianca ? '/' : '/recados'}
        >
          {crianca
            ? faixa === 'faisca'
              ? 'Ir para o Início'
              : 'Voltar para o Início'
            : 'Ver meus recados'}
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

const com = (teacher: string | null) => (teacher ? `com ${teacher}` : 'com a equipe')
/** ⚠️ `<a>`, e não `Link`: a sala libera câmera e microfone pelos cabeçalhos da rota dela. */
const abrir = (encontro: LearnerMeeting) => ({ como: 'a', href: encontro.href }) as const

/** O encontro de agora, com a Helena. "Entrar na sala" só existe com a sala aberta. */
function Encontro({ encontro }: { encontro: LearnerMeeting }) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const teste = useDeviceCheck()
  const faisca = faixa === 'faisca'
  const aberta = abriu(encontro)
  const foi = jaFoi(encontro)
  const quando =
    faisca && !aberta
      ? `${encontro.day}, ${com(encontro.teacher)}`
      : `${encontro.when}, ${com(encontro.teacher)}`
  const calendario = <Ladrilho icone={CalendarDays} cor="laranja" />
  const fala = aberta
    ? `${ESTADOS[encontro.state].nome}. Toque em Entrar na sala.`
    : foi
      ? 'Este encontro já aconteceu.'
      : 'Este é o seu próximo encontro.'
  return (
    <Cartao solto aria-labelledby="proxima-oficina" className="kz-proxima-oficina">
      <span className="kz-proxima-oficina__arte">
        <img src={HELENA} alt="" />
      </span>
      <div className="kz-proxima-oficina__texto">
        <EstadoDoEncontro encontro={encontro} proximo />
        <span className="kz-linha">
          <h2 id="proxima-oficina" className="kz-titulo m-0 [overflow-wrap:anywhere]">
            {encontro.title}
          </h2>
          {crianca ? <ZappyOuvirButton textos={[fala]} compacto /> : null}
        </span>
        {faisca ? (
          <p className="kz-linha kz-proxima-oficina__dia">
            {aberta || foi ? (
              calendario
            ) : (
              <a href={encontro.href} aria-label="Ver o encontro" title="Ver o encontro">
                {calendario}
              </a>
            )}
            {quando}
          </p>
        ) : (
          <p className="m-0">
            {quando}
            {encontro.duration && !crianca ? ` (${encontro.duration})` : ''}
          </p>
        )}
        <div className="kz-acoes">
          {aberta ? (
            <Botao {...abrir(encontro)} papel="seguir" icone={DoorOpen} grande>
              Entrar na sala
            </Botao>
          ) : foi ? (
            <Botao {...abrir(encontro)} papel="seguir" icone={Play}>
              Ver de novo
            </Botao>
          ) : !faisca ? (
            <Botao {...abrir(encontro)} papel="outro">
              Ver o encontro
            </Botao>
          ) : null}
          {faisca ? <ChamarAdulto grande={!aberta && !foi} /> : null}
        </div>
        {aberta && !crianca && teste && devicesPassed(teste) ? (
          <p className="kz-apoio kz-linha m-0">
            <CircleCheck className="size-5 flex-none" aria-hidden />
            Seu computador já passou no teste
          </p>
        ) : null}
      </div>
    </Cartao>
  )
}

const ESTADOS: Record<
  LearnerMeeting['state'],
  { nome: string; icone: LucideIcon; tipo: 'feito' | 'lembrete' | 'neutro' | 'parou' }
> = {
  live: { nome: 'Ao vivo agora', icone: Video, tipo: 'parou' },
  soon: { nome: 'A sala está abrindo', icone: Video, tipo: 'feito' },
  today: { nome: 'É hoje', icone: CalendarDays, tipo: 'lembrete' },
  upcoming: { nome: 'Marcado', icone: Check, tipo: 'lembrete' },
  ended: { nome: 'Já aconteceu', icone: Check, tipo: 'neutro' },
  cancelled: { nome: 'Cancelado', icone: X, tipo: 'neutro' },
  expired: { nome: 'Prazo encerrado', icone: Clock, tipo: 'neutro' },
}

/** O estado com cor, desenho e palavra. A data trocada ganha o seu próprio selo. */
function EstadoDoEncontro({
  encontro,
  proximo = false,
}: {
  encontro: LearnerMeeting
  proximo?: boolean
}) {
  const faixa = useFaixa()
  const { nome, icone, tipo } = ESTADOS[encontro.state]
  // A Faísca lê o dia ao lado do calendário: só a sala aberta ganha selo.
  if (faixa === 'faisca' && !abriu(encontro)) return null
  const mudou = encontro.rescheduled && ADIANTE.has(encontro.state)
  // A agenda só informa se o vídeo foi publicado. O encontro pode ter terminado sem gravação.
  const semVideo = encontro.state === 'ended' && !encontro.recordingPublished
  return (
    <span className={proximo ? 'kz-linha' : 'contents'}>
      {encontro.state === 'ended' && encontro.recordingPublished ? null : (
        <Selo className="kz-oficina-estado" tipo={tipo} icone={semVideo ? VideoOff : icone}>
          {semVideo ? 'Sem gravação publicada' : nome}
        </Selo>
      )}
      {mudou ? <Selo tipo="novo">Data nova</Selo> : null}
    </span>
  )
}

/** Explorador: um cartão por encontro, com o dia e o estado escritos. */
function CartaoDoEncontro({ encontro }: { encontro: LearnerMeeting }) {
  const { state } = encontro
  const foi = jaFoi(encontro)
  const fechado = state === 'cancelled' || state === 'expired'
  const estado =
    state === 'cancelled'
      ? 'cancelado'
      : state === 'expired'
        ? 'já fechou'
        : foi
          ? 'já foi'
          : 'marcado'
  return (
    <Cartao
      como="li"
      className="flex flex-col items-start gap-[calc(var(--fx-vao)*.4)] p-[calc(var(--fx-vao)*.65)]"
    >
      <Ladrilho
        icone={state === 'cancelled' ? X : foi ? Check : CalendarDays}
        cor={state === 'cancelled' ? 'cinza' : foi ? 'verde' : 'teal'}
      />
      <span className="kz-apoio">
        {encontro.day}, {estado}
      </span>
      <h3 className="kz-nome m-0 flex-1 [overflow-wrap:anywhere]">{encontro.title}</h3>
      {fechado ? null : (
        <Botao {...abrir(encontro)} papel="outro" icone={foi ? Play : undefined}>
          {foi && encontro.recordingPublished ? 'Ver de novo' : 'Ver o encontro'}
        </Botao>
      )}
    </Cartao>
  )
}

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Do Construtor em diante: as turmas, o que vem e o que já foi, um por linha. */
function EmLinhas({
  agenda,
  outros,
}: {
  agenda: LearnerCatalogView
  outros: readonly LearnerMeeting[]
}) {
  const adiante = outros.filter((item) => !jaFoi(item))
  const passados = outros.filter(jaFoi).reverse()
  return (
    <>
      {agenda.courses.length ? (
        <Parte id="oficinas-suas" titulo="Suas oficinas">
          <Lista className="kz-agenda-encontros">
            {agenda.courses.map((curso) => (
              <Linha
                key={curso.id}
                icone={Users}
                cor="teal"
                nome={curso.title}
                frase={[
                  curso.cohort,
                  quantos(curso.meetings, 'encontro', 'encontros'),
                  curso.done ? quantos(curso.done, 'já aconteceu', 'já aconteceram') : null,
                  com(curso.teacher),
                ]
                  .filter(Boolean)
                  .join(', ')}
                lado={
                  curso.recordings ? (
                    <span className="kz-apoio">
                      {quantos(curso.recordings, 'gravação', 'gravações')} para rever
                    </span>
                  ) : null
                }
              />
            ))}
          </Lista>
        </Parte>
      ) : null}
      {adiante.length ? (
        <Parte id="oficinas-proximos" titulo="Próximos encontros">
          <Lista className="kz-agenda-encontros">
            {adiante.map((item) => (
              <Linha
                key={item.id}
                icone={CalendarDays}
                cor={item.state === 'cancelled' ? 'cinza' : 'teal'}
                nome={item.title}
                frase={item.when}
                lado={
                  <>
                    <EstadoDoEncontro encontro={item} />
                    {item.state === 'cancelled' ? null : (
                      <Botao {...abrir(item)} papel="outro">
                        Ver o encontro
                      </Botao>
                    )}
                  </>
                }
              />
            ))}
          </Lista>
        </Parte>
      ) : null}
      {passados.length ? (
        <Parte id="oficinas-passados" titulo="Já aconteceram">
          <Lista className="kz-agenda-encontros">
            {passados.map((item) => (
              <Linha
                key={item.id}
                icone={Film}
                cor={item.recordingPublished && item.state === 'ended' ? 'roxo' : 'cinza'}
                nome={item.title}
                frase={
                  item.state === 'expired'
                    ? `${item.day}. O prazo terminou em ${item.until}.`
                    : !item.recordingPublished
                      ? `${item.day}. Dá para continuar até ${item.until}.`
                      : `${item.day}. ${item.deadline ?? `Dá para rever até ${item.until}`}.`
                }
                lado={
                  <>
                    <EstadoDoEncontro encontro={item} />
                    {item.state === 'expired' ? null : (
                      <Botao
                        {...abrir(item)}
                        papel="outro"
                        icone={item.recordingPublished ? Play : undefined}
                      >
                        {item.recordingPublished ? 'Ver de novo' : 'Continuar'}
                      </Botao>
                    )}
                  </>
                }
              />
            ))}
          </Lista>
        </Parte>
      ) : null}
      {agenda.explore.length ? (
        <Parte id="oficinas-conhecer" titulo="Conheça as oficinas">
          <Grade colunas={2}>
            {agenda.explore.map((oficina) => (
              <Cartao key={oficina.id} como="li" className="flex flex-col gap-2">
                <h3 className="kz-nome m-0">{oficina.title}</h3>
                <p className="m-0 whitespace-pre-wrap">{oficina.description}</p>
                <p className="kz-apoio m-0">Quer participar? Peça para um adulto da sua casa.</p>
              </Cartao>
            ))}
          </Grade>
        </Parte>
      ) : null}
    </>
  )
}
