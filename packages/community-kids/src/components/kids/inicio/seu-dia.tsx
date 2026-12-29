import {
  Anel,
  desde,
  Grade,
  Ladrilho,
  Progresso,
  Semana,
  VerMais,
} from '@sistemazero/member-shell/components/kids'
import { BookOpen, Check, CircleHelp, Send, Target, Trophy } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { type DadosDoInicio, missaoFeita } from '@/lib/inicio'
import { tierInfo } from '@/lib/league-info'
import { missionLabel } from '@/lib/mission-label'
import type { MissionView } from '@/lib/types'
import { Parte } from '../moldura/parte'
import { ZappyCoin } from '../zappy-coin'

const DESENHO_DA_MISSAO = {
  quiz_passed: { icone: CircleHelp, cor: 'roxo' },
  lesson_complete: { icone: BookOpen, cor: 'verde' },
  studio_submitted: { icone: Send, cor: 'azul' },
} as const

/** Um pedaço do dia num cartão. `caminho` é o link do pé. */
function Bloco({
  titulo,
  conta,
  caminho,
  children,
}: {
  titulo: string
  conta?: string
  caminho?: { href: string; nome: string }
  children: ReactNode
}) {
  return (
    <section className="kz-carta flex flex-col gap-[0.7em] p-[calc(var(--fx-vao)*0.7)]">
      <div className="kz-linha">
        <h3 className="kz-nome">{titulo}</h3>
        {conta ? <b className="kz-apoio ml-auto">{conta}</b> : null}
      </div>
      {children}
      {caminho ? (
        <VerMais
          noCartao
          como={Link}
          href={caminho.href}
          prefetch={false}
          className="mt-auto w-full"
        >
          {caminho.nome}
        </VerMais>
      ) : null}
    </section>
  )
}

/** No Explorador, "Feita" ou as moedas que ela vale; depois, a barra e a conta. */
function Missao({ missao, comConta }: { missao: MissionView; comConta: boolean }) {
  const feita = missaoFeita(missao)
  const { icone, cor } = DESENHO_DA_MISSAO[missao.goalType as keyof typeof DESENHO_DA_MISSAO] ?? {
    icone: Target,
    cor: 'azul',
  }
  const nome = missionLabel(missao)
  const conta = `${Math.min(missao.progress, missao.target)} de ${missao.target}`
  return (
    <li className="kz-linha">
      <Ladrilho icone={feita ? Check : icone} cor={feita ? 'verde' : cor} />
      <span className={comConta ? 'min-w-0 flex-1' : 'flex min-w-0 flex-1 flex-col gap-1'}>
        <span className="block">{nome}</span>
        {!comConta ? (
          !feita && missao.target > 1 && <span className="kz-apoio">{conta}</span>
        ) : feita ? (
          <span className="kz-apoio">Feita</span>
        ) : (
          <Progresso feito={missao.progress} total={missao.target} rotulo={nome} cor="azul" />
        )}
      </span>
      {comConta ? (
        <b className="kz-apoio">{conta}</b>
      ) : feita ? (
        <b className="text-(--kz-guardado-texto)">Feita</b>
      ) : missao.rewardCoins > 0 ? (
        <b role="img" aria-label={`vale ${missao.rewardCoins} moedas`} className="kz-linha">
          <ZappyCoin className="size-6" />
          {missao.rewardCoins}
        </b>
      ) : null}
    </li>
  )
}

/**
 * Os dias seguidos, as missões e a liga, um cartão para cada, do Explorador ao Arquiteto (nele, a
 * semana). A liga mostra só a posição da pessoa. O que falta some sem deixar buraco.
 */
export function SeuDia({ faixa, dia }: Pick<DadosDoInicio, 'faixa' | 'dia'>) {
  const { dias, meta, xpNaSemana, liga } = dia
  const missoes = dia.missoes.slice(0, 3)
  const quantos = [dias, missoes.length, liga].filter(Boolean).length
  if (!quantos) return null
  const explorador = !desde(faixa, 'construtor')
  const semana = desde(faixa, 'arquiteto')
  const titulo = semana ? 'Sua semana' : 'Seu dia'
  const feitas = missoes.filter(missaoFeita).length
  const frase = semana
    ? xpNaSemana !== null && `Você fez ${xpNaSemana} XP nesta semana.`
    : !explorador
      ? 'Faça uma parte por dia para manter o fogo aceso.'
      : dias?.semana?.[dias.hoje]
        ? 'O fogo de hoje já acendeu.'
        : 'Faça uma parte e acenda o fogo de hoje.'
  return (
    <Parte
      id="inicio-dia"
      titulo={titulo}
      ouvir={
        explorador
          ? [
              `${titulo}.`,
              ...(dias && frase ? [frase] : []),
              ...missoes.map(
                (cada) => `${missionLabel(cada)}: ${missaoFeita(cada) ? 'feita' : 'falta fazer'}.`,
              ),
              ...(liga ? [`Você está em ${liga.myPosition}º lugar na liga.`] : []),
            ]
          : null
      }
    >
      <Grade colunas={quantos === 3 ? 3 : 2}>
        {dias ? (
          <li>
            <Bloco
              titulo={dias.seguidos === 1 ? '1 dia seguido' : `${dias.seguidos} dias seguidos`}
            >
              {dias.semana?.length === 7 ? <Semana feitos={dias.semana} hoje={dias.hoje} /> : null}
              {frase ? <p className="kz-apoio">{frase}</p> : null}
              {faixa === 'inventor' && meta ? (
                <div className="kz-linha">
                  <Anel
                    feito={meta.feito}
                    total={meta.meta}
                    rotulo={`${meta.feito} de ${meta.meta} XP`}
                  />
                  <p className="min-w-0 flex-1">
                    <b>
                      Meta do dia: {meta.feito} de {meta.meta} XP
                    </b>
                    <span className="kz-apoio block">{meta.frase}</span>
                  </p>
                </div>
              ) : null}
            </Bloco>
          </li>
        ) : null}
        {missoes.length ? (
          <li>
            <Bloco
              titulo={explorador ? 'Missões de hoje' : 'Missões do dia'}
              conta={semana ? `${feitas} de ${missoes.length}` : undefined}
              caminho={
                explorador || semana ? undefined : { href: '/perfil#missoes', nome: 'Ver tudo' }
              }
            >
              <ul className="m-0 flex list-none flex-col gap-[0.7em] p-0">
                {missoes.map((cada) => (
                  <Missao key={cada.slug} missao={cada} comConta={!explorador} />
                ))}
              </ul>
            </Bloco>
          </li>
        ) : null}
        {liga ? (
          <li className={quantos === 3 ? 'sm:max-lg:col-span-2' : undefined}>
            <Bloco
              titulo={`Liga ${tierInfo(liga.tier).labelPt}`}
              caminho={{ href: '/ranking#liga', nome: 'Ver a liga' }}
            >
              <div className="kz-linha">
                <Ladrilho
                  icone={Trophy}
                  cor="cinza"
                  className="[--kz-lado:calc(var(--fx-ladrilho)*1.3)]"
                />
                <p>
                  Você está em {liga.myPosition}º lugar.
                  <br />
                  <span className="kz-apoio">Termina no domingo.</span>
                </p>
              </div>
            </Bloco>
          </li>
        ) : null}
      </Grade>
    </Parte>
  )
}
