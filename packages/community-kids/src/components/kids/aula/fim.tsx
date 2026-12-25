'use client'

import {
  Botao,
  desde,
  Estrelas,
  Feitos,
  Figura,
  type Ganho,
  Ganhos,
  Nota,
  Progresso,
  TelaCheia,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { badgeInfo, isStreakBadge } from '@sistemazero/member-shell/lib/badge-info'
import {
  type LeaguePosition,
  LeaguePositionReplySchema,
} from '@sistemazero/member-shell/lib/league-position'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { TROPHY_BADGE_SLUGS } from '@sistemazero/member-shell/lib/room-catalog'
import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Coins,
  Flame,
  Gift,
  Image as ImageIcon,
  Medal,
  Microscope,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useId, useState } from 'react'
import { apiGet } from '@/lib/api'
import { tierInfo } from '@/lib/league-info'
import type { GamificationDelta } from '@/lib/types'
import { useFaixa } from '../moldura/faixa'
import { type DepoisDaAula, useFestasDepoisDaAula } from '../moldura/festas-depois-da-aula'
import { FALA_VER_MEU_JOGO, VerMeuJogo } from '../ver-meu-jogo'

/** Quantos deram certo, de quantos. */
interface Conta {
  readonly certos: number
  readonly total: number
}

const dias = (total: number) => (total === 1 ? '1 dia' : `${total} dias`)

/**
 * O fim da aula, o mesmo nas sete faixas: o Zappy comemora, o que entrou e o próximo lugar. A Faísca
 * vê três estrelas e o que fez; do Explorador ao Inventor entram o placar e a pergunta do fim
 * (`conte`); do Arquiteto em diante o resumo vai para um cartão, com o que foi feito.
 */
