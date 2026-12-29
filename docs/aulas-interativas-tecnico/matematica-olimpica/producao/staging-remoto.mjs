// Cadastro por APIs oficiais, em staging, com autoridade real e sem publicação.
export async function run(p) {
  if (
    p.environmentId !== 'f634cff6-aafb-4804-8b69-172fad4e946e' ||
    process.env.RAILWAY_ENVIRONMENT_ID !== p.environmentId ||
    process.env.RAILWAY_SERVICE_NAME !== 'members'
  )
    throw Error('Somente members de staging')
  const sql = new Bun.SQL(process.env.DATABASE_URL)
  let actor
  try {
    const rows = await sql.begin(
      'read only',
      (tx) =>
        tx`select id,role,status,first_name,last_name from auth.users where id=${p.actorId}::uuid`,
    )
    actor = rows[0]
    if (!actor || actor.status !== 'active' || !['admin', 'superadmin'].includes(actor.role))
      throw Error('Operador real sem autoridade')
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
    const response = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    })
    const value = await response.json().catch(() => null)
    if (!response.ok) {
      let detail = value
      try {
        detail = JSON.parse(value?.error?.message ?? value?.message)
      } catch {}
      throw Error(
        `${method} ${path}: ${response.status} ${JSON.stringify({ code: value?.error?.code ?? value?.code, summary: detail?.summary ?? detail?.error?.message ?? detail?.message, property: detail?.property, issues: detail?.errors?.slice(0, 3).map((x) => ({ path: x.path, message: x.summary ?? x.message })), details: value }).slice(0, 850)}`,
      )
    }
    return value
  }
  return perform(p, call)
}

/** O BFF público autentica e autoriza cada chamada com a sessão real do Admin. */
export async function runUsingAdmin(p, call) {
  if (p.environmentId !== 'f634cff6-aafb-4804-8b69-172fad4e946e') throw Error('Somente staging')
  return perform(p, call)
}

// O Members materializa defaultLessonSection até para uma aula sem blocos.
// Só a seção inicial intacta pode dar lugar ao manifesto de encerramento.
function isEmptyInitialSection(lessonId, draft, preview) {
  const { blocks, sections, title } = draft.document
  return (
    !blocks.length &&
    preview.removedSections.length === 1 &&
    preview.removedSections[0].id === lessonId &&
    Bun.deepEquals(
      sections,
      [
        {
          id: lessonId,
          title,
          objective: '',
          intent: 'application',
          blockIds: [],
          externalTool: null,
          workspaceBlockId: null,
          pendingMedia: [],
        },
      ],
      true,
    )
  )
}

