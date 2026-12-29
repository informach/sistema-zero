import { afterEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { LiveCatalogView } from '@sistemazero/core/live'
import { cleanup, render, screen } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { Oficinas } from '../src/components/familia/aprender/oficinas'
import {
  agendaDoAdulto,
  apoioDoEncontro,
  blocoDaData,
  encontroNDeM,
  SALA_ABRE_MINUTOS_ANTES,
  salaAberta,
  salaHref,
} from '../src/lib/aprender-oficinas'
import { FAMILIA_ROUTES } from '../src/lib/familia-routes'

afterEach(cleanup)

const router = {
  back() {},
  forward() {},
  push() {},
  replace() {},
  prefetch() {},
  refresh() {},
  hmrRefresh() {},
}
const comRoteador = (children: ReactNode) => (
  <AppRouterContext.Provider value={router as never}>{children}</AppRouterContext.Provider>
)

/**
 * Oficinas ao vivo em Aprender (Mesa da família, lote 4, prancha Oficinas): a agenda do próprio
 * adulto, o "encontro N de M", o "Você esteve" e a regra dos 15 minutos.
 */
const NOW = new Date('2026-12-16T15:00:00.000Z') // 12h em São Paulo
const COHORT = 'c0000000-0000-4000-8000-000000000001'

type Sessao = Partial<LiveCatalogView['sessions'][number]> & { id: string; startsAt: string }
const sessao = (fields: Sessao) =>
  ({
    cohortId: COHORT,
    title: 'Fases e desafios',
    accessEndsAt: '2027-03-01T00:00:00.000Z',
    ...fields,
  }) as LiveCatalogView['sessions'][number]

function agenda(sessions: LiveCatalogView['sessions']): LiveCatalogView {
  return {
    programs: [],
    enrollments: [],
    courses: [{ id: 'curso-1', title: 'Jogos de plataforma' }],
    cohorts: [
      {
        id: COHORT,
        title: 'Turma de dezembro',
        timeZone: 'America/Sao_Paulo',
        teacherIds: ['prof-1'],
        teacherNames: { 'prof-1': 'Carla' },
        courseId: 'curso-1',
      },
    ],
    sessions,
  } as unknown as LiveCatalogView
}

const proximo = sessao({
  id: 's-3',
  title: 'Fases e desafios',
  startsAt: '2026-12-17T22:00:00.000Z', // quinta, 19h em São Paulo
  occurrenceEndsAt: '2026-12-17T23:30:00.000Z',
  encounterNumber: 3,
  encounterCount: 4,
})
const passado = (id: string, startsAt: string, attended: boolean | null | undefined) =>
  sessao({
    id,
    title: 'Encontro anterior',
    startsAt,
    occurrenceEndsAt: new Date(Date.parse(startsAt) + 90 * 60_000).toISOString(),
    occurrenceState: 'ended',
    recordingPublished: id === 's-2',
    ...(attended === undefined ? {} : { attended }),
  })

describe('as regras da agenda do adulto', () => {
  test('"A sala abre 15 minutos antes" é o valor do members', () => {
    const source = readFileSync(
      join(import.meta.dir, '../../members/src/application/live/live.service.ts'),
      'utf8',
    )
    const match = /export const LIVE_LOBBY_EARLY_MS = (\d+) \* 60_000/.exec(source)
    expect(Number(match?.[1])).toBe(SALA_ABRE_MINUTOS_ANTES)
  })

  test('próximo, depois e anteriores (do mais novo ao mais antigo)', () => {
    const view = agenda([
      passado('s-1', '2026-12-03T22:00:00.000Z', true),
      proximo,
      passado('s-2', '2026-12-10T22:00:00.000Z', false),
      sessao({ id: 's-4', startsAt: '2026-12-24T22:00:00.000Z' }),
    ])
    const result = agendaDoAdulto(view, NOW)
    expect(result.proximo?.id).toBe('s-3')
    expect(result.proximo?.oficina).toBe('Jogos de plataforma')
    expect(result.proximo?.professor).toBe('Carla')
    expect(result.depois.map((e) => e.id)).toEqual(['s-4'])
    expect(result.anteriores.map((e) => e.id)).toEqual(['s-2', 's-1'])
    expect(result.temPresenca).toBe(true)
    expect(encontroNDeM(result.proximo ?? { numero: null, total: null })).toBe('encontro 3 de 4')
    expect(blocoDaData({ inicio: proximo.startsAt, fuso: 'America/Sao_Paulo' })).toEqual({
      diaDaSemana: 'Quinta',
      dia: '17',
      mes: 'dezembro',
      hora: '19h00',
    })
    expect(apoioDoEncontro(result.proximo as NonNullable<typeof result.proximo>)).toBe(
      'Fases e desafios · com Carla · 1h30',
    )
  })

  test('sem os números do members, nada de "encontro N de M"; presença desconhecida some', () => {
    const view = agenda([
      sessao({
        id: 's-1',
        startsAt: '2026-12-20T22:00:00.000Z',
        encounterNumber: 5,
        encounterCount: 4,
      }),
      passado('s-0', '2026-12-10T22:00:00.000Z', null),
      passado('s-00', '2026-12-09T22:00:00.000Z', undefined),
    ])
    const result = agendaDoAdulto(view, NOW)
    expect(encontroNDeM(result.proximo ?? { numero: null, total: null })).toBeNull()
    expect(result.temPresenca).toBe(false)
  })

  test('a sala só vira link 15 minutos antes (ou ao vivo)', () => {
    const soon = agendaDoAdulto(
      agenda([sessao({ id: 's-1', startsAt: '2026-12-16T15:10:00.000Z' })]),
      NOW,
    ).proximo
    const later = agendaDoAdulto(
      agenda([sessao({ id: 's-1', startsAt: '2026-12-16T15:20:00.000Z' })]),
      NOW,
    ).proximo
    expect(soon && salaAberta(soon)).toBe(true)
    expect(later && salaAberta(later)).toBe(false)
    expect(salaHref('s 1')).toBe('/oficinas/aulas/s%201')
  })
})

describe('a tela das oficinas', () => {
  test('o próximo encontro, a sala fechada e a tabela com "Você esteve"', () => {
    render(
      <Oficinas
        now={NOW}
        temCrianca
        agenda={{
          state: 'ok',
          value: agenda([
            passado('s-1', '2026-12-03T22:00:00.000Z', true),
            passado('s-2', '2026-12-10T22:00:00.000Z', false),
            proximo,
          ]),
        }}
      />,
    )
    expect(screen.getByText('Jogos de plataforma · encontro 3 de 4')).toBeTruthy()
    expect(screen.getByText('A sala abre 15 minutos antes.')).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Você esteve' })).toBeTruthy()
    expect(screen.getByText('Sim')).toBeTruthy()
    expect(screen.getByText('Não')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Rever a gravação/ }).getAttribute('href')).toBe(
      '/oficinas/aulas/s-2',
    )
    expect(screen.getByRole('link', { name: 'Abrir em Minha família' }).getAttribute('href')).toBe(
      FAMILIA_ROUTES.fazerJunto,
    )
    // Sem botão de compra nesta tela.
    expect(screen.queryByText(/Comprar/) === null).toBe(true)
  })

  test('sem vaga: o estado vazio; sem criança, nada das oficinas das crianças', () => {
    render(<Oficinas now={NOW} temCrianca={false} agenda={{ state: 'ok', value: agenda([]) }} />)
    expect(screen.getByText('Nenhum encontro marcado agora')).toBeTruthy()
    expect(screen.queryByText('Abrir em Minha família') === null).toBe(true)
  })

  test('leitura que falha diz "Não deu para ler agora", nunca "nenhum encontro"', () => {
    render(comRoteador(<Oficinas now={NOW} temCrianca={false} agenda={{ state: 'falhou' }} />))
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.queryByText('Nenhum encontro marcado agora') === null).toBe(true)
  })
})
