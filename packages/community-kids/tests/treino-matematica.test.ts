import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  FAIXAS_COM_TREINO,
  JOGOS_DE_MATEMATICA,
  NIVEIS_DE_MATEMATICA,
} from '@sistemazero/core/activity-games/jogos-de-matematica'
import { libraryLearnerName } from '@sistemazero/core/activity-library'
import { chaveDoJogo } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/treino-computacao'
import doAno from '../src/components/kids/construtor/matematica/ids-jogos-do-ano.generated.json'
import { constructorLevel } from '../src/components/kids/construtor/matematica/niveis'
import { jogosDeMatematica } from '../src/lib/simulado-treino'
import { catalogues } from './support/catalogos-matematica'

const uuid = (prefix: string, n: number) =>
  `${prefix.padEnd(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`

type Faixa = Exclude<(typeof FAIXAS_COM_TREINO)[number], 'explorador'>
/** No Explorador cada jogo tem a sua ficha: conferido em `explorador-simulado.test.ts`. */
const FAIXAS = FAIXAS_COM_TREINO.filter((faixa): faixa is Faixa => faixa !== 'explorador')
type Nivel = (typeof NIVEIS_DE_MATEMATICA)[number]
/** O nome do mapa em `niveis.ts`; o Construtor não tem prefixo. */
const mapaDe = (faixa: Faixa, nivel: Nivel) =>
  faixa === 'construtor'
    ? nivel
    : faixa === 'inventor' && nivel === 'basico'
      ? 'inventor'
      : `${faixa}-${nivel}`
const casosDoConstrutor = (
  JSON.parse(
    readFileSync(
      resolve(import.meta.dir, '../src/components/kids/construtor/matematica/casos.json'),
      'utf8',
    ),
  ) as { id: string; atividade: string }[]
).map((c): [string, string] => [c.id, c.atividade])
const acervoDe = (faixa: Faixa, nivel: Nivel): [string, string][] => [
  ...acervoDoQuadro(faixa, nivel),
  // No Construtor, os 14 jogos do conteúdo do ano vêm depois dos 25 do quadro.
  ...(faixa === 'construtor'
    ? doAno[nivel].map((id, i): [string, string] => [id, `Jogo do ano ${i + 1}`])
    : []),
]
function acervoDoQuadro(faixa: Faixa, nivel: Nivel): [string, string][] {
  const mapa = mapaDe(faixa, nivel)
  if (mapa === 'basico') return [...new Map(casosDoConstrutor)]
  const itens = catalogues[mapa as keyof typeof catalogues]
  return [...new Map(itens.map((c) => [c.id, c.atividade] as const))]
}

/** As bibliotecas da pessoa, com o acervo de 20 em 20 como o BFF. */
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
            // Como no servidor: o endereço fixo e o nome que a criança lê.
            slug: title,
            title: libraryLearnerName(title)?.title ?? title,
            description: '',
            libraryLicenseId: uuid('9f', i + 1),
          })),
          nextCursor: null,
          hasMore: false,
        },
        attempts: [],
      })
    const [, id, query] = /\/acervo\/([^?]+)\?(.*)$/.exec(url) ?? []
    const todos = acervos[nomes[nomes.findIndex((_, k) => uuid('9d', k + 1) === id)] ?? ''] ?? []
    const pedido = new URLSearchParams(query)
    const depois = pedido.get('after')
    const limite = Number(pedido.get('limit') ?? 20)
    const de = depois ? todos.findIndex(([x]) => x === JSON.parse(depois).id) + 1 : 0
    const parte = todos.slice(de, de + limite)
    const fim = de + limite >= todos.length
    return Response.json({
      items: parte.map(([activityId, title], i) => ({
        activityId,
        revisionId: uuid('9e', i + 1),
        number: i + 1,
        title,
        publishedAt: '2026-12-15T00:00:00.000Z',
        variants: [],
        levels: null,
      })),
      nextCursor: fim
        ? null
        : {
            kind: 'activities',
            libraryId: id,
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: parte.at(-1)?.[0],
          },
      hasMore: !fim,
    })
  }
  return { buscar, urls }
}
const biblioteca = (faixa: Faixa, nivel: Nivel) => `matematica-${faixa}-${nivel}`

