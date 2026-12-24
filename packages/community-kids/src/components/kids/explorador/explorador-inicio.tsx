import type { LiveTodayView } from '@sistemazero/member-shell/lib/live/journey'
import { liveHour } from '@sistemazero/member-shell/lib/live/schedule'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import {
  BookOpen,
  Camera,
  Check,
  DoorOpen,
  Flame,
  Heart,
  Pencil,
  Play,
  Pointer,
  Shapes,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import { knownTier, tierInfo } from '@/lib/league-info'
import { missionLabel } from '@/lib/mission-label'
import type { LeagueMeView, MissionView, MyCourseView } from '@/lib/types'
import { brilho, casas, cenaComposta } from '../faisca/cena-art'
import { corDa, FaiscaBotao, ZappyFala } from '../faisca/faisca-parts'
import { FAISCA_FAMILY_WATCH_TEXT } from '../family-watch-notice'
import { FAISCA_FERRAMENTA } from '../home/faisca-home'
import { HomeRetry } from '../home/home-retry'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import type { ExploradorHomeNumeros } from './explorador-home'
import type { ParteDaAula } from './explorador-parts'
import { JaMontouBlocos } from './ja-montou-blocos'
import {
  ExploradorHeroi,
  ExploradorSecao,
  ExploradorTopo,
  Ladrilho,
  LinkComSeta,
  OuvirRedondo,
} from './pagina'

/**
 * O Início do Explorador (proposta de 24/12/2026, pranchas Main, InicioPrimeira, InicioPronto e
 * InicioAoVivo). Uma coluna: a retomada inteira numa olhada, com UM botão amarelo; "Seu dia" em
 * três cartões; as criações; uma novidade; e o aviso da família. Os números aparecem uma vez, no
 * alto. Com as missões de hoje feitas, a página não empurra mais tarefa. O pedaço que não veio
 * avisa no lugar dele, e o resto funciona.
 */
export interface ExploradorInicioProps {
  greetName: string | null
  model: ReturnType<typeof homeModel>
  creations: readonly HomeCreation[]
  /** Alguma galeria não respondeu: sem nenhuma criação, a parte avisa no lugar de sumir. */
  criacoesFalharam: boolean
  live: LiveTodayView | null
  pintaAvailable: boolean
  partes: readonly ParteDaAula[]
  numeros: ExploradorHomeNumeros | null
  missoes: readonly MissionView[]
  liga: LeagueMeView | null
  rankingShown: boolean
  viewerId: string | null
  priorBlocks: boolean | undefined
  novidade: MyCourseView | null
  avisoFamilia: boolean
}

const feita = (missao: MissionView) => missao.completed || missao.progress >= missao.target

export function ExploradorInicio({
  greetName,
  model,
  creations,
  criacoesFalharam,
  live,
  pintaAvailable,
  partes,
  numeros,
  missoes,
  liga,
  rankingShown,
  viewerId,
  priorBlocks,
  novidade,
  avisoFamilia,
}: ExploradorInicioProps) {
  const { state, primary } = model
  const primeiraVez = state === 'start' || !primary
  const doDia = missoes.slice(0, 3)
  const tudoFeito = !primeiraVez && doDia.length > 0 && doDia.every(feita)
  const saudacao = saudacaoDoInicio('Oi', greetName)
  // Só o destaque depende dos cursos e das atividades; as criações avisam no lugar delas.
  const faltouOQueFazer = model.hasReadFailure && !criacoesFalharam
  return (
    <div className="flex flex-col gap-8">
      <ExploradorTopo
        titulo={saudacao.titulo}
        saudacao={saudacao.catalogo}
        fala={[
          saudacao.texto,
          primeiraVez
            ? 'Escolha por onde começar.'
            : tudoFeito
              ? 'Você fez tudo de hoje!'
              : 'Vamos continuar de onde você parou?',
        ]}
        direita={!primeiraVez && numeros ? <NumerosDoAlto numeros={numeros} /> : null}
        direitaSoNoLargo
      />
      {live ? <EncontroDeHoje live={live} /> : null}
      {faltouOQueFazer ? (
        <div
          role="status"
          className="fx-carta flex flex-wrap items-center gap-5 p-5"
          data-inicio-faltou
        >
          <KidsMascot expression="thinking" className="size-20 shrink-0" />
          <p className="m-0 min-w-0 flex-[1_1_14rem] font-black text-xl">
            Uma parte não veio agora. O que você fez continua guardado.
          </p>
          <HomeRetry className="fx-botao fx-botao--ex" />
        </div>
      ) : null}
      {primeiraVez ? (
        <PrimeiraVez
          primary={primary}
          pintaAvailable={pintaAvailable}
          viewerId={viewerId}
          priorBlocks={priorBlocks}
        />
      ) : tudoFeito ? (
        <TudoFeito quantas={doDia.length} />
      ) : (
        <Retomada primary={primary} partes={partes} resume={state === 'resume'} />
      )}
      {primeiraVez ? null : (
        <SeuDiaEmCartoes
          numeros={numeros}
          missoes={doDia}
          liga={rankingShown && liga && knownTier(liga.tier) ? liga : null}
        />
      )}
      <MinhasCriacoes creations={creations} falhou={criacoesFalharam} />
      {novidade && !primeiraVez && !tudoFeito ? <Novidade course={novidade} /> : null}
      {avisoFamilia ? <AvisoDaFamilia /> : null}
    </div>
  )
}

/** Os três números, uma vez na página: dias seguidos, moedas e XP. Levam ao Meu espaço. */
function NumerosDoAlto({ numeros }: { numeros: ExploradorHomeNumeros }) {
  const { dias, moedas, xp, mostrarDias } = numeros
  const pilula =
    'flex min-h-13 items-center gap-2 rounded-full bg-white px-4 font-black text-xl shadow-[0_0_0_2px_var(--sz-line)]'
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0" aria-label="Seus números">
      {mostrarDias ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${dias} ${dias === 1 ? 'dia seguido' : 'dias seguidos'}`}
            className={cn(pilula, 'text-[#a33408]')}
          >
            <Flame className="size-6" fill="currentColor" strokeWidth={1.5} aria-hidden />
            {dias}
          </Link>
        </li>
      ) : null}
      {moedas !== null ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${moedas} moedas Zappy`}
            className={pilula}
          >
            <img src="/zappy/coin.webp" alt="" className="size-7" width={28} height={28} />
            {moedas}
          </Link>
        </li>
      ) : null}
      <li>
        <Link
          href="/perfil"
          prefetch={false}
          aria-label={`${xp} pontos de XP`}
          className={cn(pilula, 'text-(--sz-action-step)')}
        >
          <Zap className="size-6" strokeWidth={2.6} aria-hidden />
          {xp}
        </Link>
      </li>
    </ul>
  )
}

