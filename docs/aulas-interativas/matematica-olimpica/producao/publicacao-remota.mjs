/** Publicação de homologação pelas APIs oficiais, com a identidade real preservada. */
export async function publishStaging(p, call) {
  const results = []
  if (p.action === 'publish-activities') {
    for (const item of p.items) {
      const draft = await call('/activity-drafts/' + item.draftId)
      if (
        !p.ownedLibraryIds.includes(draft.libraryId) ||
        draft.activityId !== item.activityId ||
        !['sistemazero.matematica.olimpica', 'informach.missao-saber.acervo'].includes(
          draft.content.learning?.sourceNamespace,
        )
      )
        throw Error('Atividade fora do acervo autorizado: ' + item.key)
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
        results.push({ ...current, key: item.key, draftId: draft.id, alreadyPublished: true })
        continue
      }
      const review = await call('/activity-previews/' + preview.id + '/reviews', 'POST', {
        requestId: item.reviewRequestId,
        previewId: preview.id,
        contentSha256: preview.contentSha256,
        decision: 'approved',
        summary:
          'Publicação em staging autorizada pela titular. A conta autora real confirma a revisão do acervo para homologação. Não houve segunda revisão independente nem ensaio com estudantes.',
        criteria: content.variants.flatMap((v) =>
          content.criteria.map((c) => ({
            variantId: v.id,
            criterionId: c.id,
            baseline: 'not_met',
            solution: 'met',
            note: 'Respostas fechadas conferidas no acervo. Respostas abertas têm rubrica e continuam dependendo de análise humana. As etapas foram conferidas para homologação.',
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
      if (revision.approvedBy !== p.actorId || revision.publishedBy !== p.actorId)
        throw Error('Identidade da publicação divergente')
      results.push({ ...revision, key: item.key, draftId: draft.id, alreadyPublished: false })
    }
  } else if (p.action === 'publish-libraries') {
    for (const ref of p.libraries) {
      const library = await call('/activity-libraries/' + ref.id)
      if (
        !p.ownedLibrarySlugs.includes(library.slug) ||
        library.activityCount !== ref.items ||
        library.publishedActivityCount !== ref.items
      )
        throw Error('Biblioteca incompleta ou fora do escopo: ' + library.slug)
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
  } else if (p.action === 'publish-courses') {
    for (const ref of p.courses) {
      let course = await call('/courses/' + ref.id)
      if (course.slug !== ref.slug || !p.ownedCourseSlugs.includes(course.slug))
        throw Error('Curso fora do escopo')
      for (const source of ref.moduleSummaries) {
        const module = course.modules.find((m) => m.title === source.title)
        if (!module) throw Error('Módulo divergente: ' + source.title)
        if (module.summary !== source.summary)
          await call('/modules/' + module.id, 'PATCH', {
            title: module.title,
            summary: source.summary,
          })
      }
      course = await call('/courses/' + ref.id)
      results.push(
        course.status === 'published' &&
          course.subtitle === ref.subtitle &&
          course.description === ref.description
          ? course
          : await call('/courses/' + course.id, 'PATCH', {
              slug: course.slug,
              title: course.title,
              status: 'published',
              audience: course.audience,
              learner: course.learner,
              subtitle: ref.subtitle,
              description: ref.description,
              coverImageUrl: course.coverImageUrl,
              version: course.version,
            }),
      )
    }
  } else if (p.action === 'publish-tracks') {
    for (const ref of p.tracks) {
      const track = await call('/band-tracks/' + ref.id)
      if (track.name !== ref.name || !p.ownedTrackNames.includes(track.name))
        throw Error('Trilha fora do escopo')
      const normalize = (items) => items.map(({ kind, id, challenge }) => ({ kind, id, challenge }))
      if (
        track.status === 'published' &&
        JSON.stringify(normalize(track.items)) === JSON.stringify(normalize(ref.items))
      ) {
        results.push(track)
        continue
      }
      if (JSON.stringify(normalize(track.items)) !== JSON.stringify(normalize(ref.previousItems)))
        throw Error('A trilha mudou depois da conferência: ' + track.name)
      results.push(
        await call('/band-tracks/' + track.id, 'PATCH', {
          version: track.version,
          status: 'published',
          items: ref.items,
        }),
      )
    }
  } else throw Error('Ação de publicação desconhecida')
  return results
}