test('uma função para as cinco faixas: o endereço de cada jogo dos três níveis', async () => {
  for (const faixa of FAIXAS) {
    const acervos = Object.fromEntries(
      NIVEIS_DE_MATEMATICA.map((nivel) => [biblioteca(faixa, nivel), acervoDe(faixa, nivel)]),
    )
    const jogos = await jogosDeMatematica(faixa, NIVEIS_DE_MATEMATICA, rede(acervos).buscar)
    for (const [k, nivel] of NIVEIS_DE_MATEMATICA.entries()) {
      // A biblioteca é a que o mapa reconhece como este nível.
      const itens = acervoDe(faixa, nivel).map(([activityId, title]) => ({ activityId, title }))
      expect(constructorLevel(itens)).toBe(mapaDe(faixa, nivel) as keyof typeof catalogues)
      const total = JOGOS_DE_MATEMATICA[faixa][nivel].length
      for (const n of [1, total])
        expect(jogos[chaveDoJogo(nivel, n)]).toBe(`/bibliotecas/${uuid('9d', k + 1)}?jogo=${n}`)
      expect(jogos[chaveDoJogo(nivel, total + 1)]).toBeUndefined()
    }
    // A prova sem destino acha o jogo do Básico só pelo número.
    expect(jogos[7]).toBe(`/bibliotecas/${uuid('9d', 1)}?jogo=7`)
  }
})

test('nível fora do alcance da pessoa: nenhum endereço dele, e nunca o de outro nível', async () => {
  const { buscar, urls } = rede({
    [biblioteca('realizador', 'basico')]: acervoDe('realizador', 'basico'),
    [biblioteca('realizador', 'avancado')]: acervoDe('realizador', 'avancado').slice(0, 60),
    [biblioteca('visionario', 'intermediario')]: acervoDe('visionario', 'intermediario'),
  })
  const jogos = await jogosDeMatematica(
    'realizador',
    ['basico', 'intermediario', 'avancado'],
    buscar,
  )
  expect(jogos[chaveDoJogo('basico', 7)]).toBe(`/bibliotecas/${uuid('9d', 1)}?jogo=7`)
  expect(jogos[chaveDoJogo('intermediario', 7)]).toBeUndefined()
  expect(jogos[chaveDoJogo('avancado', 7)]).toBeUndefined()
  // Só lê os níveis que a correção usa.
  const antes = urls.length
  await jogosDeMatematica('realizador', ['basico'], buscar)
  expect(urls.length - antes).toBe(1 + Math.ceil(acervoDe('realizador', 'basico').length / 100))
  const caiu = async () => new Response('{}', { status: 503 })
  await expect(jogosDeMatematica('realizador', ['avancado'], caiu)).rejects.toThrow()
})

test('Construtor: antes de os jogos do ano chegarem, o Treinar oferece só os 25 do quadro', async () => {
  const jogosCom = (acervo: [string, string][]) =>
    jogosDeMatematica(
      'construtor',
      ['avancado'],
      rede({ [biblioteca('construtor', 'avancado')]: acervo }).buscar,
    )
  const quadro = acervoDoQuadro('construtor', 'avancado')
  expect(Object.keys(await jogosCom(quadro))).toHaveLength(25)
  expect(Object.keys(await jogosCom(acervoDe('construtor', 'avancado')))).toHaveLength(39)
  // Com só uma parte deles publicada, o mapa não abre, e o botão some.
  expect(await jogosCom(acervoDe('construtor', 'avancado').slice(0, -1))).toEqual({})
})
