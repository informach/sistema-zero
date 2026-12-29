'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerPedagogicalClassification } from '@sistemazero/core/learning-difficulty'
import { Botao, Cartao, Estrelas, Grade, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowRight, Play } from 'lucide-react'
import { useMemo } from 'react'
import Link from '@/components/kids/learning-link'
import { areaDaTrilha } from '@/lib/aprender'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'
import { desenhoDaProva } from './desenho-da-prova'
import { useEstrelas } from './estrelas'

export interface AtividadeDaLista {
  activityId: string
  title: string
  href: string
  done?: boolean
  /** A matéria: dá o desenho e a cor do cartão. */
  area?: string | null
  classificacoes?: readonly LearnerPedagogicalClassification[]
  ageBand?: AgeBand | null
}

/** "Canguru P · 3º–4º anos" vira o nome e, embaixo, para quem é. */
export function nomeEmDuasPartes(titulo: string): readonly [string, string | null] {
  const [nome = titulo, ...resto] = activityLearnerTitle(titulo).split(' · ')
  return [nome, resto.join(' · ') || null]
}

/**
 * As atividades de uma biblioteca sem mapa, um cartão por atividade: o desenho da matéria, o nome, as
 * estrelas e um botão. É a mesma lista na página da biblioteca e na etapa da trilha, nas sete faixas.
 * Os botões são brancos (quem escolhe é a pessoa); só a `agora`, a próxima da trilha, é amarela.
 */
export function ListaDeAtividades({
  libraryId,
  atividades,
  agora,
}: {
  libraryId: string
  atividades: readonly AtividadeDaLista[]
  /** A próxima da trilha. */
  agora?: string | null
}) {
  const crianca = useCrianca()
  const faisca = useFaixa() === 'faisca'
  const missoes = useMemo(
    () => atividades.map(({ activityId, title, done }) => ({ activityId, title, done })),
    [atividades],
  )
  const estrelas = useEstrelas(libraryId, missoes)?.jogos
  return (
    <Grade colunas={atividades.length === 4 ? 2 : 3}>
      {atividades.map((atividade, i) => {
        const [nome, paraQuem] = nomeEmDuasPartes(atividade.title)
        const prova = desenhoDaProva(atividade.title)
        const { icone, cor } = prova ?? areaDaTrilha(atividade.area ?? null)
        const acesas = estrelas?.[i]?.estrelas ?? (atividade.done ? 3 : null)
        const verbo = faisca ? 'Brincar' : 'Ver a atividade'
        return (
          <Cartao
            como="li"
            key={atividade.activityId}
            className="flex flex-col gap-[calc(var(--fx-vao)*0.5)]"
          >
            <div className="kz-linha">
              <Ladrilho icone={icone} cor={cor} />
              <div className="min-w-0 flex-1">
                <h2 className="kz-nome">{nome}</h2>
                {paraQuem ? <p className="kz-apoio">{paraQuem}</p> : null}
              </div>
              {crianca ? (
                <ZappyOuvirButton textos={[paraQuem ? `${nome}, ${paraQuem}` : nome]} compacto />
              ) : null}
            </div>
            {/* A prova junta vários assuntos: o nível de um só deles não diz nada a quem vai fazer. */}
            {prova ? null : (
              <PedagogicalDifficultyBadges
                classifications={atividade.classificacoes}
                ageBand={atividade.ageBand}
              />
            )}
            {/* As estrelas que não vieram somem, em vez de aparecer zeradas. */}
            {acesas === null ? null : <Estrelas acesas={acesas} />}
            <Botao
              como={Link}
              href={atividade.href}
              prefetch={false}
              papel={atividade.activityId === agora ? 'seguir' : 'outro'}
              icone={faisca ? Play : ArrowRight}
              iconeNoFim={!faisca}
              cheio
              className="mt-auto"
              aria-label={`${verbo}: ${activityLearnerTitle(atividade.title)}`}
            >
              {verbo}
            </Botao>
          </Cartao>
        )
      })}
    </Grade>
  )
}