export function FimDaAula({
  aula,
  curso,
  ganhos,
  mostrarDias,
  mostrarLiga,
  previsoes,
  casos,
  investigacao,
  feitos,
  conte,
  jogo,
  faltaPublicar,
  progresso,
  proximaHref,
  depois,
  onFechar,
}: {
  aula: string
  curso: { readonly href: string; readonly titulo: string }
  ganhos: GamificationDelta | null
  /** A família pode esconder a sequência de dias. */
  mostrarDias: boolean
  /** O ranking está à mostra: o Arquiteto vê a posição na liga. */
  mostrarLiga: boolean
  previsoes: Conta | null
  casos: Conta | null
  /** Os testes e as hipóteses confirmadas desta aula, do diário do Inventor. */
  investigacao: Conta | null
  /** Os objetivos cumpridos na última verificação. */
  feitos: readonly string[]
  conte: ReactNode
  jogo: LessonGame | null
  /** O curso pede o projeto no Mural, e isso ainda falta. */
  faltaPublicar: boolean
  /** Quanto do curso está feito, de 0 a 100. */
  progresso: number
  proximaHref: string | null
  depois: DepoisDaAula | null
  onFechar: () => void
}) {
  const faixa = useFaixa() ?? 'construtor'
  const faisca = faixa === 'faisca'
  const jovem = desde(faixa, 'arquiteto')
  const adulta = desde(faixa, 'visionario')
  const investigou = faixa === 'inventor' && Boolean(investigacao?.total)
  const { seguir, festas } = useFestasDepoisDaAula(depois, onFechar)
  const id = useId()
  const liga = useLiga(faixa === 'arquiteto' && mostrarLiga)
  const titulo = faisca
    ? 'Você conseguiu!'
    : investigou
      ? 'Investigação concluída!'
      : 'Aula concluída!'

  const xp = ganhos?.xpAwarded ?? 0
  const moedas = ganhos?.coinsAwarded ?? 0
  const sequencia = ganhos?.streak.current ?? 0
  const placar: Ganho[] = []
  if (!faisca) {
    if (xp > 0) placar.push({ icone: Zap, cor: 'azul', texto: `+${xp} XP`, detalhe: 'nesta aula' })
    if (moedas > 0 && faixa !== 'arquiteto')
      placar.push({ icone: Coins, cor: 'amarelo', texto: `+${moedas}`, detalhe: 'moedas' })
    if (faixa === 'explorador' && previsoes?.total)
      placar.push({
        icone: Target,
        cor: 'verde',
        texto: `${previsoes.certos} de ${previsoes.total}`,
        detalhe: previsoes.total === 1 ? 'previsão certa' : 'previsões certas',
      })
    if ((faixa === 'construtor' || faixa === 'inventor') && casos?.total)
      placar.push({
        icone: ClipboardCheck,
        cor: 'verde',
        texto: `${casos.certos} de ${casos.total}`,
        detalhe: 'casos testados',
      })
    if (investigou && investigacao)
      placar.push(
        {
          icone: Microscope,
          cor: 'roxo',
          texto: String(investigacao.total),
          detalhe: investigacao.total === 1 ? 'teste feito' : 'testes feitos',
        },
        {
          icone: Target,
          cor: 'teal',
          texto: `${investigacao.certos} de ${investigacao.total}`,
          detalhe: 'hipóteses confirmadas',
        },
      )
    if (desde(faixa, 'construtor') && mostrarDias && sequencia > 0)
      placar.push({
        icone: Flame,
        cor: 'laranja',
        texto: dias(sequencia),
        detalhe: sequencia === 1 ? 'de sequência' : 'seguidos',
      })
    if (liga)
      placar.push({
        icone: Trophy,
        cor: 'cinza',
        texto: `Liga ${tierInfo(liga.tier).labelPt}`,
        detalhe: `${liga.position}º lugar`,
      })
  }

  const fala = [titulo, ...(faisca ? feitos.map((feito) => `${feito}.`) : [])]
  if (faixa === 'explorador' && ganhos) fala.push(`Você ganhou ${xp} XP e ${moedas} moedas.`)
  const miolo = (
    <>
      <div className="kz-fim__alto">
        <Figura>
          <Zappy pose="celebrating" />
        </Figura>
        <div className="min-w-0">
          <h2 id={id} className="kz-titulo">
            {titulo}
          </h2>
          {faisca ? null : (
            <p className="kz-apoio">{faixa === 'explorador' ? aula : `${curso.titulo}: ${aula}`}</p>
          )}
        </div>
        {jovem ? null : <ZappyOuvirButton textos={fala} compacto={!faisca} />}
      </div>
      {faisca ? <Estrelas acesas={3} lado="var(--fx-toque-g)" /> : null}
      <Ganhos emFichas itens={placar} />
      {faltaPublicar ? <FaltaPublicar href={`${curso.href}#publicar`} onSeguir={onFechar} /> : null}
      {faisca || jovem ? <Feitos itens={feitos} /> : conte}
      {adulta ? (
        <>
          {ganhos ? <RecadosDoDia ganhos={ganhos} mostrarDias={mostrarDias} /> : null}
          <div className="flex w-full flex-col gap-2">
            <p className="kz-linha justify-between">
              <span>Progresso do curso</span>
              <b>{progresso}%</b>
            </p>
            <Progresso feito={progresso} total={100} rotulo="Progresso do curso" />
            {faltaPublicar ? null : (
              <p className="kz-apoio">
                Seu progresso está guardado. Você pode continuar ou fazer uma pausa.
              </p>
            )}
          </div>
        </>
      ) : null}
    </>
  )
  const destino = { como: Link, prefetch: false, onClick: seguir } as const
  // Sem próxima aula, o jovem volta ao curso; com o Mural faltando, o botão forte é o de publicar.
  const principal = !jovem ? 'Continuar' : proximaHref ? 'Próxima aula' : null
  return (
    <>
      <TelaCheia
        aria-labelledby={id}
        data-band={faixa}
        className="kz-fim"
        emCartao={jovem}
        parada={Boolean(festas)}
        onFechar={onFechar}
        pe={
          <>
            {jovem ? (
              <Botao papel="outro" icone={ArrowLeft} href={curso.href} {...destino}>
                Voltar ao curso
              </Botao>
            ) : null}
            {adulta ? (
              <Botao papel="outro" onClick={onFechar}>
                Ficar nesta aula
              </Botao>
            ) : null}
            {jogo && !jovem ? (
              <span className="kz-linha max-lg:hidden">
                <b className="kz-nome">{FALA_VER_MEU_JOGO}</b>
                <ZappyOuvirButton textos={[FALA_VER_MEU_JOGO]} rotulo="Ouvir o convite" compacto />
              </span>
            ) : null}
            <span className="kz-solto max-sm:hidden" />
            {jogo && !adulta ? <VerMeuJogo jogo={jogo} /> : null}
            {principal ? (
              <Botao
                papel="terminar"
                icone={ArrowRight}
                iconeNoFim
                href={proximaHref ?? curso.href}
                {...destino}
              >
                {principal}
              </Botao>
            ) : null}
          </>
        }
      >
        {miolo}
      </TelaCheia>
      {festas}
    </>
  )
}

