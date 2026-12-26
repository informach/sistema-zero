import { describe, expect, test } from 'bun:test'
import {
  comRitmo,
  importar,
  publicarAtividade,
  publicarTudo,
  recusado,
} from './publicar-bibliotecas-no-admin.js'

const RESUMO = { geral: 'Revisão de teste', criterio: 'Conferido' }

/** Um Admin de mentira: guarda o que foi pedido e aplica as mesmas travas do servidor. */
function admin(publicado: Record<string, string | null>, conteudo: Record<string, string>) {
  const pedidos: Array<{ caminho: string; metodo: string; corpo: any }> = []
  const vigente = new Map(Object.entries(publicado))
  const versoes = new Map<string, number>()
  const donaDe = new Map<string, string>()
  const previas = new Map<string, { sha: string; biblioteca: number; id: string }>()
  const versao = (atividade: string) => versoes.get(donaDe.get(atividade) ?? 'b') ?? 1
  const chamar = async (caminho: string, metodo = 'GET', corpo?: any) => {
    pedidos.push({ caminho, metodo, corpo })
    const [, tipo, id, acao] = caminho.split('/')
    if (caminho === '/manifests/preview')
      return {
        fingerprint: 'f',
        library: {
          status: corpo.manifest.conflito || corpo.manifest.la ? 'conflict' : 'update',
          key: 'b',
          sourceNamespace: 'ns',
          reason: 'editada',
          current: corpo.manifest.la ?? { title: 'Editada lá', description: 'd' },
          incoming: { title: 'A', description: 'd', learner: { title: 'O Rio' } },
        },
        items: corpo.manifest.activities.map((key: string) => ({
          key,
          sourceNamespace: 'ns',
          status: 'update',
          draftVersion: 3,
          draftId: key,
        })),
      }
    if (caminho === '/manifests/apply') {
      const biblioteca = corpo.manifest.library?.slug ?? 'b'
      versoes.set(biblioteca, (versoes.get(biblioteca) ?? 1) + 1)
      for (const key of corpo.manifest.activities) donaDe.set(key, biblioteca)
      return {
        libraryId: 'b',
        items: corpo.manifest.activities.map((key: string) => ({
          key,
          draftId: key,
          sourceNamespace: 'ns',
          status: 'updated',
          activityId: key,
        })),
      }
    }
    if (tipo === 'drafts' && !acao) return { id, version: 4 }
    if (tipo === 'drafts' && acao === 'previews') {
      const p = { id: `p-${id}`, sha: conteudo[id!]!, biblioteca: versao(id!) }
      previas.set(p.id, p)
      return { id: p.id, ready: id !== 'pendente', contentSha256: p.sha, issues: [{ code: 'X' }] }
    }
    if (tipo === 'activities')
      return vigente.get(id!)
        ? [{ id: `r-${id}`, current: true, contentSha256: vigente.get(id!) }]
        : []
    if (tipo === 'previews' && !acao)
      return { content: { variants: [{ id: 'v1' }, { id: 'v2' }], criteria: [{ id: 'c1' }] } }
    if (tipo === 'previews') return { id: `rev-${id}` }
    if (acao === 'publish') {
      if (previas.get(corpo.previewId)!.biblioteca !== versao(id!)) throw Error('PREVIEW_STALE')
      const atual = vigente.get(id!) ? `r-${id}` : null
      if (corpo.expectedCurrentRevisionId !== atual) throw Error('VERSION_CONFLICT')
      vigente.set(id!, corpo.contentSha256)
      return {}
    }
    throw Error(`rota inesperada ${caminho}`)
  }
  return { chamar, pedidos, vigente }
}

