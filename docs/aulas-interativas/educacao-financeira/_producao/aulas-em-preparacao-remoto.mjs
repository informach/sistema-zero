/** Avisos de homologação pelas APIs oficiais; preserva o rascunho de produção. */
export async function run(p) {
  if (
    process.env.RAILWAY_ENVIRONMENT_ID !== 'f634cff6-aafb-4804-8b69-172fad4e946e' ||
    process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging' ||
    process.env.RAILWAY_SERVICE_NAME !== 'members'
  )
    throw Error('Somente staging')
  const sql = new Bun.SQL(process.env.DATABASE_URL)
  let actor
  try {
    ;[actor] = await sql.begin(
      'read only',
      (tx) =>
        tx`select id,role,status from auth.users where id=${p.actorId}::uuid and status='active' and role in ('admin','superadmin')`,
    )
  } finally {
    await sql.close()
  }
  if (!actor) throw Error('Operador real não autorizado')
  const headers = {
    'content-type': 'application/json',
    'x-internal-token': process.env.INTERNAL_API_TOKEN,
    'x-auth-user-id': actor.id,
    'x-auth-user-role': actor.role,
    'x-auth-user-status': actor.status,
  }
  const base = `http://[::1]:${process.env.PORT}/members/admin`
  const call = async (path, method = 'GET', body) => {
    const r = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    })
    const value = await r.json()
    if (!r.ok)
      throw Error(
        `${method} ${path}: ${r.status} ${String(value.error?.message ?? value.message ?? 'Falha').slice(0, 400)}`,
      )
    return value
  }
  const course = await call(`/courses/${p.courseId}`)
  if (
    course.slug !== p.slug ||
    !['educacao-financeira-', 'matematica-olimpica-'].some((prefix) =>
      course.slug.startsWith(prefix),
    )
  )
    throw Error('Curso fora da preparação autorizada')
  const aulasComVideo = (aulas) =>
    aulas.filter((lesson) => lesson.slug !== `${course.slug}-simulado-final`)
  const lessons = aulasComVideo(course.modules.flatMap((m) => m.lessons))
  if (p.action === 'read') {
    const drafts = []
    for (const lesson of lessons) drafts.push(await call(`/lessons/${lesson.id}/draft`))
    return { course, drafts }
  }
  const stable = (v) => JSON.stringify(canonical(v))
  function canonical(v) {
    return Array.isArray(v)
      ? v.map(canonical)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, canonical(v[k])]),
          )
        : v
  }
  if (p.action === 'verify') {
    const rows = []
    for (const lesson of lessons) {
      const original = p.backup.drafts.find((d) => d.lessonId === lesson.id)?.document
      const current = await call(`/lessons/${lesson.id}/draft`)
      const published = await call(`/lessons/${lesson.id}/draft/published`)
      if (!original || stable(current.document) !== stable(original))
        throw Error('Fonte divergente da cópia anterior à publicação')
      const blocks = published.document.blocks.map((b) => b.content.kind)
      if (
        !lesson.isPublished ||
        !blocks.includes('coming_soon') ||
        blocks.includes('video') ||
        published.document.plannedVideos.length
      )
        throw Error('Aviso publicado divergente')
      if (current.document.plannedVideos.some((v) => v.videoId !== null))
        throw Error('Estado de gravação mudou; revisar recibo')
      rows.push({
        lessonId: lesson.id,
        publishedPending: true,
        originalDraftPreserved: true,
        plannedVideos: current.document.plannedVideos.length,
        recordedVideos: 0,
      })
    }
    if (course.sequentialLock !== false) throw Error('Navegação ainda bloqueada')
    return {
      courseId: course.id,
      slug: course.slug,
      lessons: rows,
      sequentialLock: false,
      checkedAt: new Date().toISOString(),
    }
  }
  if (p.action !== 'publish') throw Error('Ação inválida')
  const results = []
  for (const lesson of lessons) {
    if (lesson.isPublished) {
      results.push({ lessonId: lesson.id, alreadyPublished: true })
      continue
    }
    const backup = p.backup.drafts.find((d) => d.lessonId === lesson.id)
    if (!backup) throw Error('Falta cópia de recuperação da aula')
    const path = `/lessons/${lesson.id}/draft`
    const original = structuredClone(backup.document)
    const current = await call(path)
    if (stable(current.document) !== stable(original))
      throw Error('Outra edição alterou a fonte da aula')
    const expected = structuredClone(original)
    const plans = original.plannedVideos
    const videos = original.blocks.filter((b) => plans.some((v) => v.blockId === b.id))
    if (!plans.length || videos.length !== plans.length || plans.some((v) => v.videoId !== null))
      throw Error('Aula com vídeo pronto ou plano divergente; não publicar aviso')
    const patch = async (change) => {
      const now = await call(path)
      if (stable(now.document) !== stable(expected))
        throw Error('Edição concorrente; preservar a fonte e interromper')
      await call(path, 'PATCH', {
        expectedRevision: now.revision,
        operationId: crypto.randomUUID(),
        change,
      })
      if (change.type === 'block') {
        expected.blocks = expected.blocks.map((b) => (b.id === change.block.id ? change.block : b))
        if (change.block.content.kind !== 'video')
          expected.plannedVideos = expected.plannedVideos.filter(
            (v) => v.blockId !== change.block.id,
          )
      } else if (change.type === 'planned-videos') expected.plannedVideos = change.plannedVideos
      else if (change.type === 'structure') expected.sections = change.sections
    }
    const failures = []
    try {
      for (const video of videos)
        await patch({
          type: 'block',
          block: {
            id: video.id,
            content: {
              kind: 'coming_soon',
              message:
                'Esta aula está sendo gravada. O vídeo vai aparecer aqui quando estiver pronto. Você pode praticar nas atividades da trilha enquanto isso.',
            },
          },
        })
      await patch({ type: 'planned-videos', plannedVideos: [] })
      await patch({
        type: 'structure',
        sections: original.sections.map(({ completion, ...section }) => section),
      })
      const now = await call(path)
      const command = {
        expectedRevision: now.revision,
        operationId: crypto.randomUUID(),
        readyVideoIds: [],
      }
      const issues = await call(`${path}/validate`, 'POST', command)
      if (!Array.isArray(issues) || issues.length)
        throw Error(
          `O aviso não passou pela validação editorial: ${JSON.stringify(issues).slice(0, 500)}`,
        )
      await call(`${path}/publish`, 'POST', command)
    } catch (error) {
      failures.push(error)
    }
    try {
      for (const video of videos) await patch({ type: 'block', block: video })
      await patch({ type: 'planned-videos', plannedVideos: plans })
      await patch({ type: 'structure', sections: original.sections })
      if (stable((await call(path)).document) !== stable(original))
        throw Error('A fonte integral precisa de recuperação')
    } catch (error) {
      failures.push(error)
    }
    if (failures.length)
      throw new AggregateError(
        failures,
        'Falha na publicação ou recuperação; consultar a cópia privada antes de continuar',
      )
    results.push({
      lessonId: lesson.id,
      published: true,
      kind: 'coming_soon',
      originalDraftPreserved: true,
      recordedVideos: 0,
    })
  }
  const latest = await call(`/courses/${course.id}`)
  if (latest.sequentialLock !== false)
    await call(`/courses/${course.id}`, 'PATCH', {
      slug: latest.slug,
      title: latest.title,
      status: latest.status,
      audience: latest.audience,
      learner: latest.learner,
      subtitle: latest.subtitle,
      description: latest.description,
      coverImageUrl: latest.coverImageUrl,
      sequentialLock: false,
      version: latest.version,
    })
  const final = await call(`/courses/${course.id}`)
  if (
    aulasComVideo(final.modules.flatMap((m) => m.lessons)).some((l) => !l.isPublished) ||
    final.sequentialLock !== false
  )
    throw Error('A lista de aulas ainda não está aberta para revisão')
  return {
    courseId: course.id,
    slug: course.slug,
    lessons: results,
    previousSequentialLock: course.sequentialLock,
    previewSequentialLock: final.sequentialLock,
    allLessonsVisible: true,
  }
}
