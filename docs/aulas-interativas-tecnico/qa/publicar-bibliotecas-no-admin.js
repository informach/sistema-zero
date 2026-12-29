/**
 * Importa e publica bibliotecas pelas rotas do próprio Admin, com a sessão de quem está logado.
 * Uso: `docs/operations/publicar-bibliotecas.md`. Roda dentro de uma página do Admin aberto.
 *
 * São duas fases por biblioteca, nesta ordem, porque a prévia vence quando a biblioteca muda:
 *   1. importar todas as partes dela;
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
  [/^POST .*\/publish$/, 18],
  [/^POST .*\/manifests\/preview$/, 28],
  [/^POST .*\/reviews$/, 28],
  [/^POST .*\/previews$/, 56],
  [/^GET /, 110],
]

/** O erro de quem foi recusado por excesso de pedidos. */
export function recusado(mensagem) {
  return Object.assign(Error(mensagem), { status: 429 })
}

/**
 * Segura cada chamada até a vez dela, para não bater no limite do gateway. O gateway conta também o
 * pedido recusado: se cada chamada repetisse por si, o limite nunca esvaziaria. Por isso, numa recusa,
 * TODAS as chamadas daquela rota param por uma janela inteira e voltam em fila, no mesmo ritmo.
 */
export function comRitmo(
  chamar,
  agora = Date.now,
  esperar = (ms) => new Promise((ok) => setTimeout(ok, ms)),
) {
  const vez = new Map()
  const pausa = new Map()
  const JANELA = 61_000
  const minhaVez = async (conta, porMinuto) => {
    for (;;) {
      const quando = Math.max(agora(), vez.get(conta) ?? 0, pausa.get(conta) ?? 0)
      vez.set(conta, quando + 60_000 / porMinuto)
      if (quando > agora()) await esperar(quando - agora())
      // Uma recusa que chegou durante a espera manda de volta para a fila.
      if (agora() >= (pausa.get(conta) ?? 0)) return
    }
  }
  return async (caminho, metodo = 'GET', corpo) => {
    const regra = POR_MINUTO.find(([rota]) => rota.test(`${metodo} ${caminho}`))
    // Cada leitura tem o seu limite: rascunho, revisões e prévia não dividem a mesma conta.
    const conta =
      !regra || metodo === 'GET'
        ? `${metodo} ${caminho.replace(/[0-9a-f-]{36}/g, ':id')}`
        : String(regra[0])
    for (let tentativa = 1; ; tentativa++) {
      await minhaVez(conta, regra?.[1] ?? 600)
      try {
        return await chamar(caminho, metodo, corpo)
      } catch (e) {
        if (e?.status !== 429 || tentativa >= 10) throw e
        pausa.set(conta, agora() + JANELA)
      }
    }
  }
}

