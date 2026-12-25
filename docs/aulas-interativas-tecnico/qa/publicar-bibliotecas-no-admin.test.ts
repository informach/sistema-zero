import { describe, expect, test } from 'bun:test'
import {
  comRitmo,
  importar,
  publicarAtividade,
  publicarTudo,
} from './publicar-bibliotecas-no-admin.js'

const RESUMO = { geral: 'Revisão de teste', criterio: 'Conferido' }

/** Um Admin de mentira: guarda o que foi pedido e aplica as mesmas travas do servidor. */
function admin(publicado: Record<string, string | null>, conteudo: Record<string, string>) {
  const pedidos: Array<{ caminho: string; metodo: string; corpo: any }> = []
  const vigente = new Map(Object.entries(publicado))
  let versaoDaBiblioteca = 1
  const previas = new Map<string, { sha: string; biblioteca: number; id: string }>()
  const chamar = async (caminho: string, metodo = 'GET', corpo?: any) => {
    pedidos.push({ caminho, metodo, corpo })
    const [, tipo, id, acao] = caminho.split('/')
    if (caminho === '/manifests/preview')
      return {
        fingerprint: 'f',
        library: {
          status: corpo.manifest.conflito ? 'conflict' : 'update',
          key: 'b',
          reason: 'editada',
        },
        items: corpo.manifest.activities.map((key: string) => ({ key, status: 'update' })),
      }
    if (caminho === '/manifests/apply') {
      versaoDaBiblioteca++
      return {
        libraryId: 'b',
        items: corpo.manifest.activities.map((key: string) => ({
          key,
          draftId: key,
          activityId: key,
        })),
      }
    }
    if (tipo === 'drafts' && !acao) return { id, version: 4 }
    if (tipo === 'drafts' && acao === 'previews') {
      const p = { id: `p-${id}`, sha: conteudo[id!]!, biblioteca: versaoDaBiblioteca }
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
      if (previas.get(corpo.previewId)!.biblioteca !== versaoDaBiblioteca)
        throw Error('PREVIEW_STALE')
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
    await publicarAtividade({ draftId: 'um', activityId: 'um', key: 'um' }, RESUMO, a.chamar)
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
  const intervalo = 60_000 / 19
  expect(feitas.map(([, quando]) => Math.round(quando))).toEqual([
    0,
    Math.round(intervalo),
    Math.round(intervalo * 2),
  ])
  const antes = relogio
  await chamar(`/drafts/${id}`)
  expect(relogio).toBe(antes)
})
