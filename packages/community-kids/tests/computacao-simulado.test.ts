import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import {
  chaveDoJogo,
  JOGOS_DE_COMPUTACAO,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/treino-computacao'
import { tentativaDoSimulado } from '../../member-shell/tests/support/simulado-falso'
import { ehSimuladoDoArquiteto } from '../src/components/kids/arquiteto/simulado'
import { ehSimuladoDoConstrutor } from '../src/components/kids/construtor/simulado'
import { ehSimuladoDoExplorador } from '../src/components/kids/explorador/simulado'
import { ehSimuladoDoInventor } from '../src/components/kids/inventor/simulado'
import { ehSimuladoDoRealizador } from '../src/components/kids/realizador/simulado'
import { ehSimuladoDoVisionario } from '../src/components/kids/visionario/simulado'
import { jogosDeComputacao } from '../src/lib/simulado-treino'

const DETECTORES = {
  explorador: ehSimuladoDoExplorador,
  construtor: ehSimuladoDoConstrutor,
  inventor: ehSimuladoDoInventor,
  arquiteto: ehSimuladoDoArquiteto,
  visionario: ehSimuladoDoVisionario,
  realizador: ehSimuladoDoRealizador,
} as const

/** O conteúdo que a pessoa recebe do simulado final de Computação da faixa. */
function conteudoDaProva(faixa: keyof typeof DETECTORES) {
  const manifesto = parseActivityManifestJson(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../docs/aulas-interativas/${faixa}/computacao/avaliacoes/computacao-${faixa}-simulado-final.json`,
      ),
      'utf8',
    ),
  )
  if (manifesto.kind !== 'library') throw Error('Simulado sem biblioteca')
  return tentativaDoSimulado(
    ActivityPublicationContentSchema.parse(
      materializeActivityManifestContent(manifesto.activities[0]!.content, () => randomUUID()),
    ),
  ).view().content
}

const FAIXAS = Object.keys(DETECTORES) as (keyof typeof DETECTORES)[]
test.each(FAIXAS)('o simulado de Computação do %s abre só na casca da faixa', (faixa) => {
  const content = conteudoDaProva(faixa)
  const abre = (c: typeof content) => FAIXAS.filter((outra) => DETECTORES[outra](c))
  expect(abre(content)).toEqual([faixa])
  // Com a classificação pedagógica, a faixa vem escrita: o resultado é o mesmo.
  expect(abre({ ...content, ageBand: faixa })).toEqual([faixa])
  expect(abre({ ...content, interactionPolicy: { mode: 'practice' } })).toEqual([])
  // Sem saber a matéria, não há como deduzir a faixa: fica no player de atividades.
  expect(abre({ ...content, assessmentSubject: undefined })).toEqual([])
})

const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
/** As bibliotecas de Computação de verdade (título e jogos), como o BFF entrega. */
const BIBLIOTECAS = FAIXAS.flatMap((faixa) =>
  NIVEIS.map((nivel) => {
    const manifesto = parseActivityManifestJson(
      readFileSync(
        resolve(
          import.meta.dir,
          `../../../docs/aulas-interativas/${faixa}/bibliotecas/computacao/${nivel}.json`,
        ),
        'utf8',
      ),
    )
    if (manifesto.kind !== 'library') throw Error('Nível sem biblioteca')
    return {
      faixa,
      nivel,
      title: manifesto.library.title,
      jogos: manifesto.activities.map((a) => a.content.title),
    }
  }),
)
const buscarEm = (bibliotecas: typeof BIBLIOTECAS) => async (url: string) => {
  if (url.startsWith('/api/bibliotecas?'))
    return Response.json({
      libraries: {
        items: bibliotecas.map(({ title }, i) => ({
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
  const id = /\/acervo\/([^?]+)/.exec(url)?.[1]
  const jogos = bibliotecas.find((_, i) => uuid('9d', i + 1) === id)?.jogos ?? []
  return Response.json({
    items: jogos.map((title, i) => ({
      activityId: uuid('9b', i + 1),
      revisionId: uuid('9e', 1),
      number: i + 1,
      title,
      publishedAt: '2026-12-15T00:00:00.000Z',
      variants: [],
      levels: null,
    })),
    nextCursor: null,
    hasMore: false,
  })
}

test.each(FAIXAS)('Treinar leva a um jogo que existe, no nível certo · %s', async (faixa) => {
  const jogos = await jogosDeComputacao(faixa, buscarEm(BIBLIOTECAS))
  for (const [nivel, numero, titulo] of Object.values(JOGOS_DE_COMPUTACAO[faixa])) {
    const i = BIBLIOTECAS.findIndex((b) => b.faixa === faixa && b.nivel === nivel)
    expect(BIBLIOTECAS[i]?.jogos[numero - 1]).toBe(titulo)
    expect(jogos[chaveDoJogo(nivel, numero)]).toBe(
      `/bibliotecas/${uuid('9d', i + 1)}?jogo=${numero}`,
    )
  }
})

test('Treinar some no nível que a pessoa não alcança', async () => {
  const soBasico = BIBLIOTECAS.filter((b) => b.faixa === 'construtor' && b.nivel === 'basico')
  const jogos = await jogosDeComputacao('construtor', buscarEm(soBasico))
  expect(jogos[chaveDoJogo('basico', 1)]).toBe(`/bibliotecas/${uuid('9d', 1)}?jogo=1`)
  expect(jogos[chaveDoJogo('intermediario', 1)]).toBeUndefined()
  expect(await jogosDeComputacao('inventor', buscarEm(soBasico))).toEqual({})
})