describe('publicar bibliotecas pelo Admin', () => {
  test('troca a versão publicada, estreia a nova e pula a que não mudou', async () => {
    const a = admin(
      { um: 'velho', dois: 'igual', tres: null },
      { um: 'novo', dois: 'igual', tres: 'novo3' },
    )
    const manifestos = [{ activities: ['um', 'dois'] }, { activities: ['tres'] }]
    const fim = await publicarTudo({
      manifestos,
      resumo: RESUMO,
      chamar: a.chamar,
      conta: undefined,
    })
    expect(fim).toMatchObject({
      fase: 'fim',
      partes: 2,
      itens: 3,
      publicada: 2,
      igual: 1,
      falhas: [],
    })
    expect(Object.fromEntries(a.vigente)).toEqual({ um: 'novo', dois: 'igual', tres: 'novo3' })
    // Todas as partes entram antes da primeira prévia: importar depois deixaria a prévia vencida.
    const ordem = a.pedidos.map((p) => p.caminho)
    expect(ordem.lastIndexOf('/manifests/apply')).toBeLessThan(
      ordem.findIndex((c) => c.endsWith('/previews')),
    )
  })

  test('recomeçar depois de pronto não publica nada de novo', async () => {
    const a = admin({ um: null }, { um: 'novo' })
    const pedido = {
      manifestos: [{ activities: ['um'] }],
      resumo: RESUMO,
      chamar: a.chamar,
      conta: undefined,
    }
    await publicarTudo(pedido)
    expect(await publicarTudo(pedido)).toMatchObject({ publicada: 0, igual: 1 })
  })

  test('a revisão responde por cada variante e critério', async () => {
    const a = admin({ um: null }, { um: 'novo' })
    await publicarAtividade(
      { draftId: 'um', activityId: 'um', key: 'um', versaoImportada: 4 },
      RESUMO,
      a.chamar,
    )
    const revisao = a.pedidos.find((p) => p.caminho.endsWith('/reviews'))!.corpo
    expect(revisao.criteria.map((c: any) => [c.variantId, c.criterionId])).toEqual([
      ['v1', 'c1'],
      ['v2', 'c1'],
    ])
  })

  test('conflito para antes de aplicar; pendência aparece sem esconder as outras', async () => {
    const a = admin({ um: null, pendente: null }, { um: 'novo', pendente: 'p' })
    await expect(importar({ conflito: true, activities: ['um'] }, a.chamar)).rejects.toThrow(
      'Conflito',
    )
    expect(a.pedidos.some((p) => p.caminho === '/manifests/apply')).toBe(false)
    const fim = await publicarTudo({
      manifestos: [{ activities: ['pendente', 'um'] }],
      resumo: RESUMO,
      chamar: a.chamar,
      conta: undefined,
    })
    expect(fim.publicada).toBe(1)
    expect(fim.falhas.map((f: any) => f.key)).toEqual(['pendente'])
  })
})

test('segura as publicações no ritmo do gateway, sem atrasar as leituras', async () => {
  let relogio = 0
  const feitas: [string, number][] = []
  const chamar = comRitmo(
    async (caminho: string) => {
      feitas.push([caminho, relogio])
    },
    () => relogio,
    async (ms: number) => {
      relogio += ms
    },
  )
  const id = '11111111-1111-4111-8111-111111111111'
  for (let i = 0; i < 3; i++) await chamar(`/drafts/${id}/publish`, 'POST', {})
  const intervalo = 60_000 / 18
  expect(feitas.map(([, quando]) => Math.round(quando))).toEqual([
    0,
    Math.round(intervalo),
    Math.round(intervalo * 2),
  ])
  const antes = relogio
  await chamar(`/drafts/${id}`)
  expect(relogio).toBe(antes)
})

test('publica uma biblioteca enquanto importa a próxima, e só depois de todas as partes dela', async () => {
  const a = admin({}, { um: '1', dois: '2', tres: '3' })
  const parte = (slug: string, key: string) => ({ library: { slug }, activities: [key] })
  const fim = await publicarTudo({
    // As partes de "faisca" chegam separadas na lista; a prévia da primeira venceria.
    manifestos: [parte('faisca', 'um'), parte('rio', 'tres'), parte('faisca', 'dois')],
    resumo: RESUMO,
    chamar: a.chamar,
    conta: undefined,
  })
  expect(fim).toMatchObject({ fase: 'fim', partes: 3, itens: 3, publicada: 3, falhas: [] })
  expect(fim.bibliotecas).toEqual({
    faisca: { itens: 2, publicada: 2, igual: 0, falhas: 0 },
    rio: { itens: 1, publicada: 1, igual: 0, falhas: 0 },
  })
})

