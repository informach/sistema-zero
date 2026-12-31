import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { desde, Grade, Porta } from '@sistemazero/member-shell/components/kids'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { Award, Palette, Trophy, Users } from 'lucide-react'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { Adesivos, cursosDasTrilhas, PrimeiroAdesivo } from '@/components/kids/espaco/adesivos'
import {
  AcabouDeGanhar,
  ConquistasNaFaisca,
  PrimeiraConquista,
} from '@/components/kids/espaco/conquistas'
import { DiarioCurto } from '@/components/kids/espaco/diario'
import { FogoNaFaisca } from '@/components/kids/espaco/dias'
import { DoMeuJeitoNaFaisca } from '@/components/kids/espaco/do-meu-jeito'
import { MinhasFaixas } from '@/components/kids/espaco/faixas'
import { type NumerosDoPercurso, Percurso } from '@/components/kids/espaco/percurso'
import { PortaDoRanking, Portas } from '@/components/kids/espaco/portas'
import { QuemEuSou, QuemEuSouNaFaisca, SeloDaLiga } from '@/components/kids/espaco/quem-eu-sou'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { ToolArt } from '@/components/kids/tool-art'
import { bandName, completedTracks } from '@/lib/band-tracks'
import { lerConquistas } from '@/lib/conquistas'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { estrelasAcesas } from '@/lib/faisca-stars'
import { rankingShownFor } from '@/lib/gamification-label'
import { knownTier, tierInfo } from '@/lib/league-info'
import { meuFogo } from '@/lib/meu-fogo'
import { minhasFaixas } from '@/lib/minhas-faixas'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  getAvatarReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getRankingReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { BlocosDoPerfil, lerBlocosDoPerfil } from './blocos'
import { FraseDasCriacoes, FraseDosCertificados } from './frases'

export const dynamic = 'force-dynamic'

/** Só as leituras que mudam pela faixa esperam o contexto. */
async function dadosDaFaixa() {
  const plataforma = await getKidsPlatformContext()
  // Não disparar liga e trilhas de outra faixa quando a leitura do perfil expirar.
  if (plataforma.state === 'unavailable') return null
  const faixa = plataforma.presentationBand ?? 'construtor'
  const naFaisca = faixa === 'faisca'
  const comPercurso = desde(faixa, 'construtor')
  const leitura = naFaisca ? lerBlocosDoPerfil() : null
  const trilhas = naFaisca || comPercurso ? bandTracksReadonly().catch(() => null) : null
  return { faixa, naFaisca, comPercurso, leitura, trilhas }
}

/**
 * Meu espaço. Na Faísca tudo cabe nesta página; do Explorador em diante são seis portas, e no
 * Construtor entra o percurso. Só o perfil é indispensável: cada outra leitura que falha tira só a
 * parte dela. A pessoa muda aqui o próprio perfil, nunca a conta do adulto.
 */