export async function chamarAdmin(caminho, metodo = 'GET', corpo) {
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(RAIZ + caminho, {
      method: metodo,
      headers: { 'content-type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
    if (r.status === 429) throw recusado(`${metodo} ${caminho}: 429`)
    // Serviço reiniciando: espera e repete o MESMO pedido (o requestId protege).
    if ([502, 503, 504].includes(r.status) && tentativa < 9) {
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

/**
 * Os dados que estão lá são iguais aos do arquivo, e só falta o nome da criança (`learner`)? Então
 * substituir não apaga nada de ninguém. Qualquer outra diferença é decisão de uma pessoa.
 */
function soFaltaONomeDaCrianca({ current, incoming }) {
  if (!current || !incoming || current.learner) return false
  const campos = new Set([...Object.keys(current), ...Object.keys(incoming)])
  campos.delete('learner')
  return [...campos].every(
    (c) => JSON.stringify(current[c] ?? null) === JSON.stringify(incoming[c] ?? null),
  )
}

/** Fase 1: aplica um manifesto. Conflito para a biblioteca: o roteiro não decide o que substituir. */
export async function importar(manifesto, chamar, novoId = () => crypto.randomUUID()) {
  const alvo = { manifest: manifesto, targetLibraryId: null }
  const previa = await chamar('/manifests/preview', 'POST', alvo)
  const b = previa.library
  const seguro = b.status === 'conflict' && soFaltaONomeDaCrianca(b)
  const conflitos = [
    ...(b.status === 'conflict' && !seguro ? [b] : []),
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
    resolutions: seguro
      ? [{ kind: 'library', sourceNamespace: b.sourceNamespace, key: b.key, action: 'replace' }]
      : [],
  })
  // O Members cria o rascunho na versão 1 e só incrementa ao substituir conteúdo.
  // Guarde a versão da importação antes de a atividade esperar na fila de publicação.
  const chave = (i) => JSON.stringify([i.sourceNamespace, i.key])
  const antes = new Map(previa.items.map((i) => [chave(i), i]))
  const itens = feito.items.map((item) => {
    const origem = antes.get(chave(item))
    if (
      !origem ||
      (origem.draftId !== null && item.draftId !== origem.draftId) ||
      !['created', 'updated', 'unchanged'].includes(item.status)
    )
      throw Error(`Confira o rascunho importado de ${item.key}.`)
    const versaoImportada =
      item.status === 'unchanged' ? origem.draftVersion : (origem.draftVersion ?? 0) + 1
    return { ...item, versaoImportada }
  })
  return { biblioteca: feito.libraryId, itens }
}

/** Fase 2: publica o rascunho de uma atividade. Devolve `publicada` ou `igual`. */
export async function publicarAtividade(item, resumo, chamar, novoId = () => crypto.randomUUID()) {
  const rascunho = await chamar(`/drafts/${item.draftId}`)
  if (
    rascunho.id !== item.draftId ||
    !Number.isSafeInteger(item.versaoImportada) ||
    rascunho.version !== item.versaoImportada
  )
    throw Error(
      `O rascunho de ${item.key} mudou depois da importação. Confira a edição antes de publicar.`,
    )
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

/** Os arquivos de cada biblioteca juntos, na ordem em que a biblioteca aparece primeiro. */
function porBiblioteca(manifestos) {
  const grupos = new Map()
  manifestos.forEach((m, n) => {
    const nome = m.library?.slug ?? m.key ?? `arquivo ${n + 1}`
    grupos.set(nome, [...(grupos.get(nome) ?? []), m])
  })
  return [...grupos]
}

/**
 * As duas fases, uma biblioteca atrás da outra: enquanto uma é publicada, as próximas já são
 * importadas (as rotas têm limites separados). Uma biblioteca só entra na fila de publicação depois
 * de TODAS as partes dela, senão a prévia vence. Até `juntas` atividades ao mesmo tempo. Uma falha, de
 * importação ou de publicação, fica em `falhas` na hora e não segura as outras bibliotecas.
 */
export async function publicarTudo({
  manifestos,
  resumo,
  chamar = comRitmo(chamarAdmin),
  juntas = 6,
  conta,
}) {
  const estado = conta ?? {}
  Object.assign(estado, {
    fase: 'publicar',
    partes: 0,
    itens: 0,
    publicada: 0,
    igual: 0,
    falhas: [],
    bibliotecas: {},
  })
  const fila = []
  let importando = true
  let acordar = []
  const avisar = () => {
    for (const ok of acordar) ok()
    acordar = []
  }
  const importador = async () => {
    for (const [nome, partes] of porBiblioteca(manifestos)) {
      try {
        const itens = new Map()
        for (const m of partes) {
          for (const i of (await importar(m, chamar)).itens) itens.set(i.draftId, i)
          estado.partes++
        }
        estado.itens += itens.size
        estado.bibliotecas[nome] = { itens: itens.size, publicada: 0, igual: 0, falhas: 0 }
        fila.push(...[...itens.values()].map((item) => ({ nome, item })))
        avisar()
      } catch (e) {
        estado.falhas.push({ biblioteca: nome, key: 'importação', erro: String(e.message ?? e) })
      }
    }
    importando = false
    avisar()
  }
  const publicador = async () => {
    for (;;) {
      const vez = fila.shift()
      if (!vez) {
        if (!importando) return
        await new Promise((ok) => acordar.push(ok))
        continue
      }
      const daBiblioteca = estado.bibliotecas[vez.nome]
      try {
        const situacao = await publicarAtividade(vez.item, resumo, chamar)
        estado[situacao]++
        daBiblioteca[situacao]++
      } catch (e) {
        daBiblioteca.falhas++
        estado.falhas.push({
          biblioteca: vez.nome,
          key: vez.item.key,
          erro: String(e.message ?? e),
        })
      }
    }
  }
  await Promise.all([importador(), ...Array.from({ length: juntas }, publicador)])
  estado.fase = 'fim'
  return estado
}