test('troca sozinho só quando falta o nome da criança; outra diferença trava só aquela biblioteca', async () => {
  const a = admin({}, { um: '1', dois: '2', tres: '3' })
  const parte = (slug: string, key: string, la?: object) => ({
    library: { slug },
    activities: [key],
    la,
  })
  const fim = await publicarTudo({
    manifestos: [
      parte('sem-nome', 'um', { title: 'A', description: 'd', learner: null }),
      parte('editada', 'dois', { title: 'Mudei aqui', description: 'd' }),
      parte('comum', 'tres'),
    ],
    resumo: RESUMO,
    chamar: a.chamar,
    conta: undefined,
  })
  expect(fim).toMatchObject({ fase: 'fim', partes: 2, publicada: 2 })
  expect(fim.falhas.map((f: any) => [f.biblioteca, f.key])).toEqual([['editada', 'importação']])
  const aplicados = a.pedidos.filter((p) => p.caminho === '/manifests/apply')
  expect(aplicados.map((p) => p.corpo.resolutions)).toEqual([
    [{ kind: 'library', sourceNamespace: 'ns', key: 'b', action: 'replace' }],
    [],
  ])
})

test('recusa por excesso: a rota inteira espera a janela esvaziar e ninguém falha', async () => {
  let relogio = 0
  const dormindo: Array<{ quando: number; ok: () => void }> = []
  const pedidos: number[] = []
  // O servidor conta também o que recusa, como a janela deslizante do gateway.
  let sujos = 25
  let ultimo = 0
  const chamar = comRitmo(
    async () => {
      if (relogio - ultimo >= 60_000) sujos = 0
      ultimo = relogio
      pedidos.push(relogio)
      if (sujos > 20) {
        sujos++
        throw recusado('429')
      }
      return 'ok'
    },
    () => relogio,
    (ms: number) => new Promise((ok) => dormindo.push({ quando: relogio + ms, ok })),
  )
  let prontas = 0
  const todas = Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      chamar(`/drafts/${i}1111111-1111-4111-8111-111111111111/publish`, 'POST', {}).then(
        () => prontas++,
      ),
    ),
  )
  for (let i = 0; i < 400 && prontas < 6; i++) {
    await new Promise((ok) => setTimeout(ok, 0))
    dormindo.sort((a, b) => a.quando - b.quando)
    const proximo = dormindo.shift()
    if (proximo) {
      relogio = Math.max(relogio, proximo.quando)
      proximo.ok()
    }
  }
  await todas
  expect(prontas).toBe(6)
  // Um pedido recusado, uma janela de silêncio e os seis em fila.
  expect(pedidos).toHaveLength(7)
  expect(pedidos[1]! - pedidos[0]!).toBeGreaterThanOrEqual(61_000)
})

test('a edição de outra pessoa durante a fila não recebe prévia, aprovação nem publicação', async () => {
  const a = admin({}, { um: '1', dois: '2' })
  const chamar = async (caminho: string, metodo = 'GET', corpo?: any) => {
    const resposta = await a.chamar(caminho, metodo, corpo)
    return caminho === '/drafts/um' ? { ...resposta, version: 5 } : resposta
  }
  const resultado = await publicarTudo({
    manifestos: [{ activities: ['um', 'dois'] }],
    resumo: RESUMO,
    chamar,
    conta: undefined,
  })
  expect(resultado.publicada).toBe(1)
  expect(resultado.falhas).toMatchObject([{ key: 'um' }])
  expect(a.pedidos.some((p) => p.caminho === '/drafts/um/previews')).toBe(false)
  expect(a.vigente.has('um')).toBe(false)
  expect(a.vigente.get('dois')).toBe('2')
})

test('a versão prevista respeita o namespace, a criação e a reimportação sem mudança', async () => {
  const chamar = async (caminho: string) =>
    caminho.endsWith('/preview')
      ? {
          library: { status: 'unchanged' },
          fingerprint: 'f',
          items: [
            { key: 'x', sourceNamespace: 'a', draftId: null, draftVersion: null, status: 'create' },
            {
              key: 'x',
              sourceNamespace: 'b',
              draftId: 'id2',
              draftVersion: 7,
              status: 'unchanged',
            },
          ],
        }
      : {
          libraryId: 'b',
          items: [
            { key: 'x', sourceNamespace: 'b', draftId: 'id2', status: 'unchanged' },
            { key: 'x', sourceNamespace: 'a', draftId: 'id1', status: 'created' },
          ],
        }
  const { itens } = await importar({}, chamar)
  expect(itens).toMatchObject([{ versaoImportada: 7 }, { versaoImportada: 1 }])
})
