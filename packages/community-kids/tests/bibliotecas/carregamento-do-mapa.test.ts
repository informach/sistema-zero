import { expect, test } from 'bun:test'
import { FAISCA_TRAILS } from '@sistemazero/core/activity-games/trilhas'
import { lerDesenho } from '../../src/components/kids/bibliotecas/desenho'
import { mapaDaEtapa } from '../../src/components/kids/bibliotecas/etapa-com-mapa'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import { prepararEtapa } from '../../src/components/kids/bibliotecas/preparar-mapa'
import { avancado, intermediario, titulos } from '../../src/components/kids/computacao/catalogo'

const niveisDoMapa = ['basico', 'intermediario', 'avancado'] as const

const atividades = (nomes: readonly string[]) =>
  nomes.map((title, i) => ({ id: String(i), revisionId: `r${i}`, title }))

test('os desenhos públicos têm os três níveis de cada uma das sete faixas e cinco matérias', async () => {
  expect(Object.keys(MAPAS)).toHaveLength(7)
  for (const grupo of Object.values(MAPAS)) {
    expect(Object.keys(grupo).sort()).toEqual([
      'computacao',
      'digitacao',
      'empreendedorismo',
      'financas',
      'matematica',
    ])
    for (const modulo of Object.values(grupo)) {
      const niveis = (await modulo()).default
      for (const nivel of niveisDoMapa) expect(niveis[nivel].lugares.length).toBeGreaterThan(0)
    }
  }
})

test('a antecipação respeita a faixa e o nível da biblioteca escolhida', () => {
  for (const trail of FAISCA_TRAILS) {
    const mapa = mapaDaEtapa(atividades(trail.stops.map((s) => s.title)))
    const nivel = niveisDoMapa.find((n) => trail.level === n || trail.level === `financas-${n}`)
    if (!nivel) throw new Error('Nível sem desenho no catálogo')
    expect(mapa?.desenho).toEqual({
      faixa: trail.perfil,
      materia: trail.level.startsWith('financas-') ? 'financas' : 'matematica',
      nivel,
    })
  }
  const computacao = { basico: titulos, intermediario, avancado }
  for (const nivel of niveisDoMapa) {
    const nomes = computacao[nivel]
    expect(mapaDaEtapa(atividades(nomes))?.desenho).toEqual({
      faixa: 'faisca',
      materia: 'computacao',
      nivel,
    })
  }
})

test('o clique e a montagem compartilham apenas a arte pública e falha permite tentar de novo', async () => {
  const anterior = globalThis.fetch
  const chamadas: string[] = []
  const alvo = { faixa: 'faisca', materia: 'computacao', nivel: 'basico' } as const
  try {
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        chamadas.push(String(input))
        return new Response('<svg/>', { status: chamadas.length === 1 ? 503 : 200 })
      },
      { preconnect: anterior.preconnect },
    )
    const primeira = lerDesenho(alvo)
    expect(lerDesenho(alvo)).toBe(primeira)
    expect(
      await primeira.then(
        () => false,
        () => true,
      ),
    ).toBe(true)
    const segunda = lerDesenho(alvo)
    expect(segunda).not.toBe(primeira)
    expect((await segunda).cena).toBe('<svg/>')
    expect(lerDesenho(alvo)).toBe(segunda)
    expect((await lerDesenho({ ...alvo, nivel: 'avancado' })).cena).toBe('<svg/>')
    await lerDesenho({ ...alvo, materia: 'matematica' })
    expect(chamadas).toEqual([
      '/mapas/computacao-faisca-basico.svg',
      '/mapas/computacao-faisca-basico.svg',
      '/mapas/computacao-faisca-avancado.svg',
    ])
  } finally {
    globalThis.fetch = anterior
  }
})

test('antes da confirmação a janela antecipa só a arte da etapa, sem jogo ou consulta privada', async () => {
  const anterior = globalThis.fetch
  const chamadas: string[] = []
  try {
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL) => {
        chamadas.push(String(input))
        return new Response('<svg/>')
      },
      { preconnect: anterior.preconnect },
    )
    prepararEtapa(atividades(intermediario), 'janela')
    await lerDesenho({ faixa: 'faisca', materia: 'computacao', nivel: 'intermediario' })
    await import('../../src/components/kids/computacao/mapa')
    expect(chamadas).toEqual(['/mapas/computacao-faisca-intermediario.svg'])
  } finally {
    globalThis.fetch = anterior
  }
})
