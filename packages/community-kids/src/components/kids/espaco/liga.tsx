'use client'
import {
  Balao,
  Botao,
  BotaoDeAbertura,
  Cartao,
  desde,
  Ladrilho,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronDown, Flag, Trophy } from 'lucide-react'
import { Fragment, useState } from 'react'
import { LEAGUE_TIERS, nextTier, prevTier, tierInfo } from '@/lib/league-info'
import type { LeagueMeView } from '@/lib/types'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Lugar, Pulo } from './lugar'

/** Na Faísca e no Explorador, quantas linhas aparecem antes de "Ver todos". */
const PRIMEIRAS = 9

/** O que acontece no domingo com quem está em cada lugar. */
function noDomingo(liga: LeagueMeView) {
  const acima = nextTier(liga.tier)
  const abaixo = prevTier(liga.tier)
  // Na primeira liga o servidor ainda marca os últimos, mas não há para onde descer.
  const sobem = acima ? liga.promotionCount : 0
  const descem = abaixo ? liga.relegationCount : 0
  const corte = liga.entries.length - descem
  return {
    acima,
    abaixo,
    sobem,
    sobe: (lugar: number) => lugar <= sobem,
    desce: (lugar: number) => descem > 0 && lugar > corte,
  }
}

function fraseDaLiga({ acima, sobem }: Pick<ReturnType<typeof noDomingo>, 'acima' | 'sobem'>) {
  if (!acima) return 'Esta é a liga mais alta. Acaba no domingo.'
  const nome = `Liga ${tierInfo(acima).labelPt}`
  if (sobem === 0) return 'Tem pouca gente nesta semana. Acaba no domingo.'
  return sobem === 1
    ? `O primeiro sobe para a ${nome}. Acaba no domingo.`
    : `Os ${sobem} primeiros sobem para a ${nome}. Acaba no domingo.`
}

/**
 * A liga da semana: o lugar da pessoa, as cinco ligas e o grupo. Quem sobe aparece com a linha
 * verde até o Arquiteto, e quem desce, com a laranja no Construtor e no Inventor. As setas entram no
 * Construtor.
 */
export function MinhaLiga({ liga, podePublicar }: { liga: LeagueMeView; podePublicar: boolean }) {
  const faixa = useFaixa() ?? 'construtor'
  const crianca = useCrianca()
  const semLinhas = desde(faixa, 'visionario')
  const [todos, setTodos] = useState(false)
  const domingo = noDomingo(liga)
  const nome = `Liga ${tierInfo(liga.tier).labelPt}`
  const lugar =
    liga.myPosition > 0 ? `Você está em ${liga.myPosition}º lugar!` : 'A sua semana começou!'
  const frase = fraseDaLiga(domingo)
  const curta = crianca && !todos && liga.entries.length > PRIMEIRAS
  const linhas = curta ? liga.entries.slice(0, PRIMEIRAS) : liga.entries
  const euDepois = curta ? liga.entries.slice(PRIMEIRAS).find(({ isMe }) => isMe) : undefined
  const comoGanhar = podePublicar
    ? 'Aula, atividade e jogo no Mural dão XP. Faça no seu tempo!'
    : 'Aula e atividade dão XP. Faça no seu tempo!'
  return (
    <>
      <section aria-labelledby="minha-liga" className="kz-liga" data-liga={liga.tier}>
        <Ladrilho icone={Trophy} />
        <div>
          <p>{nome}</p>
          <h2 id="minha-liga" className="kz-secao">
            {lugar}
          </h2>
          <p>{frase}</p>
        </div>
        <ZappyOuvirButton textos={[nome, lugar, frase]} compacto />
      </section>
      {semLinhas ? null : (
        <ol aria-label="As ligas" className="kz-ligas">
          {LEAGUE_TIERS.map((tier) => (
            <li
              key={tier}
              data-liga={tier}
              aria-current={tier === liga.tier ? 'step' : undefined}
              className="kz-carta"
            >
              <Ladrilho icone={Trophy} />
              <b>{tierInfo(tier).labelPt}</b>
            </li>
          ))}
        </ol>
      )}
      <Cartao como="section" aria-label="Quem está na liga" className="kz-placar">
        <ol>
          {linhas.map((pessoa, i) => {
            const sobe = domingo.sobe(pessoa.position)
            const desce = domingo.desce(pessoa.position)
            const proxima = liga.entries[i + 1]
            const anterior = liga.entries[i - 1]
            const primeiraQueDesce = desce && !(anterior && domingo.desce(anterior.position))
            const ultimaQueSobe = sobe && !(proxima && domingo.sobe(proxima.position))
            return (
              // A lista é do servidor, ninguém a reordena aqui, e os lugares empatam.
              // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
              <Fragment key={i}>
                {primeiraQueDesce && domingo.abaixo && !crianca && !desde(faixa, 'arquiteto') ? (
                  <li className="kz-risco" data-risco="desce">
                    <Flag strokeWidth={2.4} aria-hidden />
                    Descem para a Liga {tierInfo(domingo.abaixo).labelPt}
                  </li>
                ) : null}
                <Lugar
                  pessoa={pessoa}
                  xp={pessoa.weeklyXp}
                  liga={pessoa.division ?? liga.tier}
                  seta={crianca ? undefined : sobe ? 'sobe' : desce ? 'desce' : 'fica'}
                />
                {ultimaQueSobe && domingo.acima && !semLinhas ? (
                  <li className="kz-risco" data-risco="sobe">
                    <Flag strokeWidth={2.4} aria-hidden />
                    Sobem para a Liga {tierInfo(domingo.acima).labelPt} até aqui
                  </li>
                ) : null}
              </Fragment>
            )
          })}
          {euDepois ? (
            <>
              <Pulo />
              <Lugar
                pessoa={euDepois}
                xp={euDepois.weeklyXp}
                liga={euDepois.division ?? liga.tier}
              />
            </>
          ) : null}
        </ol>
        {curta ? (
          <div className="kz-acoes">
            <Botao
              papel="outro"
              icone={ChevronDown}
              como={BotaoDeAbertura}
              onAbrir={() => setTodos(true)}
            >
              Ver todos
            </Botao>
          </div>
        ) : null}
      </Cartao>
      {crianca ? (
        <Balao pose="happy" ouvir={[comoGanhar]}>
          {comoGanhar}
        </Balao>
      ) : null}
    </>
  )
}