/** O encontro ao vivo só aparece no dia dele, acima de tudo. */
function EncontroDeHoje({ live }: { live: LiveTodayView }) {
  const inicio = live.session.occurrenceStartsAt ?? live.session.startsAt
  const hora = liveHour(new Date(inicio), live.cohort.timeZone)
  const aberta = live.state === 'live' || live.state === 'soon'
  const quando = live.state === 'live' ? 'Já começou' : `Hoje, às ${hora}`
  return (
    <section
      aria-labelledby="explorador-encontro"
      className="fx-hero flex flex-wrap items-center gap-5 p-5 md:px-7"
      style={corDa('rosa')}
    >
      <span
        aria-hidden
        className="fx-peca size-16 shrink-0 rounded-[1.25rem]"
        style={{ color: 'var(--fx-cor)' }}
      >
        <Camera className="size-8" strokeWidth={2.4} />
      </span>
      <div className="min-w-0 flex-[1_1_14rem]">
        <p className="m-0 font-black text-lg">{quando}</p>
        <h2 id="explorador-encontro" className="sz-display m-0 text-3xl">
          Sua oficina ao vivo
        </h2>
        <p className="m-0 font-extrabold">{live.session.title}</p>
      </div>
      <OuvirRedondo textos={['Sua oficina ao vivo.', `${quando}.`]} />
      {/* `<a>` e não `<Link>`: a sala libera câmera e microfone pelos cabeçalhos da própria rota. */}
      <a
        href={`/oficinas/aulas/${live.session.id}`}
        className="fx-botao fx-botao--ex fx-botao--branco max-sm:w-full"
      >
        <DoorOpen className="size-6" aria-hidden />
        {aberta ? 'Entrar na sala' : 'Ver o encontro'}
      </a>
    </section>
  )
}

