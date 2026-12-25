/**
 * Importa e publica bibliotecas pelas rotas do próprio Admin, com a sessão de quem está logado.
 * Uso: `docs/operations/publicar-bibliotecas.md`. Roda dentro de uma página do Admin aberto.
 *
 * São duas fases, nesta ordem, porque a prévia vence quando a biblioteca muda:
 *   1. importar todas as partes de todas as bibliotecas;
 *   2. por atividade: prévia, revisão e publicação.
 * Pode parar e recomeçar: o que já está publicado com o mesmo conteúdo é pulado.
 */
export const RAIZ = '/api/activity-library'

/**
 * Quantas chamadas por minuto o gateway aceita em cada rota (`activity-library-routes.ts`), com folga.
 * Publicar é o mais lento: 20 por minuto. São umas 3 horas e meia para 4 mil atividades.
 */
export const POR_MINUTO = [
  [/^POST .*\/manifests\/apply$/, 9],
  [/^POST .*\/publish$/, 19],
  [/^POST .*\/manifests\/preview$/, 28],
  [/^POST .*\/reviews$/, 28],
  [/^POST .*\/previews$/, 56],
  [/^GET /, 110],
]

/** Segura cada chamada até a vez dela, para não bater no limite do gateway. */
export function comRitmo(
  chamar,
  agora = Date.now,
  esperar = (ms) => new Promise((ok) => setTimeout(ok, ms)),
) {
  const vez = new Map()
  return async (caminho, metodo = 'GET', corpo) => {
    const regra = POR_MINUTO.find(([rota]) => rota.test(`${metodo} ${caminho}`))
    if (regra) {
      // Cada leitura tem o seu limite: rascunho, revisões e prévia não dividem a mesma conta.
      const conta = metodo === 'GET' ? caminho.replace(/[0-9a-f-]{36}/g, ':id') : String(regra[0])
      const quando = Math.max(agora(), vez.get(conta) ?? 0)
      vez.set(conta, quando + 60_000 / regra[1])
      if (quando > agora()) await esperar(quando - agora())
    }
    return chamar(caminho, metodo, corpo)
  }
}

export async function chamarAdmin(caminho, metodo = 'GET', corpo) {
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(RAIZ + caminho, {
      method: metodo,
      headers: { 'content-type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
    // Muitas chamadas seguidas ou serviço reiniciando: espera e repete o MESMO pedido (o requestId protege).
    if ([429, 502, 503, 504].includes(r.status) && tentativa < 9) {
      await new Promise((ok) => setTimeout(ok, 2500 * tentativa))
      continue
    }
    const valor = await r.json().catch(() => null)
    if (!r.ok) {
      const e = valor?.error ?? valor
      throw Error(
        `${metodo} ${caminho}: ${r.status} ${e?.code ?? ''} ${String(e?.message ?? '').slice(0, 300)}`,
      )
    }
    return valor
  }
}

/** Fase 1: aplica um manifesto. Conflito para tudo: ninguém decide sozinho o que substituir. */
export async function importar(manifesto, chamar, novoId = () => crypto.randomUUID()) {
  const alvo = { manifest: manifesto, targetLibraryId: null }
  const previa = await chamar('/manifests/preview', 'POST', alvo)
  const conflitos = [
    ...(previa.library.status === 'conflict' ? [previa.library] : []),
    ...previa.items.filter((i) => i.status === 'conflict'),
  ]
  if (conflitos.length)
    throw Error(
      `Conflito em ${manifesto.library?.slug ?? manifesto.key}: ` +
        conflitos.map((c) => `${c.key} (${c.reason ?? 'sem motivo'})`).join('; '),
    )
  const feito = await chamar('/manifests/apply', 'POST', {
    ...alvo,
    operationId: novoId(),
    expectedFingerprint: previa.fingerprint,
    resolutions: [],
  })
  return { biblioteca: feito.libraryId, itens: feito.items }
}

/** Fase 2: publica o rascunho de uma atividade. Devolve `publicada` ou `igual`. */
export async function publicarAtividade(item, resumo, chamar, novoId = () => crypto.randomUUID()) {
  const rascunho = await chamar(`/drafts/${item.draftId}`)
  const previa = await chamar(`/drafts/${rascunho.id}/previews`, 'POST', {
    requestId: novoId(),
    draftId: rascunho.id,
    expectedVersion: rascunho.version,
  })
  if (!previa.ready)
    throw Error(
      `Prévia com pendência em ${item.key}: ${JSON.stringify(previa.issues).slice(0, 400)}`,
    )
  const revisoes = await chamar(`/activities/${item.activityId}/revisions`)
  const vigente = revisoes.find((r) => r.current)
  if (vigente?.contentSha256 === previa.contentSha256) return 'igual'
  const { content } = await chamar(`/previews/${previa.id}`)
  const revisao = await chamar(`/previews/${previa.id}/reviews`, 'POST', {
    requestId: novoId(),
    previewId: previa.id,
    contentSha256: previa.contentSha256,
    decision: 'approved',
    summary: resumo.geral,
    criteria: content.variants.flatMap((v) =>
      content.criteria.map((c) => ({
        variantId: v.id,
        criterionId: c.id,
        baseline: 'not_met',
        solution: 'met',
        note: resumo.criterio,
      })),
    ),
  })
  await chamar(`/drafts/${rascunho.id}/publish`, 'POST', {
    requestId: novoId(),
    draftId: rascunho.id,
    expectedVersion: rascunho.version,
    expectedCurrentRevisionId: vigente?.id ?? null,
    previewId: previa.id,
    contentSha256: previa.contentSha256,
    reviewId: revisao.id,
  })
  return 'publicada'
}

/** As duas fases, com até `juntas` atividades ao mesmo tempo. Uma falha não esconde as outras. */
export async function publicarTudo({
  manifestos,
  resumo,
  chamar = comRitmo(chamarAdmin),
  juntas = 6,
  conta,
}) {
  const estado = conta ?? {}
  Object.assign(estado, {
    fase: 'importar',
    partes: 0,
    itens: 0,
    publicada: 0,
    igual: 0,
    falhas: [],
  })
  const itens = new Map()
  for (const m of manifestos) {
    for (const i of (await importar(m, chamar)).itens) itens.set(i.draftId, i)
    estado.partes++
  }
  estado.itens = itens.size
  estado.fase = 'publicar'
  const fila = [...itens.values()]
  await Promise.all(
    Array.from({ length: juntas }, async () => {
      for (let i = fila.shift(); i; i = fila.shift())
        try {
          estado[await publicarAtividade(i, resumo, chamar)]++
        } catch (e) {
          estado.falhas.push({ key: i.key, erro: String(e.message ?? e) })
        }
    }),
  )
  estado.fase = 'fim'
  return estado
}
