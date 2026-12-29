// Roda DENTRO do serviço `members` (pelo `railway ssh` de scripts/cursos/lib/railway.ts), falando com
// a API de admin do próprio contêiner. Trilha por faixa (scripts/cursos/trilha-por-faixa.ts):
//   ler:    os cursos do público com os endereços pedidos (com as marcações de cada um) e as trilhas
//           em uso da área e da faixa (com os itens).
//   marcar: grava as marcações de cada curso (faixa, área, BNCC e competências) e devolve o que
//           ficou gravado.
//   trilha: cria a trilha (POST) ou muda os itens (PATCH com a versão lida) e devolve a trilha;
//           recusa mudar uma trilha publicada sem a escolha explícita do plano (`publicada`).
// O planejamento (o que muda) é local, em scripts/cursos/lib/trilha-por-faixa.ts.
export async function run(p) {
  if (process.env.RAILWAY_ENVIRONMENT_ID !== p.ambienteId)
    throw new Error('Contêiner de outro ambiente')
  if (process.env.RAILWAY_SERVICE_NAME !== 'members') throw new Error('Serviço inesperado')
  if (!['kids', 'adult'].includes(p.publico)) throw new Error('Público inválido')
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
  if (!uuid.test(p.ator ?? '')) throw new Error('Ator inválido')
  const base = `http://[::1]:${process.env.PORT}/members/admin`
  const headers = {
    'content-type': 'application/json',
    'x-internal-token': process.env.INTERNAL_API_TOKEN,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-user-id': p.ator,
    'x-auth-user-name': 'Trilha por faixa (scripts/cursos)',
  }
  const call = async (path, method = 'GET', body) => {
    const r = await fetch(base + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(25_000),
    })
    const j = await r.json().catch(() => null)
    if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${JSON.stringify(j).slice(0, 600)}`)
    return j
  }
  const marcacoes = (view) => ({
    ageBand: view.ageBand ?? null,
    allAges: view.allAges === true,
    primaryArea: view.primaryArea ?? null,
    supportCourseId: view.supportCourse?.id ?? null,
    bnccCodes: view.bncc.filter((ref) => ref.from === 'course').map((ref) => ref.code),
    socioSkills: [...view.socioSkills],
  })

  if (p.acao === 'ler') {
    if (!Array.isArray(p.slugs) || p.slugs.length === 0) throw new Error('Diga os cursos')
    const cursos = []
    for (let offset = 0; offset < 5000; offset += 100) {
      const pagina = await call(`/courses?audience=${p.publico}&limit=100&offset=${offset}`)
      cursos.push(...pagina.items.filter((c) => p.slugs.includes(c.slug)))
      if (pagina.items.length < 100) break
    }
    const lidos = []
    for (const c of cursos)
      lidos.push({
        id: c.id,
        slug: c.slug,
        titulo: c.title,
        status: c.status,
        marcacoes: marcacoes(await call(`/courses/${c.id}/band-markings`)),
      })
    const bibliotecas = []
    if (p.bibliotecas?.length) {
      let after = ''
      do {
        const pagina = await call(`/activity-libraries${after}`)
        for (const { id, slug, state } of pagina.items)
          if (p.bibliotecas.includes(slug)) bibliotecas.push({ id, slug, state })
        after = pagina.nextCursor
          ? `?after=${encodeURIComponent(JSON.stringify(pagina.nextCursor))}`
          : ''
      } while (after)
    }
    const matriz = await call('/band-tracks')
    const trilhas = []
    for (const t of matriz.tracks.filter(
      (t) =>
        !t.archived && t.audience === p.publico && t.areaSlug === p.area && t.ageBand === p.faixa,
    )) {
      const view = await call(`/band-tracks/${t.id}`)
      trilhas.push({
        id: view.id,
        name: view.name,
        audience: view.audience,
        areaSlug: view.areaSlug,
        ageBand: view.ageBand,
        archived: view.archived,
        status: view.status,
        version: view.version,
        items: view.items.map((i) => ({
          kind: i.kind,
          id: i.id,
          title: i.title,
          state: i.state,
          challenge: i.challenge,
          position: i.position,
          unitId: i.unitId,
        })),
      })
    }
    return { cursos: lidos, trilhas, bibliotecas }
  }

  if (p.acao === 'marcar') {
    const gravados = []
    for (const m of p.marcacoes) {
      if (!uuid.test(m.courseId)) throw new Error(`Curso inválido: ${m.courseId}`)
      const view = await call(`/courses/${m.courseId}/band-markings`, 'PUT', m.corpo)
      gravados.push({ slug: m.slug, marcacoes: marcacoes(view) })
    }
    return gravados
  }

  if (p.acao === 'trilha') {
    const view =
      p.plano.acao === 'criar'
        ? await call('/band-tracks', 'POST', p.plano.corpo)
        : await (async () => {
            if (!uuid.test(p.plano.id)) throw new Error('Trilha inválida')
            // O PATCH só de itens mantém a trilha no ar: numa trilha publicada, só com a escolha
            // explícita (--trilha-publicada). A versão lida também barra quem publicou no meio.
            const lida = await call(`/band-tracks/${p.plano.id}`)
            if (lida.status === 'published' && p.plano.publicada !== true)
              throw new Error('A trilha está publicada: passe --trilha-publicada para mudar no ar.')
            return call(`/band-tracks/${p.plano.id}`, 'PATCH', p.plano.corpo)
          })()
    return {
      id: view.id,
      name: view.name,
      status: view.status,
      version: view.version,
      items: view.items.map((i) => ({ id: i.id, title: i.title, state: i.state })),
    }
  }

  throw new Error(`Ação desconhecida: ${p.acao}`)
}