function arteDaRetomada(primary: HomeAction): string {
  return (
    primary.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(820, 1060, 470) + brilho(1000, 410),
      pecas: [
        { id: 'estrela', x: 1000, y: 410, escala: 1.3 },
        { id: 'gato', x: 330, y: 440, escala: 1.9 },
      ],
    })
  )
}

function seloDaRetomada(primary: HomeAction): { icone: typeof BookOpen; texto: string } {
  if (primary.kind === 'course') {
    const p = primary.progress
    return {
      icone: BookOpen,
      texto: p
        ? `Curso · aula ${Math.min(p.completedLessons + 1, p.totalLessons)} de ${p.totalLessons}`
        : 'Curso',
    }
  }
  if (primary.kind === 'creation') return { icone: Sparkles, texto: 'Sua criação' }
  if (primary.kind === 'activity') return { icone: Shapes, texto: 'Atividade' }
  return { icone: BookOpen, texto: 'Para você' }
}

function Retomada({
  primary,
  partes,
  resume,
}: {
  primary: HomeAction
  partes: readonly ParteDaAula[]
  resume: boolean
}) {
  const fala = resume ? 'Você parou bem aqui!' : 'Vamos começar?'
  // O nome da criação é da criança: o Ouvir não lê.
  const nome = primary.kind === 'creation' ? 'Sua criação está esperando você.' : primary.title
  return (
    <ExploradorHeroi
      id="explorador-retomar"
      parte="inicio"
      selo={seloDaRetomada(primary)}
      titulo={primary.title}
      sub={partes.length ? null : primary.description}
      arte={arteDaRetomada(primary)}
      fala={fala}
      ouvir={[fala, nome, ...partes.filter((p) => p.estado === 'agora').map((p) => p.titulo)]}
      acoes={
        <FaiscaBotao
          href={primary.href}
          amarelo
          grande
          className="fx-botao--ex max-sm:w-full"
          icone={<Play className="size-7" fill="currentColor" aria-hidden />}
        >
          {resume ? 'Continuar' : 'Começar'}
        </FaiscaBotao>
      }
    >
      <PartesNumeradas partes={partes} />
    </ExploradorHeroi>
  )
}