/** As aulas acabaram, e o projeto ainda não está no Mural. A publicação mora na página do curso. */
function FaltaPublicar({ href, onSeguir }: { href: string; onSeguir: () => void }) {
  const faixa = useFaixa() ?? 'construtor'
  const [frase, acao] = desde(faixa, 'visionario')
    ? [
        'As aulas deste curso estão concluídas. Publique o projeto no Mural para a turma jogar.',
        'Conferir publicação do projeto',
      ]
    : faixa === 'arquiteto'
      ? ['Falta publicar o projeto no Mural para o curso ficar completo.', 'Publicar no Mural']
      : ['Falta mostrar seu jogo no Mural.', 'Mostrar no Mural']
  return (
    <Nota icone={ImageIcon} cor="rosa" className="kz-fim__mural">
      <b className="kz-nome">{frase}</b>
      <Botao
        papel="seguir"
        grande
        icone={ImageIcon}
        como={Link}
        href={href}
        prefetch={false}
        onClick={onSeguir}
      >
        {acao}
      </Botao>
    </Nota>
  )
}

/** Do Visionário em diante: o baú que espera na trilha, as conquistas e o teto de moedas do dia. */
function RecadosDoDia({
  ganhos,
  mostrarDias,
}: {
  ganhos: GamificationDelta
  mostrarDias: boolean
}) {
  const conquistas = ganhos.badgesUnlocked.flatMap(({ slug }) => {
    const info = badgeInfo(slug)
    return info && (mostrarDias || !isStreakBadge(slug)) ? [{ slug, titulo: info.title }] : []
  })
  return (
    <>
      {ganhos.unitCompleted ? (
        <Nota icone={Gift} cor="amarelo" className="w-full">
          Você terminou o módulo. Tem um baú esperando na trilha.
        </Nota>
      ) : null}
      {conquistas.map(({ slug, titulo }) => (
        <Nota key={slug} icone={Medal} cor="verde" className="w-full">
          Conquista nova: {titulo}
        </Nota>
      ))}
      {conquistas.some(({ slug }) => TROPHY_BADGE_SLUGS.has(slug)) ? (
        <Nota icone={Trophy} cor="roxo" className="w-full">
          Um troféu novo apareceu no seu quarto.{' '}
          <Link href="/quarto" prefetch={false} className="font-black underline">
            Ver
          </Link>
        </Nota>
      ) : null}
      {ganhos.coinsCapped ? (
        <p className="kz-apoio">Você já pegou o máximo de moedas de hoje. Amanhã tem mais.</p>
      ) : null}
    </>
  )
}

/** A posição na liga, lida na hora. Some sem resposta. */
function useLiga(ligada: boolean): LeaguePosition | null {
  const [liga, setLiga] = useState<LeaguePosition | null>(null)
  const [saiu, setSaiu] = useState(false)
  const aoSair = useCallback(() => {
    setLiga(null)
    setSaiu(true)
  }, [])
  const capturar = useLearningRequestInstance('fim-da-aula-liga', aoSair)
  useEffect(() => {
    setLiga(null)
    if (!ligada || saiu) return
    const controller = new AbortController()
    const atual = capturar()
    apiGet<unknown>('/api/members/gamification/league', undefined, { signal: controller.signal })
      .then((body) => {
        const resposta = LeaguePositionReplySchema.safeParse(body)
        if (!controller.signal.aborted && atual() && resposta.success) setLiga(resposta.data.league)
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [ligada, saiu, capturar])
  return liga
}
