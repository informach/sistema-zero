// Operações oficiais em staging; publicação autorizada pela titular com identidade real.
export async function run(p) {
  if (
    p.environmentId !== 'f634cff6-aafb-4804-8b69-172fad4e946e' ||
    process.env.RAILWAY_ENVIRONMENT_ID !== p.environmentId ||
    process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging' ||
    process.env.RAILWAY_SERVICE_NAME !== 'members'
  )
    throw Error('Somente members de staging')
  const sql = new Bun.SQL(process.env.DATABASE_URL)
  let actor
  try {
    const rows = await sql.begin(
      'read only',
      (tx) =>
        tx`select id, role, status, first_name, last_name from auth.users where id=${p.actorId}::uuid`,
    )
    actor = rows[0]
    if (!actor || actor.status !== 'active' || !['admin', 'superadmin'].includes(actor.role))
      throw Error('Operador real inativo ou sem autoridade')
  } finally {
    await sql.close()
  }
  const headers = {
    'content-type': 'application/json',
    'x-internal-token': process.env.INTERNAL_API_TOKEN,
    'x-auth-user-id': actor.id,
    'x-auth-user-role': actor.role,
    'x-auth-user-status': actor.status,
    'x-auth-user-name': [actor.first_name, actor.last_name].filter(Boolean).join(' '),
  }
  const base = `http://[::1]:${process.env.PORT}/members/admin`
  const call = async (path, method = 'GET', body) => {
    const r = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    })
    const j = await r.json().catch(() => null)
    if (!r.ok) {
      let detail = j
      try {
        detail = JSON.parse(j?.error?.message ?? j?.message)
      } catch {}
      const problem = {
        code: j?.error?.code ?? j?.code,
        summary: (detail?.summary ?? (detail === j ? j?.error?.message : detail?.message))?.slice(
          0,
          160,
        ),
        property: detail?.property,
        issues: detail?.errors
          ?.slice(0, 3)
          .map((x) => ({ path: x.path, summary: x.summary, message: x.message?.slice(0, 180) })),
      }
      throw Error(`${method} ${path} ${r.status}: ${JSON.stringify(problem).slice(0, 650)}`)
    }
    return j
  }
  const uuid = () => crypto.randomUUID()
  if (p.action === 'update-language') {
    const courses = []
    const tracks = []
    for (const ref of p.courses) {
      const course = await call('/courses/' + ref.id)
      if (
        course.slug !== ref.slug ||
        !course.slug.startsWith('educacao-financeira-') ||
        ![ref.expectedTitle, ref.title].includes(course.title)
      )
        throw Error('Curso alterado fora desta revisão de linguagem')
      const updated =
        course.title === ref.title
          ? course
          : await call('/courses/' + course.id, 'PATCH', {
              slug: course.slug,
              title: ref.title,
              status: course.status,
              audience: course.audience,
              learner: course.learner,
              subtitle: course.subtitle,
              description: course.description,
              coverImageUrl: course.coverImageUrl,
              version: course.version,
            })
      courses.push({ id: updated.id, title: updated.title, status: updated.status })
    }
    for (const ref of p.tracks) {
      const track = await call('/band-tracks/' + ref.id)
      if (![ref.expectedTitle, ref.title].includes(track.name))
        throw Error('Trilha alterada fora desta revisão de linguagem')
      const updated =
        track.name === ref.title
          ? track
          : await call('/band-tracks/' + track.id, 'PATCH', {
              version: track.version,
              name: ref.title,
            })
      tracks.push({ id: updated.id, name: updated.name, status: updated.status })
    }
    return { courses, tracks }
  }
  if (p.action === 'publish-activities') {
    if (process.env.RAILWAY_ENVIRONMENT_NAME !== 'staging')
      throw Error('Publicação exclusiva de homologação')
    const results = []
    for (const item of p.items) {
      const draft = await call('/activity-drafts/' + item.draftId)
      if (
        draft.activityId !== item.activityId ||
        draft.content.learning?.sourceNamespace !== 'informach.educacao-financeira'
      )
        throw Error('Atividade fora do acervo autorizado')
      const { preview, content } = await call('/activity-previews/' + item.preview.id)
      if (
        !preview.ready ||
        draft.version !== preview.draftVersion ||
        item.version !== draft.version
      )
        throw Error('Prévia desatualizada: ' + item.key)
      const revisions = await call('/library-activities/' + item.activityId + '/revisions')
      const current = revisions.find((r) => r.current)
      if (current) {
        if (current.contentSha256 !== preview.contentSha256)
          throw Error('Revisão publicada divergente: ' + item.key)
        results.push({
          key: item.key,
          draftId: draft.id,
          activityId: item.activityId,
          revisionId: current.id,
          number: current.number,
          alreadyPublished: true,
        })
        continue
      }
      const review = await call('/activity-previews/' + preview.id + '/reviews', 'POST', {
        requestId: item.reviewRequestId,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary:
          'Publicação de homologação autorizada pela titular. Aprovação do próprio autor real após revisão do acervo; sem segunda revisão independente e sem declaração de validação com estudantes.',
        criteria: content.variants.flatMap((v) =>
          content.criteria.map((c) => ({
            variantId: v.id,
            criterionId: c.id,
            baseline: 'not_met',
            solution: 'met',
            note: 'Conferência editorial do acervo para testes em staging; respostas abertas continuam sujeitas à análise humana.',
          })),
        ),
      })
      const revision = await call('/activity-drafts/' + draft.id + '/publish', 'POST', {
        requestId: item.publishRequestId,
        draftId: draft.id,
        expectedVersion: draft.version,
        expectedCurrentRevisionId: null,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        reviewId: review.id,
      })
      if (revision.approvedBy !== actor.id || revision.publishedBy !== actor.id)
        throw Error('Identidade da publicação divergente')
      results.push({
        key: item.key,
        draftId: draft.id,
        activityId: item.activityId,
        revisionId: revision.id,
        number: revision.number,
        reviewId: review.id,
        alreadyPublished: false,
      })
    }
    return results
  }
  if (p.action === 'publish-libraries') {
    const results = []
    for (const ref of p.libraries) {
      const library = await call('/activity-libraries/' + ref.id)
      const basic = library.slug === 'educacao-financeira-faisca-basico'
      const withHistory = basic && library.activityCount === 25
      if (
        !library.slug.startsWith('educacao-financeira-') ||
        library.slug !== ref.slug ||
        (!withHistory && library.activityCount !== ref.activities) ||
        library.publishedActivityCount !== ref.activities
      )
        throw Error('Biblioteca incompleta ou divergente')
      if (basic) {
        if (ref.activities !== 9 || ref.ids.length !== 9 || new Set(ref.ids).size !== 9)
          throw Error('Os nove jogos da Faísca precisam de recibos distintos')
        for (const id of ref.ids) {
          const item = await call('/activity-libraries/' + ref.id + '/activities/' + id)
          if (item.libraryId !== ref.id || item.activityId !== id || !item.currentRevisionId)
            throw Error('Jogo da Faísca sem revisão vigente na biblioteca')
        }
      }
      results.push(
        library.state === 'published'
          ? library
          : await call('/activity-libraries/' + library.id + '/state', 'POST', {
              requestId: ref.requestId,
              libraryId: library.id,
              expectedVersion: library.version,
              action: 'publish',
            }),
      )
    }
    return results
  }
  if (p.action === 'publish-courses') {
    const results = []
    for (const ref of p.courses) {
      const course = await call('/courses/' + ref.id)
      if (course.slug !== ref.slug || !course.slug.startsWith('educacao-financeira-'))
        throw Error('Curso divergente')
      const published =
        course.status === 'published'
          ? course
          : await call('/courses/' + course.id, 'PATCH', {
              slug: course.slug,
              title: course.title,
              status: 'published',
              audience: course.audience,
              learner: course.learner,
              subtitle: course.subtitle,
              description: course.description,
              coverImageUrl: course.coverImageUrl,
              version: course.version,
            })
      results.push({ id: published.id, slug: published.slug, status: published.status })
    }
    return results
  }
  if (p.action === 'publish-tracks') {
    const results = []
    for (const ref of p.tracks) {
      const track = await call('/band-tracks/' + ref.id)
      if (track.name !== ref.name) throw Error('Trilha divergente')
      if (track.audience === 'adult' && track.items.some((i) => i.kind === 'library')) {
        results.push({
          id: track.id,
          name: track.name,
          status: track.status,
          blocked: 'Execução de bibliotecas ainda não suportada no aplicativo adulto.',
        })
        continue
      }
      const result =
        track.status === 'published'
          ? track
          : await call('/band-tracks/' + track.id, 'PATCH', {
              version: track.version,
              status: 'published',
            })
      results.push({ id: result.id, name: result.name, status: result.status })
    }
    return results
  }
  if (p.action === 'audit') {
    const courses = []
    for (const ref of p.courses) {
      const c = await call('/courses/' + ref.id)
      if (c.slug !== ref.slug) throw Error('Curso divergente')
      const lessons = []
      for (const l of c.modules.flatMap((m) => m.lessons)) {
        const d = await call('/lessons/' + l.id + '/draft')
        lessons.push({
          id: l.id,
          slug: l.slug,
          published: l.isPublished,
          revision: d.revision,
          sections: d.document.sections.length,
          plannedVideos: d.document.plannedVideos.length,
          readyVideos: d.document.plannedVideos.filter((v) => v.videoId).length,
          blockKinds: d.document.blocks.map((b) => b.content.kind),
          attachments: d.document.attachments.map((a) => ({
            id: a.id,
            fileType: a.fileType,
            sizeBytes: a.sizeBytes,
            private: a.url.startsWith('r2priv:'),
            zappyStudentNotebook: a.zappyStudentNotebook,
          })),
        })
      }
      courses.push({
        id: c.id,
        title: c.title,
        slug: c.slug,
        status: c.status,
        audience: c.audience,
        learner: c.learner,
        cover: Boolean(c.coverImageUrl),
        lessons,
      })
    }
    return {
      environment: 'staging',
      serviceSha: process.env.RAILWAY_GIT_COMMIT_SHA ?? null,
      checkedAt: new Date().toISOString(),
      courses,
    }
  }
  if (p.action === 'materials' || p.action === 'refresh-materials') {
    const course = await call('/courses/' + p.courseId)
    if (
      course.slug !== p.slug ||
      !['draft', 'published'].includes(course.status) ||
      (course.status === 'published' && p.action !== 'refresh-materials')
    )
      throw Error('Destino divergente ou publicado')
    if (course.coverImageUrl !== p.cover.url)
      await call('/courses/' + course.id, 'PATCH', {
        slug: course.slug,
        title: course.title,
        status: course.status,
        audience: course.audience,
        learner: course.learner,
        subtitle: course.subtitle,
        description: course.description,
        coverImageUrl: p.cover.url,
        version: course.version,
      })
    const lesson = course.modules
      .flatMap((m) => m.lessons)
      .find((l) => l.slug === p.slug + '-aula-1')
    if (!lesson || lesson.isPublished)
      throw Error('A atualização de consulta exige a primeira aula ainda em produção')
    let d = await call('/lessons/' + lesson.id + '/draft')
    const material = d.document.blocks.find(
      (b) => b.content.kind === 'materials' && b.content.title === 'Apostila do curso',
    )
    if (!material) throw Error('Bloco de consulta não encontrado')
    const attachmentId =
      d.document.attachments.find((a) => a.label === 'Apostila ilustrada do curso')?.id ?? uuid()
    const attachment = {
      id: attachmentId,
      label: 'Apostila ilustrada do curso',
      url: p.book.url,
      fileType: 'application/pdf',
      sizeBytes: p.book.bytes,
      zappyStudentNotebook: true,
    }
    await call('/lessons/' + lesson.id + '/draft', 'PATCH', {
      expectedRevision: d.revision,
      operationId: uuid(),
      change: {
        type: 'attachments',
        attachments: [...d.document.attachments.filter((a) => a.id !== attachmentId), attachment],
      },
    })
    d = await call('/lessons/' + lesson.id + '/draft')
    await call('/lessons/' + lesson.id + '/draft', 'PATCH', {
      expectedRevision: d.revision,
      operationId: uuid(),
      change: {
        type: 'block',
        block: {
          id: material.id,
          content: {
            ...material.content,
            items: [
              {
                id: 'apostila-ilustrada',
                kind: 'file',
                attachmentId,
                label: 'Consultar a apostila ilustrada',
              },
            ],
          },
        },
      },
    })
    return {
      courseId: course.id,
      lessonId: lesson.id,
      attachmentId,
      bookSha256: p.book.sha256,
      coverSha256: p.cover.sha256,
    }
  }
  if (p.action === 'probe') {
    const bands = await call('/age-bands')
    const courses = await call('/courses?q=educacao-financeira&limit=100&offset=0')
    return {
      areas: bands.areas,
      courses: courses.items.map((c) => ({ id: c.id, slug: c.slug, status: c.status })),
      tracks: await call('/band-tracks'),
    }
  }
  if (p.action === 'courses') {
    const results = []
    for (const c of p.courses) {
      const page = await call('/courses?q=' + encodeURIComponent(c.slug) + '&limit=100&offset=0')
      let course = page.items.find((x) => x.slug === c.slug)
      if (
        course &&
        (course.audience !== c.audience ||
          course.learner !== c.learner ||
          course.status !== 'draft')
      )
        throw Error('Colisão com curso existente: ' + c.slug)
      if (!course)
        course = await call('/courses', 'POST', {
          slug: c.slug,
          title: c.title,
          subtitle: 'Educação financeira com explicações em vídeo e prática progressiva.',
          description:
            'Preparação adaptada ao perfil pedagógico. Curso em produção: vídeos planejados, ainda não gravados. Uso de revisão em staging.',
          status: 'draft',
          audience: c.audience,
          learner: c.learner,
          ...(c.slug === 'educacao-financeira-realizador-educadores'
            ? { distribution: 'escola' }
            : {}),
          modality: 'recorded',
          sequentialLock: true,
          videoBeforeActivity: c.ageBand === 'faisca',
        })
      let tree = await call('/courses/' + course.id)
      const lessonResults = []
      const role = c.profile.startsWith('realizador-')
      for (const [index, document] of c.documents.entries()) {
        const moduleIndex = role && index >= 14 ? 1 : 0
        if (!tree.modules[moduleIndex]) {
          await call('/courses/' + course.id + '/modules', 'POST', {
            title: moduleIndex
              ? 'Aplicar ao papel de ' + (c.learner === 'parents' ? 'responsável' : 'educador')
              : 'Fundamentos de educação financeira',
            summary: moduleIndex
              ? 'Acompanhamento, mediação e avaliação.'
              : 'Conceitos, exemplos e retomadas.',
          })
          tree = await call('/courses/' + course.id)
        }
        const module = tree.modules[moduleIndex]
        let lesson = module.lessons.find((l) => l.slug === document.lessonSlug)
        if (!lesson)
          lesson = await call('/modules/' + module.id + '/lessons', 'POST', {
            slug: document.lessonSlug,
            title: document.title,
            isPublished: false,
          })
        const draft = await call('/lessons/' + lesson.id + '/draft')
        // Um curso já alterado por outra pessoa não é substituído silenciosamente.
        if (draft.document.title !== document.title || draft.document.slug !== document.lessonSlug)
          throw Error('Aula divergente: ' + document.lessonSlug)
        const preview = await call('/lessons/' + lesson.id + '/import-preview', 'POST', {
          document,
          mode: 'preserve',
        })
        await call('/lessons/' + lesson.id + '/import-learning', 'POST', {
          document,
          mode: 'preserve',
          expectedFingerprint: preview.fingerprint,
          operationId: uuid(),
        })
        const after = await call('/lessons/' + lesson.id + '/draft')
        lessonResults.push({
          id: lesson.id,
          slug: document.lessonSlug,
          revision: after.revision,
          sections: after.document.sections.length,
          plannedVideos: after.document.plannedVideos.length,
          blockKinds: after.document.blocks.map((b) => b.content.kind),
        })
        tree = await call('/courses/' + course.id)
      }
      if (c.ageBand)
        await call('/courses/' + course.id + '/band-markings', 'PUT', {
          ageBand: c.ageBand,
          allAges: false,
          primaryArea: p.areaSlug,
          supportCourseId: null,
          bnccCodes: [],
          socioSkills: [],
        })
      results.push({
        id: course.id,
        slug: c.slug,
        profile: c.profile,
        audience: c.audience,
        learner: c.learner,
        status: 'draft',
        lessons: lessonResults,
      })
    }
    return results
  }
  if (p.action === 'area') {
    const { areas } = await call('/age-bands')
    const existing = areas.find((x) => x.slug === p.area.slug)
    if (existing) {
      if (
        existing.audience !== p.area.audience ||
        existing.archived ||
        existing.fromBand !== p.area.fromBand ||
        existing.toBand !== p.area.toBand
      )
        throw Error('Área existente incompatível')
      return existing
    }
    return call('/learning-areas', 'POST', p.area)
  }
  if (p.action === 'library') {
    const preview = await call('/activity-manifests/preview', 'POST', {
      manifest: p.manifest,
      targetLibraryId: null,
    })
    if (preview.library.status === 'conflict' || preview.items.some((x) => x.status === 'conflict'))
      throw Error('Conflito editorial: resolução humana necessária')
    const result = await call('/activity-manifests/apply', 'POST', {
      manifest: p.manifest,
      targetLibraryId: null,
      operationId: p.operationId,
      expectedFingerprint: preview.fingerprint,
      resolutions: [],
    })
    return { file: p.file, fingerprint: preview.fingerprint, ...result }
  }
  if (p.action === 'previews') {
    const results = []
    for (const item of p.items) {
      const draft = await call('/activity-drafts/' + item.draftId)
      const preview = await call('/activity-drafts/' + draft.id + '/previews', 'POST', {
        requestId: uuid(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      results.push({ key: item.key, draftId: draft.id, version: draft.version, preview })
    }
    return results
  }
  if (p.action === 'tracks') {
    const matrix = await call('/band-tracks')
    const results = []
    for (const t of p.tracks) {
      const all = matrix.tracks ?? []
      const existing = all.find((x) => x.name === t.name && x.audience === t.audience)
      if (existing) {
        const actual = await call('/band-tracks/' + existing.id)
        if (
          actual.status !== 'draft' ||
          JSON.stringify(
            actual.items.map((i) => ({ kind: i.kind, id: i.id, challenge: i.challenge })),
          ) !== JSON.stringify(t.items)
        )
          throw Error('Trilha existente divergente: ' + t.name)
        results.push(actual)
        continue
      }
      results.push(await call('/band-tracks', 'POST', t))
    }
    return results
  }
  throw Error('Ação desconhecida')
}