export default async function MeuEspacoPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  // Estas leituras não dependem da faixa. Menu e página compartilham as mesmas
  // promessas por requisição, inclusive quando o endereço é aberto diretamente.
  const [perfil, gam, avatar, catalogo, dados] = await Promise.all([
    shell.auth.getMyProfileReadonly().catch(() => null),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    getAvatarReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
    dadosDaFaixa(),
  ])
  if (!perfil || perfil.status >= 500)
    return <PaginaNaoVeio pagina="Meu espaço" titulo="Seu espaço não abriu agora" />
  const meu = perfil.status === 200 ? perfil.body.profile : null
  // A sessão da conta (sem perfil) ou um perfil que sumiu volta para a entrada do aluno.
  if (!meu || meu.id !== session.id) redirect('/perfis')
  if (!dados) return <PaginaNaoVeio pagina="Meu espaço" titulo="Seu espaço não abriu agora" />
  const { faixa, naFaisca, comPercurso, leitura, trilhas } = dados

  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  const comDias = gamification !== null && parentShowsStreak(gamification)
  const medalhas = gamification?.badges ?? []
  const conquistas = gamification
    ? lerConquistas(medalhas, { comDias, comProximaFaixa: faixa !== 'realizador' })
    : null
  const comecando = conquistas !== null && conquistas.ganhas.length === 0
  const moedas = gamification?.coins
    ? gamification.coins.unlimited
      ? 'Sem limite de'
      : gamification.coins.balance.toLocaleString('pt-BR')
    : null

  const comRanking = rankingShownFor(gamification)
  const foraDoAcesso = gamification?.rankingNotInPlan === true
  const pessoa = {
    profileId: meu.id,
    nome: meu.name,
    foto: avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null,
    nomeDaFaixa: bandName(faixa, catalogo),
    voz:
      meu.voiceInputEnabled === true &&
      session.kids?.kind === 'student' &&
      !session.act &&
      isVoiceInputConfigured(),
  }
  const avisos = (
    <>
      {/* Ao voltar para a tela, os números e as conquistas vêm de novo. */}
      <FocusRefresh />
      <Suspense fallback={null}>
        <OwnContinuationNotice />
      </Suspense>
    </>
  )

  if (naFaisca) {
    // Uma só leitura. Nem o nome e o retrato nem as gavetas esperam pelo percurso.
    const cursos = Promise.resolve(trilhas).then(cursosDasTrilhas)
    const somenteLeitura = isReadonlyImpersonation(session)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <h1 className="sr-only">Meu espaço</h1>
        {avisos}
        <QuemEuSouNaFaisca
          {...pessoa}
          moedas={moedas}
          estrelas={cursos.then((lista) =>
            estrelasAcesas(
              lista.map(({ lessons }) => ({
                concluidas: lessons?.done ?? 0,
                total: lessons?.total ?? 0,
              })),
            ),
          )}
        />
        <Suspense fallback={<div aria-hidden className="min-h-48" />}>
          <AdesivosDaTrilha leitura={cursos} />
        </Suspense>
        {gamification ? <ConquistasNaFaisca medalhas={medalhas} comDias={comDias} /> : null}
        {trilhas ? (
          <Suspense fallback={null}>
            <FaixasDaTrilha leitura={trilhas} catalogo={catalogo} />
          </Suspense>
        ) : null}
        <nav aria-label="As partes do meu espaço">
          <Grade colunas={2}>
            <li>
              <Porta
                como={Link}
                href="/criar#acervo"
                prefetch={false}
                nome="Minhas criações"
                icone={Palette}
                arte={
                  <span className="kz-ladrilho">
                    <ToolArt tool="pinta" />
                  </span>
                }
                cor="roxo"
                comMao
              />
            </li>
            <li>
              <Porta
                como={Link}
                href="/certificados"
                prefetch={false}
                nome="Meus certificados"
                icone={Award}
                cor="azul"
                comMao
              />
            </li>
            {comRanking && !foraDoAcesso ? (
              <Suspense fallback={null}>
                <PortaDoRankingNaFaisca />
              </Suspense>
            ) : null}
          </Grade>
        </nav>
        {leitura ? (
          <Suspense fallback={null}>
            <BlocosDoPerfil faixa={faixa} leitura={leitura} gamification={gamification} />
          </Suspense>
        ) : null}
        {gamification && comDias ? (
          <FogoNaFaisca fogo={meuFogo(gamification.streak)} somenteLeitura={somenteLeitura} />
        ) : null}
        <DoMeuJeitoNaFaisca
          viewerId={session.id}
          paleta={paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value)}
        />
      </KidsBand>
    )
  }

  // Só o selo e a porta esperam a liga. A leitura é a mesma para ambos.
  const leituraLiga = comRanking && !foraDoAcesso ? lerLiga() : null
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Meu espaço"
        frase={`Seu personagem, suas criações e o que você ${comecando ? 'vai' : 'já'} ${comecando ? 'ganhar' : 'ganhou'}.`}
        fala={['Meu espaço', 'Aqui ficam o seu personagem, o seu quarto e tudo o que você já fez.']}
        numeros={comPercurso ? null : <NumerosDaPagina />}
      />
      {avisos}
      <QuemEuSou
        {...pessoa}
        faixa={faixa}
        comecando={comecando}
        seloDaLiga={
          leituraLiga ? (
            <Suspense fallback={null}>
              <SeloDoPerfil leitura={leituraLiga} />
            </Suspense>
          ) : null
        }
      />
      {comecando ? <PrimeiraConquista acao="Vamos!" /> : null}
      {comPercurso && gamification && !comecando && trilhas ? (
        <Suspense fallback={<div aria-hidden className="min-h-32" />}>
          <PercursoDaTrilha
            dias={
              comDias
                ? { atual: gamification.streak.current, recorde: gamification.streak.best }
                : null
            }
            xp={gamification.xp}
            moedas={moedas}
            leitura={trilhas}
          />
        </Suspense>
      ) : null}
      <Portas
        hrefDasCriacoes={faixa === 'explorador' ? '/criar/acervo' : '/criar#acervo'}
        criacoes={
          <Suspense fallback="Tudo o que você fez">
            <FraseDasCriacoes />
          </Suspense>
        }
        conquistas={
          conquistas ? { ganhas: conquistas.ganhas.length, total: conquistas.total } : null
        }
        certificados={
          <Suspense fallback="Dos cursos que você terminou">
            <FraseDosCertificados />
          </Suspense>
        }
        portaDoRanking={
          foraDoAcesso ? null : leituraLiga ? (
            <Suspense fallback={null}>
              <PortaDoPerfil
                leitura={leituraLiga}
                comPercurso={comPercurso}
                comecando={!gamification?.xp}
              />
            </Suspense>
          ) : (
            <PortaDoRanking frase="Desligada agora" />
          )
        }
        recorde={comDias && gamification ? gamification.streak.best : null}
      />
      <AcabouDeGanhar medalhas={medalhas} comDias={comDias} />
      {desde(faixa, 'inventor') ? <DiarioCurto viewerId={session.id} /> : null}
      {faixa === 'explorador' ? (
        <p className="kz-apoio m-0 flex items-center justify-center gap-2 text-center">
          <Users className="size-5 shrink-0" strokeWidth={2.6} aria-hidden />
          Sua família vê o que você faz aqui e quanto tempo você usa.
        </p>
      ) : null}
    </KidsBand>
  )
}

