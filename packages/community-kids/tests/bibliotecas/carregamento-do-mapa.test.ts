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

test('o clique e a montagem compartilham o desenho sem depender de um fundo fixo', async () => {
  const alvo = { faixa: 'faisca', materia: 'computacao', nivel: 'basico' } as const
  const leitura = lerDesenho(alvo)
  expect(lerDesenho(alvo)).toBe(leitura)
  expect((await leitura).desenho.lugares.map((l) => l.marco)).toEqual(['farol', 'cabana', 'tenda'])
  expect(lerDesenho(alvo)).toBe(leitura)
  const avancado = await lerDesenho({ ...alvo, nivel: 'avancado' })
  expect(avancado.desenho).not.toBe((await leitura).desenho)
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
    expect(chamadas).toEqual([])
  } finally {
    globalThis.fetch = anterior
  }
})

test('o mapa recupera uma falha transitória na arte sem duplicar a abertura', async () => {
  const alvo = { faixa: 'inventor', materia: 'matematica', nivel: 'intermediario' } as const
  const carregar = MAPAS.inventor.matematica
  let chamadas = 0
  try {
    Object.assign(MAPAS.inventor, {
      matematica: async () => {
        if (++chamadas === 1) throw new Error('download interrompido')
        return carregar()
      },
    })
    const primeiro = lerDesenho(alvo)
    expect(lerDesenho(alvo)).toBe(primeiro)
    expect((await primeiro).desenho).toBe((await carregar()).default.intermediario)
    expect(chamadas).toBe(2)
  } finally {
    Object.assign(MAPAS.inventor, { matematica: carregar })
  }
})
