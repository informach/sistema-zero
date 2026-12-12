import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { AprenderLista, ComoAprender } from '../src/components/kids/faixa/aprender-faixa'
import type { ParaFazerLook } from '../src/components/kids/para-fazer/para-fazer'
import {
  aprenderDesafios,
  aprenderTrilhas,
  etapasFalada,
  etapasLine,
  proximaEtapa,
} from '../src/lib/band-tracks'
import { learningTrack, learningTrackItem, learningTracks } from './fixtures/learning-track'

/** Marco C (C1, pranchas XX-1): o Aprender numa coluna só, nas 7 faixas. */

const trilha = (id: string, name: string, done: number, total = 6): LearnerTrackView => ({
  ...learningTrack(),
  id,
  name,
  done,
  total,
  items: Array.from({ length: total }, (_, index) => ({
    ...learningTrackItem(index),
    id: `${id}-${index}`,
    title: `Etapa ${index + 1}`,
    done: index < done,
  })),
})

const visao = (band: AgeBand): LearnerTracksView => ({
  ...learningTracks(band),
  official: [
    { ...trilha('a', 'Missão Saber', 0), areaSlug: 'computacao' },
    trilha('b', 'Criação de jogos', 3),
    { ...trilha('c', 'Arte em quadros', 6), areaSlug: 'arte' },
  ],
  review: [{ ...trilha('r', 'Desenhar e pintar', 3, 5), ageBand: 'faisca' }],
  challenges:
    band === 'realizador'
      ? null
      : {
          band: 'construtor',
          items: [0, 1, 2].map((index) => ({
            ...learningTrackItem(index),
            id: `d-${index}`,
            title: index === 0 ? 'Contar moedas' : `Desafio ${index}`,
            done: false,
            trackId: 'd',
            trackName: 'Criação de jogos · Construtor',
            trackAreaSlug: 'criacao-de-jogos',
          })),
        },
})

const LOOKS: Record<AgeBand, ParaFazerLook> = {
  faisca: { kind: 'faixa', visual: 'faisca' },
  explorador: { kind: 'faixa', visual: 'explorador' },
  construtor: { kind: 'faixa', visual: 'construtor' },
  inventor: { kind: 'faixa', visual: 'inventor' },
  arquiteto: { kind: 'arquiteto' },
  visionario: { kind: 'kids' },
  realizador: { kind: 'kids' },
}

