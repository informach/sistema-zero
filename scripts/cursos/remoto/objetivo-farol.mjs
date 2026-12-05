// Manutenção restrita à regra `farol`: CAS/auditoria do rascunho e validação/publicação oficiais.
// `inspect` guarda backup no caller; `apply` exige esse snapshot; `verify-project` é ensaio sem progresso.
import { createHash } from 'node:crypto'

const canonical = (value) =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  )
const digest = (value) => createHash('sha256').update(canonical(value)).digest('hex')
const publishedContent = ({ plannedVideos: _planned, ...document }) => document
function goal(document) {
  const found = document.sections.flatMap((section) =>
    (section.completion?.projectChecks ?? [])
      .filter((check) => check.id === 'farol')
      .map((check) => ({ section, check })),
  )
  if (found.length !== 1) throw new Error('Aula precisa ter exatamente um objetivo farol')
  return found[0]
}
function outsideGoal(document) {
  const copy = structuredClone(publishedContent(document))
  goal(copy).check.rule = null
  return digest(copy)
}

export async function run(input) {
  if (
    process.env.RAILWAY_ENVIRONMENT_ID !== input.environmentId ||
    process.env.RAILWAY_SERVICE_NAME !== 'members'
  )
    throw new Error('Serviço ou ambiente inesperado')
  if (!['inspect', 'apply', 'verify-project'].includes(input.action))
    throw new Error('Ação inválida')
  if (
    input.action === 'apply' &&
    input.environmentId === '19c212a5-85c0-493c-9630-a7a0569e8412' &&
    input.confirmProduction !== true
  )
    throw new Error('Confirmação explícita de produção ausente')
  const sql = new Bun.SQL(process.env.DATABASE_URL)
  async function read(operation) {
    return sql.begin('read only', async (tx) => {
      await tx.unsafe("set local statement_timeout='5s'")
      await tx.unsafe("set local lock_timeout='1s'")
      return operation(tx)
    })
  }
  try {
    const authority = await read(async (tx) => {
      const actors =
        await tx`select id,role,status from auth.users where email=${input.actorEmail} limit 1`
      if (
        actors.length !== 1 ||
        actors[0].status !== 'active' ||
        !['admin', 'superadmin'].includes(actors[0].role)
      )
        throw new Error('Autoridade de autoria inválida')
      const courses =
        await tx`select id,slug,audience,status from members.courses where slug in ('jornada-faisca-poder-1','jornada-faisca-poder-1-adulto') order by audience limit 4`
      return { actor: actors[0], courses }
    })
    const headers = {
      'content-type': 'application/json',
      'x-internal-token': process.env.INTERNAL_API_TOKEN,
      'x-auth-user-id': authority.actor.id,
      'x-auth-user-role': authority.actor.role,
      'x-auth-user-status': 'active',
      'x-auth-user-name': 'Correção do objetivo do farol',
    }
    const call = async (path, method = 'GET', body) => {
      const response = await fetch(`http://[::1]:${process.env.PORT}/members/admin${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(path === '/project-checks/test' ? 170000 : 30000),
      })
      const json = await response.json()
      if (!response.ok)
        throw new Error(
          `Admin ${method} ${path}: ${response.status} ${JSON.stringify(json).slice(0, 800)}`,
        )
      return json
    }
    async function snapshot(course) {
      const lessons = await read(
        (tx) =>
          tx`select id,slug,title from members.lessons where course_id=${course.id} and slug='aula-1' limit 2`,
      )
      if (lessons.length !== 1) throw new Error('Aula 1 não é única no curso')
      const lesson = lessons[0]
      const draft = await call(`/lessons/${lesson.id}/draft`)
      const published = await call(`/lessons/${lesson.id}/draft/published`)
      goal(published.document)
      return {
        course,
        lesson,
        draft,
        published,
        publishedHash: digest(published.document),
        outsideGoalHash: outsideGoal(published.document),
        ruleHash: digest(goal(published.document).check.rule),
        draftDifferent:
          digest(publishedContent(draft.document)) !== digest(publishedContent(published.document)),
      }
    }
    if (input.action === 'inspect') {
      const snapshots = []
      for (const course of authority.courses) {
        if (course.status !== 'published') {
          snapshots.push({ course, skipped: true })
          continue
        }
        snapshots.push(await snapshot(course))
      }
      return { environmentId: input.environmentId, snapshots }
    }
    const course = authority.courses.find(
      (item) => item.id === input.courseId && item.status === 'published',
    )
    if (!course) throw new Error('Destino não é um curso Moedas publicado')
    const before = await snapshot(course)
    if (input.action === 'verify-project') {
      const record = await read(async (tx) => {
        const profiles =
          await tx`select p.id from auth.profiles p join auth.users u on u.id=p.account_user_id where u.email=${input.responsibleEmail} and p.id=${input.profileId} limit 1`
        if (profiles.length !== 1) throw new Error('Perfil não pertence à conta esperada')
        const evidence =
          await tx`select id,payload from members.lesson_evidence where user_id=${profiles[0].id} and lesson_id=${before.lesson.id} and section_id=${goal(before.published.document).section.id} and kind='section_project' order by created_at desc limit 1`
        if (evidence.length !== 1 || !evidence[0].payload.project)
          throw new Error('Projeto da evidência ausente')
        return evidence[0]
      })
      const checks = structuredClone(
        goal(before.published.document).section.completion.projectChecks,
      )
      if (input.prospectiveRule)
        checks.find((check) => check.id === 'farol').rule = input.prospectiveRule
      const result = await call('/project-checks/test', 'POST', {
        project: record.payload.project,
        checks: checks.map(({ id, rule, optional }) => ({
          id,
          rule,
          ...(optional ? { optional: true } : {}),
        })),
      })
      return {
        environmentId: input.environmentId,
        courseId: course.id,
        lessonId: before.lesson.id,
        prospective: Boolean(input.prospectiveRule),
        sourceEvidenceId: record.id,
        sourceProjectHash: digest(record.payload.project),
        results: result.results,
        passed: result.passed,
        purpose: 'official_non_persistent_authoring_test',
      }
    }
    if (
      !input.expected ||
      input.expected.publishedHash !== before.publishedHash ||
      input.expected.draftRevision !== before.draft.revision
    )
      throw new Error('Destino mudou depois do backup; inspecione novamente')
    const currentRule = goal(before.published.document).check.rule
    if (digest(currentRule) !== input.expected.ruleHash) throw new Error('Regra publicada mudou')
    if (input.rule?.type !== 'behavior' || digest(input.rule.steps) !== digest(currentRule.steps))
      throw new Error(
        'A correção deve conservar os passos e trocar somente a conferência da imagem',
      )
    if (digest(currentRule) === digest(input.rule)) return { unchanged: true, courseId: course.id }
    let baseDocument = before.draft.document
    if (before.draftDifferent) {
      // Recovery is confined to this operator's unpublished staging/adult attempt. Never infer ownership of arbitrary WIP.
      if (
        input.environmentId !== 'f634cff6-aafb-4804-8b69-172fad4e946e' ||
        course.audience !== 'adult' ||
        !input.repairOwnDraft
      )
        throw new Error('Há autoria não publicada; recusar sobrescrever outra frente')
      const original = input.repairOwnDraft.originalDocument
      if (
        digest(publishedContent(original)) !== digest(publishedContent(before.published.document))
      )
        throw new Error('O backup de recuperação não é a versão publicada')
      const stripped = structuredClone(original)
      goal(stripped).check.rule = structuredClone(input.rule)
      for (const section of stripped.sections)
        for (const check of section.completion?.projectChecks ?? []) delete check.rule.checkpoints
      if (digest(stripped) !== digest(before.draft.document))
        throw new Error('A edição pendente não corresponde exatamente à tentativa desta operação')
      baseDocument = original
    }
    const expected = structuredClone(baseDocument)
    goal(expected).check.rule = structuredClone(input.rule)
    if (outsideGoal(expected) !== before.outsideGoalHash)
      throw new Error('A manutenção precisa preservar todo o conteúdo fora deste objetivo')
    const permitted = {
      type: 'behavior',
      steps: currentRule.steps,
      expect: {
        target: { kind: 'value', path: 'farol.imageName' },
        compare: 'contains',
        value: '-aceso',
      },
      checkpoints: [
        {
          afterStep: 1,
          expect: { target: { kind: 'value', path: 'temChave' }, compare: 'equals', value: true },
        },
        {
          afterStep: 2,
          expect: {
            target: { kind: 'value', path: 'farol.imageName' },
            compare: 'contains',
            value: 'farol-',
          },
        },
        {
          afterStep: 2,
          expect: { target: { kind: 'value', path: 'farol.image.url' }, compare: 'truthy' },
        },
      ],
    }
    if (digest(input.rule) !== digest(permitted))
      throw new Error('Regra fora do reparo qualificado')
    // The deployed generic structure DTO removes checkpoints. Use an explicit maintenance transaction,
    // never that lossy transport or a silent fallback. Same course -> lesson -> draft lock order and journal.
    const editOperationId = crypto.randomUUID(),
      nextRevision = crypto.randomUUID()
    await sql.begin(async (tx) => {
      await tx.unsafe("set local statement_timeout='10s'")
      await tx.unsafe("set local lock_timeout='1s'")
      const lockedCourse =
        await tx`select id from members.courses where id=${course.id} and status='published' for update`
      if (lockedCourse.length !== 1) throw new Error('Curso deixou de estar publicado')
      await tx`select pg_advisory_xact_lock(hashtextextended(${`lesson-block-order:${before.lesson.id}`},0))`
      const rows =
        await tx`select document,revision,published_revision from members.lesson_drafts where lesson_id=${before.lesson.id} for update`
      if (
        rows.length !== 1 ||
        rows[0].revision !== before.draft.revision ||
        rows[0].published_revision !== before.draft.publishedRevision ||
        digest(rows[0].document) !== digest(before.draft.document)
      )
        throw new Error('A revisão mudou antes da edição; nenhuma mudança foi gravada')
      const fingerprint = digest({
        authorId: authority.actor.id,
        expectedRevision: before.draft.revision,
        input: {
          maintenance: 'moedas-farol-20261205',
          beforeHash: digest(before.draft.document),
          afterHash: digest(expected),
        },
      })
      const changed =
        await tx`update members.lesson_drafts set document=${JSON.stringify(expected)}::jsonb,revision=${nextRevision}::uuid,previous_document=null,updated_by=${authority.actor.id}::uuid,updated_at=now() where lesson_id=${before.lesson.id} and revision=${before.draft.revision}::uuid returning revision`
      if (changed.length !== 1) throw new Error('CAS não alterou uma única aula')
      await tx`insert into members.lesson_draft_operations(lesson_id,operation_id,author_id,fingerprint,revision) values(${before.lesson.id},${editOperationId},${authority.actor.id},${fingerprint},${nextRevision})`
    })
    const updated = await call(`/lessons/${before.lesson.id}/draft`)
    if (digest(updated.document) !== digest(expected))
      throw new Error('Rascunho mudou além da regra esperada')
    const readyVideoIds = updated.document.plannedVideos
      .map((video) => video.videoId)
      .filter(Boolean)
    const command = {
      expectedRevision: updated.revision,
      operationId: crypto.randomUUID(),
      readyVideoIds,
    }
    const validation = await call(`/lessons/${before.lesson.id}/draft/validate`, 'POST', command)
    const issues = Array.isArray(validation) ? validation : validation.issues
    if (!Array.isArray(issues) || issues.length)
      throw new Error(`Validação não aprovou: ${JSON.stringify(issues).slice(0, 1000)}`)
    await call(`/lessons/${before.lesson.id}/draft/publish`, 'POST', {
      ...command,
      operationId: crypto.randomUUID(),
    })
    const after = await snapshot(course)
    if (
      digest(goal(after.published.document).check.rule) !== digest(input.rule) ||
      after.outsideGoalHash !== before.outsideGoalHash
    )
      throw new Error('Publicação não corresponde ao ajuste isolado')
    return {
      environmentId: input.environmentId,
      courseId: course.id,
      audience: course.audience,
      lessonId: before.lesson.id,
      beforeHash: before.publishedHash,
      afterHash: after.publishedHash,
      outsideGoalHash: after.outsideGoalHash,
      preservedEverythingOutsideGoal: true,
      draftRevision: after.draft.revision,
      editOperationId,
      published: true,
    }
  } finally {
    await sql.close()
  }
}
