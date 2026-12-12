import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { SeuDia } from '../src/components/kids/home/seu-dia'
import { escadinhaDaLiga } from '../src/lib/league-info'
import type { LeagueMeView, MissionView } from '../src/lib/types'

/** Marco C (C2, pranchas EX-8, CO-8, IN-8 e AQ-8): o cartão único "Seu dia" do Início. */

const pessoa = (position: number, isMe = false): LeagueMeView['entries'][number] => ({
  position,
  weeklyXp: 400 - position * 10,
  isMe,
  firstName: isMe ? 'Davi' : `Colega${position}`,
})
const liga = (myPosition: number, promotionCount = 7, tier = 'bronze'): LeagueMeView => ({
  tier,
  weekKey: 'w:2026-12-07',
  promotionCount,
  relegationCount: 3,
  entries: Array.from({ length: 10 }, (_, index) => pessoa(index + 1, index + 1 === myPosition)),
  myPosition,
})
const missao = (slug: string, progress: number): MissionView => ({
  slug,
  cadence: 'daily',
  goalType: 'lesson_complete',
  target: 1,
  progress,
  completed: progress >= 1,
  claimed: false,
  rewardXp: 10,
  rewardCoins: 5,
  periodKey: 'd',
})
const dias = { dias: 4, semana: [true, true, true, true, false, false, false], hoje: 3 }

describe('a escadinha da liga', () => {
  test('quem está acima, você e quem está abaixo, com a linha de quem sobe depois', () => {
    expect(escadinhaDaLiga(liga(5))).toEqual([
      { kind: 'pessoa', position: 4, nome: 'Colega4', xp: 360, eu: false },
      { kind: 'pessoa', position: 5, nome: 'Davi (você)', xp: 350, eu: true },
      { kind: 'pessoa', position: 6, nome: 'Colega6', xp: 340, eu: false },
      { kind: 'sobem', ate: 7 },
    ])
  })

  test('a linha entra no meio quando o limite cai entre as linhas', () => {
    const degraus = escadinhaDaLiga(liga(4, 4, 'ouro'))
    expect(degraus.map((d) => (d.kind === 'sobem' ? 'linha' : d.position))).toEqual([
      3,
      4,
      'linha',
      5,
    ])
  })

  test('na liga mais alta, nada de linha; fora da lista, vazio', () => {
    expect(escadinhaDaLiga(liga(5, 7, 'diamante')).some((d) => d.kind === 'sobem')).toBe(false)
    expect(escadinhaDaLiga({ ...liga(5), entries: [] })).toEqual([])
  })
})

describe('o cartão "Seu dia"', () => {
  test('três partes num cartão só: a sequência, as missões e a liga', () => {
    const html = renderToStaticMarkup(
      <SeuDia dias={dias} missoes={[missao('a', 1), missao('b', 0)]} liga={liga(5, 7, 'prata')} />,
    )
    expect(html.match(/<aside/g)?.length).toBe(1)
    expect(html.match(/data-parte=/g)?.length).toBe(3)
    expect(html).toContain('4 dias seguidos')
    expect(html).toContain('Missões do dia')
    expect(html).toContain('Liga Prata')
    expect(html).toContain('Você está em 5º. Termina no domingo.')
    expect(html).toContain('Davi (você)')
    expect(html).toContain('Sobem até o 7º')
    expect(html).toContain('Os 7 primeiros sobem para a Liga Ouro. Os 3 últimos descem.')
    expect(html).toContain('href="/ranking#liga"')
    // No Bronze ninguém desce.
    const bronze = renderToStaticMarkup(<SeuDia dias={null} missoes={[]} liga={liga(5)} />)
    expect(bronze).toContain('Os 7 primeiros sobem para a Liga Prata.')
    expect(bronze).not.toContain('descem')
  })

  test('sem a liga (os pais esconderam), a parte some sem buraco', () => {
    const html = renderToStaticMarkup(<SeuDia dias={dias} missoes={[missao('a', 0)]} liga={null} />)
    expect(html.match(/data-parte=/g)?.length).toBe(2)
    expect(html).not.toContain('Liga')
  })

  test('Inventor: a meta do dia em anel entra na parte da sequência, antes das missões', () => {
    const html = renderToStaticMarkup(
      <SeuDia
        dias={{ dias: 3, semana: undefined, hoje: 2 }}
        missoes={[missao('licao', 0)]}
        liga={null}
        meta={{ feito: 20, meta: 50, percentual: 40, frase: 'Faltam 30 XP para a meta.' }}
      />,
    )
    const parteDias = html.indexOf('data-parte="dias"')
    const anel = html.indexOf('data-meta-do-dia')
    expect(parteDias >= 0 && anel > parteDias).toBe(true)
    expect(anel < html.indexOf('data-parte="missoes"')).toBe(true)
    expect(html).toContain('Meta do dia: 20 de 50 XP hoje')
    expect(html).toContain('Faltam 30 XP para a meta.')
    // Sem a meta (Explorador, Construtor), o anel não aparece.
    expect(renderToStaticMarkup(<SeuDia dias={null} missoes={[]} liga={null} meta={null} />)).toBe(
      '',
    )
  })

  test('sem nada, o cartão some', () => {
    expect(renderToStaticMarkup(<SeuDia dias={null} missoes={[]} liga={null} />)).toBe('')
  })

  test('Arquiteto: "Sua semana" com o XP da semana e as missões na lista compacta', () => {
    const html = renderToStaticMarkup(
      <SeuDia
        titulo="Sua semana"
        arquiteto
        dias={dias}
        xpSemana={340}
        missoes={[missao('a', 1), missao('b', 0), missao('c', 0)]}
        liga={liga(4, 4, 'ouro')}
      />,
    )
    expect(html).toContain('aria-label="Sua semana"')
    expect(html).toContain('XP na semana')
    expect(html).toContain('1 de 3')
    expect(html).toContain('Liga Ouro')
  })

  test('as faixas sem missões no Início não leem missões', () => {
    const raiz = join(import.meta.dir, '..', 'src', 'components', 'kids')
    for (const arquivo of ['home/faisca-home.tsx'])
      expect(readFileSync(join(raiz, arquivo), 'utf8').includes('Missões do dia')).toBe(false)
    const arq = readFileSync(join(raiz, 'arquiteto', 'arquiteto-home.tsx'), 'utf8')
    expect(arq).toContain('<SeuDia')
  })
})
