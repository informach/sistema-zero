import { expect, test } from 'bun:test'
import {
  manifestoDoSimulado,
  PROVAS_DO_REALIZADOR,
  simuladoDoRealizadorDeTeste,
  simuladoDoVisionarioDeTeste,
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../member-shell/tests/support/simulado-falso'
import { ehSimuladoDoArquiteto } from '../src/components/kids/arquiteto/simulado'
import realizador from '../src/components/kids/construtor/matematica/realizador-basico.json'
import {
  ehProvaIntermediaria,
  PROVAS_DO_REALIZADOR as PROVAS,
} from '../src/components/kids/realizador/provas'
import { ehSimuladoDoRealizador } from '../src/components/kids/realizador/simulado'
import { ehSimuladoDoVisionario } from '../src/components/kids/visionario/simulado'
import { fichaDaProvaDoRealizador, jogosDeMatematica } from '../src/lib/simulado-treino'

const content = tentativaDoSimulado(simuladoDoRealizadorDeTeste()).view().content
const doVisionario = tentativaDoSimulado(simuladoDoVisionarioDeTeste()).view().content

test('o detector reconhece a prova do Realizador em modo avaliação; as outras cascas não abrem', () => {
  expect(content.ageBand).toBe('realizador')
  expect(ehSimuladoDoRealizador(content)).toBe(true)
  expect(ehSimuladoDoRealizador({ ...content, interactionPolicy: { mode: 'practice' } })).toBe(
    false,
  )
  expect(ehSimuladoDoRealizador(doVisionario)).toBe(false)
  expect(ehSimuladoDoVisionario(content)).toBe(false)
  expect(ehSimuladoDoArquiteto(content)).toBe(false)
  for (const prova of PROVAS_DO_REALIZADOR) {
    if (!manifestoDoSimulado(prova)) continue
    const daProva = tentativaDoSimulado(simuladoPublicado(prova)).view().content
    expect(ehSimuladoDoRealizador(daProva), prova).toBe(true)
  }
  expect(ehProvaIntermediaria('Prova intermediária')).toBe(true)
  expect(ehProvaIntermediaria('Prova intermediária · questão aberta')).toBe(false)
  expect(ehProvaIntermediaria('Prova de base')).toBe(false)
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const acervo = [...new Map(realizador.map((c) => [c.id, c.atividade])).entries()]
const item = (activityId: string, title: string, n: number) => ({
  activityId,
  revisionId: uuid('9e', 1),
  number: n,
  title,
  publishedAt: '2026-12-15T00:00:00.000Z',
  variants: [],
  levels: null,
})

/** As bibliotecas da pessoa, com o acervo paginado pelo `limit` do pedido, como o BFF. */
function rede(acervos: Record<string, [string, string][]>) {
  const nomes = Object.keys(acervos)
  const urls: string[] = []
  const buscar = async (url: string) => {
    urls.push(url)
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: {
          items: nomes.map((title, i) => ({
            libraryId: uuid('9d', i + 1),
            title,
            description: '',
            libraryLicenseId: uuid('9f', i + 1),
          })),
          nextCursor: null,
          hasMore: false,
        },
        attempts: [],
      })
    const match = /\/api\/bibliotecas\/acervo\/([^?]+)\?(.*)$/.exec(url)
    const i = nomes.findIndex((_, k) => uuid('9d', k + 1) === match?.[1])
    const todos = (acervos[nomes[i] ?? ''] ?? []).map(([id, t], k) => item(id, t, k + 1))
    const pedido = new URLSearchParams(match?.[2])
    const depois = pedido.get('after')
    const limite = Number(pedido.get('limit') ?? 20)
    const inicio = depois
      ? todos.findIndex((x) => x.activityId === (JSON.parse(depois) as { id: string }).id) + 1
      : 0
    const parte = todos.slice(inicio, inicio + limite)
    const fim = inicio + limite >= todos.length
    return Response.json({
      items: parte,
      nextCursor: fim
        ? null
        : {
            kind: 'activities',
            libraryId: match?.[1],
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: parte.at(-1)?.activityId,
          },
      hasMore: !fim,
    })
  }
  return { buscar, urls }
}

test('Treinar: acha a biblioteca do Básico do Realizador e abre o mapa no jogo; sem ela, some', async () => {
  const { buscar } = rede({
    'Avaliação reservada · Prova intermediária · Realizador': [[uuid('9b', 999), 'Prova']],
    'Matemática · Realizador · Básico': acervo,
  })
  const jogos = await jogosDeMatematica('realizador', ['basico'], buscar)
  // O jogo pelo número (a prova sem destino) e pela posição do jogo escrito na questão.
  expect(Object.keys(jogos)).toHaveLength(50)
  expect(jogos[18]).toBe(`/bibliotecas/${uuid('9d', 2)}?jogo=18`)
  const incompleta = rede({ 'Matemática · Realizador · Básico': acervo.slice(0, 100) })
  expect(await jogosDeMatematica('realizador', ['basico'], incompleta.buscar)).toEqual({})
})

test('a ficha da prova pela biblioteca do mapa único; sem ela (ou a olímpica do Visionário), null', async () => {
  expect(PROVAS.aberta.slug).toBe('avaliacao-realizador-aberta')
  expect(PROVAS.olimpica.slug).toBe('avaliacao-obmep-3-fase-1-realizador')
  const { buscar } = rede({
    'Avaliação reservada · OBMEP 3 · 1ª fase': [[uuid('9b', 1), 'Simulado · OBMEP 3 · 1ª fase']],
    [PROVAS.aberta.titulo]: [[uuid('9b', 2), 'Simulado · Prova intermediária · questão aberta']],
  })
  expect(await fichaDaProvaDoRealizador('aberta', buscar)).toBe(
    `/bibliotecas/atividade/${uuid('9b', 2)}?revisao=${uuid('9e', 1)}&biblioteca=${uuid('9d', 2)}`,
  )
  expect(await fichaDaProvaDoRealizador('olimpica', buscar)).toBeNull()
  const caiu = async () => new Response('{}', { status: 503 })
  expect(await fichaDaProvaDoRealizador('base', caiu)).toBeNull()
})