async function perform(p, call) {
  const uuid = () => crypto.randomUUID()
  if (p.action === 'native-audit') {
    const result = []
    for (const id of p.libraryIds) {
      const library = await call('/activity-libraries/' + id)
      if (!p.ownedLibrarySlugs.includes(library.slug)) throw Error('Biblioteca fora do escopo')
      result.push({
        id: library.id,
        slug: library.slug,
        version: library.version,
        state: library.state,
      })
    }
    return result
  }
  const ownCourse = async (id) => {
    const c = await call('/courses/' + id)
    const final = p.action === 'final-lessons' && c.status === 'published'
    if (
      !p.ownedCourseSlugs.includes(c.slug) ||
      (!final && p.action !== 'audit' && c.status !== 'draft')
    )
      throw Error('Curso fora do escopo ou publicado')
    return c
  }
  if (p.action === 'probe')
    return {
      serviceSha: process.env.RAILWAY_GIT_COMMIT_SHA,
      areas: (await call('/age-bands')).areas,
      courses: await call('/courses?q=matematica&limit=100&offset=0'),
      matrix: await call('/band-tracks'),
    }
  if (p.action === 'area') {
    const area = (await call('/age-bands')).areas.find((a) => a.slug === 'matematica')
    if (!area || area.archived || area.audience !== 'learners' || area.fromBand !== 'faisca')
      throw Error('Área Matemática incompatível')
    return area.toBand === 'realizador'
      ? area
      : call('/learning-areas/matematica', 'PATCH', { toBand: 'realizador' })
  }
  if (p.action === 'course') {
    const c = p.course
    if (!p.ownedCourseSlugs.includes(c.slug)) throw Error('Slug fora do catálogo')
    const page = await call('/courses?q=' + encodeURIComponent(c.slug) + '&limit=100&offset=0')
    let course = page.items.find((x) => x.slug === c.slug)
    if (
      course &&
      (course.status !== 'draft' || course.audience !== c.audience || course.learner !== c.learner)
    )
      throw Error('Colisão de curso: ' + c.slug)
    if (!course)
      course = await call('/courses', 'POST', {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        status: 'draft',
        audience: c.audience,
        learner: c.learner,
        ...(c.slug === 'ensinar-matematica-olimpica' ? { distribution: 'escola' } : {}),
        modality: 'recorded',
        sequentialLock: true,
        videoBeforeActivity: c.ageBand === 'faisca',
      })
    let tree = await ownCourse(course.id)
    const modules = []
    for (const m of c.modules) {
      let actual = tree.modules.find((x) => x.title === m.title)
      if (!actual) {
        actual = await call('/courses/' + course.id + '/modules', 'POST', {
          title: m.title,
          summary: m.summary,
        })
        tree = await ownCourse(course.id)
        actual = tree.modules.find((x) => x.title === m.title)
      }
      modules.push({ id: actual.id, title: actual.title })
    }
    if (c.ageBand)
      await call('/courses/' + course.id + '/band-markings', 'PUT', {
        ageBand: c.ageBand,
        allAges: false,
        primaryArea: 'matematica',
        supportCourseId: null,
        bnccCodes: [],
        socioSkills: [],
      })
    return {
      id: course.id,
      slug: c.slug,
      profile: c.profile,
      audience: c.audience,
      learner: c.learner,
      modules,
      status: 'draft',
    }
  }
  if (p.action === 'lessons' || p.action === 'final-lessons') {
    const tree = await ownCourse(p.courseId)
    const module = tree.modules.find((m) => m.id === p.moduleId)
    if (!module) throw Error('Módulo não pertence ao curso')
    const final = p.action === 'final-lessons'
    if (final) {
      const d = p.documents?.[0]
      const [intro, quiz, certificate] = d?.blocks ?? []
      const certified = [
        'apoiar-a-preparacao-matematica',
        'educacao-financeira-realizador-responsaveis',
      ].includes(tree.slug)
      const closing = d?.sections?.[1]
      const section = d?.sections?.[0]
      if (
        ![
          'apoiar-a-preparacao-matematica',
          'ensinar-matematica-olimpica',
          'educacao-financeira-realizador-responsaveis',
          'educacao-financeira-realizador-educadores',
        ].includes(tree.slug) ||
        tree.modules.at(-1)?.id !== module.id ||
        p.documents?.length !== 1 ||
        d?.courseSlug !== tree.slug ||
        d.lessonSlug !== tree.slug + '-simulado-final' ||
        d.retireBlockKeys?.length ||
        d.blocks?.length !== (certified ? 3 : 2) ||
        intro?.key !== 'orientacao' ||
        intro.content?.kind !== 'rich_text' ||
        quiz?.key !== 'simulado-final' ||
        quiz.content?.kind !== 'quiz' ||
        quiz.content.passingScore !== 70 ||
        quiz.content.questions?.length !== 10 ||
        d.sections?.length !== (certified ? 2 : 1) ||
        (certified &&
          (certificate?.key !== 'certificado' ||
            certificate.content?.kind !== 'certificate' ||
            closing?.key !== 'certificacao' ||
            closing.intent !== 'closing' ||
            closing.pendingMedia?.length ||
            closing.workspaceKey != null ||
            closing.externalTool != null ||
            closing.blockKeys?.join(',') !== certificate.key ||
            closing.completion?.blockIds?.join(',') !== certificate.key)) ||
        section?.pendingMedia?.length ||
        section?.blockKeys?.join(',') !== 'orientacao,simulado-final' ||
        section?.completion?.blockIds?.join(',') !== quiz.key
      )
        throw Error('Simulado fora do escopo do encerramento')
      const previous = tree.modules.flatMap((m) => m.lessons).filter((l) => l.slug === d.lessonSlug)
      if (previous.length && (previous.length !== 1 || previous[0] !== module.lessons.at(-1)))
        throw Error('O simulado existente não é a última aula')
    }
    const results = []
    for (const document of p.documents) {
      if (document.courseSlug !== tree.slug) throw Error('Manifesto de outro curso')
      let lesson = module.lessons.find((l) => l.slug === document.lessonSlug)
      if (!lesson)
        lesson = await call('/modules/' + module.id + '/lessons', 'POST', {
          slug: document.lessonSlug,
          title: document.title,
          isPublished: false,
        })
      if (lesson.isPublished) throw Error('Aula já publicada')
      const draft = await call('/lessons/' + lesson.id + '/draft')
      if (draft.document.title !== document.title || draft.document.slug !== document.lessonSlug)
        throw Error('Aula divergente')
      const preview = await call('/lessons/' + lesson.id + '/import-preview', 'POST', {
        document,
        mode: 'preserve',
      })
      if (
        final &&
        (draft.canUndoRestore ||
          preview.fingerprint !== draft.revision ||
          (preview.removedSections.length && !isEmptyInitialSection(lesson.id, draft, preview)) ||
          preview.removedExamples.length ||
          draft.document.attachments.length ||
          draft.document.plannedVideos.length ||
          preview.blocks.some((b) => !['preserve', 'create'].includes(b.action)) ||
          (draft.document.blocks.length &&
            (preview.blocks.some((b) => b.action !== 'preserve') ||
              !Bun.deepEquals(preview.sections, draft.document.sections, true))))
      )
        throw Error('Rascunho do simulado divergente')
      await call('/lessons/' + lesson.id + '/import-learning', 'POST', {
        document,
        mode: 'preserve',
        expectedFingerprint: preview.fingerprint,
        operationId: uuid(),
      })
      const after = await call('/lessons/' + lesson.id + '/draft')
      results.push({
        id: lesson.id,
        slug: lesson.slug,
        revision: after.revision,
        sections: after.document.sections.length,
        plannedVideos: after.document.plannedVideos.length,
      })
    }
    return results
  }
  if (p.action === 'library') {
    if (p.manifest.kind !== 'library' || !p.ownedLibrarySlugs.includes(p.manifest.library.slug))
      throw Error('Biblioteca fora do catálogo')
    const preview = await call('/activity-manifests/preview', 'POST', {
      manifest: p.manifest,
      targetLibraryId: null,
    })
    if (preview.library.status === 'conflict' || preview.items.some((x) => x.status === 'conflict'))
      throw Error('Conflito editorial: ' + p.manifest.library.slug)
    if (p.previewOnly) return preview
    return call('/activity-manifests/apply', 'POST', {
      manifest: p.manifest,
      targetLibraryId: null,
      operationId: p.operationId,
      expectedFingerprint: preview.fingerprint,
      resolutions: [],
    })
  }
  if (p.action === 'previews') {
    const results = []
    for (const item of p.items) {
      const draft = await call('/activity-drafts/' + item.draftId)
      if (!p.ownedLibraryIds.includes(draft.libraryId)) throw Error('Atividade de outra biblioteca')
      const preview = await call('/activity-drafts/' + draft.id + '/previews', 'POST', {
        requestId: item.requestId ?? uuid(),
        draftId: draft.id,
        expectedVersion: draft.version,
      })
      results.push({ key: item.key, draftId: draft.id, version: draft.version, preview })
    }
    return results
  }
  if (p.action === 'track') {
    const t = p.track
    if (!p.ownedTrackNames.includes(t.name)) throw Error('Trilha fora do catálogo')
    const matrix = await call('/band-tracks')
    const found = matrix.tracks.filter(
      (x) =>
        !x.archived &&
        x.audience === t.audience &&
        (t.ageBand ? x.ageBand === t.ageBand && x.areaSlug === t.areaSlug : x.name === t.name),
    )
    if (found.length > 1) throw Error('Mais de uma trilha ocupa a faixa')
    if (!found.length) return call('/band-tracks', 'POST', t)
    const actual = await call('/band-tracks/' + found[0].id)
    if (actual.status !== 'draft' || actual.name !== t.name)
      throw Error('Trilha existente requer conciliação: ' + actual.name)
    const normalize = (items) =>
      items.map((i) => ({ kind: i.kind, id: i.id, challenge: i.challenge }))
    if (JSON.stringify(normalize(actual.items)) !== JSON.stringify(normalize(t.items)))
      throw Error('Trilha já alterada: não substituir')
    return actual
  }
  if (p.action === 'materials') {
    const course = await ownCourse(p.courseId)
    if (course.slug !== p.slug) throw Error('Material de outro curso')
    if (course.coverImageUrl !== p.cover.url)
      await call('/courses/' + course.id, 'PATCH', {
        slug: course.slug,
        title: course.title,
        status: 'draft',
        audience: course.audience,
        learner: course.learner,
        subtitle: course.subtitle,
        description: course.description,
        coverImageUrl: p.cover.url,
        version: course.version,
      })
    const first = course.modules[0].lessons[0]
    let draft = await call('/lessons/' + first.id + '/draft')
    const block = draft.document.blocks.find(
      (b) => b.content.kind === 'materials' && b.content.title === 'Apoios opcionais do curso',
    )
    if (!block) throw Error('Seção de apoios não cadastrada')
    const attachments = p.files.map((f) => ({
      id: draft.document.attachments.find((a) => a.label === f.label)?.id ?? uuid(),
      label: f.label,
      url: f.url,
      fileType: f.type,
      sizeBytes: f.bytes,
      zappyStudentNotebook: f.notebook,
    }))
    await call('/lessons/' + first.id + '/draft', 'PATCH', {
      expectedRevision: draft.revision,
      operationId: uuid(),
      change: {
        type: 'attachments',
        attachments: [
          ...draft.document.attachments.filter((a) => !attachments.some((n) => n.id === a.id)),
          ...attachments,
        ],
      },
    })
    draft = await call('/lessons/' + first.id + '/draft')
    await call('/lessons/' + first.id + '/draft', 'PATCH', {
      expectedRevision: draft.revision,
      operationId: uuid(),
      change: {
        type: 'block',
        block: {
          id: block.id,
          content: {
            ...block.content,
            items: attachments.map((a, i) => ({
              id: 'apoio-' + i,
              kind: 'file',
              attachmentId: a.id,
              label: a.label,
            })),
          },
        },
      },
    })
    return {
      courseId: course.id,
      lessonId: first.id,
      attachments: attachments.map((a) => ({
        id: a.id,
        label: a.label,
        bytes: a.sizeBytes,
        private: a.url.startsWith('r2priv:'),
      })),
      cover: p.cover,
    }
  }
  if (p.action === 'audit') {
    const courses = []
    for (const ref of p.courses) {
      const c = await ownCourse(ref.id)
      const lessons = []
      for (const lesson of c.modules.flatMap((m) => m.lessons)) {
        const d = await call('/lessons/' + lesson.id + '/draft')
        lessons.push({
          id: lesson.id,
          slug: lesson.slug,
          published: lesson.isPublished,
          sections: d.document.sections.length,
          plannedVideos: d.document.plannedVideos.length,
          readyVideos: d.document.plannedVideos.filter((v) => v.videoId).length,
          attachments: d.document.attachments.map((a) => ({
            id: a.id,
            label: a.label,
            fileType: a.fileType,
            sizeBytes: a.sizeBytes,
            private: a.url.startsWith('r2priv:'),
          })),
        })
      }
      courses.push({
        id: c.id,
        slug: c.slug,
        status: c.status,
        audience: c.audience,
        learner: c.learner,
        cover: Boolean(c.coverImageUrl),
        modules: c.modules.map((m) => ({ id: m.id, title: m.title, lessons: m.lessons.length })),
        lessons,
      })
    }
    const libraries = []
    for (const id of p.libraryIds ?? []) {
      const library = await call('/activity-libraries/' + id)
      if (!p.ownedLibrarySlugs.includes(library.slug)) throw Error('Biblioteca fora do catálogo')
      libraries.push({
        id: library.id,
        slug: library.slug,
        version: library.version,
        state: library.state,
        activityCount: library.activityCount,
        publishedActivityCount: library.publishedActivityCount,
      })
    }
    return {
      checkedAt: new Date().toISOString(),
      serviceSha: process.env.RAILWAY_GIT_COMMIT_SHA,
      courses,
      libraries,
      matrix: await call('/band-tracks'),
    }
  }
  throw Error('Ação desconhecida')
}