async function lerLiga() {
  return readScoreboard<LeagueMeView>(await getLeagueReadonly().catch(() => null))
}
type LeituraLiga = ReturnType<typeof lerLiga>

async function SeloDoPerfil({ leitura }: { leitura: LeituraLiga }) {
  const liga = await leitura
  if (liga.state !== 'ok' || !knownTier(liga.data.tier)) return null
  return <SeloDaLiga nome={`Liga ${tierInfo(liga.data.tier).labelPt}`} />
}

async function PortaDoPerfil({
  leitura,
  comPercurso,
  comecando,
}: {
  leitura: LeituraLiga
  comPercurso: boolean
  comecando: boolean
}) {
  const liga = await leitura
  if (liga.state === 'not-in-plan') return null
  if (liga.state === 'hidden-by-parent') return <PortaDoRanking frase="Desligada agora" />
  const naLiga = liga.state === 'ok' ? liga.data.myPosition : 0
  const semMes = fraseDaPosicao({ naLiga, noMes: 0, comecando })
  return (
    <PortaDoRanking
      frase={
        comPercurso && liga.state === 'ok' ? (
          <Suspense fallback={semMes}>
            <FraseDoMes naLiga={naLiga} comecando={comecando} />
          </Suspense>
        ) : (
          semMes
        )
      }
    />
  )
}

/** Na Faísca só a porta depende da liga. Se a família desligou o ranking nem há consulta. */
async function PortaDoRankingNaFaisca() {
  const liga = await lerLiga()
  if (liga.state === 'hidden-by-parent' || liga.state === 'not-in-plan') return null
  return (
    <li>
      <Porta
        como={Link}
        href="/ranking"
        prefetch={false}
        nome="Ranking e liga"
        icone={Trophy}
        cor="laranja"
        comMao
      />
    </li>
  )
}

/** A posição do mês completa só a frase, sem segurar as demais portas. */
async function FraseDoMes({ naLiga, comecando }: { naLiga: number; comecando: boolean }) {
  const mes = readScoreboard<RankingLeaderboardView>(
    await getRankingReadonly({ limit: 1 }).catch(() => null),
  )
  return fraseDaPosicao({
    naLiga,
    noMes: mes.state === 'ok' ? (mes.data.me?.position ?? 0) : 0,
    comecando,
  })
}

function fraseDaPosicao({
  naLiga,
  noMes,
  comecando,
}: {
  naLiga: number
  noMes: number
  comecando: boolean
}): string {
  if (naLiga > 0 && noMes > 0) return `${naLiga}º na liga, ${noMes}º no mês`
  if (naLiga > 0) return `${naLiga}º lugar`
  if (noMes > 0) return `${noMes}º no mês`
  return comecando ? 'Começa na primeira aula' : 'Veja a sua semana'
}

type LeituraDasTrilhas = ReturnType<typeof bandTracksReadonly>

async function AdesivosDaTrilha({
  leitura,
}: {
  leitura: Promise<ReturnType<typeof cursosDasTrilhas>>
}) {
  const cursos = await leitura
  return (
    <>
      {cursos.length && !cursos.some((curso) => curso.done) ? <PrimeiroAdesivo /> : null}
      <Adesivos cursos={cursos} />
    </>
  )
}

async function FaixasDaTrilha({
  leitura,
  catalogo,
}: {
  leitura: LeituraDasTrilhas
  catalogo: Parameters<typeof minhasFaixas>[1]
}) {
  const trilhas = await leitura
  return trilhas ? <MinhasFaixas faixas={minhasFaixas(trilhas, catalogo)} /> : null
}

async function PercursoDaTrilha({
  leitura,
  ...props
}: Omit<NumerosDoPercurso, 'trilhas'> & { leitura: LeituraDasTrilhas }) {
  const trilhas = await leitura
  return (
    <Percurso
      {...props}
      trilhas={trilhas ? completedTracks(trilhas).map(({ name }) => name) : null}
    />
  )
}