/** As partes da aula sobre a cor: feitas em amarelo, a de agora com o anel e as de depois. */
export function PartesNumeradas({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  return (
    <ol
      aria-label="Partes da aula"
      className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-3 p-0"
    >
      {partes.map((parte, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={index}
          aria-current={parte.estado === 'agora' ? 'step' : undefined}
          className="flex min-w-0 flex-col items-center gap-2 text-center font-extrabold leading-tight"
        >
          <span
            aria-hidden
            className={cn(
              'sz-display grid size-11 place-items-center rounded-full text-xl',
              parte.estado === 'feito' && 'bg-(--sz-yellow) text-(--sz-ink)',
              parte.estado === 'agora' &&
                'bg-white text-(--sz-ink) shadow-[0_0_0_4px_var(--sz-yellow)]',
              parte.estado === 'depois' && 'bg-black/25 text-white',
            )}
          >
            {parte.estado === 'feito' ? <Check className="size-6" strokeWidth={4} /> : index + 1}
          </span>
          <span className="line-clamp-2 max-w-full">{parte.titulo}</span>
          <span className="sr-only">
            {parte.estado === 'feito' ? 'feita' : parte.estado === 'agora' ? 'agora' : 'depois'}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** O dia fechou: criar do jeito dela ou parar. Parar também é uma boa escolha. */
function TudoFeito({ quantas }: { quantas: number }) {
  const sub = 'Agora você escolhe: criar do seu jeito ou parar por aqui.'
  return (
    <ExploradorHeroi
      id="explorador-tudo-feito"
      parte="aprender"
      selo={{ icone: Check, texto: `Missões de hoje: ${quantas} de ${quantas}` }}
      titulo="Você fez tudo de hoje!"
      sub={sub}
      arte="/ilustra/explorador/h-festa.svg"
      fala="O fogo está aceso!"
      pose="celebrating"
      ouvir={['Você fez tudo de hoje!', sub]}
      acoes={
        <FaiscaBotao
          href="/criar"
          amarelo
          grande
          className="fx-botao--ex max-sm:w-full"
          icone={<Sparkles className="size-7" aria-hidden />}
        >
          Criar do meu jeito
        </FaiscaBotao>
      }
    />
  )
}

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const
const DIAS_NOME = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'] as const

/** "Seu dia": o fogo, as missões e a liga, um cartão para cada. O que falta some sem buraco. */
function SeuDiaEmCartoes({
  numeros,
  missoes,
  liga,
}: {
  numeros: ExploradorHomeNumeros | null
  missoes: readonly MissionView[]
  liga: LeagueMeView | null
}) {
  const dias = numeros?.mostrarDias ? numeros : null
  const quantos = Number(Boolean(dias)) + Number(missoes.length > 0) + Number(Boolean(liga))
  if (!quantos) return null
  const acendeu = dias?.semana?.[dias.hoje] === true
  const fraseDoFogo = acendeu
    ? 'O fogo de hoje já acendeu.'
    : 'Faça uma parte e acenda o fogo de hoje.'
  return (
    <ExploradorSecao
      id="explorador-seu-dia"
      titulo="Seu dia"
      aoLado={
        <OuvirRedondo
          rotulo="Ouvir Seu dia"
          textos={[
            ...(dias ? [fraseDoFogo] : []),
            ...missoes.map(
              (missao) => `${missionLabel(missao)}: ${feita(missao) ? 'feita' : 'falta fazer'}.`,
            ),
            ...(liga ? [`Você está em ${liga.myPosition}º lugar na liga.`] : []),
          ]}
        />
      }
    >
      <div
        className={cn(
          'grid gap-5',
          quantos === 3
            ? 'md:grid-cols-2 md:max-xl:[&>:last-child]:col-span-2 xl:grid-cols-3'
            : quantos === 2 && 'md:grid-cols-2',
        )}
      >
        {dias ? (
          <CartaoDoDia
            icone={Flame}
            cor="ajuda"
            titulo={dias.dias === 1 ? '1 dia seguido' : `${dias.dias} dias seguidos`}
          >
            {dias.semana?.length === 7 ? (
              <ol
                aria-label="Dias da semana"
                className="m-0 grid list-none grid-cols-7 gap-1.5 p-0"
              >
                {DIAS.map((letra, index) => {
                  const aceso = dias.semana?.[index] === true
                  const hoje = index === dias.hoje
                  return (
                    <li
                      // biome-ignore lint/suspicious/noArrayIndexKey: os sete dias fixos da semana
                      key={index}
                      aria-label={`${DIAS_NOME[index]}: ${aceso ? 'feito' : 'ainda não'}`}
                      className="flex flex-col items-center gap-1.5 font-black text-(--sz-ink-muted)"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'grid aspect-square w-full max-w-10 place-items-center rounded-full',
                          aceso
                            ? 'bg-(--sz-yellow) text-[#8a3a00]'
                            : hoje
                              ? 'bg-white text-[#8a3a00] shadow-[inset_0_0_0_3px_var(--sz-yellow)]'
                              : 'bg-(--sz-ground-alt)',
                        )}
                      >
                        {aceso ? (
                          <Flame className="size-5" fill="currentColor" strokeWidth={1.5} />
                        ) : hoje ? (
                          <span className="text-xs">hoje</span>
                        ) : null}
                      </span>
                      <span aria-hidden>{letra}</span>
                    </li>
                  )
                })}
              </ol>
            ) : null}
            <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">{fraseDoFogo}</p>
          </CartaoDoDia>
        ) : null}
        {missoes.length ? (
          <CartaoDoDia icone={Target} cor="inicio" titulo="Missões de hoje">
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {missoes.map((missao) => (
                <li key={missao.slug} className="flex min-h-11 items-center gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full',
                      feita(missao)
                        ? 'bg-[#0b7a54] text-white'
                        : 'bg-white shadow-[inset_0_0_0_3px_var(--sz-card-step)]',
                    )}
                  >
                    {feita(missao) ? <Check className="size-5" strokeWidth={3.6} /> : null}
                  </span>
                  <span className="min-w-0 flex-1 font-extrabold text-lg leading-tight">
                    {missionLabel(missao)}
                    {!feita(missao) && missao.target > 1 ? (
                      <span className="block text-(--sz-ink-muted) text-base">
                        {missao.progress} de {missao.target}
                      </span>
                    ) : null}
                  </span>
                  {feita(missao) ? (
                    <b className="text-[#005639]">Feita</b>
                  ) : missao.rewardCoins > 0 ? (
                    <span
                      role="img"
                      aria-label={`vale ${missao.rewardCoins} moedas`}
                      className="flex items-center gap-1.5 font-black"
                    >
                      <img src="/zappy/coin.webp" alt="" className="size-6" />
                      {missao.rewardCoins}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </CartaoDoDia>
        ) : null}
        {liga ? (
          <CartaoDoDia
            icone={Trophy}
            cor={tierInfo(liga.tier).color as `#${string}`}
            titulo={`Liga ${tierInfo(liga.tier).labelPt}`}
          >
            <p className="m-0 flex items-center gap-4 font-extrabold text-lg leading-tight">
              <span aria-hidden className="sz-display text-5xl text-[#8a4b16]">
                {liga.myPosition}º
              </span>
              Você está em {liga.myPosition}º lugar.
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-x-3">
              <span className="font-bold text-(--sz-ink-muted)">Termina no domingo</span>
              <LinkComSeta href="/ranking#liga" rotulo="Ver a liga" className="ml-auto" />
            </div>
          </CartaoDoDia>
        ) : null}
      </div>
    </ExploradorSecao>
  )
}

function CartaoDoDia({
  icone,
  cor,
  titulo,
  children,
}: {
  icone: typeof Flame
  cor: Parameters<typeof Ladrilho>[0]['cor']
  titulo: string
  children: ReactNode
}) {
  return (
    <section className="fx-carta flex min-w-0 flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <Ladrilho icone={icone} cor={cor} />
        <h3 className="sz-display m-0 text-2xl">{titulo}</h3>
      </div>
      {children}
    </section>
  )
}

const TIPO_DA_CRIACAO: Readonly<Partial<Record<NonNullable<HomeCreation['tool']>, string>>> = {
  pinta: 'Desenho',
  molda: 'Modelo',
  pensa: 'Ideia',
}

/** O cartão de uma criação: a imagem, o selo do que ela é e o nome. */
export function CriacaoDoExplorador({ creation }: { creation: HomeCreation }) {
  const ferramenta = creation.tool ? FAISCA_FERRAMENTA[creation.tool] : null
  const parte = ferramenta?.parte ?? 'criar'
  const Icone = ferramenta?.Icone ?? Shapes
  const tipo = (creation.tool && TIPO_DA_CRIACAO[creation.tool]) ?? 'Jogo'
  return (
    <Link
      href={creation.href}
      prefetch={false}
      className="fx-carta flex h-full items-center p-2.5 transition-transform sm:flex-col sm:items-stretch hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      <span className="relative block aspect-[4/3] overflow-hidden max-sm:w-28 max-sm:shrink-0 rounded-[1.25rem] bg-(--sz-ground-alt)">
        {creation.coverImageUrl ? (
          <img src={creation.coverImageUrl} alt="" className="size-full bg-white object-contain" />
        ) : (
          <span className="grid size-full place-items-center">
            <ToolArt tool={creation.tool ?? 'estudio-completo'} className="size-16 sm:size-24" />
          </span>
        )}
        <span
          className="absolute top-2.5 left-2.5 hidden sm:inline-flex min-h-8 items-center gap-1.5 rounded-full bg-(--fx-cor) px-3 font-black text-sm text-white shadow-[0_0_0_2px_#fff]"
          style={corDa(parte)}
        >
          <Icone className="size-4" strokeWidth={2.6} aria-hidden />
          {tipo}
        </span>
      </span>
      <span className="min-w-0 max-sm:flex-1 max-sm:px-3.5 sm:px-2 sm:pt-4 sm:pb-2.5">
        <span className="sz-display block text-[1.375rem] leading-tight [overflow-wrap:anywhere]">
          {creation.title}
        </span>
        <span className="mt-0.5 block font-bold text-(--sz-ink-muted) sm:hidden">{tipo}</span>
      </span>
    </Link>
  )
}

function MinhasCriacoes({
  creations,
  falhou,
}: {
  creations: readonly HomeCreation[]
  falhou: boolean
}) {
  if (!creations.length && !falhou) return null
  return (
    <ExploradorSecao
      id="explorador-criacoes"
      titulo="Minhas criações"
      verMais={creations.length ? { href: '/criar', rotulo: 'Ver todas' } : null}
    >
      {creations.length ? (
        <ul className="m-0 grid list-none gap-3.5 p-0 sm:grid-cols-2 sm:gap-5 md:grid-cols-3">
          {creations.slice(0, 3).map((creation) => (
            <li key={`${creation.href}|${creation.title}`} className="sm:max-md:nth-3:hidden">
              <CriacaoDoExplorador creation={creation} />
            </li>
          ))}
        </ul>
      ) : (
        <div role="status" className="fx-carta flex flex-wrap items-center gap-5 p-5 md:px-6">
          <KidsMascot expression="thinking" className="size-24 shrink-0" />
          <div className="min-w-0 flex-[1_1_14rem]">
            <h3 className="sz-display m-0 text-2xl">Suas criações não vieram agora.</h3>
            <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">Elas continuam guardadas.</p>
          </div>
          <OuvirRedondo textos={['Suas criações não vieram agora.', 'Elas continuam guardadas.']} />
          <HomeRetry className="fx-botao fx-botao--ex" />
        </div>
      )}
    </ExploradorSecao>
  )
}

/** O curso mais novo da faixa (um só; a lista inteira fica nas trilhas). */
function Novidade({ course }: { course: MyCourseView }) {
  return (
    <section
      aria-labelledby="explorador-novidade"
      className="fx-carta flex flex-wrap items-center gap-5 p-4"
    >
      {course.coverImageUrl ? (
        <img
          src={course.coverImageUrl}
          alt=""
          className="aspect-video w-full rounded-2xl object-cover sm:w-56"
        />
      ) : (
        <Ladrilho icone={Sparkles} cor="aprender" className="size-20" />
      )}
      <div className="min-w-0 flex-[1_1_14rem]">
        <p className="m-0 font-black text-(--sz-action-step) text-lg">Novidade</p>
        <h2 id="explorador-novidade" className="sz-display m-0 text-3xl leading-tight">
          {course.title}
        </h2>
        {course.subtitle ? (
          <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">{course.subtitle}</p>
        ) : null}
      </div>
      <OuvirRedondo textos={['Novidade!', course.title, course.subtitle ?? '']} />
      <FaiscaBotao
        href={`/cursos/${encodeURIComponent(course.courseSlug)}`}
        branco
        className="fx-botao--ex text-(--sz-ink)! max-sm:w-full"
        icone={<Pointer className="size-6" strokeWidth={2.4} aria-hidden />}
      >
        Ver o curso
      </FaiscaBotao>
    </section>
  )
}

function AvisoDaFamilia() {
  return (
    <section
      aria-labelledby="familia-acompanha"
      className="flex items-center gap-4 rounded-3xl bg-[#dcf0e4] px-5 py-4 text-[#00442d]"
    >
      <Ladrilho icone={Heart} cor="aprender" />
      <div className="min-w-0 flex-1">
        <h2 id="familia-acompanha" className="sr-only">
          Seus responsáveis acompanham
        </h2>
        <p className="m-0 font-extrabold text-lg leading-snug">{FAISCA_FAMILY_WATCH_TEXT}</p>
      </div>
      <OuvirRedondo textos={[FAISCA_FAMILY_WATCH_TEXT]} rotulo="Ouvir o aviso da família" />
    </section>
  )
}

/** A primeira vez: o Zappy se apresenta e há duas portas com figura. */
function PrimeiraVez({
  primary,
  pintaAvailable,
  viewerId,
  priorBlocks,
}: {
  primary: HomeAction | null
  pintaAvailable: boolean
  viewerId: string | null
  priorBlocks: boolean | undefined
}) {
  // A primeira porta é a etapa sugerida da trilha; uma ferramenta sugerida (sem trilha) já é a
  // segunda porta, então a primeira leva ao Aprender.
  const trilha = primary && ['course', 'activity', 'track'].includes(primary.kind) ? primary : null
  return (
    <>
      <ZappyFala
        texto="Eu sou o Zappy! Aqui a gente faz jogos. Escolha por onde começar!"
        pose="happy"
        className="max-w-[52rem]"
      />
      <ExploradorSecao id="explorador-comecar" titulo="Por onde você quer começar?">
        <nav aria-label="Escolha como começar" className="grid gap-6 md:grid-cols-2">
          <Porta
            href={trilha?.href ?? '/trilhas'}
            parte="inicio"
            arte={trilha?.coverImageUrl ?? '/ilustra/explorador/h-robo.svg'}
            titulo={trilha?.title ?? 'Meu primeiro jogo'}
            frase={trilha?.description ?? 'Escolha uma trilha e faça o primeiro jogo.'}
          />
          <Porta
            href={pintaAvailable ? '/pinta' : '/criar'}
            parte="criar"
            arte="/ilustra/explorador/d-monstro.svg"
            titulo={pintaAvailable ? 'Desenhar um personagem' : 'Criar do meu jeito'}
            frase={
              pintaAvailable ? 'Ele pode entrar no seu jogo.' : 'Escolha uma ferramenta e comece.'
            }
          />
        </nav>
      </ExploradorSecao>
      {viewerId ? <JaMontouBlocos viewerId={viewerId} resposta={priorBlocks} /> : null}
    </>
  )
}

function Porta({
  href,
  parte,
  arte,
  titulo,
  frase,
}: {
  href: string
  parte: 'inicio' | 'criar'
  arte: string
  titulo: string
  frase: string
}) {
  const Icone = parte === 'criar' ? Pencil : Pointer
  return (
    <Link href={href} prefetch={false} className="fx-bloco" style={corDa(parte)}>
      <img
        src={arte}
        alt=""
        className="block h-52 w-full bg-white object-cover object-[50%_85%] lg:h-72"
      />
      <span className="flex flex-1 items-center gap-4 px-6 pt-5 pb-6">
        <span className="min-w-0 flex-1">
          <span className="sz-display block text-3xl leading-tight">{titulo}</span>
          <span className="mt-1 block font-extrabold text-lg leading-snug">{frase}</span>
        </span>
        <span
          aria-hidden
          className="fx-peca size-14 shrink-0 rounded-2xl"
          style={{ color: 'var(--fx-cor)' }}
        >
          <Icone className="size-7" strokeWidth={2.5} />
        </span>
      </span>
    </Link>
  )
}