describe('Aprender numa coluna só', () => {
  test('a trilha em andamento vem primeiro; sem nenhuma, a principal da faixa', () => {
    const { destaque, demais } = aprenderTrilhas(visao('explorador'))
    expect(destaque?.id).toBe('b')
    expect(demais.map((track) => track.id)).toEqual(['a', 'c'])
    const parada = {
      ...visao('explorador'),
      official: [{ ...trilha('x', 'X', 0), areaSlug: 'arte' }, trilha('y', 'Y', 0)],
    }
    expect(aprenderTrilhas(parada).destaque?.id).toBe('y')
  })

  test('próxima etapa diz quando é biblioteca inteira, e a contagem de etapas', () => {
    expect(
      proximaEtapa({
        items: [{ ...learningTrackItem(1), kind: 'library', title: 'Sequências', done: false }],
      }),
    ).toBe('A seguir: Sequências · biblioteca inteira')
    expect(proximaEtapa({ items: [{ ...learningTrackItem(0), done: true }] })).toBeNull()
    expect(etapasLine(3, 6)).toBe('3 de 6 etapas')
    expect(etapasLine(1, 1)).toBe('1 de 1 etapa')
    // A voz do Zappy ouve uma frase inteira, com os números por extenso ("0 de 8" saía embolado).
    expect(etapasFalada(0, 8)).toBe('Esta trilha tem oito etapas. Você ainda não começou.')
    expect(etapasFalada(2, 8)).toBe('Você já fez duas de oito etapas.')
    expect(etapasFalada(21, 32)).toBe('Você já fez vinte e uma de trinta e duas etapas.')
    expect(etapasFalada(8, 8)).toBe('Você fez todas as oito etapas.')
    expect(etapasFalada(0, 1)).toBe('Esta trilha tem uma etapa.')
    expect(etapasFalada(0, 0)).toBe('')
  })

  test('o desafio da faixa seguinte é um cartão por trilha; o Realizador não tem', () => {
    const [desafio] = aprenderDesafios(visao('explorador'), 'explorador')
    expect(desafio).toMatchObject({ trackId: 'd', band: 'construtor', done: 0, total: 3 })
    expect(desafio?.proxima).toBe('A seguir: Contar moedas')
    expect(aprenderDesafios(visao('arquiteto'), 'realizador')).toEqual([])
  })

  for (const band of Object.keys(LOOKS) as AgeBand[])
    test(`${band}: a ordem é Para fazer, trilhas, desafio por último e Para relembrar no fim`, () => {
      const html = renderToStaticMarkup(
        <AprenderLista
          look={LOOKS[band]}
          band={band}
          view={visao(band)}
          catalog={null}
          paraFazer={<section id="destaque-para-fazer">Para fazer</section>}
        />,
      )
      const pos = (texto: string) => html.indexOf(texto)
      expect(pos('destaque-para-fazer')).toBeGreaterThan(-1)
      expect(pos('destaque-para-fazer')).toBeLessThan(pos('Criação de jogos'))
      // A em andamento antes das outras.
      expect(pos('Criação de jogos')).toBeLessThan(pos('Missão Saber'))
      expect(pos('Missão Saber')).toBeLessThan(pos('Arte em quadros'))
      if (band === 'realizador') expect(html).not.toContain('Desafio · faixa')
      else {
        expect(pos('Arte em quadros')).toBeLessThan(pos('Desafio · faixa'))
        expect(html).toContain('XP em dobro')
        expect(pos('Desafio · faixa')).toBeLessThan(pos('Para relembrar'))
      }
      expect(html).toContain('3 de 6 etapas')
      expect(html).toContain('Faixa Faísca')
      expect(html).toContain('href="/trilhas/r"')
      // Sem liga, missões, mapa nem "Caminho/Lista" no Aprender.
      for (const fora of ['Missões do dia', 'Liga', 'Caminho', 'Para o adulto'])
        expect([band, fora, html.includes(fora)]).toEqual([band, fora, false])
      // Sem mascote no Realizador (a arte do destaque é só a estrela).
      expect(html).toContain('Para relembrar')
    })

  test('curso só aparece dentro de trilha: sem "Para todas as idades" nem cursos soltos', () => {
    const view: LearnerTracksView = {
      ...visao('construtor'),
      free: [{ ...trilha('j', 'Jornada para todas as idades', 1, 3), ageBand: null }],
      allAges: [
        { ...learningTrackItem(1), title: 'Curso solto para todos' },
        { ...learningTrackItem(2), kind: 'activity', title: 'Atividade solta para todos' },
      ],
    }
    const html = renderToStaticMarkup(
      <AprenderLista look={LOOKS.construtor} band="construtor" view={view} catalog={null} />,
    )
    // A trilha livre (cursos antigos da Jornada) continua como trilha na lista.
    expect(html).toContain('Jornada para todas as idades')
    for (const fora of [
      'aprender-todas-idades',
      'Para todas as idades<',
      'Curso solto para todos',
      'Atividade solta para todos',
      'aprender-cursos',
      'Seus outros cursos',
      'outros cursos agora',
    ])
      expect([fora, html.includes(fora)]).toEqual([fora, false])
    // A página não monta mais a lista de cursos fora de trilha.
    const fonte = readFileSync(
      join(import.meta.dir, '..', 'src', 'app', '(app)', 'trilhas', 'page.tsx'),
      'utf8',
    )
    for (const fora of ['extraCourses', 'cursosFalharam', 'cursos={'])
      expect([fora, fonte.includes(fora)]).toEqual([fora, false])
  })

  test('"Como aprender" recolhível com os passos da faixa', () => {
    const html = renderToStaticMarkup(<ComoAprender band="visionario" look={{ kind: 'kids' }} />)
    expect(html).toContain('<details open')
    expect(html).toContain('Como aprender')
    expect(html).toContain('Recolher')
    expect(html).toContain('href="/como-fazer"')
  })

  test('a página não lê mais liga nem missões e não desenha o mapa', () => {
    const fonte = readFileSync(
      join(import.meta.dir, '..', 'src', 'app', '(app)', 'trilhas', 'page.tsx'),
      'utf8',
    )
    for (const fora of ['getLeagueReadonly', 'getMissionsReadonly', 'FaiscaTrilha'])
      expect([fora, fonte.includes(fora)]).toEqual([fora, false])
    expect(fonte).toContain('ParaFazerDestaque')
  })
})
